# Activate API songs before caching

Status: first implementation slice is source-ready;252/252 final coupled source checks pass. Parent native integration and timing acceptance pending. Owner: worker2e under Lead467/C4. Bead: aerobeat-web-assembly-fz8cg.15. Parent: `.plans/2026-12-08-daily-quest-p0.md`. Branch: menu-integration, start cd0ae7d6 after coherent bb998240.

## Outcome

Use existing public authoring/content validation to activate the exact final API song from memory. Remove package export and IndexedDB writes from the Workout critical path. Start caching only after genuine native gameplay START, never calibration/countdown. Cache failure must not stop play.

## Bounded execution

1. Confirm the actual public final-package/audio/annotation contract and normal Root native selection/audio path. Identify a genuinely missing SDK primitive early rather than inventing trusted handles or validation bypasses.
2. Implement the smallest direct in-memory activation in allowed Root source: index, integration api-content/package-import-worker, service-graph. Preserve recipe identity, cancellation and exact run ownership, prior selection/error recovery and preview independence. No app, SDK, pins, models, clock/judge, 120-second timeout or browser/build/prep changes.
3. Exercise relevant existing source tests plus one observed no-IDB-before-native-START regression through genuine public package validation. Review and commit explicit owned files. Parent then integrates and measures real Quest after this change.
4. Document exact residual costs and remaining native check. Single validation/decode reuse is approved next, not required to expand this first slice.

## Acceptance boundary

Source tests are not physical performance acceptance. Parent measures Workout to countdown under3seconds excluding intentional countdown, no frame above50ms, and EnterVR to first native menu frame under1000ms, separating permission time. No browser/hardware actions in this lane.

## Source-ready result — December9

- `src/integration/package-import-worker.js` now also prepares genuine in-memory wrappers with public validation/hash/annotation-binding operations. Original chosen-package hashes/bindings validate before final shared audio is attached; final bindings are validated again. No AEROPKG1 export, storage write, fake handle, schema backfill or SDK change occurs in this path.
- `src/integration/api-content.js` uses native memory preparation without changing selected request/final-identity checks or server-final audio. The ordinary older-host worker boundary remains unchanged. Preparing a next song does not refresh the currently playing selection.
- `src/index.js` retains only current/incoming families, publishes honest memory choices without package keys, and uses normal direct content/audio/configuration plus public sibling loading. Consumed next-song work binds to the exact foreground deadline before either VR or flat native selection; that signal reaches content validation and audio loading. No service-graph change was needed: memory packages never pretend to be persisted handles.
- Cache starts only from actual native `syncContentPlayback` seeing matching Play/playing, not calibration, requestStart or countdown. It runs once without returning a transport prerequisite. Only a copied song is transferred, preserving active/shared bytes. Success reads real persisted library metadata and replaces only its matching memory row; failure records a cache outcome through import_changed without changing page errors, content, audio or gameplay.

Validation: focused public-package helper36/36; Root native memory/cancellation/cache checks77/77; coupled Root/API104/104. Four source checks pass: JSDoc, public imports, components and CV documentation. Final coupled command passes252/252 in34.4seconds: `node --test test/integration-api-content.test.js test/integration-package-import-worker.test.js test/integration-next-song.test.js test/workout-modifiers.test.js test/webcam-played-input-binding.test.js test/authored-transition-runtime.test.js test/integration-song-preparation.test.js test/integration-run-recipe.test.js`. Actual TAP is `.tmp/memory-final-source.tap`; the earlier stable Root/API104/104 TAP is `.tmp/memory-activation-root-tests.tap`. No build/browser/preparation/publication was run.

Broader existing suite:232/234. Two unrelated baseline harness failures are retained, not hidden or fixed: Preview paid/active admission fixture now admits a Flow run then lacks setWorkoutModifiers; disconnected-teardown fixture lacks the already-existing cancelBodyTracking method. App and Preview fixture match HEAD, and teardown failure was reproduced using HEAD index source. An intermediate final coupled run caught the QA fixture while its new post-cache publication setup was still being corrected; stable Root/API104/104 passes afterward.

Remaining boundary: Parent owns the real coherent build and Quest timing/flow check, then closes fz8cg.15 on native acceptance. Initial background library scanning, repeated validation/JSON cloning and native audio decode are still present. No single-validation/decode reuse or performance-budget pass is claimed; that is the next approved slice after measuring this change.

## Actual Quest r2 baseline attribution — December9, 20:42 ET

**This is the old persisted r2 path, NOT memory-r4/r5 performance acceptance.** Parent recovered the empty session with public stop, completed genuine admin/onboarding and consumed actual Daily/Boxing Workout. Review inputs are SCRIPTED; native session/frames, public audio decoder and actual API traffic are real. Read-only attribution changed no product, build, device, SDK or test. Inputs: `.tmp/quest3-manual-r2-workout.trace.json`, `.tmp/quest3-manual-r2-workout-performance.json`, `.tmp/quest3-native-select-preview-workout-cta.json`. Frozen assets were read from `dist-dec9-xr-gate-r2/assets/`; no source maps were available.

### Exact observed wall times

CTA consumed6380154.8ms; countdown starts6401690.2ms: **21.5354seconds**, failing the3-second target. First observed countdown6401819.6 is129.4ms later, not the countdown's start. CTA→decode16.2833seconds; observed decode1.6457seconds; decode→countdown3.6064seconds. Intentional countdown is separate and completes6404723ms.

Exactly **ONE** captured decode: AudioContext48k,13,385,755-byte Ogg, SHA256 `76721a3df55e553fd4290a0372f16affbc5262a14d4cd2c76d6bea91b6776254`,226.052229s/10,850,507frames. No offline or repeated-final-byte decode was observed. This does NOT justify an audio SDK reuse primitive. The reported decode span is wrapper/promise wall time, not decoder CPU; the identity probe submits a digest before calling the original decoder. The0.5ms maximum measures the postrender observer, not that hash submission or tracing overhead.

### Network is a serial6.09-second front section, not21seconds of CPU

From request→ResourceFinish: picks2.2744s, API package1.6081s (5,012,446B), BeatSaver metadata0.4968s, ZIP1.6557s (14,315,887B), all200. These four requests are nearly serial; ZIP finishes about6.0894s after CTA. Activity POST0.4069s/201 overlaps picks and must not be added. Fourteen gameplay/model requests arrive together later in about0.15s and overlap preparation; they are not fourteen serial waits. The postdecode blob range responses are about34ms/4ms and do not explain the3.6-second gap.

### Main thread, worker and garbage collection

Trace/performance clocks lack an explicit origin anchor. Matching the two uniquely large native frame gaps to XR tick gaps gives an approximate89,455,261ms offset; stage partitions below have millisecond-scale alignment uncertainty. Actual per-thread CPU is derived from monotonic `tts`/`tdur` endpoints, not sums of nested trace durations. CPU-profile self-times below are **sampling estimates**, not exact CPU measurements.

| Interval | Wall | Measured main CPU | Worker CPU |
| --- | ---: | ---: | ---: |
| CTA→decode |16.2833s|about8.06s|about5.31s in the captured6.81s worker interval|
| Decode span |1.6457s|about0.82–0.88s, running concurrently|native decoder CPU not captured by the JS-worker profile|
| Decode→countdown |3.6064s|about3.34–3.40s|import worker has ended|

These are overlapping CPU/wall observations, NOT additive critical-path durations. Main work includes ongoing XR rendering/input. In the predecode interval the worker's largest sampled work is canonical JSON generation2.436s, cooperative generator processing0.782s, hash-adapter/input handling0.525s, canonical data cloning0.357s and IndexedDB put submission0.160s. This is the existing multi-package export/storage path. The worker's1.533s sampled idle time includes several asynchronous/yield boundaries; it is NOT measured disk time.

**The two worst native frame gaps are largely contiguous main-thread IndexedDB result validation, not audio decode or one huge GC.** Five synchronous authoring callbacks occupy703.176ms wall/675.969ms CPU in the713.9ms gap; the next five occupy615.774ms wall/597.755ms CPU in the627.4ms gap. Individual callbacks are82–213ms. The frozen authoring wrapper at `api-content-lw043erW.js:2:84293` dispatches stored-record normalization; its canonical JSON generator `M`, structured clone `et`, and record validator `Ln` dominate these callbacks. The16 predecode callbacks total1.365s wall/1.319s CPU (the whole trace has26, totaling1.502s/1.453s). This is CPU in IndexedDB success handlers, not measured IndexedDB backend I/O latency.

Other observed main predecode work includes ZIP inflation after download and SHA fallback compression (about0.352s sampled self in compression); hashing, parsing and normalization are not audio decoding. Exact native IndexedDB disk/transaction time is unavailable: storage backend categories/stage marks were not recorded. Do not invent an I/O duration from worker idle or a callback's wall time.

**The apparent3.5-second “calibration” tail is overwhelmingly busy main-thread preparation.** The first observed calibrating/ready row is6398166.2; countdown starts3.5240s later. About3.34–3.40s CPU occurs between decoder completion and countdown. Frozen stacks show public content safe cloning/canonicalization, private-evidence traversal and `loadSiblingPackages`→`prepareAdaptiveSong`; asynchronous generator continuations lose some caller ancestry, so not every sample can be assigned exclusively to adaptive preparation. Largest sampled self costs include content canonical traversal0.429s plus its JSON routine0.147s, content safe clone0.308s, private-evidence traversal0.305s, authoring canonical JSON0.381s and structured clone0.194s. The state label alone does not prove a calibration timer or user-hold wait.

Main GC before decode:177 minor/major events,0.258s wall/0.214s thread CPU, max19.128ms. Import-worker GC:178 events,0.258s wall/0.205s CPU, max19.474ms. Postdecode main GC:108 events,0.171s wall/0.138s CPU, max16.076ms. GC is included in the CPU totals and must not be added again. The native trace still fails the frame budget:31 gaps>50ms, max713.9ms;1,942 actual updates/renders.

### Existing public first-note data and next check

Public content runtime `getSnapshot().resolvedEvents` contains sorted resolved authored events: eventId, variantId, chartId, centerTimestampMs and authoredBeat. Inspect the first actual note by its authoredBeat type; array element0 may instead be a hazard. At countdown completion compare selected content package/variant/chart/ruleset/recipe against public gameplay session IDs and timeline. Root public `game.getSnapshot().services.content` deliberately substitutes `resolvedEventCount` for the array: ready + positive count + matching IDs proves selected timeline data, not a particular note. Renderer aggregate counts and gameplay activeEventIds do NOT prove first-note pixels. No public first-note-visible/spawn-ready boolean was found; do not invent one or use private timing/render Symbols.

Smallest next slice: Parent's one permitted r5 native reentry/trace, retaining the same CTA/countdown/audio/frame measurements plus existing public selected event data at countdown end. Compare whether in-memory activation actually removes the measured worker export/storage and main persisted-record bursts. Only then select the largest remaining measured r5 CPU/network cost. Do not change audio SDK, calibration timers or trust checks from this old-r2 baseline. If reentry fails, retain this baseline and make no physical-memory performance claim.

## Actual R5 comparison — December9

**R5 is faster but still fails both budgets; cold memory activation is not demonstrated.** Inputs: `.tmp/quest3-native-r5-admin-boxing.trace.json`, its `-performance.json`, current native-input artifact and retained r2 baseline. Build37f8d048+, genuine admin/fresh measured body profile4, SCRIPTED controller input. Guardian recovery preceded onboarding, outside this Workout interval. This analysis performed no device/product/build/test/fixture action; Parent's fixtures226 remain untouched.

| Interval | R2 | R5 |
| --- | ---: | ---: |
| Native press→logical countdown |22.069s|14.7797s|
| Consumption→logical countdown |21.5354s|14.2440s|
| Consumption→decode |16.2833s|10.6695s|
| First decode wall |1.6457s|1.5793s|
| Decode completion→countdown |3.6064s|1.9952s|
| Main CPU before decode |~8.06s|~5.64–5.65s|
| Main CPU after decode |~3.34–3.40s|~1.86–1.87s|

Consumption3660970.3/countdown3675214.3ms:7.2914s/33.9% faster, still11.244s over target. Import worker starts3678396ms, AFTER first playing/countdown completion3678227.8; its CPU is not first-countdown preparation. Main CPU during decode is~0.98–0.99s concurrently. CPU uses thread `tts`/`tdur` endpoint bracketing, not nested-event sums; inferred trace offset~96,701,087ms has millisecond-scale uncertainty. Sampled self-times below are estimates, not exact CPU.

### Top three remaining blockers

1. **Serial supplier traffic:** picks1.6809s → API751f package1.5943s/5,012,446B → BeatSaver metadata0.5918s → ZIP3.8285s/14,315,887B. ZIP arrives~7.773s after consumption versus~6.089s in r2. Activity0.396s and fourteen model downloads~0.20s overlap other work. Never add CPU/network wall durations together.
2. **Large synchronous canonicalization burst:** inside the792.6ms frame gap, successive RunMicrotasks occupy686.140ms wall/665.698ms CPU and93.840ms/91.007ms. The first includes~440.484ms sampled canonical JSON `E` (frozen api-content-BrizgUAM.js, zero-based1:14278), hashing/encoding/GC. R5 has no authoring FunctionCall>50ms before decode: do not relabel this as r2's IDB callback burst or measured disk latency. Other predecode work includes ZIP inflation and~0.326s SHA compression. Predecode GC0.206s wall/0.169s CPU, max16.305ms, is secondary.
3. **Postdecode main-thread content preparation:**1.9952s wall/~1.86–1.87s CPU. Frozen integration-BaiBUS9t.js sampled self: canonical traversal Jl0.502s, private-evidence traversal Ru0.315s, safe clone s0.291s, canonical JSON stringify ire0.146s. This is busy validation/cloning, not demonstrated calibration waiting. Postdecode GC0.093s wall/0.075s CPU is included above. Storage backend I/O and native decoder CPU remain unmeasured.

### Cache path and later decoder

Initial PUBLIC content source is persistence_handle/IndexedDB, key `ab-songpkg-neon-eyes-b5851ccf52b7-easy@6f5761a87cce`, with audio already ready. First playing retains that Neon Eyes package. Its first AudioContext48k decode is the SAME13,385,755B/SHA76721a3d…6776254 as r2, via loadSelectedAudio→performSelectContent→selectLibraryPackage. Root5756–5776 supports BOTH memory and persisted branches; that method name alone proves neither. Retained persisted identity and no captured preparer worker before countdown do not demonstrate a cold memory-family activation or a new data-readiness transition.

Later OfflineAudioContext3684335.8ms is DIFFERENT7,540,293B/SHA451e408416e1a10a62da6e87b299cd48876436dad4ce77c5f7a3bce226cd7643,44.1kHz, in API authoring/render preparation; completion is NOT recorded. Next picks starts3678280.2/finishes3679775.5;35766/package starts3679789.9 but has NO response/finish. Thus the offline bytes cannot honestly be bound to35766/“next song.” Different-byte API preparation is proven; exact operation/song association remains unproven and could be outstanding751f work. No same-audio duplicate or new SDK reuse primitive is demonstrated.

### FirstNoteData and remaining gap

Sample3678262.4 is34.6ms AFTER logical countdown completion3678227.8, gameplay playing/timeline0,209 resolved events with matching Neon Eyes Boxing IDs, but firstNote:null. Authored types are boxing actions (hook_left, straight_left, etc.), not a generic note token: the observer's missing match is not a product missing-note assertion. This proves selected resolved DATA, not first-event identity/time, pixels or audible output. Observed audio-playing3678297.7 is a state observation, not an audible capture.

Whole-capture gaps>50ms31→23 include unequal poststart windows; consumption→countdown26→13, countdown2→1, postplaying3→9. Worst gap worsens713.9→792.6ms. Do not charge later worker/API preparation to first startup or call either budget passed. Remaining Parent question: why retained persisted content is selected while supplier material is reacquired, and whether a genuinely cold memory-family selection has actually been exercised. Target the measured supplier/canonicalization/content work, not audio reuse or an assumed calibration timer. No fixture or device recovery is authorized by this result.

## Approved product slice — off-thread memory preparation

C4's22:03/22:16 approval, Bead `aerobeat-web-assembly-fz8cg.19` (claimed, left open for Parent's built/physical acceptance). Root's public `prepareConvertedSong(bundle, song, source, options)` signature stays unchanged. It now calls the existing package-import worker's new `prepare-memory` operation instead of running the authoring helper on the render thread. The worker executes the SAME normal original/final package/hash, audio hash and musical-binding validation, cloning and collection identity calculation. It returns the real prepared family, without archive export or opening IndexedDB. No receipt/marker or semantic validation bypass was added.

Transport preserves caller audio and bundle. The reply transfers one worker-owned audio buffer shared by all returned wrappers and family.song; it omits the redundant original bundle/source, whose host references are restored for later ordinary caching. A constant-time preflight preserves the existing rejection of non-enumerable/accessor musical sidecars, which structured clone would otherwise erase/evaluate. Abort terminates the worker; graph/session ownership checks remain in Root. Cancellation also releases a still-pending native checkpoint. Real START and cache-after-actual-playing behavior are unchanged.

Changed product files: `src/index.js`, `src/integration/package-import-client.js`, `src/integration/package-import-worker.js`. Focused tests: existing `test/integration-package-import-worker.test.js` and `test/integration-next-song.test.js`. Native Root tests now use the actual client and production dispatch in separate Node worker threads, adapting only browser transport; normal public content/audio/configuration and nongating cache paths still execute. QA child3ded50cb added real transport/validation/cancellation regressions; final integration retained custody in this session. Current Preview cleanup methods were added to existing API mocks to match the parallel network owner's interface; no api-content.js/app.js edits.

Checks: `node --test test/integration-next-song.test.js test/integration-song-preparation.test.js test/integration-run-recipe.test.js test/workout-modifiers.test.js` **200/200**. `AEROBEAT_BROWSER_CHECKS=0 npm run check` passes all five normal static gates; browser console execution is explicitly skipped. `node --check` passes on all five changed JS files; scoped diff whitespace check passes. `node --test test/integration-package-import-worker.test.js test/integration-api-content.test.js` **79/79** (50 worker,29 API): **279/279 across both final commands**. Initial combined runs exposed stale original-audio reference expectations and missing Preview cleanup mocks in the method-only harness; these were corrected to test the actual returned shared audio and current public API. A parallel network-owner API test initially failed and is green in the final79/79 run. Logs: `.tmp/offthread-memory-root-final.tap`, `.tmp/offthread-memory-worker-api-final.tap`. No counterfactual run; no built/browser/physical proof claimed.

**Remaining costs and exact dependency:** structured clone/transfer delivery and normal Native SDK content loads still run on the host. In particular Root `performSelectContent` calls public `graph.content.loadPackage`/`loadPersistenceHandle`, and postdecode `prepareAdaptiveSong` calls public `graph.content.loadSiblingPackages`. Their independent canonical traversal/evidence scanning/cloning is owned by `@aerobeat/web-content`; worker-validated authoring output is NOT permission to skip those validations. Moving/reusing that normal native preparation requires the Content owner's worker-backed load/prepared-family API, not a Root-forged validation marker. No SDK repo or pins were changed.

Checked ready-source/reselection: Root already has exact owned next-family audio-token consumption in `loadSelectedAudio`; ordinary selection otherwise loads audio normally. Reviewed public getSource/getStatus/stop and preserved normal load/reset/scoring-clock behavior rather than treating readiness/sourceId alone as reusable identity. No new SDK audio primitive or audio shortcut. API-side acquisition/render work remains the network owner's scope. Parent must build the coherent tuple and measure actual cold-memory selection, countdown, worst frame and first-event pixels/audio on both headsets. Source tests are NOT physical budget acceptance. Frozen r5, devices, actors, fixtures, supplier preparation and builds were untouched.
