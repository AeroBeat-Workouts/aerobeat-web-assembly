# Watch automatic calibration returns

Complete — aerobeat-web-assembly-500ds (#1915), owner session-c99ab301-b2fd-439d-a9ca-7dc301f546f6. Bounded follow-up to 7ulia requested by bb75. Test drift confirmed on Latest Game 57ece3e8 using Spark-D. Runner patch b6d91b0b handed to 467 for integration. No product change or deployment. Tracker: watcher-flat, watcher-webcam, watcher-vr. No new UI or design reference.

## Diagnosis and references
Problem: three watcher cases failed twice in 20261217-202320-game.
Observed symptom: “native webcam T-pose is genuinely measured and current” and “native pre-Home controller T-pose is measured and current” timed out. Expected: first run and header recalibration return automatically, per archive/2026-12-17-pause-flow.md.
Root cause: stale test. app.js pollCalibrationSetup saves then finishCalibrationSetup routes Home, cancelling the XR request. src/index.js only exposes a live ID during tracking. The webcam observer requires a second Continue which no longer exists. The header branch also explicitly presses Continue.
Evidence: flat trace consumed camera-continue#24 with null final checkpoint; screenshot shows Guest Home. VR trace went pending → measured with ID while held → measured without ID after release. Product failure is less likely than stale timing. Restored profiles cannot establish fresh measurement.
Failed approaches: watcher retries reproduced the same failure; waiting longer cannot recreate a retired request.
Verification test: run Guest Next with recorded camera input and both native grips in IWER. Require fresh tracking with ID, native action, automatic Home and real content. Require a different ID on header repeat. Home alone is insufficient.
Corrective action: sample on the actual action rather than after request retirement. Update related driver fixtures, preserve all unrelated checks and document results here. No product edit unless verification contradicts this diagnosis.
Related files/components: scripts/e2e-integration.mjs and related checkpoint and setup tests. Identical relevant files on pause-flow-dec17 and 57ece3e8.
Remaining uncertainty: rerun for timing and downstream failures. Not physical Quest or release approval.

## Tasks
1. Trace watcher logs and source (done). VR research 1a2b5134-a826-45f3-8703-9204a1d4cf3f verified running, read-only measurement lifetime check.
2. Done: exact native Next receipt (667c99f0-b1f8-4828-aa52-919e3bf7d05c), webcam and held XR samples. 341/341 passed across round5-checkpoint-witness, integration-round5-account-capture-driver and integration-workout-account-fixture. Separate VR smoke suite failed the same eight cases before and after (kvobu).
3. Done: Spark-D run 1420248 against installed Latest Game 57ece3e8+, using watcher Chrome, held-tpose.y4m, IWER and exact journey arguments in an isolated checkout. All three calibration checks passed. Webcam startup 37/37. Flat header measurement ID changed 1 to 2. Flat 121/122 and VR 130/131 stopped later on free difficulty cycles to 1 (sz2x0, 76akm). Not physical headset or signed-in coverage.
4. Independent review 2eb0c710-0904-4fd5-86c7-acf7fa56ba34 confirmed actual logs, native traces and Home captures in /media/derrick/gambit-sdxc/aerobeat-pause/evidence/watch/. Two frames show the transition, not visual goldens (ciknp); navigation and content verify the functional return. VR summary reports the held sample, not a second measurement. Pushed; 467 owns integration and difficulty follow-up.
