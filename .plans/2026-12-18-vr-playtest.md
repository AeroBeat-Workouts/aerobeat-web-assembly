# December 18 VR and webcam playtest

Additional Coordinator assignment aerobeat-web-assembly-23riq (Derrick 4:20 PM ET), same owner. After the VR slice, reset webcam framing after Boxing for loading, Up Next and Results. Remove the stale Release cue and restore webcam selection of Resume after recalibration. Exercise with fake camera on Spark-D, hand to 467, verify Latest and document review here. Tracker keys boxing-panels, release, webcam-resume. No new UI.

## Start facing forward and recover from the Quest menu

In progress — aerobeat-web-assembly-zhi31, owner session-c99ab301-b2fd-439d-a9ca-7dc301f546f6. Goal cap: Maximum safe integer. Acceptance tracker: facing, recovery. No new UI or golden.

1. Reproduce the reported leftward start with a rotated IWER headset and interrupt active play with XR visibility loss. No headset operations: the registered tool lacks read-only screenshot retrieval.
2. Trace and fix the two paths, preserving intentional turns, calibration and pause controls. Add targeted regressions; c19 owns the countdown sign separately.
3. Exercise the built Guest journey and hand off to 467. Verify Latest with screenshots, timing and a fresh independent review. Check demo applicability.
4. Document affected behavior, proof and residual gaps here and in the Bead, then push and close.

References: Derrick’s December 18 playtest quoted in zhi31; verification standard November 30; release process December 1. Base menu-integration cb7c1d51.

## Diagnosis — December 18, 4:18 PM ET

Latest Guest on Spark-D, emulated headset: turn right 45° during initial countdown. The song starts facing 0° rather than −45°. The first tracked frame locks the rig before the countdown. The authored lane is 0°, ruling out a scripted turn here. Align the shared scoring and rendering basis at song start, not on later glances or resumes. Check the HUD as well.

Blur then return with hands down. “Up next / Getting your song ready” sticks at 0.33 seconds. With arms extended the song restarts instead: missing grips during blur invalidate calibration and require a new held pose, not an actual download. Worker 7cdf3d54-d36c-463d-a578-22682efd8747 diagnosed this path and added a hosted visibility pause and regression. Verify explicit Resume advances the same song without losing heading. This reproduces the symptoms; the physical screenshot and exact Quest sequence are unknown.
