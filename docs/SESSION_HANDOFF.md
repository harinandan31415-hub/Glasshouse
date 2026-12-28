# Session Handoff — Glasshouse

Last updated: 2026-12-28

## Active goal
No development goal is currently assigned. See [`docs/ACTIVE_GOAL.md`](ACTIVE_GOAL.md). The documented QA mismatch is a suggested next task, not an automatically selected goal.

## Live repository checkpoint
- Repository: `harinandan31415-hub/Glasshouse`
- Current working branch for the latest QA/performance work: `perf/frame-loop-allocation-reduction`
- Latest branch head before context-only documentation: `c598b8c8c2a5b151518ba8f5d6ec6aaa006871ab`
- Latest commit subject: `Pin local QA to the corrected candidate build`.
- Current candidate game commit: `5dc7c723709118b4138d7e42ca6e58b3681f1d27`; exact blob: `c0d2ad0c37aad6abc67b23849aee16031821d4e2`.
- Baseline game commit: `4f586a20d5edc887727a442cc4aca4e96c9c8ca0`; exact blob: `79c192ee654ef96cab9c6b062a3c800e0ca2cd64`.
- The current candidate blob was verified directly on the performance branch. The canonical `main` branch still has the baseline build.
- No open PR was found. No workflow run was returned for the current performance branch.
- Context-only documentation commits follow the recorded code checkpoint.

## Objective
Maintain and improve a self-contained, turn-based, four-season rooftop conservatory puzzle game, including careful browser/performance validation.

## Current repository state
- `Glasshouse-Optimized.html` is the maintained playable build.
- `main` is the canonical published build as documented in README, at commit `4f586a20d5edc887727a442cc4aca4e96c9c8ca0`.
- The most recently updated development branch is `perf/frame-loop-allocation-reduction`; it contains the newer candidate build and updated QA helper files.
- Additional branches exist: `perf/render-cache-overhaul` and `qa/glasshouse-browser-validation-2026-12-27`.
- The old `glasshouse.html` duplicate has been retired. Do not restore it or use it for deployment.

## QA runner mismatch — resolve before running
There are two different browser-QA comparisons in GitHub:

1. On `perf/frame-loop-allocation-reduction`, `.github/qa/browser-qa.mjs` and `run-browser-qa.ps1` pin candidate `5dc7c723709118b4138d7e42ca6e58b3681f1d27` against baseline `4f586a20d5edc887727a442cc4aca4e96c9c8ca0`.
2. On `qa/glasshouse-browser-validation-2026-12-27`, the scripts pin `4f586a20d5edc887727a442cc4aca4e96c9c8ca0` against earlier baseline `e78391795b8ac599f37be99ad7c49a662927506c`.

The README on the performance branch currently instructs the user to switch to the QA branch, which selects the older comparison. The performance branch contains the corrected candidate comparison, but the README instruction has not been reconciled. Do not silently choose one; determine the intended candidate/baseline pair, update the instructions consistently, and only then run tests.

## Validation method
The local Windows runner uses Git object reads to extract exact committed HTML bytes, verifies blob SHA-1 values, and runs Playwright/Chromium. It avoids relying on the potentially stale working-copy HTML. Requirements listed in `.github/qa/README.md`: Git for Windows, Node.js 22+, one-time internet access to install Playwright/Chromium, and disk space. The runner writes generated reports/screenshots under `qa-artifacts`; it does not modify the canonical game files.

The test matrix includes desktop and mobile-sized viewports, 6×6 and 8×8 boards, deterministic seed, startup, field guide, keyboard placement, Undo, end-turn simulation, and viewport resize. Performance measurements are machine/browser-specific; repeat on the same machine before drawing conclusions from small differences.

GitHub-hosted browser QA is paused while the hosted-runner allowance is exhausted. No tests were run during this context-maintenance session.

## Branch guidance
Use `perf/frame-loop-allocation-reduction` for the current candidate/QA work unless the user directs otherwise. Do not move work to `main` just because it is the default branch. Before substantive edits, verify live branch HEAD and determine whether the task belongs on the performance branch, render-cache branch, or QA branch.

## Next action
Resolve the QA README/script branch mismatch and confirm the intended comparison pair. Then run the local PowerShell browser-QA suite on the correct branch and review `qa-artifacts/browser-qa-report.json` plus screenshots. Only after that should performance conclusions or follow-up changes be made.

## References
- [Repository](https://github.com/harinandan31415-hub/Glasshouse)
- [Canonical main build](https://github.com/harinandan31415-hub/Glasshouse/blob/main/Glasshouse-Optimized.html)
- [Performance branch](https://github.com/harinandan31415-hub/Glasshouse/tree/perf/frame-loop-allocation-reduction)
- [QA branch](https://github.com/harinandan31415-hub/Glasshouse/tree/qa/glasshouse-browser-validation-2026-12-27)
