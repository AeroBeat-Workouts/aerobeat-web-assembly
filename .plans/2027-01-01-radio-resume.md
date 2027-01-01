# Radio Resume after a long pause

P1 aerobeat-web-assembly-uk9cq · session-4e2252c4-e0db-4ca7-acbe-f683be732275 · Jan 1, 4:19 PM ET. Assigned by bb75. Isolated from staged Game 1c969086f. No install or Live authority.

**Jan 1, 4:42 PM ET — source ready, awaiting a Chip slot.** Game 1dcd74707 on review/uk9cq-radio-resume is separate from the 1c969086f Latest install approved for 81cf. No install or Live authority for Radio. bb75 requested a707’s bounded audio fix. A never-settling live play reproduced the blocked wait at source; whether the reported device hit this exact failure remains unconfirmed. a707’s earlier installed run never reached Pause.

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
