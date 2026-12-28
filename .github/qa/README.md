# Glasshouse browser QA

This test suite compares the canonical optimized game with its exact immediate pre-optimization version. It does not edit either game file or depend on the contents of your Windows working copy.

## Run locally on Windows

Requirements:

- Git for Windows.
- Node.js 22 or newer (includes npm).
- Internet access for the one-time Playwright/Chromium installation.
- Enough free disk space for the browser download and test artifacts.

From PowerShell, inside your existing Glasshouse Git checkout:

    git fetch origin
    git switch qa/glasshouse-browser-validation-2026-12-27
    git pull --ff-only
    .\.github\qa\run-browser-qa.ps1

The script reads both exact HTML files directly from their Git commit objects using git show. It does not use a possibly stale Glasshouse-Optimized.html in your working folder, and does not create or switch a secondary worktree. This also avoids Windows CRLF/LF working-copy differences: blob checks are performed against the original committed bytes.

The candidate game is pinned to commit 7aedb6177863f3289963ed643928911048a72833 (blob 666d7cbc85cab79df07db33eb173ce38bdf7e6f9). The baseline is pinned to commit 4f586a20d5edc887727a442cc4aca4e96c9c8ca0 (blob 79c192ee654ef96cab9c6b062a3c800e0ca2cd64), the previously validated optimized build immediately before this patch. The original pre-optimization baseline remains available in the earlier QA branch history. If either commit is not available locally, fetch the repository and rerun.

The script installs Playwright only under .github/qa/node_modules, downloads Chromium if necessary, and writes generated reports into qa-artifacts. It does not modify main, the canonical game file, or your original project files.

## Results

The runner creates:

- qa-artifacts/browser-qa-report.json — startup timings, requestAnimationFrame cadence, measured game-loop callback work, end-turn timings, long tasks, heap information where Chromium exposes it, errors, and baseline-vs-optimized comparisons.
- qa-artifacts/screenshots/ — title, gameplay, post-turn, and failure screenshots for each tested build/viewport/grid size.

The matrix covers desktop (1440×900) and mobile-sized (390×844, device scale factor 2) Chromium viewports, both 6×6 and 8×8 boards, a deterministic seed, startup, the field guide, keyboard placement, Undo, end-turn simulation, and a viewport resize. The mobile profile is an emulated viewport, not a test on a physical phone.

The performance figures are measurements from the computer/browser running the suite. They are not universal FPS guarantees. Run the suite more than once on the same machine before drawing conclusions from small timing differences.

## GitHub Actions

GitHub-hosted browser QA is paused while the account's hosted-runner allowance is exhausted. The local PowerShell runner does not consume GitHub Actions hosted-runner minutes. A hosted workflow can be restored when the allowance becomes available again.
