# Moto webcam gameplay fixes

Dec 29. Owner: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Derrick reported three failures on Latest CsbG4KRA. Start from assembly 31b8e2e68 and UI ebf2c91. Coordinate portrait work with 35d5. Use real gameplay, not a mockup. Next: remove the hosted webcam takeover, trace the calibration feed and exercise all three changes in gameplay. The sign now handles start, resume and recovery in source. Of 15 countdown-related checks, 14 passed and the existing workout totals test still fails on missing savedWeightKg.

1. aerobeat-web-assembly-stofm: remove the obsolete tracking-lost screen and UI hiding when starting without an athlete. Keep the requested initial Webcam T-pose, touch and mouse behavior.
2. aerobeat-web-assembly-eq54l: identify the intermittent side countdown trigger and use only the existing gameplay sign for 3-2-1. Preserve timing.
3. aerobeat-web-assembly-zqttw: connect the live camera to in-game Calibrate. Match the flat pause menu size, including portrait wide field of view. Leave VR unchanged.
4. Update affected documentation and regression checks. After the private avatar clips, exercise each fix on Chip at 412×810 and desktop in a local Latest-game build with silent fixtures. Capture screenshots and functional results for tracker keys moto-loss, moto-sign and moto-feed. Get fresh review, then bb75 GO before 81cf installs. Verify installed behavior separately. No new permissions or release changes.

Dec 29 source diagnosis: worker b1572c9d-e703-48c2-928c-f91cafc2190b verified running and completed. #2578 (stofm): index.js forces retained video, hides the environment and emits Tracking lost. The host replaces Playing with Between. Preserve safety pause and measured calibration; change presentation only. #2575 (eq54l): manual resume feeds a pause plate while tracking recovery is rejected by playCountdown. Flat lane signs only receive initial starts. Reproduce each reason; the specific Moto trigger is not established. #2579 (zqttw): trace feed and pause geometry next. Prioritize #2515 and private clips before these builds.

Dec 29 test-only follow-up zlx1 for mp25v, separate from product edits:
- Problem / observed symptom: 157 of 167 round5-host tests fail; first Guest case throws `compareDraws is not defined` at bindRound5, fixture line 499.
- Root cause / evidence: the VM extracts bindRound5 without module imports or the earlier comparison setting. Normal mode needs both compareDraws and webcamDrawBudget. The real app supplies both; the fixture supplies neither. No evidence of a production failure.
- Failed approaches: older snapshots lacked guardSongRating and paintTextField. Gameplay efc1f95 and UI ebf2c91 resolve import failures but not the VM error.
- Verification test: node --test test/integration-round5-host.test.js with those pins. Confirm binding real default pacing reaches existing assertions and teardown, not a comparison bypass. Run budget tests too.
- Corrective action / related files: supply the real budget import and default false comparison in the host test context only. Remaining uncertainty: fake app event handling may conflate frame and update subscribers.

UI zlx1: 3912e51e6 pushed separately. QA fd8d7596-d3c2-4e18-8039-8e5223125782 verified running, then GO after comparing the real VM and logs. Host 10→156/167; all 11 failures match 31b8e2e68 by name and error category. Budget 3/3. No event stub changes necessary. Sent to 81cf for mp25v. No screenshot applicable to this test-only change.

Dec 29: zlx1 closed. 81cf integrated 0493bca5f; combined e17369797 passed 196/196 on Chip. Slot 2 returned by 35d5, swap confirmed through 1 PM ET. Use UI ab50c9b and game f489e27 for overlap checks.

Problem: #2579 blank webcam in Pause → Calibrate. Expected the same live feed as preshell. Root cause: paused owner starts CV but never observes decoded frames. getBodyTrackingSnapshot explicitly excludes it and pausedCalibrationView never passes frame to onboarding. The shared screen already maps framing to calibration and reads tracking.feed, so layout alone cannot restore video. No previous repair. Verify live version changes with only current paused lease, stop on exit, never borrow XR. Reuse observeBodyFeed and existing owner validation; check portrait and desktop size independently against Pause. Wide field-of-view cause still unverified.

References: Dec 29 Moto reports via bb75, 35d5 portrait guidance, Dec 28 calibration flow plan and assembly verification standard. Keep 35d5’s pause, playing, portrait camera and webcam HUD edits separate.
