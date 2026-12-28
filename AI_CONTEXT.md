# AI Context — Glasshouse

Last verified: 2026-12-28 (GitHub)

## Project purpose
Glasshouse is a self-contained, turn-based four-season rooftop conservatory puzzle. Players rebuild a Victorian greenhouse by redirecting sunlight with brass mirrors, routing water through moss and copper pipes, and protecting blooms from seasonal wind.

## Repository and branch checkpoint
- Repository: [harinandan31415-hub/Glasshouse](https://github.com/harinandan31415-hub/Glasshouse)
- Current working branch: `perf/frame-loop-allocation-reduction`.
- This branch was the most recently updated development branch when verified: `c598b8c8c2a5b151518ba8f5d6ec6aaa006871ab` — `Pin local QA to the corrected candidate build` (2026-12-28).
- Current game file on this branch is the candidate blob `c0d2ad0c37aad6abc67b23849aee16031821d4e2`, corresponding to commit `5dc7c723709118b4138d7e42ca6e58b3681f1d27`.
- Canonical `main` build checkpoint: `4f586a20d5edc887727a442cc4aca4e96c9c8ca0`; `main`'s `Glasshouse-Optimized.html` is the baseline blob `79c192ee654ef96cab9c6b062a3c800e0ca2cd64`.
- Do not treat `main` as the active development branch for the current QA/performance work. No permanent branch prohibition has been established; verify the user's requested task and live branch state before source changes.
- Other existing branches: `perf/render-cache-overhaul` and `qa/glasshouse-browser-validation-2026-12-27`.
- No open PR was found during the 2026-12-28 check.

## Read order
1. `docs/ACTIVE_GOAL.md` — current objective, definition of done, constraints, progress, blockers, and next action.
2. `docs/SESSION_HANDOFF.md` — current verified state, QA discrepancy, next action.
2. `README.md` — canonical build and repository contents.
3. `.github/qa/README.md` on the intended QA branch — browser test instructions and pinned commit pair.
4. `.github/qa/browser-qa.mjs` and `.github/qa/run-browser-qa.ps1` — exact test implementation.
5. Relevant game code in `Glasshouse-Optimized.html` and the corresponding Git commit history.

## Canonical files and boundaries
- `Glasshouse-Optimized.html` is the maintained single-file playable build. It contains game, CSS, artwork, procedural assets, and runtime logic.
- `Cover image.png` and `screenshots/` are presentation assets.
- The old `glasshouse.html` duplicate was retired; do not resurrect it or use it for upload.
- Keep the project self-contained unless the user explicitly changes that architecture.

## QA facts and known inconsistency
- The performance branch's QA runner pins candidate commit `5dc7c723709118b4138d7e42ca6e58b3681f1d27` and baseline commit `4f586a20d5edc887727a442cc4aca4e96c9c8ca0`. It verifies exact Git blob IDs and tests desktop/mobile-sized viewports, board sizes, deterministic seeded behavior, startup, guide, keyboard placement, undo, end-turn simulation, and resize.
- The QA branch `qa/glasshouse-browser-validation-2026-12-27` has a different runner pair: candidate `4f586a20d5edc887727a442cc4aca4e96c9c8ca0` and baseline `e78391795b8ac599f37be99ad7c49a662927506c`.
- The README on the performance branch currently tells the user to switch to the QA branch, even though the performance branch contains the newer candidate comparison. This is a real documentation/runner mismatch. Do not blindly follow the switch instruction or silently rewrite the runner; first resolve which comparison the user intends to validate.
- Hosted browser QA is paused because the hosted-runner allowance was exhausted. Local QA is intended to run on Windows with Git for Windows, Node.js 22+, internet for the one-time Playwright/Chromium installation, and sufficient disk space.
- No workflow run was returned for the current performance branch during this check. No test was run by ChatGPT in the context-maintenance session.

## Next action
Verify the live working branch and inspect the user’s intended QA comparison. Reconcile the README's branch-switch instructions with the exact candidate/baseline commits in the runner before asking the user to run it. Then use the local PowerShell QA runner and review its JSON report and screenshots; do not make performance claims from one noisy run.

## Goal workflow
- The active objective is stored in `docs/ACTIVE_GOAL.md`; one active goal per project unless the user explicitly requests otherwise.
- “Let's continue with Glasshouse” resumes this repository and loads its active goal. Once the project is established in a conversation, “Let's continue our work” continues the same goal; adding “fast” prioritizes the next valuable action and keeps explanations concise without skipping safeguards or validation.
- Support natural-language operations: set a new goal, report status, pause, resume, change, and complete only after verifying the definition of done.
- Update the active goal and session handoff during substantial work. Archive materially replaced goals under `docs/goals/archive/` when useful.

## Resume
Fetch the latest GitHub state, verify the intended working branch, read this file, `docs/ACTIVE_GOAL.md`, and `docs/SESSION_HANDOFF.md`, then inspect only the game or QA files relevant to the requested work.
