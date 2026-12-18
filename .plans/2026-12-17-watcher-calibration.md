# Watch automatic calibration returns

Active — aerobeat-web-assembly-500ds, owner session-c99ab301-b2fd-439d-a9ca-7dc301f546f6. Bounded follow-up to 7ulia requested by bb75. Next: verify fresh measurements and automatic Home on Latest Game 57ece3e8 using Spark-D, not a deployment. Tracker: watcher-flat, watcher-webcam, watcher-vr. No new UI or design reference.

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
2. Correct the observer and regression checks.
3. Run affected journeys on Spark-D and get independent artifact review.
4. Document checks, push and hand off to 467 and bb75.
