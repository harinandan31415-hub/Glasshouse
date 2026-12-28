import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'node:http';

const CURRENT_COMMIT = '5dc7c723709118b4138d7e42ca6e58b3681f1d27';
const BASELINE_COMMIT = '4f586a20d5edc887727a442cc4aca4e96c9c8ca0';
const CURRENT_BLOB = 'c0d2ad0c37aad6abc67b23849aee16031821d4e2';
const BASELINE_BLOB = '79c192ee654ef96cab9c6b062a3c800e0ca2cd64';
const QA_TEMP_DIR = mkdtempSync(path.join(tmpdir(), 'glasshouse-browser-qa-'));
const CURRENT_FILE = path.join(QA_TEMP_DIR, 'Glasshouse-optimized.html');
const BASELINE_FILE = path.join(QA_TEMP_DIR, 'Glasshouse-baseline.html');

function readGitFile(commit, filePath) {
  return execFileSync('git', ['show', commit + ':' + filePath], { encoding: 'buffer', maxBuffer: 16 * 1024 * 1024 });
}

writeFileSync(CURRENT_FILE, readGitFile(CURRENT_COMMIT, 'Glasshouse-Optimized.html'));
writeFileSync(BASELINE_FILE, readGitFile(BASELINE_COMMIT, 'Glasshouse-Optimized.html'));
const SEED = 'QA-GLASSHOUSE-2026';
const ARTIFACTS = path.resolve('qa-artifacts');
const SCREENSHOTS = path.join(ARTIFACTS, 'screenshots');
mkdirSync(SCREENSHOTS, { recursive: true });

function gitBlobSha(file) {
  const bytes = readFileSync(file);
  const header = Buffer.from('blob ' + bytes.length + '\0');
  return createHash('sha1').update(header).update(bytes).digest('hex');
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return Number(sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))].toFixed(2));
}
function withSeed(route, baseURL) {
  const url = new URL(route, baseURL);
  url.searchParams.set('seed', SEED);
  return url.href;
}

assert(existsSync(CURRENT_FILE), 'Could not extract the current canonical game file from Git.');
assert(existsSync(BASELINE_FILE), 'Could not extract the pre-optimization baseline from Git.');
const currentSha = gitBlobSha(CURRENT_FILE);
const baselineSha = gitBlobSha(BASELINE_FILE);
assert(currentSha === CURRENT_BLOB, 'Current game blob mismatch: expected ' + CURRENT_BLOB + ', got ' + currentSha);
assert(baselineSha === BASELINE_BLOB, 'Baseline game blob mismatch: expected ' + BASELINE_BLOB + ', got ' + baselineSha);

const htmlFiles = new Map([
  ['/baseline.html', readFileSync(BASELINE_FILE)],
  ['/optimized.html', readFileSync(CURRENT_FILE)]
]);
const server = createServer((request, response) => {
  if (request.method !== 'GET') {
    response.writeHead(405, { 'Cache-Control': 'no-store' });
    response.end('Method not allowed');
    return;
  }
  const requestUrl = new URL(request.url || '/', 'http://127.0.0.1');
  const html = htmlFiles.get(requestUrl.pathname);
  if (!html) {
    response.writeHead(404, { 'Cache-Control': 'no-store' });
    response.end('Not found');
    return;
  }
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(html);
});
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const serverAddress = server.address();
assert(serverAddress && typeof serverAddress === 'object', 'Local QA HTTP server did not bind.');
const baseURL = 'http://127.0.0.1:' + serverAddress.port + '/';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const results = [];
const failures = [];

async function runCase(build, file, viewportName, viewport, gridSize) {
  const label = build + '-' + viewportName + '-' + gridSize + 'x' + gridSize;
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: viewport.width < 700 ? 2 : 1
  });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => pageErrors.push(String(error)));
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  await page.addInitScript(() => {
    window.__qaBootAt = performance.now();
    window.__qaCanvasOps = 0;
    window.__qaFirstCanvasDrawAt = null;
    window.__qaLongTasks = [];
    window.__qaLoopCallbackDurations = [];
    window.__qaCollectLoopMetrics = false;
    const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => nativeRequestAnimationFrame(timestamp => {
      if (callback?.name !== 'loop') {
        return callback.call(window, timestamp);
      }
      const startedAt = performance.now();
      try {
        return callback.call(window, timestamp);
      } finally {
        if (window.__qaCollectLoopMetrics) {
          window.__qaLoopCallbackDurations.push(performance.now() - startedAt);
        }
      }
    });
    try {
      if (typeof PerformanceObserver === 'function' &&
          PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            window.__qaLongTasks.push({ duration: entry.duration, startTime: entry.startTime });
          }
        }).observe({ type: 'longtask', buffered: true });
      }
    } catch (_) {}
    const proto = CanvasRenderingContext2D.prototype;
    for (const name of ['fillRect', 'drawImage', 'fillText', 'strokeRect', 'clearRect', 'putImageData', 'fill', 'stroke']) {
      const original = proto[name];
      if (typeof original !== 'function') continue;
      proto[name] = function (...args) {
        if (this.canvas?.id === 'gameCanvas') {
          window.__qaCanvasOps++;
          if (window.__qaFirstCanvasDrawAt === null) window.__qaFirstCanvasDrawAt = performance.now();
        }
        return original.apply(this, args);
      };
    }
  });

  try {
    const route = build === 'baseline' ? '/baseline.html' : '/optimized.html';
    await page.goto(withSeed(route, baseURL), { waitUntil: 'load' });
    await page.locator('#titleOverlay').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForFunction(() => (window.__qaCanvasOps || 0) >= 20, null, { timeout: 30000 });
    const startupMs = await page.evaluate(() =>
      Number((window.__qaFirstCanvasDrawAt - window.__qaBootAt).toFixed(1))
    );
    await page.screenshot({ path: path.join(SCREENSHOTS, label + '-title.png') });

    // Exercise the guide modal and its focus/close path before starting play.
    await page.locator('#btnTitleGuide').click();
    await page.waitForFunction(() => !document.querySelector('#guideModal').classList.contains('hidden'));
    await page.locator('#btnCloseGuide').click();
    await page.waitForFunction(() => document.querySelector('#guideModal').classList.contains('hidden'));

    if (gridSize === 8) {
      await page.locator('.size-btn[data-size="8"]').click();
    } else {
      await page.locator('.size-btn[data-size="6"]').click();
    }
    await page.locator('#btnStartGame').click();
    await page.waitForFunction(() => document.querySelector('#titleOverlay').classList.contains('hidden'));
    await page.locator('#btnEndTurn').waitFor({ state: 'visible', timeout: 10000 });

    const layout = await page.evaluate(() => {
      const rect = element => {
        if (!element) return null;
        const r = element.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      const canvas = document.querySelector('#gameCanvas');
      return {
        viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
        canvas: { width: canvas.width, height: canvas.height, rect: rect(canvas) },
        hud: rect(document.querySelector('#hudLayer')),
        dock: rect(document.querySelector('#bottomDock')),
        seasonCard: rect(document.querySelector('#cardSeason')),
        desktopRails: document.body.classList.contains('is-desktop-rails'),
        scrollWidth: document.documentElement.scrollWidth
      };
    });
    const expectedDpr = Math.min(2, layout.viewport.dpr || 1);
    assert(layout.canvas.width === Math.round(layout.viewport.width * expectedDpr), label + ': canvas backing width does not match viewport/DPR.');
    assert(layout.canvas.height === Math.round(layout.viewport.height * expectedDpr), label + ': canvas backing height does not match viewport/DPR.');
    assert(Math.abs(layout.canvas.rect.width - layout.viewport.width) < 1, label + ': canvas CSS width is not viewport width.');
    assert(Math.abs(layout.canvas.rect.height - layout.viewport.height) < 1, label + ': canvas CSS height is not viewport height.');
    assert(layout.dock && layout.dock.left >= -2 && layout.dock.right <= layout.viewport.width + 2, label + ': bottom dock extends outside the viewport.');
    assert(layout.dock.top >= -2 && layout.dock.bottom <= layout.viewport.height + 2, label + ': bottom dock is vertically clipped.');
    assert(layout.hud && layout.hud.left >= -2 && layout.hud.right <= layout.viewport.width + 2, label + ': HUD extends outside the viewport.');
    assert(await page.locator('#btnUndo').isDisabled(), label + ': Undo should start disabled on a fresh board.');
    await page.screenshot({ path: path.join(SCREENSHOTS, label + '-gameplay.png') });

    // Validate keyboard navigation, a real board action, and Undo.
    const canvas = page.locator('#gameCanvas');
    await canvas.focus();
    await page.waitForTimeout(120);
    let actionSucceeded = false;
    for (let row = 0; row < gridSize && !actionSucceeded; row++) {
      for (let col = 0; col < gridSize && !actionSucceeded; col++) {
        await page.keyboard.press('Enter');
        await page.waitForTimeout(18);
        actionSucceeded = await page.locator('#btnUndo').isEnabled();
        if (!actionSucceeded) await page.keyboard.press('ArrowRight');
      }
      if (!actionSucceeded) await page.keyboard.press('ArrowDown');
    }
    assert(actionSucceeded, label + ': could not complete a valid keyboard board action on the deterministic seed.');
    await page.locator('#btnUndo').click();
    await page.waitForFunction(() => document.querySelector('#btnUndo').disabled, null, { timeout: 5000 });

    // End-turn path and its simulation must complete and advance the turn.
    const turnBefore = (await page.locator('#turnLabel').textContent()).trim();
    const endTurnStarted = Date.now();
    await page.locator('#btnEndTurn').click();
    await page.waitForFunction(
      previous => document.querySelector('#turnLabel').textContent.trim() !== previous,
      turnBefore,
      { timeout: 15000 }
    );
    const endTurnMs = Date.now() - endTurnStarted;

    // Sample the live animation loop for two seconds.
    const frames = await page.evaluate(async () => {
      window.__qaLoopCallbackDurations = [];
      window.__qaCollectLoopMetrics = true;
      const times = [];
      for (let i = 0; i < 121; i++) {
        times.push(await new Promise(resolve => requestAnimationFrame(resolve)));
      }
      window.__qaCollectLoopMetrics = false;
      const intervals = [];
      for (let i = 1; i < times.length; i++) intervals.push(times[i] - times[i - 1]);
      const summarize = values => {
        if (!values.length) return { samples: 0, averageMs: null, medianMs: null, p95Ms: null };
        const sorted = [...values].sort((a, b) => a - b);
        const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
        const at = p => Number(sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))].toFixed(2));
        return {
          samples: values.length,
          averageMs: Number(avg.toFixed(2)),
          medianMs: at(0.5),
          p95Ms: at(0.95)
        };
      };
      const cadence = summarize(intervals);
      const loopWork = summarize(window.__qaLoopCallbackDurations);
      return {
        ...cadence,
        averageFps: cadence.averageMs ? Number((1000 / cadence.averageMs).toFixed(1)) : null,
        loopWork
      };
    });

    await page.screenshot({ path: path.join(SCREENSHOTS, label + '-after-turn.png') });

    // Resize while playing; the backing store must track the new viewport.
    const resizedViewport = viewport.width >= 900 ? { width: 1280, height: 800 } : { width: 360, height: 780 };
    await page.setViewportSize(resizedViewport);
    await page.waitForFunction(() => {
      const c = document.querySelector('#gameCanvas');
      const ratio = Math.min(2, devicePixelRatio || 1);
      return c.width === Math.round(innerWidth * ratio) &&
             c.height === Math.round(innerHeight * ratio);
    }, null, { timeout: 5000 });

    const runtime = await page.evaluate(() => ({
      longTasks: window.__qaLongTasks.length,
      longTaskTotalMs: Number(window.__qaLongTasks.reduce((sum, item) => sum + item.duration, 0).toFixed(1)),
      longTaskMaxMs: Number(Math.max(0, ...window.__qaLongTasks.map(item => item.duration)).toFixed(1)),
      heapUsedMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1)) : null,
      canvasOps: window.__qaCanvasOps
    }));
    assert(pageErrors.length === 0, label + ': uncaught page errors: ' + pageErrors.join(' | '));
    assert(consoleErrors.length === 0, label + ': console errors: ' + consoleErrors.join(' | '));

    const result = {
      build, viewport: viewportName, gridSize, seed: SEED, startupMs, endTurnMs,
      frameTiming: frames, runtime, initialLayout: layout,
      resizedViewport, pageErrors, consoleErrors
    };
    results.push(result);
    await context.close();
    console.log('PASS', JSON.stringify({ label, startupMs, endTurnMs, frameTiming: frames, runtime, layout: { desktopRails: layout.desktopRails, canvas: layout.canvas, dock: layout.dock } }));
    return result;
  } catch (error) {
    failures.push({ label, message: String(error), pageErrors, consoleErrors });
    try { await page.screenshot({ path: path.join(SCREENSHOTS, label + '-failure.png') }); } catch (_) {}
    await context.close();
    console.error('FAIL', label, String(error));
    return null;
  }
}

const viewports = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile', viewport: { width: 390, height: 844 } }
];

try {
  for (const item of viewports) {
    for (const gridSize of [6, 8]) {
      await runCase('baseline', BASELINE_FILE, item.name, item.viewport, gridSize);
      await runCase('optimized', CURRENT_FILE, item.name, item.viewport, gridSize);
    }
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  rmSync(QA_TEMP_DIR, { recursive: true, force: true });
}

const comparisons = [];
for (const item of viewports) {
  for (const gridSize of [6, 8]) {
    const b = results.find(r => r.build === 'baseline' && r.viewport === item.name && r.gridSize === gridSize);
    const o = results.find(r => r.build === 'optimized' && r.viewport === item.name && r.gridSize === gridSize);
    if (!b || !o) continue;
    comparisons.push({
      viewport: item.name, gridSize,
      startupChangePercent: Number((((b.startupMs - o.startupMs) / b.startupMs) * 100).toFixed(1)),
      averageFrameTimeChangePercent: Number((((b.frameTiming.averageMs - o.frameTiming.averageMs) / b.frameTiming.averageMs) * 100).toFixed(1)),
      p95FrameTimeChangePercent: Number((((b.frameTiming.p95Ms - o.frameTiming.p95Ms) / b.frameTiming.p95Ms) * 100).toFixed(1)),
      averageGameLoopWorkChangePercent: Number((((b.frameTiming.loopWork.averageMs - o.frameTiming.loopWork.averageMs) / b.frameTiming.loopWork.averageMs) * 100).toFixed(1)),
      p95GameLoopWorkChangePercent: Number((((b.frameTiming.loopWork.p95Ms - o.frameTiming.loopWork.p95Ms) / b.frameTiming.loopWork.p95Ms) * 100).toFixed(1)),
      endTurnChangePercent: Number((((b.endTurnMs - o.endTurnMs) / b.endTurnMs) * 100).toFixed(1)),
      baseline: { startupMs: b.startupMs, frameTiming: b.frameTiming, endTurnMs: b.endTurnMs, runtime: b.runtime },
      optimized: { startupMs: o.startupMs, frameTiming: o.frameTiming, endTurnMs: o.endTurnMs, runtime: o.runtime }
    });
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  currentBlob: currentSha,
  baselineBlob: baselineSha,
  currentCommit: CURRENT_COMMIT,
  baselineCommit: BASELINE_COMMIT,
  seed: SEED,
  results,
  comparisons,
  failures
};
writeFileSync(path.join(ARTIFACTS, 'browser-qa-report.json'), JSON.stringify(report, null, 2));
console.log('\nQA REPORT\n' + JSON.stringify({ currentBlob: currentSha, baselineBlob: baselineSha, comparisons, failures }, null, 2));
if (failures.length) process.exitCode = 1;
