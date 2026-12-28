# Hand selector disappears during an ordinary wait

## Exact observed failure
Fresh reviewer772557d5 found a source path that replaces the calibration hand selector after20seconds without pose progress. Actual built reproduction bash-586 confirms `hand selector remains available after stalled-pose hint`: actual null, expected Two-handed. Artifact radio-local-20261228-010729 contains the wait screenshot. The failure happens before any hand choice or measurement.

## Expected behavior
An athlete who cannot form a two-arm T-pose must still be able to choose one-handed calibration after waiting. Preserve the existing stalled hint and Back action. Do not enable Continue without a measurement.

## Execution path and root cause
onboarding-v2.js updateWait marks stalled after20seconds. buildChrome's stalled branch returns a Back-only common footer before reaching the automatic-ceremony selector branch. The old selector test never advanced time; the timeout test checked only Back/Continue. Happy-path journeys finish each initial choice before this timeout and therefore passed. This is a real UI omission, not tracking failure.

## Alternatives and unknowns
Tracking progress can avoid the branch, but the no-progress case is normal for an athlete missing one arm. UI click failure is contradicted by the selector part being absent entirely. No uncertainty remains about the omission; final shared-footer layout still needs built screenshot validation.

## Minimal reproduction and verification
Open fresh webcam calibration, leave arms down for22seconds. The selector disappears while Back remains. Regression checks must preserve both actions without overlap on desktop/portrait/landscape, then cycle hands and complete selected-only capture in the actual built flow.

## Recommended smallest correction
Keep the existing stalled Back action and pass hand selection into the same shared shell. Let the shared shell place the selector in the vacant right action slot when Back is present and Next is absent; retain the existing centered selector when Back is hidden. Do not add a second footer or new setting. Include focused layout/action regression and rerun affected actual flows.

## Debugging record
Problem: normal wait removes one-arm calibration choice.
Observed symptom: built wait state has no selector after22seconds.
Root cause: stalled Back-only branch returns before selector creation.
Evidence: reviewer source trace and actual bash-586 failure.
Failed approaches: happy-path checks missed timeout; no attempted fix yet.
Corrective action: shared footer retains Back and hand choice in separate action slots.
Verification test: timed source layout checks and actual delayed native choice/capture screenshots.
Related files/components: integration/onboarding-v2.js; UI menu-kit/onboarding-shell.js; integration-onboarding-v2.test.js; e2e-radio-local.mjs.
Remaining uncertainty: independent final review and screenshot approval remain.

## Resolution
UI58ac03d and Assemblyebf5de127 implement the same-footer correction. All212 focused tests pass, including timed nonoverlap checks on desktop, portrait and landscape. Exact updated build produced integration-DKvCEa7N.js SHA256 ca021aa7dd978386482d3b76b96c3bb2432d83220212a4fa89aa62872f4813b1. Native delayed LEFT/RIGHT webcam journeys each9/9PASS and genuine IWER LEFT/RIGHT each8/8PASS (bash-599). Final directories are radio-local-20261228-011311,011423,011536,011618. The delayed original waiting-choice screenshot visibly retains Back and Two-handed without overlap; subsequent native selection/capture/Home passes. No calibration installation yet.
