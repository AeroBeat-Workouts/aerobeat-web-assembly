# Keep webcam Pause stationary

Candidate complete for aerobeat-web-assembly-ep1zs (#1913). Latest remains frozen. No device or deployment check.

## Assignment

Derrick at 7:54 PM ET: “In webcam, the pause button during gameplay still follows your head when it shouldn't.”

Owner session-c99ab301-b2fd-439d-a9ca-7dc301f546f6, acceptance row `webcam-anchor`. Coordinator bb75 assigned a private candidate on pause-flow-dec17. Checkpoint 74292d47. The eight earlier pause-flow checks remain specific to their archived build.

## Diagnosis and fix

Head movement translates the webcam game camera. The menu resets its positions on each update. The code that keeps controls steady listened for `postupdate` on the application, but PlayCanvas never sends that event there. Pause sits closer to the camera than the other panels, making the drift especially visible.

Earlier tests invoked callbacks directly or generated the missing event. The new test resets the layout and changes the camera twice using the real application event order. It failed before the fix. Assembly e74e02d2 now attaches and removes the listener at `prerender`, after layout and before drawing. XR and world feedback remain excluded. All 11 focused checks passed, including pointer and T-pose behavior.

## Guest check and handoff

On Spark-D under the shared lock, run `scripts/pause-flow-flat.mjs` in desktop mode with `CHECK_PAUSE_ANCHOR=1` and `AEROBEAT_E2E_CAMERA_Y4M` pointing to a decompressed recording. The clip helper ended without producing a file. The lead used recorded T-pose calibration followed by recorded swings with an added horizontal pan. The first attempt timed out checking a setup-only readiness signal. The successful run used a longer recording and checked actual gameplay tracking instead.

Assembly e74e02d2 and UI 42ec5fe4: six samples over 6.30 seconds showed nose movement of 1.009 and camera movement of 0.307 on X. Pause stayed at (288.23, 347.06) within 0.00005 CSS pixels on each axis. Clicking it opened the manual pause menu. No page errors. Evidence on Pico: `/media/derrick/gambit-sdxc/aerobeat-pause/evidence/anchor2/desktop/` contains journey.json, anchor-start.png, anchor-end.png and paused.png. These are discrete measurements, not continuous or installed proof.

Fresh reviewer 3b8451cc-3de3-45a6-b803-2240bad5b855 inspected the screenshots, samples, runner and fix. No changes requested. Integration Lead 467 confirmed the fix is in private Game 56fb083f. Coordinator owns the next release check. Separate follow-up aerobeat-web-assembly-ily8r (#1914) covers the already-paused menu, which may have a similar event issue; no defect there was demonstrated in this check.
