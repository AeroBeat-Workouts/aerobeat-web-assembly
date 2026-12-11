# Adjacent authored XR assertion: canonical lanes, calibrated physical roots

## Exact observed failure

A6 reported `test/authored-xr-transport.test.js:376`. Independent source reproduction yields 16/17 pass, one failure at `assert.notDeepEqual(flow.trails, boxing.trails)`. Both modes now use equal canonical knee trails. Log: `.tmp/authored-xr-adjacent-calibration-test.tap`.

## Expected behavior and execution path

The actual Root Start must clear outgoing calibration, require the genuine tracked-controller T-pose hold, commit a native calibration ID and atomically bind both authored mode families before Countdown. Each mode retains its own physical calibration/root scale. Canonical knee trails themselves follow the approved Dec9 inner-cell placement: left `(1,2)->(1,0)`, right `(2,2)->(2,0)` in judge grid units.

The test executes actual Start/XR-frame/binding methods, then validates each event against `createXrKneeHandSequenceRuntimeConfig`. It correctly confirms distinct Flow/Boxing cell metres, but then additionally requires their grid-space trails to differ. That final inequality contradicts canonical placement.

## Root cause and alternatives

`src/knee-hand-sequence-runtime.js:25–30` explicitly records the approved canonical-cell replacement of reach-disk placement. Lines50–60 still require a genuine committed XR calibration and positive required-arm span. Lines82–85 build the same canonical per-hand cells for both modes. `xrModeCalibration` retains different physical mode scales and hit-plane placement. The failing assertion is stale reach-dependent placement expectation, not a new native freshness defect.

A physical scaling regression remains possible in general but is not established here: the existing test verifies unequal cell metres and later actual mode-specific rendering. A6's Audio changes cannot explain the pure canonical trail equality. No prior fix has been attempted for this assertion.

## Unknowns and reproduction

No physical headset/world-lock acceptance is inferred. Reproduce with `node --test test/authored-xr-transport.test.js`; current source fails only the old cross-mode trail inequality. Runtime methods, calibration IDs, hold timing and native admission assertions remain unchanged.

## Verification and minimal fix

Replace the stale inequality with exact expected canonical cells for every event's actual required hands in BOTH mode families. Retain cross-mode physical cell-scale inequality, native T-pose/ID/freshness gates, atomic binding and subsequent mode/render assertions. No production or index.js edits. Run authored XR, canonical knee runtime and XR equipment suites.

## Debugging record

Problem: Adjacent authored XR test expects obsolete reach-dependent lane placement.
Observed symptom: 16/17 pass; line376 rejects equal canonical grid trails.
Root cause: Test expectation predates the approved Dec9 canonical-cell contract.
Evidence: Actual runtime comments, required-arm/calibration guards and literal canonical trail builder; distinct physical xrModeCalibration scales remain.
Failed approaches: None.
Corrective action: Assert exact canonical per-hand coordinates instead of obsolete cross-mode inequality.
Verification test: Actual authored Root methods plus native knee/XR geometry suites; no weakened freshness/admission checks.
Related files/components: test/authored-xr-transport.test.js; src/knee-hand-sequence-runtime.js and src/xr-equipment-source.js read-only.
Remaining uncertainty: Physical/world-lock and real fresh-camera acceptance remain outside this test repair.
