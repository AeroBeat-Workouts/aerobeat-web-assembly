# Native next-song failure diagnosis

Owner: audio/Root Lead a6f7a0b1, Parent467. Bead aerobeat-web-assembly-h17qu, discovered from0ruxr.5. Scope: Root next preparation/activation and worker/library import only when causally implicated; no app/runtime/hands/C19 edits. Preserve Audio07a8773 and Root6ae4562b. Status: actual causal boundary established; upstream selected Mixed generation fails HTTP500 before incoming package/native activation. No Root/Audio runtime repair justified.

## Current actual causal finding (supersedes earlier unknowns)

Real diagnostic evidence: .tmp/integration-e2e/public-20261211-173304/workout-entitlements-admin-on-vr-today-2026-12-11.json. The public integration-song-end event proves map63ea completed and next=a83b (lines769–775). Recipe: selected-v1/mixed/lane off/knees false. Parent/QA reports first63ea naturally completed252.373s; old1.3s abort is not this failure. Actual first-load.seekable.webm is299.16s,1280x800, no audio; do not infer audibility from that recording. Run overall54/55 FAIL, not all-four/5E acceptance.

Both actual POST /v1/picks responses for a83b are HTTP500, errorCode internal, failure.phase server, message exactly: "Rulebook Mixed needs 2 eligible real section anchors after knee priority; found 1" (JSON1698–1753). They return no chartKey/packageSha256. These observed QA requests are evidence only; this lane made no POST/pick/job/model requests. Operation.signal.reason (237–241) and sanitized console failure (759–766) match that server message. Root still exposes outgoing Primo source/completed state at245–248; incoming native source did not replace it.

Client/source classification: api-content.js303–312 submits/observes response and rejects non200/non202 immediately using new Error(serviceReason(response)); serviceReason276–279 selects response message/error.message. resolveSelectedSong331–353 cannot proceed to selected final identity/package acquisition until resolveSongJob returns. Therefore the browser stack is CLIENT propagation of an ACTUAL SERVER500, not a client Rulebook planner or Audio decode/descriptor/cache failure. next-song.js110–116 retries a cached ordinary background error once foreground, explaining the two failures across the outgoing natural song without implying two independent Root defects. App1712–1722 preserves the reason and logs it before generic recovery UI.

Owning repair: Backend/Rulebook selected Mixed generation/eligibility after knee priority, requested by Parent viaC4. This boundary does not identify the backend algorithmic fix. Do not forge anchors, weaken knee priority, substitute Flow, skip maps or alter native descriptors. Upstream owner needs exact map/recipe, two500 server responses and error. Verification after owning fix: same selector obtains a real done/final identity, then actual a83b activation and natural fourDaily+5E on new artifact. Parent owns authorization for generation/retry. No further packet-proof expansion or Root binding edits here. HUD96a66c07 is separate and awaits new-build DOM verification.

## Exact observed failure

Parent reports C4 human webcam ADMIN DailyMix:63ea audibly played and Flow/Boxing worked; song2 displayed "Couldn't load the next song." No actual failing next ID, underlying error/stack, exact recipe or installed artifact identity has arrived. The message alone does not identify a failing component. Historical155914 prefetched a83b in Daily Flow but never activated it; it does not establish today's DailyMix song2.

## Public cached GET observations (12:17 ET)

Authorized read-only GET /v1/playlists/daily returned200, daily-2026-12-11 Heavy Metal Friday, order63ea,a83b,b7aa,18cc. This proves the current public Daily response order, not that the human run consumed that same response/recipe. GET /v1/maps/beatsaver/a83b/package returned200 with ordinary v1 five-difficulty bundle, no musicalVariants field. Native manifest: original beatsaver/serverDelivered=false, song.egg, lead0.05/gain0, sourceDuration301.011973; audio SHA6079f93f1c6e2cca91c1bf56b723a21c8d4eb8a5681844b81c67ab221fde86d1, ZIP472fd28ea659d852ddf5f5fb9f8aac7678480d151d7d75b9197a3a540236029b. Responses saved only in ignored .tmp/native-next-daily-get.json and .tmp/native-next-a83b-default-get.json. No POST/pick/job/model request or mutation. The ordinary packet is NOT proof of the human Mix selected recipe cache.

## Expected behavior

All four Daily songs and5E must play sequentially with immutable original source bytes. Private preparation may warm N+1 but cannot replace N. Actual advance must use the same verified native family and normal Audio prepare/consume or fresh load contract. Source fixtures do not prove native next transport.

## Execution path

App playRunSong calls nextSong.take(run,map,via), then playLibrarySong. next-song.js joins matching prefetch or retries a failed background preparation once in foreground; consume executes only for a successful background slot. Errors are retained and thrown, not rewritten there. App's outer catch selects operation.signal.reason or thrown error. It emits existing console.error("aerobeat workout preparation failed:", preparationFailureDetails(reason, preparation.phase)) at app.js1717. This contains sanitized name/message/code/stage/stack/cause. The original error remains on run.preparation.operation.signal.reason; UI renders generic copy. No app change is needed to obtain the existing diagnostic.

API memory preparation reaches Root.prepareConvertedSong. Original BeatSaver manifests are verified, source identity compared and original encoded-family JSON fast path deliberately disabled. package-import-client delegates to prepareConvertedSongInMemory worker. Worker validates every original package/hash and selected annotation binding BEFORE replacing audio references with actual original byte SHA, then rehashes packages and annotation references. Original manifest is stored as a separate verified asset. Root warms normal Audio private prepare with the same songAudioSource helper as foreground load, including manifest playbackTransform and expected actual-byte SHA. Content prepares the native family before publication. Failed memory warmup rejects, so its exact Error matters.

On selection Root uses public content.loadPreparedPackage for the chosen package. loadSelectedAudio rebuilds descriptor from selected content bytes+manifest, consumes the owned matching audio token once, then falls back to normal audio.load if consume declines. Persisted next-family warming separately validates persisted packages/assets and can fall back to foreground decoding. Ownership cancellation can reject any stage; silence after completion is not enough to tell which branch ran.

## Most likely root cause

NOT YET ESTABLISHED. Generic UI copy spans fetch, original source verification, worker package validation, content preparation/selection and native start. There is not enough evidence to rank those stages honestly. No causal runtime patch is proposed until an underlying error or executable public-API counterexample is available.

## Alternatives / previous fixes

1. Incoming native descriptor/content binding or original manifest mismatch: test actual selected incoming packet through Root preparation and loadSelectedAudio with public Audio07; compare expected SHA/transform/package ID.
2. Ready cached API/schema/source download failure: existing sanitized error plus selected map/recipe and failing GET response identifies this; no new picks/jobs/POSTs authorized.
3. Cancellation/context/native media startup failure: same error plus phase and Audio status can distinguish it. Do not suppress AbortError or fake playing.
4. Source test harness gap: Native105 reportedly mocked hardware; existing Root memory fixture uses controlled audio. A source pass cannot disprove this actual failure.

Previous lead correction addressed a separately proven1.3s false-clock cancellation chain. It did not prove N+1 acquisition/activation. Existing frozenRC2 must not be blindly retried and original cache must not be repaired/mutated.

## Unknowns and minimal reproduction

Need exact current artifact, DailyMix map order/selected mapId+recipe, original error name/message/code/stage/stack/cause and preparation.phase. Parent requested to supply human console or2802 passive trace on NEW07 candidate, without touching Derrick's Pico Brave. Reproduction: existing ADMIN DailyMix run,63ea natural end -> Next -> capture actual failure. No API picks/models/jobs or synthetic human input here.

## Boundary control result (source only)

Added one focused test to existing integration-next-song.test.js. It runs actual Root.prepareConvertedSong -> public content.preparePackageFamily/loadPreparedPackage -> Root.loadSelectedAudio with canonical Audio07 imported explicitly through AEROBEAT_AUDIO_TEST_MODULE (no supplier pin change). Original fixture manifest+byte SHA+lead1.3/gain0 reach the real Audio private prepare/consume pair; consume occurs once and decode is not repeated. Native source adapter is constructed using deterministic media/context doubles. A fresh normal descriptor load is the control. Prepare/consume/fresh-load plus prepared and fresh native play assertions PASS. Broad next/worker/preparation batch:165 passed,4 cancelled on existing3s/5s time limits, exit1; not an all-green result. Isolated rerun: new native control and three cancelled cases pass4/4; existing newer-owner case still times out at3s (followed by missing expected AbortError after timeout), so no broad-green claim. No deadlines or runtime ownership guards changed. No real transport acceptance or actual human counterexample is claimed. The fixture has synthetic original audio, not the missing actual next packet.

The same focused test was also run with the ACTUAL public a83b ordinary cached JSON and verified original5,703,053 bytes acquired through existing acquireBeatSaverSourceAudio (original-byte SHA/ZIP identity verification intact). It PASSED1/1: actual Root and public Content preparation/selection plus Audio07 token consume and native adapter start, followed by fresh normal native descriptor start. Actual packet/bytes are not mutated. Decoder/media/context remain deterministic doubles; this validates actual default packet binding, NOT browser decode, natural playback, selected Mix packet or the human failure. Command uses AEROBEAT_NEXT_SOURCE_BUNDLE=.tmp/native-next-a83b-default-get.json, AEROBEAT_NEXT_SOURCE_AUDIO=.tmp/native-next-a83b-original.egg and AEROBEAT_AUDIO_TEST_MODULE=file:///home/derrick/.dsh/projects/aerobeat/aerobeat-web-audio/src/index.js with node --test --test-name-pattern='Root original next preparation' test/integration-next-song.test.js.

Read-only worker e9cf3228 confirms an additional existing public identity fact: window aerobeat-integration-song-end detail {index,map,result,next} is dispatched before map advance (app.js1799). Capture that event to identify incoming map, alongside the failure console record. Public game.getSnapshot().error may remain null because integration catches its own error; that is not proof of successful preparation. Deferred cache errors are caught privately and alone do not directly trigger generic preparation-error UI.

## Proposed verification and recommended fix

First collect existing sanitized console record and actual incoming ID. Feed that same ready packet and original immutable bytes through actual Root prepareConvertedSong -> content loadPreparedPackage -> loadSelectedAudio using public Audio07 private preparation port/normal load. A descriptor rejection versus clean prepare/consume separates binding from actual browser transport. Use the normal fresh descriptor path as control. Fix only the demonstrated owning stage, add a focused regression, then Parent new immutable build and real four+5E boundary QA. Until then, no runtime edit is justified.

## Debugging Record

Problem: actual DailyMix song2 failed.
Observed symptom: generic Couldn't load the next song after audible63ea.
Root cause: unknown; underlying existing diagnostic not yet supplied.
Evidence: human report + traced Root/app/worker source; historical a83b prefetch is not actual next activation.
Failed approaches: no next fix attempted; lead fix is preserved.
Corrective action: obtain existing sanitized error/phase and actual next ID; exercise public prepare/consume and fresh load pair.
Verification test: causal counterexample and new candidate actual sequential four+5E.
Related files/components: src/index.js, integration/api-content.js, next-song.js, package-import-client.js, package-import-worker.js, library-import.js; app read-only.
Remaining uncertainty: failing stage, recipe/map, original error and installed artifact.
