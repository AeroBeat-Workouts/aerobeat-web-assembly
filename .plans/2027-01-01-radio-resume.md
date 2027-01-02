# Radio Resume after a long pause

**Jan 1, 8:50 PM ET — separate pre-existing Tune In defect (gofcx).** Backend3 verified the generated 120a7 base ec1fd435… (bsgen 1.5.3, all 18 variants reference it). All five difficulties have 168 tempo segments, no stops and one time signature. Package SHA256 `71c476a52c364c7140ebf48a1f3835b557186200d0418ddec666e47ae916d6c9` matches the catalog. Unlike the original chart, this exceeds the event limit.

`performSelectContent` publishes `content_changed` before selection settles. Song timing survives the 2048-item snapshot, then `emitGameEvent` rejects it above 96. Pico `node .review/radio-public-array.mjs 168` reproduced `Invalid public array` at 97 and 168, not 1 or 96, on both e60e04305 and b40f2571e. This is a source reproduction with synthetic counts, not an installed stack. No event-limit changes in #2708. Reported to bb75 and 81cf for reinstall decision. Next: a707 verifies installed Tune In and long-pause Resume on a playable slot.

**Jan 1, 8:44 PM ET — installed Resume not verified.** Latest rolled back to e60e04305. On b40f2571e, Warm-Up Wave slot 339 (120a7) failed during Tune In before pause with `Invalid public array` at host attach. Slot 343 played but QA stopped for rollback. See Pico `evidence/b40f-installed/radio/radio.json`. Chip slot 2 returned to release.

Separate finding aerobeat-web-assembly-gofcx: both revisions accept 96 synthetic tempo segments and reject 97 when publishing `content_changed` (Pico `.review/radio-public-array.mjs`, source only). The event retains song timing but enforces a 96-item limit. No installed stack identifying the array. Backend3 verified the BeatSaver **original** has one tempo, zero stops, one signature (Expert, bundle cccfc71e). Reported to bb75 and 81cf. This is not the generated chart: `stationChoice` requires AeroBeat. Hold remains until the actual offending array is identified. Asked for generated metadata counts. Research 6ef92202-bd8a-4820-925c-4f463f53edb9 found only cover metadata locally. Research 71f50db4-adec-40e6-840a-16e7715cb164 verified running, finished tracing host attach: prepared memory families bypass vendor map and persistence handle limits. No changed countdown or audio cleanup code constructs these arrays. No event-limit fix in this slice. Release owns installation; a707 owns real-station Tune In and long-pause QA.

P1 aerobeat-web-assembly-uk9cq · session-4e2252c4-e0db-4ca7-acbe-f683be732275 · Jan 1, 4:19 PM ET. Assigned by bb75. Isolated from staged Game 1c969086f. No install or Live authority.

**Jan 1, 8:07 PM ET — staged 3/3 PASS, not installed proof.** Results sent to bb75 and 81cf; slot returned. Product b40f2571e23ee6e5dad296b47cee2e50d894bd31, Chip uk9cq01r3 integration-OmimKUqs.js SHA256 f3281a784bfa244a05fad416fa830f09ff1a7e729dc161ad444bdc36de4fa411 verified before launch. Runner 68aec022c with gl-egl and a stop on 429/503. Offline Chromium, silent synthetic Webcam Radio, 200-second pauses. Pico `.review/uk9cq08/integration-e2e/radio-local-20270102-<suffix>/` contains result.json and captures. No page errors or 429/503. Only HTTP error: unrelated local bookmarks merge fixture 404 in all three.

- Normal 005423: slot 2, clock 23717→25211 ms in 1.5 s. `long-pause-joined.png`.
- Forced 005825: one held wake on slot 2, visible Retry within 8 s. Native click joined slot 3, clock 15118→16610 ms in 1.5 s. `long-pause-retry.png`, `long-pause-retry-joined.png`.
- Inactive 010234: measured T-pose pause, no rewritten frames. Selected the visible Resume dwell action without transient activation. Both wakes inactive. Slot 2, clock 25901→26415 ms in 507 ms. `long-pause-inactive-joined.png`. Does not test physical wrist targeting.
- Fresh QA ae4ba2e4-af26-4dad-ab8a-a10c116db170 verified running, then returned GO for staged 3/3 at 8:08 PM ET. Inspected runner, logs, raw samples, results and five build screens. No actionable gaps. Silent clocks do not prove audible output. Release decision remains with bb75; installed confirmation pending.

**Jan 1, 7:40 PM ET — pending 0/3 staged.** Game b40f2571e prevents playback on expired live countdowns. Regression failed on 6278ec09c, focused tests 182/182 green after fix. 81cf stages this exact product after a707. Run normal, forced Retry, then inactive selection in guarded Chip slot 2; report immediately to bb75 and 81cf for conditional release decision. Test-only changes do not move product pin. No deployment by this Lead.

**Jan 1, 7:33 PM ET — diagnostic 07, still NO GO.** Chip returned to a707. Next: parent fixes expired playback at shared Resume, keeps bounded Retry, hands hash to 81cf for staging. bb75 requires normal, forced and inactive Resume before decision. Target tomorrow’s first install, or report three passes before about 10 PM ET. Researcher 27be2d38-869f-49c9-8255-bf2af78dc075 verified running, finished: traced Webcam dwell to the same flatGameCommand; use the visible item selection after activation expires to check downstream behavior, not a wrist-recognition claim.

### Diagnostic 07 — Game 74bee1170

- Exact observed failure / expected behavior: after a 200s pause on silent Webcam Radio slot 0 and trusted Resume, expected slot 2 playback. Instead `session-start` returned `audio_autoplay_blocked`, “Click Retry to start audio.” Pico `.review/uk9cq07.log` and `.review/uk9cq07/integration-e2e/radio-local-20270102-002830`.
- Execution path / most likely root cause: at 233241 ms trusted pointerdown had activation. Gesture wake (30) and syncAudioForGameplay play (31) both resumed context 9. The next frame cut slot 0, 130284 ms expired. Release suspended it (34). New slot play (41) woke both pending promises at 234230. Old play was stale; audio-service.js:698–700 calls suspendAfterStaleResume while new play is not yet playing. Suspend 42 immediately preceded 41 resolving suspended, triggering :702–703. No new media play occurred.
- Alternatives ranked: real browser blocks remain possible on dwell, but this run allowed autoplay and had activation. The five-second deadline did not fire (35 ms). Decode or camera failure does not explain the shared context sequence. Installed e60e04305 real clicks succeeded after 30s and 420s; timing differs. Unknown whether the reported device hit this exact race.
- Why previous fixes failed: dropping the terminal wait permits the next start but leaves an old play continuation. The deadline handles a hang, not a competing suspend.
- Minimal reproduction / proposed verification: repeat the silent pause above. Test that no old play starts before the existing expired live countdown cut, while unexpired Resume still plays. Confirm current slot and advancing audio with and without activation; force a hang and click Retry.
- Recommended fix: exclude expired live countdowns from audio synchronization before the frame cut. Keep normal lead margin for playing songs, partial accounting, calibration and browser recovery unchanged.

```text
Problem: Radio rejoin fails.
Observed symptom: immediate Retry after stale wait fix.
Root cause: outgoing play suspends incoming context.
Evidence: operations 30,31,34,41,42 above.
Failed approaches: deadline and dropping wait alone.
Corrective action: do not play an expired countdown.
Verification test: normal, forced and inactive Resume.
Related files/components: index.js, live-entry.js, audio-service.js.
Remaining uncertainty: actual athlete device timing.
```

**Jan 1, 6:51 PM ET — NO GO, staged 1/2, installed 0/2.** Chip uk9cq01r2 Game 74bee1170, integration-D5FZQoFF.js 43ed424f72e688f81358d45f5d0e9431e54df21c413e21642136b6d2ff1e55ed. Both silent Webcam runs paused 200s. Pico .review/uk9cq06/integration-e2e/radio-local-20270101-233941 (normal) and -234539 (forced) contain result.json and long-pause screenshots. Slot returned to a707. Reported to bb75 and 81cf.

- Normal failed: expected slot 2 playback but got “Click Retry to start audio.” The earlier stale wait no longer blocks entry. Samples show completed → calibrating → completed within 864 ms of slot selection. The runner waited 120s, not evidence of a 120s product timeout.
- Forced passed: intercepted one resume, visible Retry then native click joined slot 3, clock 14717 → 16209 ms in 1500 ms. No page errors either run.
- Next: requested a guarded diagnostic window from bb75. Trace native context resume/suspend and media play/pause on the unchanged kit with Pico .review/radio-diag07.sh. Determine whether the expired slot’s near-end restart races cleanup or a fresh playback is independently blocked. Do not infer autoplay policy from the shared error copy. No new product change until diagnosed.

**Jan 1, 6:21 PM ET — third candidate on e60e04305.** Per bb75, restacked both Radio source changes on the #2700/#2703 split in review/uk9cq-third. Focused 181/181, no skips (Pico .review/radio-focus4.log), runner self-check passed. 81cf stages after serial comparisons. Wait for exact hash and slot 2 handoff, then run both silent journeys as below. Report to bb75 and 81cf, release slot to a707. Both must pass before ~10 PM ET for tonight. No install authority. Staged 0/2, installed 0/2.

**Jan 1, 6:15 PM ET — candidate cf49d162d, not cleared.** Requested a separate staged kit from 81cf and a slot from bb75. No reuse of Chip until assigned. Next run Pico `.review/radio-run.sh 06 KIT INTEGRATION_FILENAME SHA256` against the new retained kit, normal then forced-stall, with only the Chip GPU selection changed. Verify actual slot, clock advance and Retry, then request fresh artifact review. Staged 0/2, installed 0/2.

### Diagnostic 05 — combo01r2

- Problem and reproduction: play silent Webcam Radio slot 0, pause 200 seconds and Resume. Expected slot 2 to play. Instead the old audio was cut 130,314 ms past slot end and preparation failed with `TimeoutError` 23, `Song preparation timed out`. Original startSession rejection and abort reason matched.
- Cause: Resume starts audio synchronization; followStation cuts the expired song. Completion awaits terminal cleanup, but left the old audio promise in the queue. The next start waited on that promise before stopping or seeking. Transport, menu and terminal waits settled in 1 ms; audio did not settle in 119,221 ms. See Pico `.review/uk9cq05.log` lines 12–25 and `.review/uk9cq05/integration-e2e/radio-local-20270101-230426/long-pause-stuck.png`. Slot returned to 81cf.
- Earlier approach: bounding new playback could not help because startSession never reached that call. Calibration and browser autoplay were not demonstrated blockers. Which underlying native operation stayed pending is unknown; the trace proves the queue dependency, not the browser cause.
- Verification and correction: test/radio-live-entry.test.js reproduced stale promise retention on 747687986. In src/index.js, reconcileTerminalServices now drops only the same outgoing station wait after lease release and a session check. A replacement wait survives. Focused suites below passed 181/181 on cf49d162d, Pico `.review/radio-focus3.log`. Only a fresh staged run can establish whether the change clears the real stall. No additional user-facing text changes.

**Jan 1, 5:55 PM ET — #2708 failed staging, excluded from the split release.** Chip combo01r2 e00fcc931, integration-BQAcNLwn.js 46ada6181f7a4cc2861e6f3ce5681ff5acc5f87c7412afbf5b6c80de66502735. Both silent Webcam journeys paused slot 0 for 200s. Normal selected slot 2 but remained calibrating for 1,195 samples at clock zero before generic Retry at 120s. Stalled saw zero intercepted resumes and no Retry at 30s. Staged 0/2, installed 0/2. Pico .review/uk9cq03/integration-e2e/radio-local-20270101-224336 and .review/uk9cq04/integration-e2e/radio-local-20270101-225005 contain result.json and long-pause-stuck.png. Used Chip gl-egl after the load guard stopped SwiftShader. Slot returned to 81cf. Read-only researcher 5aaedb59-4be4-485c-8dc7-a7874baf70ce verified running, finished: retained warmup does not establish seek or play. No proof of autoplay failure. Next: requested diagnostic window from bb75; run .review/radio-run.sh 05 to trace old waits, stop, seek, commit and rejection versus abort. Fix the first demonstrated stall and rerun both before release consideration. No slot reuse until assigned.

**Jan 1, 4:42 PM ET — earlier source handoff.** Game 1dcd74707 on review/uk9cq-radio-resume is separate from the 1c969086f Latest install approved for 81cf. No install or Live authority for Radio. bb75 requested a707’s bounded audio fix. A never-settling live play reproduced the blocked wait at source; whether the reported device hit this exact failure remains unconfirmed. a707’s earlier installed run never reached Pause.

The new regression stayed pending against the old method. Now Cancel releases the wait and a five-second deadline offers a click on Retry rather than waiting two minutes. Stop drops only the old audio queue after invalidating playback. Resume and Retry ask the browser to wake the station audio during the gesture. The existing start rollback and station lookup still own cleanup and slot selection. The earlier Click to start implementation was knee-tuner only; Game uses its existing Retry control. README updated.

Coder b882f7ae-c1e7-4f8d-ad93-1405fe27869f verified running, completed the opt-in silent longpause test. Parent moved the stub before first load because the audio wrapper caches bound methods, and kept the old promise pending even after the click. Syntax and self-check passed. Source 180/180 via `node --preserve-symlinks --test test/{radio-live-entry,integration-song-preparation,workout-modifiers,integration-gameplay-v2}.test.js`, Pico .review/radio-focus2.log. Additional broad run .review/radio-source2.log had 27 failures also present on unchanged control .review/radio-control.log (stale VM fixtures, missing local asset and dependencies, outdated source match). Cached PlayCanvas then enabled the focused workout suite. Not full-suite acceptance.

**Resume point — bb75 decision, Jan 1, 4:46 PM ET:** 81cf owns staging Game 1dcd74707 with #2700 and #2703 after the first Latest install and Guest check. Wait for 81cf to hand over the combined build and Chip browser slot. Do not restage exp01r7. Run `node scripts/e2e-radio-local.mjs --flat --only longpause` with silent fixtures, then with `--stall-resume`. Verify first-slot pause, later slot, prompt within 30 seconds, real Retry click, fresh slot and advancing clock. Browser evidence 0/2, installed 0/2. Send retained path, integration hash and Game revision to a707 for the separate station check. Obtain fresh review before decision. No protected media fetch.

1. Reproduce and diagnose in src/index.js and the Radio integration. Record the first divergent state and a failing test in the nearest existing suite.
2. Fix only the confirmed cause. Preserve station timing, initial and changed-hand calibration, XR, and the measured Webcam clock without inventing hits (mzwvk).
3. Run affected suites, then exercise Resume and normal progression in the staged Game with silent fixtures. Get independent review. Check README guidance and record results here and in the Bead. Hand off to bb75 for an install decision.

## Diagnosis in progress

Reported: pause Radio for 5–10 minutes, then Resume. “Starting your workout” stalls near 88% and Retry repeats. Expected: rejoin the current song and keep playing. No local reproduction yet.

Resume seeks the old slot, then completion can select the current station song. The host emits session-start **before** calling startSession (src/index.js:4388), again after requesting a start (1313), and during the readiness subscription (4600). The displayed percentage alone cannot distinguish these waits. The 120-second budget runs during session-start.

First distinguish an unresolved prior audio operation (1143) or camera restart from a new live audio play (1355). If preparation has ended, inspect session state, safety.ready, pending knee bindings and station timing (4204). The clock uses measured Webcam input (4159); a missing live pose alone should not stop it. No attempted fix or confirmed root cause. See .plans/2026-12-31-webcam-start.md for the original behavior.
