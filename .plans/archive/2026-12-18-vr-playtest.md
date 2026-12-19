# December 18 VR and webcam playtest

Additional Coordinator assignment aerobeat-web-assembly-23riq (Derrick 4:20 PM ET), same owner. After the VR slice, reset webcam framing after Boxing for loading, Up Next and Results. Remove the stale Release cue and restore webcam selection of Resume after recalibration. Exercise with fake camera on Spark-D, hand to 467, verify Latest and document review here. Tracker keys boxing-panels, release, webcam-resume. No new UI.

## Complete — December 18, 8:14 PM ET

All five checks passed on published Latest Game 0.1.4, assembly 7020e0c6+, UI e3fe639. Independent QA b147bb14-3686-4fb8-8fd2-a654eca1b7f1 (launch confirmed running) checked all three reports and 14 screenshots. No product changes requested. Demo has no hosted workout. No new controls or instructions needed.

- zhi31 (#1959): align once at song start. A 45° countdown turn centered the lane. System menu interruption held pause at 0.374422 s and manual Resume reached 0.947990 s in the same session. IWER Quest 2, not physical Quest 3.
- 23riq (#1954): keep webcam controls running while paused. T-pose, Recalibrate and one-hand Resume succeeded without Release. Same song 2890.884 → 3114.376 ms. Restore framing before paint: both 90 s synthetic Boxing songs finished and the loading footer and Results fit. The test map label says 0:52 rather than the silent track’s 1:30; fixture only, not live catalog or a product follow-up.
- Cookie evidence under /home/derrick/aerobeat-review/vr-playtest-dec18/: latest-cam-resume/desktop, latest-cam-box/desktop and latest-xr-combined. Source c386739d, 34d689f2, 16d6f2fa and runner 1b5bf359. No remaining work in this scope.

## History — December 18, 7:35 PM ET

Local Guest passed: T-pose paused, Recalibrate returned without Release, tracked wrist selected Resume, countdown finished and the same song advanced from 1866 to 2078 ms. Cookie evidence: cam-nine/desktop. Set RESUME_WRIST_Y4M for the optional desktop check in scripts/pause-flow-flat.mjs. Use a one-second 640×360 15 fps YUV420p hold matching the calibration loop; the test uses the 4:3 layout for Resume. The successful recording used Boxing sample 1-010 rotated clockwise 22°. Spark-C scratch removed. Next: collect the three Spark-D checks on combined Latest e2a04749 and review screenshots.

### Earlier checkpoint — 7:15 PM ET

Local Boxing review passed. Reviewer 87204755 confirmed both songs finished, the loading footer fits and settled Results shows both controls. The initial Results transition still shows the outgoing panel; use settled-1. This is not a catalog test. 467 will send the combined build ID.

Next: finish the tracked Resume check on the Coordinator’s shared Spark-C CPU lane. The 22° camera sample landed near the 4:3 target. The first attempt saved calibration but opened Weekly Goal; use the Home button if that happens. The next attempt timed out acquiring the lock before launching a browser. Retry under the same lock. After verification remove the private scratch and tell bb75 when the lane is free.

### Earlier checkpoint — 6:41 PM ET

The goal is active. The first queued scan left no results after restart. The recovered scan finished on the local build. Next: sample more Boxing holds, prove webcam Resume, then check combined Latest and request independent review. Tickets #1959 and #1954 remain open.

6:54 PM ET: 467 confirmed both patches queued. Independent QA 87204755-1e1f-42e1-aa24-2c67a11d863d verified running to compare the two local Boxing runs, including footer visibility. Another 90 unmodified frames missed. Camera roll variants are queued behind other Guest checks.

### Camera test diagnosis

Problem: “Timed out waiting for tracked webcam Resume” after T-pose pause and Recalibrate. Expected: same song advances. Recorded frames pass through Chromium, pose tracking, shoulder-relative wrist projection and the menu hold handler. The closest stable Home sample of 62 (1-011) landed at x325–339, y353, outside the paused Resume rectangle (x390–633, y328–361). Smaller viewports moved the target too. Other holds activated Next or Recalibrate, so missing tracking is less likely than a missed button. Home and Pause may still differ. Verify another recorded pose against the live rectangle and require tracked consumption and advancing time in pause-flow-flat.mjs. Do not change product hit areas.

### Earlier checkpoint — 5:43 PM ET

Both fixes are with 467. Latest UI Demo exposes menu components but not hosted gameplay or calibration, so these checks apply to Latest Game only. The original session error is cleared. No product blocker is recorded.

Next after 6:00 PM ET: use the prepared Guest camera scan on Spark-D to find a recorded hold inside Resume. Previous holds missed the button. Run the real paused journey, require tracked selection and advancing playback in the same song and run. Then test the combined publication, collect fresh review and close both tickets. Do not count fixture results as live catalog checks.

### Earlier checkpoint — 5:35 PM ET

VR passed Latest Guest 0d0a1983, integration-B-iRL7aV.js. Reviewer 98addc30-3985-4754-8a42-1866628ae7b5 verified centered start, same session paused at 0.455983 seconds, manual Resume to 1.061694 seconds. Emulated, not physical Quest. Cookie: latest-xr-dec18 under the review folder below.

Boxing passed locally on integration-D8jye5gK.js. PlayCanvas did not emit the app event used for framing. Use prerender instead and drive the regression with real AppBase.render (10/10 with matching UI). Both 90-second songs completed. Up Next and Results now fit, including footer controls (cam-box-five/desktop). Next: prove tracked Resume after recalibration, review and verify the published build. Spark-D reserved for Home soak until 6:00 PM ET.

### Earlier checkpoint — 5:26 PM ET

467 published the VR changes at 5:22 PM ET. Latest Guest verification started on Spark-D. The combined local build passed both VR checks again. The signed-out webcam fixture ran two full Boxing songs through normal completion. Results fits, but Up Next still extends below the screen (cam-box-four/desktop/settled-0.png). Reopened framing with e7bd58fb. Correct this and rerun before integration. Tracked Resume remains under test.

### Earlier checkpoint — 5:06 PM ET

1. Done locally: VR fixes, emulated playback, independent review and integration handoff.
2. Done in source: webcam fixes and camera projection regressions pushed in 34d689f2. Spark-D Guest build integration-JiP5QmF1.js shows no Release and real wrist controls returned. The first hold selected Next Song, not Resume.
3. Active: verify the same song advances after a tracked Resume. Then use a signed-out two-song Boxing fixture for loading, Up Next and Results. Review screenshots and hand off to 467. No signed account or entitlement changes.
4. Pending both: after publication, verify Latest, check Demo applicability, obtain fresh independent review and record results before closure. No installed passes yet.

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

## Local results and webcam diagnosis

VR c386739d, disposable proof checkout using UI 2f7e3a59 per 467 (no pin change in delivery). 55 focused tests passed. Spark-D integration-PwDZef3m.js Guest lane centered at −45°. Pause held 0.339592 seconds through blur and return; Resume advanced to 0.905578 seconds in the same session without moving the lane. Cookie /home/derrick/aerobeat-review/vr-playtest-dec18/relaxed and built contain screenshots and pause-flow.json. Reviewer 656b363d-7663-4686-b09c-401331ff91b4 failed before reporting; fresh 4020cf1d-c844-4ba1-b915-f174b007eccf checked pixels and timing, no actionable finding. Samples cannot exclude a brief flash. Sent to 467; publication held.

Webcam: fake camera on the same build reproduced Release over the returned pause menu. The normal mouse test passed despite this. Worker f4e91066-eac6-4ef8-95c8-6130662f11b7 found that cleanup also stopped the webcam borrowed from Pause. Preserve that input and suppress the legacy cooldown cue in hosted play. Worker e7bd58fb-1c54-40ed-91d0-42713ba6c28b found that the Boxing camera could still own the shared view after play. Restore the design camera for flat Between and Results after gameplay updates. The five focused test files with matching UI have 157 passes before and 159 after, with the same nine failures in pre-existing Home and rejected modifier cases. Next: verify real tracked selection and panel framing.
