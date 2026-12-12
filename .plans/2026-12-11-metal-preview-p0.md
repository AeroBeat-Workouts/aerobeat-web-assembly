# Heavy Metal Friday published Preview repair

Parent: .plans/2026-12-11-shared-screens-release-candidate.md. Bead aerobeat-web-assembly-0ruxr.12.1; owner session-a841a042-9424-4e8c-8318-91e274d87cd0. Parent467 owns built/browser movie and fresh review; app.js remains9f, index.js remainsa6. No duplicate acceptance tracker.

## Exact observed failure

C4 relayed Derrick's19:02 report: PlaylistPreview→first song→Preview errors/toasts. The human tab's exact runtime/footer was not captured. Root4452985/UI8f built23:59:49Z was the then-reported public retest target, not verified identity for that human observation. This lane has no human browser playback trace or exact toast text; do not attribute private331/UI8b results to the public target either.

At00:23Z, actual GET /v1/playlists/daily returns200, Heavy Metal Friday, daily-2026-12-11; first record is beatsaver:63ea, Sabaton - Primo Victoria. Public BeatSaver GET /maps/id/63ea returns200 with Published hash d18d33e15faab989cc67b7a1ce0b03950295764f and previewURL https://cfcdn.beatsaver.com/d18d33e15faab989cc67b7a1ce0b03950295764f.mp3. The exact URL returns206 for a256-byte range and200/162703 bytes for a full GET, audio/mpeg, valid MPEG header. Both responses have NO Access-Control-Allow-Origin. No audio was persisted.

## Expected behavior

Stream that exact published preview directly, not a guessed/rehosted/generated source. One acknowledged Play/Stop owner, stop on Close/song change/Workout, and live Music gain. Paid uploads retain their existing package audio and signed access with source dB and a bounded10-second excerpt. Missing preview disables with the existing reason contract; a network/CORS error is not missing metadata. No raw developer toast, new warning UI, PCM/reencode/proxy or Workout fallback.

## Execution path and root cause

Actual daily→beatsaverDetails→catalog Published metadata→toMenuPlaylist previewUrl/versionHash→resolveSongAudioPreview returns exact URL→createSongAudioPreview creates HTMLAudioElement with crossOrigin=anonymous, attaches createMediaElementSource and a GainNode, then media.play(). Anonymous mode requires a successful CORS response. The actual published MP3 has no CORS grant, so this service requests a mode the source does not support. Merely removing crossOrigin while retaining Web Audio would produce a tainted/silent media source rather than repair playback.

This is source plus live-network evidence of the incompatible boundary, not a personally captured browser failure or audibility claim.

## Alternative hypotheses and unknowns

Missing/unpublished preview: contradicted by actual Published metadata and200 audio response. Wrong map/name: contradicted by actual current Daily record. Invalid media: MPEG header and audio/mpeg contradict a missing file; actual browser decode still requires Parent's check. Autoplay/context restrictions: possible additional cause, not established without a native browser trace. Native UI handler/state: not yet implicated; preserve app custody. Exact human toast, physical listening and current built Play/Stop remain unknown.

## Why previous checks missed it

Existing media tests use deterministic native-port doubles and example URLs. They verify lifecycle/gain/metadata but cannot expose this real CDN's absent CORS grant. No prior fix was attempted by this lane. Read-only live GETs, not a replacement audio URL, establish this case.

## Minimal reproduction and proposed verification

Actual current Daily first record63ea→its Published previewURL→anonymous CORS media mode. Before product changes, add an opt-in live-network source regression using real Daily and BeatSaver metadata plus this exact published response, then assert the real service does not require a CORS/WebAudio media route for provider previews. Keep deterministic lifecycle and positive-dB hosted tests. Node boundary checks cannot prove browser rendering/playback; Parent must record actual Preview playing and stopping after normal cohort build and get fresh review. Video signal alone is not audibility.

## Recommended minimal fix / execution plan

1. Use ordinary direct HTML media playback and live media.volume for BeatSaver's unmodified0dB published previews. Do not set crossOrigin or attach Web Audio to that element.
2. Retain the CORS-capable Web Audio/GainNode route for paid hosted package audio, where positive source gain matters. A mode change needs a fresh element because createMediaElementSource permanently captures the previous element's output; still stop/unload the previous owner first.
3. Keep ownership/ACK/bounds/subscription cleanup unchanged. Normalize preview failures to a usable athlete message in the owning service. No app/index/export coupling is expected.
4. Run focused source/live-network checks, commit only service/test/diagnosis, and hand off for Parent's real current-build movie/review. No Vite/config/archive/build/browser/hardware/new actors/models/jobs are authorized here.

## Debugging record

Problem: actual first Daily published Preview errors.
Observed symptom: human errors/toasts; live MP3 lacks a CORS grant.
Root cause: service forces anonymous CORS plus Web Audio on a direct provider preview that has no CORS grant.
Evidence: actual Daily63ea/Published hash/MP3 GET200 and206, no ACAO; song-audio-preview.js80–83.
Failed approaches: none; removing crossOrigin alone would leave a silent Web Audio source and is rejected.
Corrective action: direct native provider media volume; preserve hosted Web Audio gain on a separate mode-owned element.
Verification test: real live metadata/response plus service boundary, existing lifecycle/upload gain tests, Parent built Play/Stop movie and fresh review.
Related files/components: song-audio-preview.js, api-content.js, catalog.js, integration-song-audio-preview.test.js.
Remaining uncertainty: actual built browser decode/autoplay/physical audibility; no installed acceptance yet.

## Delegated .33 API phase-toast follow-up

Parent/9f explicitly handed off only api-content.js's `say("Preparing song on server…", 0)` at19:43. The existing actual ordinary guest cache-miss test records notifications and existing queued job progress. Requiring no extra phase toast reproduces the failure: notes contains exactly that phase string instead of []. Expected behavior is unchanged preparation/poll/import and progress, without a redundant athlete toast.

Cause: this direct call publishes the same internal phase already represented by songProgress/Between. No prior corrective attempt; the old test explicitly expected the redundant notification. Minimal correction is delete only this call and assert notes=[], retaining queued progress and exact request/import assertions. Keep the public prepareApiSong argument plumbing stable rather than widen a single-call deletion into coupled caller changes. Existing real preview failures still need the c0f2993d athlete-safe error and current app per-preview error callback; no generic global error mute is requested. App stays9f; index staysa6. Actual built absence of redundant phase notifications remains Parent's affected-flow check.

Applied exactly the direct-call deletion. Full API + media regression run passes111, fails0, skips1 opt-in live-network case; that live case already passed explicitly in the original105/105 run. The actual ordinary guest cache-miss case now records notes=[] while still observing queued progress, final chartKey, two package reads, one pick, one poll and one verified provider ZIP. Source syntax and scoped diff checks pass. Current app1057 still publishes per-preview `vertical.error` and the safe preview error notification; this lane did not edit it or request a global mute. All foreground checks ended, no background jobs.

## Observed Host positive-gain fixture follow-up

Parent reports actual combined Host test failure at integration-round5-host.test.js744: expected0.9976311574844398, actual1. Reproduced that exact assertion before changes. The fixture's map has no provider (the implicit BeatSaver class), but its hand-made resolved source claims gainDb6/maximumSeconds0. Production resolveSongAudioPreview23–42 instead returns gainDb0/maximumSeconds0 for every non-upload provider; only provider=upload reads a validated existing package's gain and returns a10-second excerpt. The unused GainNode test object stays1 because the correct direct-provider route never constructs it; native media.volume receives the actual Music callback value0.5.

Expected behavior: keep direct no-CORS provider gain0 and genuine hosted positive dB; do not normalize gain to1 or weaken the expected multiplication. Root app1053–1055 passes the map and paid status to its API source resolver, a fresh getAudioMixSnapshot().musicVolume getter, and the audio mix subscription. The Host fixture bypassed that resolver and replaced subscription with a no-op, so it also lacked a real live-update assertion.

Minimal verification/fix: repair this case as an actual provider=upload/mapId/id DTO, resolve its existing synthetic package/signed grant through the production resolver with a validated+6dB manifest and10s bound, preserve the exact gain multiplication assertion, then invoke the subscribed callback after a real fixture mix update and assert an above-unity gain. Also strengthen the existing media positive-gain case to use the production hosted resolver. No product/app change is justified by this demonstrated fixture mismatch. Other hypotheses (stale Music callback or lost hosted gain) are distinguished by those assertions. No browser/build/staging is used; incident-priority tabs stay untouched.

Result: exact Host case now passes with its original Music*10**(6/20) expectation unchanged. Its upload DTO resolves through the production resolver to validated gainDb6/maximumSeconds10; live mix change to0.75 yields1.4964467362266597 (>1), with media.volume1 and anonymous CORS only on this hosted Web Audio route. The media positive-gain test now uses the same production resolver rather than a hand-written source. Full affected `node --test test/integration-round5-host.test.js test/integration-song-audio-preview.test.js` passes125, fails0, skips1 opt-in live-network test (previous actual-live proof unchanged). This includes the provider resolver's exact gain0 contract and no-CORS direct media path. Scoped diff passes; all checks ENDED. Only two test files and this diagnosis changed. No product/app/API/UI/pin/config/build/browser changes or new jobs/workers; this is source fixture correction, not new installed acceptance.

## Initial source results and handoff (c0f2993d)

Implemented only song-audio-preview.js plus its focused existing test file and this diagnosis. No API adapter, exports, app, index, supplier pins or presented UI changed. Provider previews now use the exact returned URL without crossOrigin or Web Audio; Music updates native media.volume. Hosted packages retain anonymous CORS, source dB gain, bounded excerpts and gesture-time context resume. Switching route retires/unloads the previous owner and creates an uncaptured element. Error.message is athlete-facing; the original technical error remains only as cause.

Before product edit: the opt-in actual Daily/catalog/published-MP3 regression failed on crossOrigin=anonymous, with actual63ea/hash/206/no-ACAO diagnostic. After edit: `AEROBEAT_LIVE_PREVIEW_TEST=1 node --test test/integration-song-audio-preview.test.js test/integration-preview-held-input.test.js test/integration-preview-v2.test.js test/integration-preview-acquisition.test.js` passes105/105, including actual current live GETs, native-port route/gain/ownership, paid positive gain, one-owner route transitions and existing public Close/song-change/Workout paths. Following the final bounded catalog-request timeout change, the affected media file passes16/16 again; those16 are a subset, not extra cases. Source syntax, scoped diff check and the existing JSDoc/public-import/component validators pass.

No managed/background jobs or new workers were started. All foreground checks ended. No browser, hardware, config import/archive, build, SDK pins, proxy or alternate audio source used. Network responses were inspected in memory only, not stored.

Parent next: normal combined candidate build, actual Heavy Metal Friday first song Preview Play→acknowledged Stop→Stop (plus Close/song/Workout stopping and live Music control), movie and fresh review. Verify no browser CORS/media errors. Video/playing state is not physical listening proof. .12.1 remains in_progress; no source-only DONE.

## Unavailable metadata display — Parent .12.2

The Root model previously emitted `audioPreview:null` when provider metadata was unavailable, so the public control disappeared. Parent keeps the control disabled with a generic “Audio preview is unavailable right now.” reason for nonremoved BeatSaver/implicit-provider records. Available previews, transient media/network failures, busy state, copyright removal, unsupported providers and upload entitlement keep their existing behavior. This does not claim a missing file or turn a failed media request into missing metadata.

UI92 confirmed the current8f public contract accepts only playing/enabled and is adding optional `PreviewAudio.reason` with disabled-hover support to its next coherent supplier. The Root addition is compatible display data, not a copied presenter. Source regressions cover the conditional and unchanged cases. Actual hover text/no-callback acceptance waits for that published supplier, a real affected build and the existing fresh review/video gate. No extra popup or warning is added.

UI92 published the coherent descendantc5dbdea204d32696b383bcad4dd202c59efa5a2f/tree934f67b52edad482e785684ba35e206de806d54b. Normal integration build succeeds. Its intentional native disabled-hover behavior retains the target (`disabled:false`) while rejecting selection through `selectionDisabled:true` and the existing blocked predicate. The first Root source run had155pass/3fail because three older assertions required `disabled:true`, which would prevent the requested hover. The actual callbacks were not shown to fire. Root corrects these assertions to require hover retention, selection blocking and no extra callback/pending owner change. Unknown capabilities, missing callbacks and global busy state still mute their targets. This is a contract correction, not permission to weaken the negative selection guard. The failed log is retained in `/tmp/aerobeat-current-p0-uic5db-20261211-2049/affected-tests.log`; corrected results are recorded alongside it.
