# Webcam Boxing: bring the tuner's rotation behavior to Latest Game

Bead `aerobeat-web-assembly-7jafd`. Owner: `pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275`. On Dec 31 at 6:06 PM ET Derrick expanded the request to full tuner behavior. The Coordinator approved this plan at 6:08 PM ET. Do not install the settings alone.

Jan 1, 6:02 AM ET — Replacement ready for staging only. Lead wired the placement snapshot into recovery. With empty judge history, the regression returned Idle instead of straight before the fix. Now it holds straight, reaches exactly half-turn on partial return, and settles to Idle. Frozen, predicted and stale input time out. Frame, config, identity and 48/48 parity checks passed; unrelated live-state line 87 still fails. Verified 606 frames at 15 fps in the replay. Next: release stages and assigns Chip for real measured wrist and orientation checks. No install.

Jan 1, 6:01 AM ET — HOLD ec28c280d. No install. Next: Lead corrects recovery input and proves measured extension → partial → settled on a new staged build from release. QA worker `8d993ad3-4fda-449f-8464-3166599e9cb1` launched and finished the looping moving-camera fixture in `queued31/ease/motion01`; not yet tried in Game.

Problem: Gloves should follow the measured return, not just turn on a timer.

Observed symptom: Start Webcam Boxing as in run03. All 575 playing rows show wrists `[null,null]` while both gloves are visible.

Root cause: `resolveEquipmentPoses` passes measured anchors to placement but not to the rotation tracker. The tracker gives recovery the last pre-push judging sample, which is absent here, triggering lost-input behavior.

Evidence: The observer reads the same history as the tracker, ruling out observer-only failure. Total camera loss is unlikely given continuous visible gloves; fresh motion still needs checking.

Failed approaches: Unit tests supplied populated judge history. Changing orientations in playback only proved turns.

Verification test: With empty history, hold a measured extension beyond timeout, retract partway and settle. Compare against lost input and check actual staged poses.

Corrective action: Use the placement input and measurement time for recovery, excluding frozen observations. Preserve scoring, visibility and pause behavior.

Related files/components: index.js, gameplay-equipment-records.js, glove-rotation-states.js, recovery.js and frame validator.

Remaining uncertainty: Why the judge diagnostics were empty (would require collider tracing; not needed for animation). Check real anchor freshness during replay.

Jan 1, 5:47 AM ET — Staged Webcam Boxing playback only passed on Chip with an offline synthetic Pro profile. Build `ec28c280d` matched bundle `DTHELmFF`. Both gloves appeared in all 575 playing samples with 343 distinct orientations and 200 ms easeOut. Playback reached 9.52 seconds without page errors or a pause override. The first two attempts failed before play because the offline pick endpoint returned 404. Only the fixture changed. Evidence: Pico `.review/webcam27/queued31/ease/run03/proof/` (report, pose rows, video and screenshots). Slot 2 returned. Release owns flat, IWER and fresh review before any install.

Jan 1, 5:38 AM ET — Daily finished. Release confirmed Latest Game `424ab4a2e` and UI `8a7e4be`. Rebased all three patches without changes and sent `ec28c280d` to release for staging only. On this base, 48/48 parity tests and frame, config and identity checks passed. The existing first-contact aftermath assertion still fails at line 87. Next: release supplies the staged bundle and assigned Chip window for step 4. Keep Guest unchanged. Use offline synthetic Pro only for staged Boxing. After installation check Guest Flow; Derrick checks Boxing. README updated with the glove behavior.

1. Done: start on Latest `52814d32b`. Bake the exported glove angles and 500 ms lookahead with easeOut at 200 ms (`392b57428`). Config, identity and the updated frame checks passed on source.
2. Integrated on `52814d32b`: replace the five-pose selector with the webcam behavior from standalone tuner `CLu1vedw`. Integrate Idle, retraction, recovery, cuff-safe turns and directional pair timing. Keep the game equipment contract, Flow, scale, scoring, manual pause and controller handling. No tuning page or simulator in Game.
3. Source checks on `52814d32b`: 48/48 turn and recovery tests passed, including all 40 directed turns and their interruptions. Frame integration, pause, rewind, config and identity passed. The live-state test reaches the same unrelated aftermath assertion as before (line 86, now 87). Confirm exact Latest and repeat on any changed base.
4. Publisher stages after clearance. Verify flat, emulated VR (IWER) and silent synthetic Webcam Boxing in an assigned slot. Obtain a fresh independent review of the candidate and evidence. Only the publisher installs, and only if all pass by 10:45 PM ET; otherwise wait until tomorrow after the Daily-done note. Confirm the installed pin, result and rollback.
