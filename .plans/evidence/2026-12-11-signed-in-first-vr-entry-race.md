# Signed-in first VR entry: live source regression green

Owner: runtime actor `f324154e-fe5a-4e3c-9d8a-7288d1184a52`. Bead `.27`. Parent owns atomic app/test/diagnosis integration and actual-build acceptance. App is9f-owned; index is a841 difficulty-only. This lane did not edit app/index/runtime or commit/stage the cohort.

## Exact observed failure
The human .27 invalid-state report is VERBAL ONLY. Neither supplied still shows an invalid-state error. Browser164420 shows “Stop the workout before body calibration”; VR164316 shows Results / Heavy Metal Friday / Completed / Songs2of4 /519,500, displayed game d4802bb1/UIbc862337, Dec11 16:17 ET, “2D VR emulator”. BOTH belong to separate P0-2 context. No invented human error wording or attribution.

A separate controlled SOURCE experiment reproduced a real current error: `XR host destroyed during entry`. Actual createXr.destroy() rejected pending entry; actual enterCalibrationVr catch displayed it. This is not claimed to be the human's verbal error.

## Expected behavior and demonstrated cause
A delayed signed-in theme application must not destroy a genuine pending XR entry's host. Actual applyAthlete was held at its existing account boundary port. Actual chooseCalibrationInput('vr') synchronously invoked actual createXr.enter; no calibration request occurred before native settlement. Releasing account work reached actual applyHomeTheme with a different valid saved paid-athlete theme. The old retheme callback returned false because XR was not active yet. Actual createThemeSwitcher then destroyed/replaced the pending host. Observed trace: request1 → destroy1 → actual error, zero calibration requests.

This proved the conditional current source race, not its attribution to the verbal historical report. The fixture uses existing EventHandler/NullGraphicsDevice native ports, not a browser or physical session.

## Historical comparison and alternatives
D4802 already included browser-local calibration-profile82f4 but retained account setAccount callers and post-XR auth/account waits. Those callers, resets and waits are removed by actual guest-tested190. Native entry itself stayed on the trusted stack; removed waits occurred AFTER entry, so this is not an activation fix. The conditional theme replacement persisted until this owning-app fix. Later3e746 terminal-workout cleanup belongs to separate P0-2.

Native request/session/reference-space failures or another app state could explain the verbal report. Same-theme or already-active XR does not take the reproduced replacement branch. Guest190's narrow entry/Continue success is guest-only; its303ms failed test stimulus is not activation-failure evidence.

## Fix applied by owning9f
The actual app now retains the native promise on the existing entry owner. Retheme awaits it only for that same pending host. After the await it checks current menu identity, destruction and active XR before the existing in-place path. Native request remains synchronous on the trusted input stack. No retry, debug API or new guard architecture.

Browser-local saved skip, current-mode Recalibrate/Back, refresh-only mode lock, cancellation, genuine committed geometry and measurement-only permission remain unchanged. The earlier `.tmp/p0-27-pending-entry-theme.patch` was the owner proposal; actual9f source additionally includes the post-await identity/disposal guard and is authoritative.

## Live regression and validation: checks ended
Owned `test/integration-calibration-app.test.js` now executes LIVE current app functions, actual theme registry/switcher and theme packages, actual createXr/startup guard, and existing native fixture ports. ALL candidate product-source replacement and bad-behavior characterization have been removed.

Two live cases pass:
1. Exactly one native start on the input-choice stack; same pending host retained; one XR update/render cannot settle entry; two matching update/render pairs settle it; same-host retheme; exactly one calibration request; no error.
2. A host owner retires after native settlement but before promise continuations. No stale in-place retheme or calibration acquisition occurs; replacement and old-owner teardown remain correct.

Command: `AEROBEAT_TEST_PROFILE=integration node --test --test-reporter=spec test/integration-calibration-app.test.js test/integration-onboarding-v2.test.js`.
Result: **66/66 PASS**, zero failures/cancellations/skips,1386ms. check:jsdoc, check:imports, check:components and check:docs PASS. App/test syntax and scoped diffcheck PASS. Browser-only check:console was not run under the no-browser boundary.

## Integration and remaining acceptance
Parent report f904056a hands off checks-ended/live-green source. Parent atomically commits9f's app with this lane's TWO files: test/integration-calibration-app.test.js and this diagnosis. No separate app/test commit by this lane. No active worker/job. No browser/build/config/archive/new actor/cloud/model action.

All results above are source fixtures. Actual signed-in coherent-build IWER movie, fresh review and latest E2E remain Parent's gate before .27 completion. Human attribution remains unknown; no further screenshot question or DONE claim.

## Debugging record
Problem: delayed signed-in theme could destroy pending XR host.
Observed symptom: actual source XR host destroyed during entry rejection.
Root cause: inactive-XR retheme selected host replacement during native startup.
Evidence: original source trace, exact candidate experiment, now two live-source regressions.
Failed approach: fixed microtask test timing, replaced by actual retheme-dispatch port.
Corrective action: owning9f retains/awaits existing entry promise and checks host identity after await.
Verification:66 source cases and static checks pass; actual affected flow pending.
Related files: app.js retheme/entry; themes.js switcher; xr.js lifecycle; integration-calibration-app.test.js.
Remaining uncertainty: actual signed-in build/world rendering and attribution to verbal human report.
