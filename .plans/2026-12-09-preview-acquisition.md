# Preview acquisition reused by Workout

Status: source ready for Parent integration/QA, December 9 22:55 ET. Normal build and physical comparison remain Parent-owned. Owner: Lead runner/source lane. Parent: session4672642e-3b18-4eaa-b364-1df9269fb221. Bead: aerobeat-web-assembly-fz8cg.20 (leave open for Parent build/device acceptance).

## Decision and next check

C4 approved Preview acquisition and independent request overlap at22:03/22:16. Actual r5 serial picks/package/metadata/ZIP took1.681/1.594/0.592/3.829s; ZIP arrived+7.773s. Start the first known Preview song's normal public BeatSaver acquisition early, retain only that owned raw source, and reuse it on Workout. Do not generate/select/import charts or freeze a recipe from Preview. The frozen Workout still performs normal entitled selected-v1 picks/job/metadata/package validation. After picks DONE establishes final identity, request package and metadata together, validating metadata before materializing/importing the response.

Next passing check: deferred normal vendor/API tests prove in-flight acquisition reuse, cancellation/replacement, ordinary failure retry, unchanged selected recipe/IDs and package+metadata transport overlap. This is source-only proof; Parent owns the normal build and actual Quest comparison.

## Scope and ownership

- Owned: src/integration/api-content.js, src/integration/app.js, focused API/host/next-song tests, this short plan.
- Ordinary child91d97501 implements only selected metadata/package overlap and its API tests; Lead implements Preview raw acquisition ownership and host wiring.
- Worker2e owns src/index.js and package-import-client/worker; do not edit them. Use existing vendor and prepareConvertedSong ports unchanged.
- No devices, actors, cloud, build, pins/supplier preparation, frozenr5 or temporary native script edits. Parent's244 fixture/session remains untouched.
- No new UI, warming gate, button lock, selected identity shortcut, guest paid bypass or receipt layer.

## Tasks

1. [complete] Implement raw first-song Preview acquisition/reuse and cancellation; overlap known selected transport after picks DONE.
2. [complete] Deferred request/reuse/changed-recipe/cancel tests, existing API/host/next-song regressions, syntax and normal source-only static checks passed.
3. [complete] Source results and exact owned commit boundary recorded here. Deliver commit/push verification in Bead notes and Parent handoff; leave Bead open for Parent acceptance.
4. [complete] Analyze Parent's frozen Quest3 r6 actual trace without product or runner edits; normalize retained gap windows and document remaining measured costs/clock uncertainty below.
5. [complete] Analyze Quest2 r6 with its exact paired clock mark; identify the new daily's actual codec costs and first-play memory state without changing product/QA/actors.
6. [complete] Analyze unmodified Quest2 r7 actual loading stall and equal phase/source metrics; preserve Parent's both-headsets-before-producer-fix sequence.
7. [complete] Analyze the last actual Quest3 r7 capture; separate collector timeout/CPU trace coverage from real product timings and native gaps, without rerunning anything.

## Documentation and validation boundary

This plan documents the source behavior and constraints. Parent owns the shared daily-Quest plan/README checkpoint and physical acceptance, so do not alter those unrelated dirty files. No build/device performance claim follows from unit tests. Discover exact existing commands from package.json; use node --test for focused source tests and normal static validators without supplier preparation/builds.

## Source results — December 9 22:55 ET

Implemented one cancellable first-song raw archive slot. Preview does not capture a draft recipe, read audio, submit picks, decode, import, select content or lock Workout. Normal Workout consumes the same pending/completed source once and links its operation signal. New Preview/back/navigation/account changes clear obsolete work. Only ordinary warm failures retry; AbortError never retries the joined operation. Server-delivered audio and denied selected jobs release unused warm work. Existing supplier/vendor and compatible prepareConvertedSong ports are unchanged.

Selected metadata/package GETs now overlap only after actual entitled picks/poll DONE identifies the final chart/digest. Metadata checks still precede audio/render/import; one real package response is reused. No early selected identity or chart substitution.

- Final command (bash-282, exit0): `node --test --test-reporter=spec test/integration-api-content.test.js test/integration-preview-acquisition.test.js test/integration-next-song.test.js test/integration-next-song-recipe.test.js test/integration-run-recipe.test.js test/integration-song-preparation.test.js test/integration-round5-host.test.js test/integration-calibration-app.test.js test/integration-package-import-worker.test.js test/native-continuation-feedback.test.js` — **456/456 PASS**, zero skips. Includes13 deferred Preview cases,29 API cases,21 Preview/run recipe cases and96 native host cases. Worker2e's85c4413a compatible worker changes are already committed beneath this source slice.
- `node --check` passed for all7 changed JavaScript files; `git diff --check` passed.
- `AEROBEAT_BROWSER_CHECKS=0 npm run check` (bash-276, exit0) passed jsdoc/import/component/console-source/doc checks. The existing browser console branch explicitly skipped; no browser was started.
- Existing VM fixtures were brought up to current public camera/teardown ports, retaining original runtime assertions. Recipe tests now separately cover stale free90/360 intent clearing to Off (rather than incorrectly expecting baseline Flow rejection). No runtime entitlement logic changed.
- Broader unrelated Preview UI run (bash-278) was322/355:30 old held-input fixture failures occur before interaction because current public kit requires scene.layers;3 existing Preview geometry checks also fail. Filed **aerobeat-web-assembly-121ri**; neither renderer/SDK nor those test files changed in this slice. No UI repair or gate weakening was attempted.

Source-only acceptance is recorded in this lane's native acceptance tracker: keys `preview-first-audio-reuse`, `selected-independent-http-overlap`, `preview-workout-host-cancellation` (**3/3 source functional rows**). This is not built/installed or physical Quest acceptance. No build, browser, device, actor, cloud, SDK repo, pins, temporary native scripts or Parent244 fixture was touched. Parent must build the combined normal source and remeasure both headsets. The <3s/≤50ms targets remain unproven.

Commit boundary: own API/app, API/Preview/recipe/native-host/teardown fixture tests and this plan only. Worker2e's mixed next-song test file was deliberately not staged here; their85c4413a includes the required VM compatibility ports.

## Actual Quest 3 r6 trace analysis — December 9 23:55 ET

Read-only analysis of Parent's `.tmp/quest3-native-r6-admin-boxing-performance.json`, `.tmp/quest3-native-r6-admin-boxing.trace.json`, their Daily/Boxing/Workout selection and entry captures, and `.tmp/quest3-native-r6-post-play-data.json`. Frozen integration-H2a_cUYH.js SHA256 is3673aa63d45c4487ed91c73e536ab6b10bcd188f4de4d49a98baf48432a3193c, matching Parent's r6 built from306ffa67/85c4413a. No product/build/runner/actor changes or new tests.

**Loading still FAILS3s; gaps still FAIL50ms.** Actual native Workout consumption979773.450 to SDK countdown-three timestamp989028.800 is **9.255350s**. The first observed countdown row989138.015 is109.215ms late and is NOT the onset. The non-overlapping native-clock wall intervals are:

| Interval | Seconds |
|---|---:|
| Consumption to native decode call985410.910 |5.637460|
| Decode call to wrapper finish987006.390 |1.595480|
| Wrapper finish to SDK countdown-three |2.022410|

Daily native consumption974949.965 to Workout consumption is4.823485s. None of the network/task/sample durations below should be added to these wall intervals.

**Gap rule:** assign each retained >50ms interval by its RIGHT endpoint (`at`) into half-open windows. Loading=[native consumption, SDK three); countdown=[SDK three, SDK complete992056.790); fixed postplay=[SDK complete, complete+5000ms). Boundary-crossing intervals remain assigned once, not discarded.

| r6 window | >50ms endpoints | Worst ms |
|---|---:|---:|
| Loading |13|185.705|
| Countdown |1|131.105|
| First5s after SDK playing onset |9|95.540|

The first loading, countdown and playing intervals cross their left boundaries; these are endpoint classifications, not claims that their entire duration lies inside that phase. The full retained r6 record has24 gaps/1080 native frames, including10 postplay endpoints through+5119.430ms; capture stop has no separate numeric timestamp. Postrender observer maximum is0.380ms. Recomputing r5 with SDK three3675214.300/complete3678227.800 gives13 loading endpoints/worst792.600ms using its queued-press left edge,1 countdown/worst127.200ms, and7 first5s-playing/worst82.500ms. The r5 file does not retain the exact native-consumption event, so its loading left edge is not fully normalized to r6. Its23 whole gaps/1533 frames and r6's24/1080 are unequal windows, NOT an A/B failure-count comparison.

**Actual resources confirm early single ZIP acquisition at network level.** Relative to first public BeatSaver map-metadata GET: metadata0→715.897ms; one14,315,887B ZIP796.017→2662.902ms; first picks POST5089.629→7549.267ms; matching751f package GET7551.302→9099.375ms. ZIP finishes2426.727ms before picks starts. No repeat first-map metadata/ZIP request appears after Boxing selection or Workout; this is consistent with the owned Preview join, not an independent in-memory pointer receipt. There is **no selected metadata GET, selector query, or polling request in this trace**: the observed baseline Boxing route submits picks then the ordinary package. Do not claim this device run exercises the selected-v1 metadata/package-overlap branch; that branch retains source-test evidence only.

**Remaining costs and clock limit.** The trace identifies LINUX_CLOCK_MONOTONIC but supplies no page timeOrigin/clock-sync or paired user-timing marker. Exact conversion to page/native timestamps is unproved; do not assign trace tasks to the native loading/countdown windows or claim an exclusive CPU/network decomposition. Within the trace's own clock, picks→package finish spans4.009746s (picks2.459638s, package1.548073s,2.035ms issuance gap), on the normal causal path before decode. The first preparation-worker profile spans895.160ms; worker T has466.433ms self-sampled time, not main-thread blocking. Main worker-reply i.onmessage is57.100ms wall; its location has53.835ms self-sampled time. Client Pe.o has42.521ms self-sampled time. These remain observable handoff costs despite worker offload.

Between package finish and the first blob resource (a trace-resource interval, NOT a native phase), main RunMicrotasks includes102.145ms; shader activation getProgramParameter totals79.951ms self-sampled time; GC66.492ms; recursive minified s/vs/Cc locations75.825/58.706/38.619ms. Thirteen gameplay GLB requests overlap in a roughly101ms span, not thirteen additive downloads. After first blob, main RunMicrotasks reach106.427/102.093/94.027ms and tick110.753ms; minified vs/Cc/s have505.385/328.832/274.582ms self-sampled time across that broader interval, plus176.613ms GC. Names are not symbolicated enough here to call those confirmed serialization or to put them all in the2.022410s postdecode interval. The206.327ms tick near Preview acquisition is outside the post-picks task list and must not replace the measured185.705ms Workout gap. Remaining measured buckets are the predecode service/worker/handoff path,1.595480s native decode, and2.022410s native selection/start-to-countdown wall time; the last is not proven to be all CPU.

**Audio/data scope:** document-start decode records show Neon hash76721…6254 exactly once (13,385,755B,48k). Boot Shivers CDF628…8bdd, later Offline451e…7643 and nativeA212…a92e are different encoded bytes, not evidence of a lifetime same-byte duplicate decode. The23:38 postplay capture shows natural song2 Shivers playing with195 resolved events, memoryFamily cacheState=stored and active package present; subsequent data shows paused_manual. These are real event/audio-clock facts, not audible or pixel acceptance. Parent retains physical QA, claims and actor cleanup.

## Actual Quest 2 r6 — December 10 00:25 ET

**Cause: a cold codec download followed by real FFmpeg/Vorbis worker execution, not a29s main-thread freeze.** The daily rolled to2026-12-10: actual first song is **Stay Gold**, BeatSaver b769. This is a different track/cache context from the previous day, NOT same-audio A/B. Analysis uses `.tmp/quest2-native-r6-admin-boxing-performance.json`, matching `.trace.json`, selection/entry captures and `.tmp/quest2-native-r6-post-play-data.json`; no new product, imports, tests, actors or device actions.

**Clock alignment is proved for this capture.** Exactly one blink.user_timing event matches recorded `quest-native-clock-anchor:quest2-native-r6-admin-boxing`. Its trace timestamp10563337918us and actual mark startTime600791.630ms give **page/native ms = trace us/1000 −9962546.288**. The event's own startTime also matches. This does not retrospectively align the earlier unanchored Quest3 trace.

Consumption615320.545→SDK three655149.410 is **39.828865s**, comprising pre-native-decode34.805330s, native decode1.991425s, postdecode-to-countdown3.032110s. First observed three655305.655 is156.245ms late, not onset. After raw Offline decode finishes620495.485, the interval to native decode650125.875 is **29.630390s**. Actual aligned costs inside it:

| Observed boundary | Actual page-clock interval | Elapsed |
|---|---|---:|
| Cold32,232,419B FFmpeg WASM request (not cached; response Cache-Control:no-store) |623176.885→638888.630|15.711745s|
| Main encoder function inside a long microtask |microtask638895.085→639138.793|243.708ms wall|
| FFmpeg worker self.onmessage |639205.490→647891.551|8.686061s wall|
| Preparation-worker profile capture |648145.291→649262.753|1.117462s|
| Main worker-reply i.onmessage |649187.840→649261.665|73.825ms wall|

Worker samples show8.397513s self-sampled WASM, including stacks `Module._ffmpeg→exec→worker self.onmessage`; the frozen actual `vorbis-encoder-cgfNErUg.js` explicitly runs f32le input through libvorbis to out.ogg. This supports encoding attribution, not an inference from two decodes. The main encoder function also has231.022ms self-sampled time across its calls; its actual code includes PCM channel interleaving. No separate WASM compilation duration was captured. Fetch completion, task wall durations, profile spans and self-sampled times are different/partly overlapping measures: **do not add them**. Main postraw→native samples include12.952s idle and7.661s unsymbolicated program time; the worker carries the codec execution.

The post-native-decode3.032110s also has real main-thread work: recursive minified vs/Cc/s/Xte self-sampled792.924/466.911/388.023/213.453ms, plus171.264ms GC, with microtasks150.711/116.913/103.430/95.744ms. Those names are not fully symbolicated here; do not label the whole interval as encoding, serialization or a fixed calibration wait. Independently, early acquisition works: one b769 ZIP completes610514.066, **4.806479s before Workout consumption**. Normal picks615464.625→617281.486 then package617283.499→618769.056 precede raw decode; no first-song selected metadata GET is present.

**Same gap rule as Quest3:** assign retained >50ms gaps by RIGHT endpoint into half-open windows. Loading[615320.545,655149.410): **21/worst257.580ms**. SDK countdown[655149.410,658178.205): **1/worst188.275ms**. Fixed first5s-playing[658178.205,663178.205): **11/worst104.770ms**. Each phase's first interval crosses its left edge and is retained once. Whole42/3657frames includes20 postplay endpoints. The339.460ms whole-record maximum ends667424.280, **9.246075s into playing**, outside the fixed first5s window. CPU trace ends near660315.059; do not assign later gaps to a CPU cause absent from that capture. All still FAIL the3s/50ms targets; unequal whole windows are not an A/B comparison.

**First play and audio identities:** firstPlayingData is Stay Gold with **303 resolved events**, not209. The actual five-difficulty memoryFamily includes the active Easy package; cacheState is **pending at first play**, then **stored** in the later capture. The raw first-song Offline call is3b8b3a…00ca,9,870,948B/44.1k,618835.490→620495.485. Final native call is55e602…4a0f,5,694,720B/48k,650125.875→652117.300. These are two codec decodes of **different encoded bytes**, not a same-byte duplicate. Boot native Neon76721 is unrelated old-library content; later Offline de5c is next-song work, not first-song duplication. No audible or pixel proof.

**Entry separately FAILS1s before pixel acceptance:** trusted input362611.235→first two-view postrender363721.410 = **1110.175ms**; gate release363810.015 = **1198.780ms**. No human permission wait is attributed. These entry events precede the loading trace, so no loading-profile CPU cause is assigned to entry. Parent owns R7 evaluation, claim/actor cleanup and reporting; this lane made no volume/mute/API/browser/cloud changes.

## Actual Quest 2 r7 — December 10 00:51 ET

**The772.950ms worst gap is LOADING, with captured main-thread family-preparation/handoff work.** It spans721410.620→722183.570. Main worker reply `i.onmessage` runs721425.519→721580.802 (**155.283ms**), then RunMicrotasks721581.930→722175.589 (**593.659ms**). Within that gap, recursive helper `s` has401.745ms self-sampled time under `prepareConvertedSong→preparePackageFamily→dc→es→ts→s`; worker reply has118.366ms sampled and GC73.462ms. These identify the actual normal prepared-family path, not FFmpeg or a guessed single772ms function. Recursive helper semantics remain unsymbolicated; task wall time, nested GC and samples must not be added. The capture's postrender observer maximum is1.030ms; sampled worst-gap ancestry is not the probe, although this does not measure every possible inspection cost.

Analysis uses `.tmp/quest2-native-r7-admin-boxing-performance.json`, matching `.trace.json`, entry and `.tmp/quest2-native-r7-admin-boxing-post-play-data.json`. Unique exact paired mark `quest-native-clock-anchor:quest2-native-r7-admin-boxing` has page startTime677167.360ms and trace11851992017us: **page/native ms = trace us/1000 −11174824.657**. First observed countdown728510.205 is151.220ms later than SDK three728358.985.

Both runs use Dec10 Stay Gold/b769,303 events and raw hash3b8b3a. Final derived encoded hashes differ (r6 55e602, r7 b402), so this is same-raw-source comparison, NOT same-encoded-byte A/B. Normalize both to decoder **doneAt**, not the observer's finishedAt:

| Consumption→SDK three, seconds | r6 | r7 |
|---|---:|---:|
| Before native decode |34.805330|31.551355|
| Native call→doneAt |1.991400|2.026450|
| doneAt→SDK three |3.032135|0.156630|
| Whole interval |39.828865|33.734435|

The r6 native/post values differ by25us from its prior finishedAt-based report. R7 native doneAt is728202.355; finishedAt is15us later. The smaller postdecode interval is real, **not elimination of preparation work or whole-performance PASS**. R7's normal `content-preparation-worker-D8eEZSNG.js` profile spans722263.518→726056.870 (**3.793352s**) before native decode726175.905; sampled worker Ye/hn/s consume566.684/443.431/393.189ms, with224.115ms GC and1.106s idle in that profile. Preparation/handoff has meaningful upfront cost; profile span is not all CPU or all main blocking.

Transport is not controlled: R7 ZIP is from cache (101.208ms), unlike r6's uncached1.522459s ZIP, though both finish in Preview before Workout. R7 picks/package spans1.178033/1.147852s versus r6 1.816861/1.485557s. The32,232,419B uncached/no-store WASM span is **10.456319s versus15.711745s**. R7 FFmpeg worker callback spans9.132130s with8.833731s self-sampled WASM. Client codec work remains observed; this analysis leaves all R7 fallback behavior unmodified. Do not attribute the whole6.094430s observed decrease to the SDK change or add these nested/overlapping network/CPU measures.

Same RIGHT-endpoint, half-open gap rule; first interval of each phase crosses its left edge and is retained once:

| Window | r6 >50ms count / worst ms | r7 >50ms count / worst ms |
|---|---:|---:|
| Native consumption→SDK three |21 /257.580|14 /772.950|
| SDK three→SDK complete |1 /188.275|1 /198.600|
| First5s from SDK complete |11 /104.770|10 /123.030|

R7 SDK complete is731364.755. Its whole31 gaps/3235frames includes16 postplay endpoints; whole-record counts are unequal windows, not an A/B count comparison. The worst loading gap worsens despite fewer threshold crossings. **Still FAIL3s/50ms.**

First Stay Gold data confirms five memory-family difficulties, active Easy and cacheState=pending; it does **not record a direct contentHandlePresent boolean**. Later postplay data is natural song2 **LIKEY**, stored, with `contentHandlePresent:true`; do not move that observation to first Stay Gold or claim its unrecorded flag was false. Entry first two-view postrender is944.055ms from trusted input (under1s), gate1015.180ms (over1s); neither is pixel/visible-menu proof. Parent's unmodified R7 Q3 run and both-headsets-before-server-final-OGG-fix sequence remain authoritative. This analysis makes no product/producer/import/runner/claim/browser/cloud/volume changes and does not wait for or poll Q3.

## Final actual Quest 3 r7 analysis — December 10 01:02 ET

**Product still FAILS3s/50ms; the collector also timed out, but startup was NOT180s.** Actual native consumption785607.040→SDK three804561.360 is **18.954320s**: pre-native17.358405s, native call802965.445→doneAt804433.290 **1.467845s**, then **0.128070s** to countdown. Use doneAt, not the observer finish30us later. First observed three804688.200 is126.840ms late. This is Dec10 Stay Gold/303 events/raw3b8, final derived2e4f: not same-encoded-byte comparison, nor same-track A/B against earlier Quest3 Neon.

Files are `.tmp/quest3-native-r7-admin-boxing-performance.json`, matching `.trace.json` and `-post-play-data.json`. The unique exact paired mark `quest-native-clock-anchor:quest3-native-r7-admin-boxing` matches page629104.855ms and trace111624235393us: **page/native ms = trace us/1000 −110995130.538**.

**Collector/coverage distinction:** waitFailure is `page.waitForFunction: Timeout 180000ms exceeded.`, even though later retained data has done=true. Arming628919.095→actual Daily780772.055 already consumed151.852960s of idle/pre-action time (mark→Daily151.667200s). Actual countdown, complete807582.700, first session-playing data807626.540 and subsequent playing row807700.420 are captured. Do not call the run an all-pass driver or infer180s product startup. CPU trace ends **809295.510**, only **1.712810s after SDK playing onset**, so it does NOT cover the entire first5s or the later whole-record worst gap.

The native observer record continues beyond the CPU trace: next Offline decode814343.785→815292.895 and retained gap endpoints through817926.440 are present, beyond fixed5s end812582.700. Applying the same RIGHT-endpoint half-open rule to that retained native record:

| Window | >50ms endpoints | Worst ms |
|---|---:|---:|
| Consumption→SDK three |11|617.220|
| SDK three→complete |1|162.835|
| First5s from SDK complete |4|105.000|

The first gap in each phase crosses its left edge and is retained once. First5s endpoints are807687.645,809359.295,810152.205,810465.775; only the first endpoint is inside the CPU trace. Whole22 gaps/2374frames includes10 retained postplay endpoints. **Whole worst722.380ms ends817926.440 (+10.343740s into playing), outside both fixed5s and CPU coverage. Its CPU cause is UNPROVED; do not label it the Q2 SDK helper.** Native gap coverage and CPU attribution are separate evidence.

**The covered loading617.220ms gap does have direct profile evidence:**799252.495→799869.715 contains main worker reply799256.651→799314.638 (**57.987ms**) and RunMicrotasks799315.076→799865.543 (**550.467ms**). Self samples show recursive `s`351.919ms under the same frozen `prepareConvertedSong→preparePackageFamily→dc→es→ts→s` chain as Q2, worker reply54.877ms and GC67.869ms. Thus this specific loading stall—not the later722ms gap—has normal prepared-family/handoff attribution. The following content-preparation worker profile spans799895.118→802864.373 (2.969255s), before native decode. Nested task/sample/GC/profile durations are not additive. Postrender observer maximum0.550ms is only that probe's measured cost, not a universal inspection-overhead bound.

**Handle evidence is direct here:** first session-playing data807626.540 has all five Stay Gold difficulties, active Easy, `contentHandlePresent:true`, cacheState=**writing**. Later data is the SAME Stay Gold/collection, **stored**, handle still present, actual audio clock79.952109s; it is not Q2's later LIKEY observation. No audible, pixel or human-controller acceptance follows. Parent owns normal stop/helper detachment379, restoration/claims, SDK cooperative-capture work and producer diagnosis. No rerun, collector repair, product/pin/import changes, browser/cloud/device/volume commands or new audit was performed; the existing actual FAIL data is sufficient.
