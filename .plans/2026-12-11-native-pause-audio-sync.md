# Native pause must freeze the original song and chart together

Owner: a6; Bead `aerobeat-web-assembly-0ruxr.32`. Parent: session-4672642e-3b18-4eaa-b364-1df9269fb221. Scope: Root pause fields and focused existing tests. No app/runtime/UI/HUD, supplier pin, build, browser, device, alternate audio or model work.

## Diagnosis before product edit

### Exact observed failure
C4 relays Derrick's latest webcam report: T-pose Pause works, original song audio continues, Resume jumps to the older position. No retained human packet identifies the historical promise ordering. A focused source reproduction independently observes actual public Gameplay `paused_manual`, actual public Audio `playing`, and its encoded-source native-media port `paused=false` together. Expected: all owners pause at the same original song position, then resume from there without a rewind.

### Execution path and cause
`runDisplayFrame` invokes `updateWebcamPauseHold`, which starts `pause("tpose")` without awaiting it. The same display frame subsequently calls `syncAudioForGameplay`. Existing `pause` stops the frame timer but awaits Audio pause/CV work BEFORE pausing Gameplay. Audio's public pause changes its state synchronously, then awaits `AudioContext.suspend`. During that await the still-running display frame sees Gameplay playing and Audio paused, so its ordinary reconciliation calls Audio.play and restarts the original encoded media owner. Only after suspend settles does Root finally pause the chart. Native Audio correctly guards its obsolete suspend operation and restores the newer play. Chart/audio disagreement is thus caused by Root's state-transition order, not missing native pause or edited original bytes.

### Alternatives and prior fixes
A supplier media-node stop failure is contradicted by the public encoded service stopping correctly until Root explicitly starts a new play. A seek/lead error cannot explain the new play call during Pause; it may amplify the later audible rewind but requires no separate compensation. Independent Music policy is unrelated to the game's primary graph.audio. No earlier .32 product fix was attempted. Terminal-completion and initial difficulty work remain untouched.

### Minimal reproduction and proposed verification
Use real public Audio and Gameplay and actual Root gesture/pause/sync methods, a real measured native-input T-pose, retained original a83b Ogg bytes (`AEROBEAT_PAUSE_SOURCE_AUDIO=.tmp/native-next-a83b-original.egg`), controlled browser context/media ports, and delayed suspend. The portable default uses a small encoded-container marker rather than requiring an untracked song; all reported retained-original runs explicitly set the environment variable. Replay the actual display-frame order, gesture then transport reconciliation, while suspend is pending. Initial regression FAILS with chart paused/audio playing/native media not paused. This is source integration proof, not an actual browser/listening/video check. The controlled decode port does not independently verify decoded sound.

### Recommended minimal correction
Pause Gameplay synchronously before awaiting Audio/CV shutdown. Once the original audio owner has actually paused, keep the existing native paused-clock synchronization. This makes same-frame reconciliation see the pause intent rather than resurrect playback. Keep all public/manual/T-pose/hosted callers on that single method, native cancellation/lease guards, source bytes/hash, gain/lead and authored difficulty safety unchanged. Test Resume/countdown and pending play cancellation with existing suites. Parent owes real webcam/fauxVR video and fresh actual-artifact review; source-ready is not P0 complete.

## Source-ready result

The product change is five added/diff lines in the existing public `pause` method: chart pause moves before the async wait; paused-clock synchronization remains after it. No supplier, exports, package pins or other native fields change.

Retained-original regression: RED before the fix (actual Audio playing, native media not paused, chart paused_manual); GREEN after. It now also exercises actual Root Resume, real public Gameplay countdown, frozen original Audio throughout countdown, a 30-second context-time gap, and restart at the same12-second song clock/10.7-second native position with unchanged1.3-second lead, -2dB gain and source SHA256. The browser context/decode/media ports are controlled; no audible decoding, physical webcam or browser video is claimed.

Final affected cohort: `AEROBEAT_PAUSE_SOURCE_AUDIO=.tmp/native-next-a83b-original.egg node --test test/webcam-pause-hold.test.js test/media-action-cancellation.test.js test/visual-test-transport.test.js test/play-movement-recording.test.js test/native-continuation-feedback.test.js test/body-calibration-facade.test.js test/workout-modifiers.test.js test/original-source-difficulty-family.test.js` passes291/291, no skip/cancellation, exit0. Portable default targeted regression also passes1/1. Full `npm run check`, owned JavaScript syntax and diff whitespace pass; its browser-console phase explicitly skips actual browser checks by the normal authorized-runner guard.

Additional adjacent HUD/preview/knee-clock run passes64/65. The one failure is the unchanged Ghost renderer fixture at `test/knee-scoring-clock-lifecycle.test.js:579`: expected sequence lacks the previously committed `ghostStartMs:4000` field. This pause-only hunk does not touch that mapping. Hand it to the existing owner; no foreign test correction or all-suite green claim. Logs: `/tmp/aerobeat-p032-source.log` and `/tmp/aerobeat-p032-adjacent.log`.

Parent owns the next compiled-cohort check, real webcam/fauxVR video, and fresh actual-artifact review. No new actors, jobs, model calls, browser, SDK staging, rebuild or pin changes were started. `.32` remains in_progress until that actual acceptance.

## Debugging record
Problem: original song continues after native webcam Pause.
Observed symptom: public chart paused_manual while original encoded Audio remains playing.
Root cause: Root publishes native chart pause only after awaiting audio suspend; same-frame sync starts Audio again.
Evidence: real public Audio/Gameplay/Root regression fails with all three conflicting owner states.
Failed approaches: none for .32; no speculative seek or supplier edits.
Corrective action: publish chart pause before async audio/CV wait; synchronize frozen clock afterward.
Verification test: focused measured T-pose encoded-source regression, then affected native transport/cancellation/original-audio suites.
Related components: src/index.js, test/webcam-pause-hold.test.js, public Audio and Gameplay.
Remaining uncertainty: historical exact browser promise timing and repaired actual webcam/VR listening/video await Parent QA.
