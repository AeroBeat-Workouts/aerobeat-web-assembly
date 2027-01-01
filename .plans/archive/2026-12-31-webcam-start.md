# Keep calibrated Webcam workouts moving

P1 aerobeat-web-assembly-mzwvk · pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275 · Latest c7a483d44, Live 52814d32b. Derrick reported Radio and bookmarked songs blocked after calibration. Approved through bb75 Dec 31.

## Complete — installed on Latest and Live (#2679)

81cf cleared the hold after fresh review and five alternating Expert double starts per candidate and control with no repeat audio errors. The two earlier Chromium errors remain unexplained. No audio-device fix is claimed.

Verified eight installed Guest reports in Pico `.review/cal28dm/{webcam31r2,livewebcam31r1}/guest1`. Latest e7b8aa1a4 passed 44/44 checks and Live 866536a37 passed 48/48. Both served the staged integration bundles by SHA-256 and Gameplay 45bc53e. The synthetic Guest runs checked Settings and picker starts with advancing clocks and notes on aa3 and af9 in flat Webcam and emulated VR. Banner screenshots are not playback proof. Camera loss, Radio, bookmarks and recovery were exercised on staged builds, not installed accounts or physical hardware. The README covers calibrated play. No further release action for this ticket.

Follow-up gtptk: a paused remeasurement could leave an old knee height for a later song. This appears unlikely and was not reproduced. Check separately rather than delay the fix.

## Diagnosis and test history

Every song requests a fresh placement of measured proportions. Input invalidates readiness until all required joints are visible. The shared host waits for countdown and shows a calibration prompt. Retry and recalibration do not remove that second wait.

Keep the compatible measured calibration for the workout clock while live placement catches up. Never supply hits or new tracking evidence for an absent athlete. Preserve initial measurement, changed hand requirements, XR and station timing. Test start and tracking gaps, the loading label and unchanged calibration paths. Check the patch on both bases. 81cf stages; exercise synthetic Webcam Radio and request fresh review before handing off for release. No direct installation.

Derrick also reported a mid-song freeze and a failed start stuck on the opening HUD. Keep time and notes advancing during tracking loss. Count misses without reusing held poses. Preserve Retry and exit after failures even when late countdown frames arrive. The media model cache probe can miss before the real download succeeds. The Dec 28 offline worker already takes control on activation; a root fetch error alone does not establish a stale worker.

The host test reproduced a cached countdown replacing recovery. Only retire the loading card while preparation is still loading. Six focused suites passed 282 tests against pinned suppliers. The additional host suite passed 402/403; the legacy original rejection also failed on untouched Latest.

Staged Latest e7b8aa1a4 (CthrOBry), Gameplay 45bc53eb1: after Webcam calibration, Radio and a bookmarked silent song started without pose observations. During 90 absent frames after joining Radio, audio and chart advanced 6.10 seconds with 25 misses. Tracking resumed. Returning in a held T-pose still requested manual pause. Chip evidence: Pico `.review/webcam27/queued31/radio/{start2,book2,gap1,retry1}/proof`.

QA f22975b1-db06-408c-b291-67876a1b52c1 found that the original bookmark capture restored tracking before audio began. The first error injection bypassed native cleanup. Reran both checks on the same build. In `book3`, the clock and notes advanced 1.541 seconds with no restored pose. In `retry3`, rejected native readiness at countdown 3. Retry and Cancel stayed available for 103 frames; clicking Retry played the same Daily song to 1.029 seconds. A fresh independent reviewer checked reports, raw samples and screenshots for all four runs with no actionable mismatch. Cancel was not clicked. Track possible stale knee dimensions after paused remeasurement separately in gtptk. Live candidate Bn5WXNkg also passed all four runs (`livebook`, `liveretry`, `livestart`, `livegap`): bookmark 1.541 seconds absent, Retry 1.024 seconds on the same song, Radio start at least 1.5 seconds absent, and 6.016 seconds of uninterrupted play with 27 misses during loss. Slot returned to 81cf. Installed verification remains open.

## Repeated start hold (#2679)

81cf holds both installs. In the Expert aa3 test, start from Settings, end hosted play, then start the same chart from the song picker. Expected a second advancing song clock. Latest VR and Live flat each once timed out after 240 seconds waiting for game mode plus position above one second. Both logged “The AudioContext encountered an error from the audio device or the WebAudio renderer.” The playing route alone does not prove a running session. The saved audio snapshot and 13.1-second trace belong to the first start only.

Root cause unknown. Native interruption on context reuse is the leading hypothesis: ordinary audio derives position from context time. A frozen context can stall both modes. Camera-absent logic excludes XR; the changed recovery check is flat-only. A shared timing regression cannot be ruled out. Unchanged Latest and candidate reruns passed, not a corrective action. Live qa2 recorded successful suspend/resume of one context in each mode. See Pico `.review/cal28dm/{webcam31r2/qa1,livewebcam31r1/qa1,livewebcam31r1/qa2,swap31r2/qa3101}` and `op31proof/qa-audio31.mjs` lines 177–199. No speculative fallback clock. 81cf owns pre-fix Live control. Compare native currentTime, context state, game clock and pause reason at error and after it. A moving native clock with a stalled game requires tracing game transport instead.
