# P0-2: playlist completion and stale workout ownership

Bead: `aerobeat-web-assembly-0ruxr.24`. Owner: Task Lead a6f7a0b1. Source-only diagnosis recorded before product edits, 2026-12-11.

## Observed report and evidence boundary

Human reports DailyMetal, Flow Easy, speed 1.25, lanes 90 completed during song 2 (Bad Apple). Recalibrate then reports a running workout; only reload recovers. The exact human runtime snapshot and hosted-end reason have been requested from the Coordinator. Existing local latest-game metrics through `20261211-172352-game` identify assembly `190ff7b6+`, Audio `07a8773`, Gameplay `44bcfcd`, but are startup journeys, not evidence for this human playlist end. No new browser, build, hardware, or remote work was started.

## Proven cause: obsolete requested-workout flag after natural completion

Start sets `sessionStartRequested=true` and `activeSessionAction` in `src/index.js` (startSession). Native gameplay consumes Audio's real clock; a nonplaying clock at its real duration/progress 1 completes gameplay. Display frames reconcile terminal audio/CV/lease services. `updateHostedCompletion` observes the completed state and schedules guarded hosted teardown (immediate prepared continuation or normal 1500ms dwell).

The successful `endHostedPlay('completed')` path deliberately avoids `stop()` to preserve completed gameplay and results. `reconcileTerminalServices` stops services, and `releaseHostedVr` removes host/presentation ownership, but neither clears `sessionStartRequested` or `activeSessionAction`. Those normally clear in `stop()`. App handles hosted-play-end, advances the playlist or returns to results, without calling native stop. Native `requestBodyCalibration` and `prepareBodyTracking` correctly reject while `sessionStartRequested` remains true. The displayed results and the stale native requested-run ownership therefore disagree.

Readonly diagnostic worker 9278afa2 independently executed extracted unmodified terminal reconcile/end/release methods with controlled service ports. Exit 0 result: completed native session, no hostedFlat, `sessionStartRequested=true`, `activeSessionAction='start'`, calibration guard rejects. This is source-only reproduction, not installed acceptance.

## Smallest correction

At owned completed hosted retirement, await existing terminal-service cleanup before publishing the end event; recheck graph, host and session generation after the await. Retire obsolete requested-workout/action ownership without calling stop or resetting native completed score/session truth. A successor must not begin calibration or its next Start while the old terminal CV/lease cleanup still owns shared services. Keep the strict active-workout calibration guard. Preserve same XR session, parked world, prepared-next feedback and measured calibration.

Regression coverage must include flat/XR completed retirement and subsequent calibration admission; service cleanup pending before end publication; replacement ownership while cleanup waits; native completed score retention; genuine active run still rejecting calibration; prepared continuation and normal dwell unchanged. Existing native continuation, body calibration and next-song source suites are relevant.

## Premature end remains a distinct open question

No causal claim is yet justified for the human Bad Apple early end. Source inspection shows native pitch-preserving Audio clock follows media.currentTime (not wall-clock multiplied twice), and native onended is generation/operation guarded. Gameplay completes only on native ended clock (or explicit stop). Root completion callbacks guard graph, host, session generation and completed state. No clock/rate guard weakening, forced EOF, PCM edit/reencoding, or app-owned edits are justified by the available evidence.

Next actual check belongs to the existing runtime owner: capture the end event reason, native session/clock/source IDs and actual audible position at the human-like natural playlist boundary. Source cleanup repair is not proof of the premature-end cause or overall release acceptance.

## Implemented source slice and validation

The owning Root change now awaits terminal reconciliation, verifies the same graph/host/session generation and completed state, then clears obsolete requested-workout/action flags before hosted end publication. Active or replacement sessions are not retired. Normal terminal dwell and prepared-family continuation are unchanged. `stop()` is not called on natural completion.

`test/native-continuation-feedback.test.js` now executes real terminal reconciliation and real calibration-facade admission, with pending CV and replacement-owner cases. Controlled native-media ports also exercise actual public Audio and Gameplay for two consecutive songs at 0.75, 1 and 1.25 speed. A large context/wall-clock jump cannot complete an incoming song whose native media time remains 4s; source-simulated native EOF then completes and retires it. These are synthetic source regressions, explicitly not forced-end browser acceptance. Existing extracted-method fixtures now await the real hosted cleanup promise, mark simulated next Start requested, and provide current native lease/teardown/app-key dependencies.

Validation: native continuation, body calibration, hosted HUD, workout modifiers and movement recording suites pass312/312 (exit0); focused actual app producer/queue/advance checks pass9/9 (exit0). Fresh independent reviewer169ff07c returned source-only GO, focused14/14 exit0, no demonstrated blocker or actionable unnecessary complexity. Imports/components/docs, console collector source guards, JavaScript syntax and diff whitespace pass. Console browser validation explicitly skipped by its normal authorized-runner guard. Full `npm run check` stops at an unrelated new `test/menu-exit-vr-visibility.test.js` lacking `// @ts-check`; no foreign source was altered. An earlier broad next-song run had8 Preview/native preparation timeouts; no broad-suite green is claimed.

Coordinator's actual still inspection: Cookie164316 shows Results “Heavy Metal Friday”, “Completed”, score519,500, “Songs 2 of 4”, footer game d4802bb1/UIbc862337/built December11 4:17PM ET, with 2D VR emulator. Cookie164420 shows VR setup and exact status “Stop the workout before body calibration”. Originals remain on CookieMOC8rL; temporary Pico images were deleted by their owner. The initial report called this DailyMetal; retain both labels rather than assume a playlist identity from source. These are displayed footer values, not byte-verified current190 or a retained runtime packet.

Source comparison performed after this still handoff: `d4802bb1` resolves to `d4802bb16f0574ab8f12d703898406b03ef6ace7`. `git diff d4802bb1 HEAD -- src/index.js` at pushed3e746d15 has only the two prior Ghost renderer fields (`ghostStartMs`, `ghostNotes`) and this terminal-ownership fix. The relevant request/start, terminal completion/reconciliation, native calibration guard and hosted-end control flow are therefore identical in the displayed old build's committed source and pre-fix current source. This confirms the demonstrated source defect also exists at d4802, but cannot prove which runtime transition ended the human playlist early.

`.24` remains open for the existing actual runtime owner. No browser, hardware, build, model, cloud work or forced-end product acceptance was performed by this slice. Index ownership remains with a6 pending the Coordinator's explicit next selection-fix handoff.
