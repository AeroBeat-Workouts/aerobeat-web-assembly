# Calibration stereo expectation mismatch

## Observed failure
Exact built Assembly4c12fef55/UIc697 completed LEFT native VR capture with only LEFT connected, but the runner failed `selected .8m half-span becomes 1.6m`. Measured armSpanM was 1.6110218583585143 and cellMetres .4027554645896286. Both webcam journeys passed nine checks each. RIGHT VR has not run.

## Expected behavior and execution path
The native chooser and ray-trigger footer cycle select LEFT, reload remembers it, the fixture connects only LEFT and holds squeeze, and production capture measures twice the horizontal distance between the native grip pose and viewer pose. Four cells span that full width. The test incorrectly treats the emulated controller device origin (-.8,1.4,0) as the native grip-space pose.

## Most likely root cause and alternatives
The test's hardcoded1.6m expectation ignores the emulated controller's grip-space offset. Production index.js1995–2011 reads PlayCanvas local camera and grip positions, and xr-equipment-source.js327–334 uses twice their horizontal distance. The measured shoulder height1.3841421604 instead of fixture device height1.4 independently indicates the grip differs from the device origin. Body facing .06167rad also indicates a nonzero depth offset. A product grid collapse is contradicted by the1.611m full span and .40276m cells. Exact actual grip coordinates remain unknown until recorded.

## Earlier fixes and minimal reproduction
No fix has been attempted for this failure. The earlier fixture z=0 eliminated a larger depth offset but did not remove the controller's native grip-space transform. Run existing --only calibration --hand left stereo on the exact build to reproduce.

## Proposed verification and smallest fix
Record the native PlayCanvas viewer and selected grip positions before squeeze, without changing state. Independently compute twice their horizontal distance in the runner, and compare native measured span and four-cell width within the existing1mm tolerance. Retain the fixture device position and opposite-controller absence checks. This distinguishes a stale test origin assumption from an actual production span error. Do not relax tolerance or alter product calibration.

## Debugging record
Problem: stereo calibration runner rejects successful native capture.
Observed symptom:1.611021858m differs from hardcoded1.6m.
Root cause: leading hypothesis is controller origin versus native grip-space offset.
Evidence: production uses grip poses; native shoulder height and facing differ from device origin.
Failed approaches: earlier z=0 fixture only removed one offset.
Corrective action: record actual native poses and derive independent geometric expectation.
Verification test: unchanged native capture plus strict measured-span and cell-width comparisons to raw poses, both hands.
Related files/components: scripts/e2e-radio-local.mjs; src/index.js; src/xr-equipment-source.js.
Remaining uncertainty: none about this test-origin mismatch; independent final artifact review remains.

## Resolution
Both native stereo runs passed after recording actual viewer/grip positions and independently comparing twice their horizontal distance with the same1mm tolerance. No product calibration change was needed. Final buildebf5de127/UI58ac03d repeats those checks for LEFT and RIGHT in radio-local-20261228-011536 and011618. Both each8/8PASS, including opposite-controller absence, native capture and Home.
