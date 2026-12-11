# Native audio startup barrier

Owner: audio Lead a6f7a0b1-3ccf-455d-b9d9-f500a15383fe under Lead467. Beads: aerobeat-web-assembly-0ruxr.5 and aerobeat-web-assembly-eff17. Approved scope: Audio public status + Root src/index.js audio advance barrier only. No app, hands, runtime, supplier pins or Gameplay changes.

## Cause and correction

Actual RC2 observation shows Gameplay manually paused at lead1.3 while audio still had playing transport intent but its real clock was frozen. Root then called audio.pause and suspended context. Final suspension was a consequence. Detailed producer diagnosis is ../aerobeat-web-audio/.plans/2026-12-11-native-lead-handoff-diagnosis.md relative to the polyrepo.

Audio now exposes getStatus().nativeStartupPending only during an exhausted native lead countdown or its pending metadata/seek/play startup, with lifecycle playing/context running and nonadvancing real clock. It clears on startup settlement, cancellation, pause, replacement and error. Later buffering remains a genuine false clock, not startup. Original encoded bytes, decoded facts, source gain/independent Music mix, prepared reuse and pitch-preserving0.5–1.5 rates remain unchanged.

Root extends the existing awaitingAudioStart barrier with that exact public flag, lifecycle playing and clock.playing false. It does not rewrite the clock or change Gameplay's exact clock schema. Judgement and collision-history advancement remain held; rendering, ordinary input, pause checks and transport reconciliation stay outside the barrier. Explicit Pause cancels the audio operation normally. No private supplier fields or inferred lifecycle-only startup check is used.

## Source validation

- Audio npm test:73/73, types/JSDoc/import/component/console-policy checks pass.
- Root node --test test/play-movement-recording.test.js test/webcam-pause-hold.test.js:17/17. The actual runDisplayFrame method is exercised for lead-ended/metadata/seek/play startup status, unchanged false clock, resumed native clock, and later false-clock admission for stalled/paused/error status. Input/pause/render/sync remain live.
- Existing recording fixture needed its now-used real createWebcamPauseHold import and the same adaptiveFrame peripheral stub as its other unrelated services. No product calibration behavior was changed.
- Root JSDoc/import/component checks, source console-policy checks, node --check src/index.js and git diff --check pass. Existing console validator explicitly skips browser execution without authorized Spark flags; no browser proof claimed.
- Adjacent authored-xr-transport batch33/34: unrelated calibration assertion at line376 expects changed wrist bounds and fails. Parent notified for calibration owner; not changed in this lane.
- Fresh runtime reviewer b8db3ba0-ad26-4cda-8355-466d168db950 returned GO: no actionable lifecycle leak, later-stall suppression, pause-cancellation bug or unnecessary runtime complexity. Independently reran Audio73/73 and Root recording9/9. Source-only review, not playback acceptance. Audio and Root are committed separately with explicit owned paths; Parent owns pin intake/build/real QA.

## Remaining actual gap

No new browser, hardware, server, API action or old-candidate retry ran. The corrected producer must be pinned in a new Parent artifact before actual Daily4+5E natural IWER recordings and physical Quest proof. Source passes are not actual playback acceptance. Existing frozenRC2 and all required acceptance rows remain unchanged.
