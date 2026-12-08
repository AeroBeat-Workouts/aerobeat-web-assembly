# Returning Workout: separate configured content from an active run

## Source complete — actual returning test next
Parent assigned this diagnosis18:03ET after actual returning922 reproduced93/94 on build902. Owning Bead `aerobeat-web-assembly-umnro`, discovered from parentfz8cg. Complete pre-edit diagnosis: `.tmp/dec8-returning-calibration-lock-diagnosis.md`. Parent explicitly approved the native Root ownership extension18:12ET and opened the production edit window. Source correction applied18:13ET. Commit/push receipt belongs in the Bead and Parent handoff.

## Confirmed cause and correction
Returning cached selectGameplayAxes → performSelectVariant → configureGameplayFromContent leaves gameplay `calibrating` without an admitted run. Actual922 has restored/fresh/tracking XR calibration and all public start flags false. Root nevertheless marked modifiers locked, so app admitWorkout rejected the ready held CTA before startRun/closeCalibration. Actual release clears the native hold, ruling out the separate stationary-latch defect as this case's cause.

Only production change: remove `calibrating` from the unconditional locked-state array in src/index.js getWorkoutModifiersSnapshot. The existing sessionStartRequested/nonterminal clause still locks actual requested calibration. menuStarting, pendingSessionAction, countdown, playing and both paused states remain locked. App admission, paid rules, native readiness/calibration completion, suppliers and UI are untouched. No cancellation workaround, debug API or readiness fabrication.

## Completed validation
1. Workeraf992fef completed two test files only and stopped; results collected. Before fix:57 cases54PASS/3 intendedFAIL (actual held/released-click admission and public modifier API). Actual Root native XR request/frame/snapshot computes restored/fresh/tracking; no readiness flags are assigned.
2. Faithful guest and admin restored/cached hold and release-click cases now pass. Guest has no athlete and remains free. Guest/admin requested-calibration, menuStarting, pending, countdown, playing and paused negatives pass. Restored guest Boxing and knee-Off still require Premium. Actual cached source-selection chain and public speed setter are exercised. startRun/configureContent remain explicit service observation boundaries, not installed gameplay proof.
3. Final source-only job947: all141 affected Node tests PASS, including30 held cases and38 Root modifier cases; existing73 Preview/hands/calibration/Continue/auth/account cases remain green. Explicit check:jsdoc/imports/components/docs PASS; syntax and diff checks PASS. Evidence `.tmp/dec8-returning-calibration-lock-final.tap`.
4. Review/commit scope is exactly src/index.js, test/integration-preview-held-input.test.js, test/workout-modifiers.test.js and this plan. Foreign E2E/pins/P0 plan/README/console-guard/artifacts are excluded. No worker browser, cloud, console validator, build902 or Parent server operation in this slice.

## Remaining boundary
SOURCE READY for Parent full natural returning guest/admin build and approved Spark run. Parent's installed acceptance tracker remains authoritative; no duplicate rows or physical Quest pass claim. The previous local-browser incident is corrected in the separate CTA plan/Bead; that console output is excluded. No env1 or local browser is permitted. Standalone console gate remains unavailable under the hardware policy, not waived. No further source change is indicated until actual returning results.
