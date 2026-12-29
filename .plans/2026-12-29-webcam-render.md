# Keep flat webcam tracking responsive under render load

Owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275 · aerobeat-web-assembly-dqwve.2 (#2515) · Latest 31b8e2e68. Coordinator authorized targeted fix Dec 29. Tracker: dqwve-render-budget, dqwve-phone-age.

On Moto, select Webcam and hold still on Home for the current-dispatch comparison at 480 px. Normal / Reduced / Normal returned 5.9 / 12.9 / 6.4 poses per second and 164 / 75.2 / 152.8 ms per inference. Detection stayed at 100%. Draws per second were 43.7 / 9 / 44.9. We want faster tracking without slowing game updates or forcing fast devices into the reduced test mode.

The flat menu and hosted game share the PlayCanvas app. Drawing every update competes with the CPU worker. Changing dispatch did not fix it. Poor detection does not explain the reversal. Thermal and GPU costs are not isolated; the right draw budget still needs a phone check. Use sustained worker time to pace only slow webcam rendering. Restore ordinary draws on recovery, camera stop or XR. Leave the controlled comparison alone. Keep the model, smoothing, input, timing and default hidden diagnostics unchanged.

Check pacing, recovery and exclusions in source. Exercise real Home and gameplay on Chip with held input, including a slow path and normal control. Inspect captures and timings, then fresh review, Coordinator GO, 81cf install, Latest check and new Moto measurement. Record results here. No deployment from this branch.
