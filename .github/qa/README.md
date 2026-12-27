# Glasshouse browser QA

This test suite compares the canonical optimized game with its exact immediate pre-optimization version. It does not edit either game file.

## Run locally on Windows

Requirements:

- Git for Windows.
- Node.js 22 or newer (includes npm).
- Internet access for the one-time Playwright/Chromium installation.
- Enough free disk space for the browser download and test artifacts.

From PowerShell, inside a clone of this repository:

    git fetch origin
    git switch qa/glasshouse-browser-validation-2026-12-27
    .\.github\qa\run-browser-qa.ps1

The script creates a temporary detached Git worktree at the exact baseline commit, installs the isolated Playwright dependency under .github/qa, installs Chromium, and runs the test matrix. It removes the temporary worktree afterward. It does not modify main, the canonical game file, or repository dependencies.

The test harness verifies the game blob IDs before launching a browser. If either build differs from the expected commit, it stops rather than silently comparing the wrong files.

## Results

The runner creates:

- qa-artifacts/browser-qa-report.json — startup timings, requestAnimationFrame cadence, measured game-loop callback work, end-turn timings, long tasks, heap information where Chromium exposes it, errors, and baseline-vs-optimized comparisons.
- qa-artifacts/screenshots/ — title, gameplay, post-turn, and failure screenshots for each tested build/viewport/grid size.

The matrix covers desktop (1440×900) and mobile-sized (390×844, device scale factor 2) Chromium viewports, both 6×6 and 8×8 boards, a deterministic seed, startup, the field guide, keyboard placement, Undo, end-turn simulation, and a viewport resize. The mobile profile is an emulated viewport, not a test on a physical phone.

The performance figures are measurements from the computer/browser running the suite. They are not universal FPS guarantees. Run the suite more than once on the same machine before drawing conclusions from small timing differences.

## GitHub Actions

Hosted QA is restricted to deliberate pushes to this QA branch, so ordinary main-branch development does not trigger the workflow. When hosted-runner allowance is available again, make an empty commit on this branch and push it to trigger the comparison.

Running the PowerShell script locally does not consume GitHub Actions hosted-runner minutes.
