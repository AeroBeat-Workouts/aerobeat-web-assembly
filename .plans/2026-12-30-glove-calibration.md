# Glove rotation: return to play after calibration

P1 aerobeat-web-assembly-t0zke, discovered from ffqhu. Owner: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Local tab return passed. Tracker: tuner-return. Existing tuner-webcam and tuner-mouse installed results remain historical.

**Dec 31, 2:16 PM ET — iqzt8 #2640 passed on hosted CLu1vedw.** Two pending calibration frames 750 ms apart showed the synthetic athlete moving below the alignment targets. Wrist markers followed the arms. Both frames had a live feed and no measured profile. Measured Webcam playback then resumed at 425 ms. Fresh QA 81dd2d7c-866d-4e89-87e8-393e3e529bdf (verified running, now finished) reviewed framing and return to play in both scripts, the log and four screenshots. No change required. Pico evidence: `.review/webcam27/queued31/feed-next/observed/`. Silent fixture, not physical wrist recovery. Next: bwvhj when cleared.

**Dec 31, 8:56 AM ET — nizxq #2642 passed on hosted CLu1vedw.** Both simulated camera refusals showed “Camera is blocked” with Back and Retry. Back restored Mouse and the timeline at 935 ms. After removing the simulated refusal, Retry started fresh setup without a measured profile and reached measured Webcam playback at 427 ms. Fresh QA d6138de8-388b-4731-9626-e7ddef79b1ab (verified running, now finished) checked both runner scripts, log and six images. No blocker. The message does not explain browser permissions; optional copy suggestion only, no UI change approved. Evidence: Pico `.review/webcam27/queued31/nizxq/` with `result.log` and `proof31/`. Silent audio and synthetic camera only, not a real permission change. Next: framing and moving wrist checks.

**Dec 31, 7:19 AM ET — kndq2 #2641 and ed8m8 #2639 passed on hosted CLu1vedw.** Two fresh synthetic Webcam setups went from pending without a profile to measured playback at 427 ms, with Mouse playing between. In 88 uninterrupted song samples, both hands went from Idle to Guard (12 samples, 13.357–13.829 s) and back to Idle at 13.872 s. The later screenshot already shows the next right Uppercut. Fresh reviewer aec20005-a132-4f58-af66-e58d17df1158 verified the samples and nine images. Evidence: Pico `.review/webcam27/repeat31-data/result.log` and `proof31/`; use `guard-repeat31.mjs` as the hosted flow. Tracker: tuner-hosted30, tuner-guard. Next: separate framing (iqzt8), refusal and retry (nizxq), moving wrist (bwvhj), optional cleanup (suc7v). No physical wrist claim.

**Dec 31, 6:43 AM ET — kndq2 #2641 hosted tab return passed.** Intel Chrome confirmed 142b8d7e3’s CLu1vedw entry with silent test audio. Setup was visible and synthetic Webcam went from pending to measured play. Both real tab switches held the clock (Mouse 475 ms, Webcam 469 ms), retained controls and resumed without refresh. Both advanced past the 13.1 s seek. Static Guard, both Hook previews and the right combo passed. Fresh QA 74850847-021f-4942-a52f-b7423e62bf8a (verified running, now finished) independently checked both return and seek images, actions and logs. No transport defect. Evidence: Pico `.review/webcam27/hosted31-data/result.log` and `proof31/`. Load 4.533 stopped the run during second setup, not a product failure. Slot released.

**Guard diagnosis:** `song-guard page.waitForFunction: Timeout 3000ms exceeded.` No before sample logged. After reaching 13.185 s, the test clicked 12.6 s only about three slider pixels back, then waited for Idle before 13.29 s. The clock reached 16.641 s three seconds later, consistent with missing the thumb move and starting the wait too late. The seek images show Idle with approaching shields. Neither early Guard nor a missing Guard is established. No earlier fix attempted. Instead of another nearby seek or sequential waits with screenshots, sample the clock and both poses continuously through 12–15.3 s. A covered interval without both entering and leaving Guard would warrant product diagnosis. No product change on a timing inference.

**Dec 31, 6:27 AM ET — GO WITH FOLLOW-UPS.** Fresh QA reviewer 08d14d14-7fff-43ba-adf7-bf32c52052af (launch verified running, now finished) inspected both runs and screenshots and reran 55/55 focused tests. No product blocker found. At 6:22 AM ET two tabs in the same Chrome window without focus emulation produced genuine document_hidden pauses. Mouse held at 467.54 ms and Webcam at 384 ms. Both retained the panel and timeline on return, resumed without refresh and advanced from 13.1 to 13.185 seconds after seeking. This supersedes the two earlier tab timeouts only. Evidence: Pico `.review/webcam27/native31-data/result.log` and `proof31/`.

Follow-ups: iqzt8 framing before posing; nizxq Back, refusal and Retry; bwvhj moving-wrist recovery (preview is not motion proof); ed8m8 under q2bu6 both hands entering and leaving Guard in song (seek showed shields before the window); suc7v optional shared failure wait to avoid duplicate exits at the cost of a helper. Cuff paths and interruptions have source tests, not visual proof.

**Dec 31, 6:11 AM ET — partial local result:** Chip slot 2 released. The headed Intel run of 142b8d7e3 (CLu1vedw) showed the camera, tracked skeleton, wrist targets and progress ring. Both Webcam setups went from pending to measured play with Mouse between. Static Guard, JSON save/reset/reload, left and right Hook previews and the full right combo passed. The clock held at 5424 ms during Hook → Idle → Uppercut → Idle → Straight. Both tab checks timed out waiting for document.hidden despite disabling focus emulation on a separate browser debugging session. Neither reached Resume or seek. This does not establish whether tab return works. Evidence: Pico `.review/webcam27/internal31-data/result.log` and `proof31/`. No installation. Knee handoff received at 5:48 AM ET. Require fresh review before publisher coordination. Coordinator confirmed standalone Mouse and Webcam only. VR/AR is an unapproved decision follow-up (2ddq9). Baseline: the Dec 29 hosted CLj7KNH7 baseline (fix/ii7yr-tuner at 6841ee17f) exposes Mouse and Webcam only. Game 3e6925d8d has knee-tuning but no glove-tuning entry. Do not add XR buttons without an explicit scope decision. Knee Lead owns knee and shared runtime fixes first. Glove Lead owns glove-specific tests and changes only. During Daily, offline and code work only.

1. Reproduce using the assigned browser window, silent fixture and genuine camera setup. Check framing without a T-pose, measured pose, cancel and camera refusal. Record what is visible and whether play and controls return. No external song access.
2. Compare with knee findings. Apply only a demonstrated glove-specific correction after the knee handoff. Protect Mouse, static note, rotation and seek. Run targeted tests and the actual built page.
3. Capture visible calibration and advancing playfield, request fresh review, then use the approved publisher and verify the hosted page. Document outcomes here and in the Bead. No direct publication.

**Dec 31, 5:51 AM ET — ready for private QA:** CLu1vedw supersedes C0tbpX_8. Merged the shared screen's Latest base f6494100a, copied the screen unchanged and wired Webcam Back, Retry and fresh measurement. All 55 glove tests passed. Latest's offline manifest plugin expected integration.html, absent in a standalone build. Excluded only that plugin as in knee. The build and offline silent fixture pin check passed. No browser or hosted result yet.

## Calibration diagnosis, Dec 31 at 5:49 AM ET

Problem: Webcam setup needs live framing, Back and Retry. In glove `calibrate()` the view has progress but no frame. A rejected camera request goes straight through `finally`, removing the screen. The pause fix only covers playback. A stale measurement skipped the knee screen in review; glove already requests each time, so that skip is not confirmed here. Test Webcam with a non-posed athlete, Back to Mouse, camera refusal and Retry, then two consecutive fresh measured setups separated by Mouse. Require new pending then measured Webcam state, not just the retained profile. If framing remains blank, check the feed and UI package version. Use the unmodified shared screen from fcc6a3aca on its Latest base, preserve the fresh request and check source per 3830f3651. Actual browser behavior remains unverified.

## Confirmed expansion, Dec 30 at 10:21 PM ET

Derrick reports that leaving the page and returning hides the timeline and options until refresh. Test this separately from calibration. Verify a genuine visibility change, then use playback and seek after returning. Keep the knee owner's shared runtime boundary.

4. Add Idle and actual guard targets. Outside a guard note's approach and hit window, return to Idle or move directly to the next punch. Keep static isolation useful. Check the actual chart and both hands.
5. Replace simple rotation interpolation with constrained turns. Derive the cuff axis from the rendered gloves. Check each pose and every blended frame against a list: opening never faces the note or sky. Reject unsafe settings and paths. Test all 20 ordered pairs across Idle, Guard, Straight, Hook and Uppercut on both hands, including interruption during a turn.
6. Add From/To preview and pair adjustment to the existing tuner. Document saving and loading. Wait for the Coordinator's updated hook and Idle signal before taking the newest export read-only from Glitch and applying defaults. Verify the real page and get fresh review before publisher handoff.

Guard chart coder e8c9af0a-ce25-48e2-956a-19a20f9530ee verified running for q2bu6: add playable guards and focused chart tests only. Parent integrates.

## Diagnosis, 10:23 PM ET

Problem: a paused tuner must keep a way back to play.
Observed symptom: on hosted CLj7KNH7 with silent fixture, click Mouse field, choose Webcam, keep the synthetic T-pose. Calibration measured, play reached 1.109 seconds, then paused_manual at 2.005 seconds. Status still said Playing with your webcam. Timeline and bottom controls disappeared, while the settings panel remained.
Root cause: startFlat resumes only on entry. Each menu update then hides transport unless state is playing. A later pause therefore hides the controls even though hostedFlat remains true. This was not stalled setup or a destroyed panel (54 parts).
Evidence: private glove30-repro.log and glove30-repro/later.png. No worker changes. The pause preceded the tab attempt.
Failed approaches: headless bringToFront left the page visible and focused. No product fix tried.
Corrective action: retain transport in hosted pause, give the athlete an explicit resume action and accurate status; do not automatically override intentional pauses.
Verification test: distinguish held-pose pause from actual background pause with a headed tab switch and pause reason. Lower arms, resume, seek, check Mouse and static note.
Related files/components: src/glove-tuning/main.js (startFlat and updateTransport), transport.js.
Remaining uncertainty: pause trigger likely held pose, not proven. True tab return and camera refusal remain untested.

### Source checkpoint

Knee Lead confirmed pause reason tpose on the same held fixture. Shared applyVisibility also sets document_hidden and intentionally leaves play paused on return. The glove page now keeps transport visible and offers Resume song on manual pause. Only a webcam T-pose pause in the first three seconds gets automatic recovery. No shared code changed. Guard coder finished; the chart already had six guards starting at 26.949 s. Added two earlier two-hand targets at 13.797 and 18.930 s. Parent verified 5/5 source tests including projection and original timing. Browser acceptance outstanding; check actual guard visibility, headed tab switch and held-pose recovery. Next source slice: trace glove orientation and integrate Idle and constrained turns.

### Dec 30, 10:36 PM ET — defaults ready and motion recovery

Coordinator released the read-only export. Use the newest Glitch values, including idleL/idleR and hookL/hookR, in the standalone tuner only. The model has knuckles at −Z, opening at +Z; the right mesh mirrors X only. In playfield space reject the 45° cones around −Z (note) and +Y (sky). Check after composing the base with the animated pose. All seven exported rotations clear both cones.

After a hit, keep the strike while the hand follows through. Increase Idle as the hand slows and retracts toward rest. A timeout is only for lost tracking. Prefer Idle before the next pose unless the gap cannot fit it. Test the right hook → Idle → uppercut → Idle → straight example and a tight sequence. Defer incoming position and angle scoring. Verify on the real page before handoff.

### 10:45 PM ET checkpoint

The parsed private export matches the tuner defaults exactly. The shared equipment contract still receives only five poses. All 48 tuner tests passed, including 40 directed turns and their interrupted returns. The first build lacked tracked environments in the sparse checkout. Including assets produced private Cnh6ExvE. This is a build, not browser proof. Next: use the measured wrist history to drive recovery, add pair preview and save/load, then verify the actual page. Keep the Chip slot released through the restart. Staged check and Coordinator GO wait for Daily-done.

### Restart handoff, 10:49 PM ET

Private Du__Sb6b built with per-hand retraction. All 51 source tests passed. The right hook test holds the extension through 1 second before moving down and right, through Idle, uppercut, Idle and straight. A fast arrival at rest still has partial weight until speed settles. A stale wrist falls back after 250 ms. These are source checks, not a feel or camera verdict. The Chip slot is released. No publication or install.

Resume after the Pico restart with From/To tuning on the real panel. Use the same turn path in preview and song. Save/load overrides without adding fields to the shared contract. Include the right-hand sequence, static guard and checks for bad edits. Check which UI package supplies the calibration screen before browser QA. Ask the scheduler for a headed window when ready. During Daily only offline/code work; staged check and GO after Daily-done. Keep the original acceptance rows historical.

### Dec 30, 11:13 PM ET — ready for assigned browser QA

Private DcaUsCJu built; 55/55 source tests passed. Turns previews and the song now use the same constrained tracker. The gap decision uses both configured Idle legs. The bottom controls include static Guard and Right combo. README describes the controls. Coder 095dc71d-8e66-4e6d-8369-b02816861c5f was verified running and finished the optional v1 pair map and tests. Parent inspected and integrated the diff. Old files use global timing. No shared game contract change.

Scheduler confirmed no pre-Daily slot. Retain this build until the Coordinator assigns a fresh headed window after Daily-done. No browser, installed or publication claim. Verify with silent input, including a genuine tab visibility change, controls after return, guard rendering and pair timing. Capture the actual build for fresh review.

### Dec 30, 11:20 PM ET — partial private proof only

The Coordinator reopened slot 2 for one bounded offline check. Released and verified scratch gone at 11:19 PM ET. DcaUsCJu, Intel, silent fixture: turn30c-data/result.log and proof/ show Mouse seek to 13.441 seconds with both gloves in Guard, two static shields, right 410 ms and left default previews, and Right combo while held at 13.996 seconds. Playback then advanced to 15.404 seconds. Synthetic Webcam measured and paused at 4.011 seconds (tpose). The timeline and Resume song stayed visible. Clicking resumed to 5.461 seconds before the continuously held pose paused again. Both attempted tab switches returned visible and focused, so this is NOT tab-return proof.

The status still said Paused after resume. Gameplay resumes through countdown, so the playing-only check skipped the status update and menu close. C0tbpX_8 accepts countdown, labels static Guard as both hands and separates the hand badges from the text that they overlapped in guard.png and right.png. 55/55 tests and build passed. Not browser verified. Next run must also check JSON round trip, wrist recovery and the shared calibration handoff. Tracker keys: tuner-return, tuner-guard, tuner-idle, tuner-retract, tuner-cuff, tuner-pairs, tuner-hosted30.

## Initial trace

Derrick observed the knee playfield disappear after Webcam. Glove behavior is suspected, not observed. The prior glove run reached 7.68 seconds after a synthetic T-pose. In src/glove-tuning/main.js, chooseInput queues playWebcam; leaveHosted hides the field, calibrate reveals setup and waits while bodyCalibration.running. Only measured status with a profile returns true and triggers startFlat. A non-measured exit removes setup in finally without restarting play. A pending request or missing pose instead leaves setup active. Distinguish these by inspecting request outcome, status, visible controls and session state before making changes. No attempted fix yet.
