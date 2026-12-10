# R15 paired Quest diagnosis — KEEP at the measured graph boundary

## Decision and plain-English result

**Recommendation: KEEP the bounded two-credit delivery slice.** Actual graph delivery is shorter on both headsets: Quest2 1679.576→1184.179ms (~29.5%), Quest3 1342.949→1013.984ms (~24.5%). Whole Worker envelopes also shrink96.189/289.275ms. This reproduces at the intended transport boundary even though sampled work does not generally decrease. It is consistent with useful overlap rather than eliminated validation or materialization.

This is **not** an overall startup or frame-budget pass. Q2's much later workout start is dominated by acquisition and an ordinary post-family audio decode, not a17-second graph stall. Q3 preserves normal Audio.prepare but has less Preview lead and a longer remaining join interval; its action start also worsens. Both devices still fail every50ms phase budget. Keep the measured transport improvement without claiming it fixes remaining startup, activation or shader costs. One run per build/device limits causal precision; Parent owns the final decision and cleanup.

R15 uses Root `1db22b811342a1cc5409cd936158af31e9ac1c8e`, SDK `c36e4d7220e08ad638ca4f1b6b4b836852f150d3`, unchanged Root runtime `914950c0`, Renderer8f and Audio3a90. Compare with R14, not dropped SDKb1/R13. The actual Q2 capture is corrected native job112; the earlier job111 stopped before Daily and supplies no workout comparison. No readiness override or synthetic replacement flow is counted.

This is SCRIPTED native-clock evidence. No pixel, audible, human-controller, public-release or S1 acceptance is claimed. Every 50ms requirement remains binding. No tests, imports, builds, devices, APIs, source files, Beads or shared plan were changed by this analysis. This one evidence file is left uncommitted for Parent.

## Startup clocks

Milliseconds on each run's performance clock. The literal selectstart record is later than the harness's queued-press marker; do not substitute the latter.

| Q2 clock / interval | R14 | R15 |
|---|---:|---:|
| Harness queued press (not selectstart) | 139006.9 | 449471.0 |
| Literal ordinary-pc-selectstart | 139018.9 | 449484.7 |
| Consumed Workout action | 139562.6 | 450035.3 |
| Embedded countdown timestamp | 141570.7 | 467152.0 |
| First observed countdown callback | 141798.2 | 467263.2 |
| Embedded playing timestamp | 144597.7 | 470166.2 |
| Queued press → embedded countdown (legacy press convention) | 2563.8 | 17681.0 |
| Literal selectstart → embedded countdown | 2551.8 | 17667.3 |
| Action → embedded countdown | 2008.1 | 17116.7 |
| Queued press → observed countdown | 2791.3 | 17792.2 |
| Literal selectstart → observed countdown | 2779.3 | 17778.5 |
| Action → observed countdown | 2235.6 | 17227.9 |
| Intentional countdown, excluded from startup | 3027.0 | 3014.2 |

| Q3 clock / interval | R14 | R15 |
|---|---:|---:|
| Harness queued press (not selectstart) | 110641.4 | 263773.4 |
| Literal ordinary-pc-selectstart | 110653.5 | 263781.6 |
| Consumed Workout action | 111185.4 | 264326.0 |
| Embedded countdown timestamp | 114407.6 | 267815.3 |
| First observed countdown callback | 114585.2 | 267991.6 |
| Embedded playing timestamp | 117422.0 | 270845.9 |
| Queued press → embedded countdown | 3766.2 | 4041.9 |
| Literal selectstart → embedded countdown | 3754.1 | 4033.7 |
| Action → embedded countdown | 3222.2 | 3489.3 |
| Queued press → observed countdown | 3943.8 | 4218.2 |
| Literal selectstart → observed countdown | 3931.7 | 4210.0 |
| Action → observed countdown | 3399.8 | 3665.6 |
| Intentional countdown, excluded from startup | 3014.4 | 3030.6 |

The same queued/literal/action convention is recomputed from each raw JSON, not inherited from legacy press labels.

## Why Q2 starts late

Two acquisition rounds are visible. Their raw request paths are identified below without signed queries, headers or tokens. Trace events establish timing, not an unrecorded reason for reacquisition.

- Daily consumed at443604.5; Boxing consumed at446847.8; Workout consumed at450035.3.
- First `/v1/picks`443889.361→457379.206:13489.845ms. First package443904.448→448596.624; signing443904.971→447959.874; final647 GET447961.088→448856.416. Early final bytes therefore do not establish usable retained Preview preparation while the pick remains pending.
- Second picks453890.886→460859.540:6968.654ms. Second package453892.985→457547.642; signing453893.518→458132.042; final647 GET458133.290→458996.045. This final body finishes before the second pick.
- `prepareConvertedSong` first sampled460862.056, only2.516ms after the second picks completion. Worker begins461071.816.
- Worker finishes464877.001. Incoming decode starts464983.6 and ends467010.5. Countdown follows at467152.

The incoming decode stack is explicitly `loadSelectedAudio → performSelectContent → selectLibraryPackage`, rather than Preview `Audio.prepare`. Root's unchanged source only starts overlapping Audio.prepare when its `prewarmAudio` option is enabled. Thus the actual selected path here uses ordinary audio loading after family preparation; it does not show retained Preview-audio reuse. The recording does not label why the two acquisition generations were needed, so this is not a claimed retry defect or SDK-caused acquisition regression.

A nonoverlapping action-to-countdown accounting is3855.586ms until the second picks request starts,6968.654ms for that request,212.276ms from its finish to Worker start,3805.185ms Worker envelope,106.599ms to decode start,2026.900ms decode, and141.500ms to countdown:17116.700ms total. Other requests overlap these intervals and must not be added again. Request response waits cannot be split into proven server versus network CPU from this trace.

## Worker and graph-delivery comparison

All values below are milliseconds. Phase boundaries are first/last reconstructed CPU-profile samples, not new application readiness marks. “Nonidle” is sampled attribution, **not asserted thread CPU**.

| Q2 measured interval | R14 | R15 |
|---|---:|---:|
| Worker thread | 29600 | 4445 |
| Worker start → end | 136998.552→140899.926 | 461071.816→464877.001 |
| Whole envelope | 3901.374 | 3805.185 |
| Whole idle / nonidle | 1558.229 /2343.145 | 778.047 /3027.138 |
| Before graph wall | 2047.722 | 2409.054 |
| Before graph idle / nonidle | 215.914 /1831.808 | 104.054 /2305.000 |
| Graph sender start → end | 139046.274→140725.850 | 463480.870→464665.049 |
| Graph wall | 1679.576 | 1184.179 |
| Graph idle / nonidle | 1168.375 /511.201 | 462.041 /722.138 |
| Post-sender tail wall | 174.076 | 211.952 |
| Tail idle | 173.940 | 211.952 |

Graph wall improves495.397ms/~29.5%, while whole Worker improves only96.189ms. Before-graph work grows361.332ms and the tail grows37.876ms. Same-source pregraph variation is material: canonical Ze938.770ms inclusive versus759.514; nested Qe726.158 versus585.630; private-evidence walker498.485 versus367.483; validator Ft446.004 versus359.466. These overlap and must not be summed. The patch does not change these validation operations; one pair cannot assign their different runtime to a source change.

Actual R15 names come from Worker `CvCbptOM`, not assumed R14 minifier names. During the graph window: producer Fn209.503ms inclusive; nested encoder Nn150.621; message-request executor at1:95771 self347.293/inclusive358.156; beforeSend358.496 inclusive; native postMessage leaf10.863; Worker GC128.559. Corresponding R14 producer178.978, encoder147.012, executor self250.896/inclusive262.092, native leaf11.196 and WorkerGC50.358. Executor attribution includes promise/listener/message handling and opaque native work, not a pure structured-clone stopwatch.

Main graph accept271.491ms inclusive versus213.751; nested property callback168.489ms self versus126.376; handler203.655 versus167.010; graph-window mainGC173.924 versus154.405. These main/Worker values overlap wall and each other. The shorter graph interval therefore does not mean less total graph work. It is consistent with greater overlap despite heavier sampled work.

TraceId-paired graph-window messages: Worker→Main129 deliveries, queue sum453.771ms/max11.206; Main→Worker129 returns, sum136.213/max26.977. R14 has117/117 pairs, forward333.700/max66.531 and return12.183/max2.707. Counts include checkpoint traffic, not129 data chunks. These queues are nested/overlapping intervals, not additional startup wall or an exact credit-window saving. The trace does not expose batch payloads, credit occupancy or an exclusive32ms-active-wait stopwatch. Source-level correctness checks are not relabeled native acceptance.

## Audio, family and frames

Exactly one incoming OGG decode uses5694704B/SHA`647ff106179a1dcad8ea9c82bcf55a6c668643a4830de84790b7af8f5ac772b8`,464983.6→467010.5=2026.9ms. Different next-song SHA642a0d…/4914567B starts476040.6, after playing and outside its first5s; completion is absent. It is not duplicate incoming audio.

First-playing snapshot confirms the same five StayGold package IDs, collection8632ab7b…, normal content handle, active package included, cacheState=pending. Cache persistence is not the Start prerequisite.

Frame gaps are bucketed by their endpoint against actual action and embedded state timestamps; a straddling gap is not wholly inside its endpoint phase.

| Q2 >50ms count / max | R14 | R15 |
|---|---:|---:|
| Preview, before action | 8 /470.5 | 6 /539.6 |
| Loading | 2 /228.5 | 6 /204.5 |
| Countdown | 2 /268.2 | 1 /156.2 |
| First native5s | 9 /93.1 | 9 /120.6 |

All frame budgets fail. Main first5 CPU profile covers only2205.383ms of5000ms; captured program736.231ms/GC99.842ms are not full5s totals. Frame observer counts cover the requested interval.

Countdown shader-query work has moved in time: loading sampled nativegetProgramParameter124.410ms, countdown17.182ms. Renderer8f is unchanged; later countdown after long preparation provides extra warm opportunity. Do not claim the transport patch removed the driver cost merely because countdown is shorter. Activation spans different asynchronous turns, including464891.520/101.377ms before decode and467010.318/131.506ms after decode; comparing only the final turn to R14's189.373ms would be misleading.

## Q3 actual paired result

The same frozen R15 completes normal native job125 without reentry or source change. Unlike Q2, this run retains normal prewarmed Audio.prepare. One incoming647 decode263555.4→265140.0=1584.6ms overlaps the Worker. It finishes1640.946ms before Worker end, so it is not the final join blocker. R14's corresponding decode1574.9ms is similar. R15 decode ends814.0ms after action versus695.5ms in R14, principally reflecting later preparation lead rather than a materially longer decode.

Recorded acquisition is a single round: picks259741.549→262652.911, package259743.718→262876.488, audio-signing259744.699→262652.659; final647 GET262654.185→263495.809. All finish before action264326. `prepareConvertedSong` first sampled263518.132,22.323ms after final bytes; Worker starts263622.687. Thus the Q2 post-action acquisition/ordinary-load fallback explanation does not apply to Q3.

| Q3 measured interval, ms | R14 | R15 |
|---|---:|---:|
| Worker thread | 457 | 7287 |
| Worker start → end | 110364.548→113812.082 | 263622.687→266780.946 |
| Whole envelope | 3447.534 | 3158.259 |
| Whole idle / nonidle | 1231.985 /2215.549 | 850.172 /2308.087 |
| Before graph wall | 1951.187 | 1978.905 |
| Before graph idle / nonidle | 243.884 /1707.303 | 215.353 /1763.552 |
| Graph sender start → end | 112315.735→113658.684 | 265601.592→266615.576 |
| Graph wall | 1342.949 | 1013.984 |
| Graph idle / nonidle | 834.905 /508.044 | 469.595 /544.389 |
| Post-sender tail wall | 153.398 | 165.370 |
| Tail idle | 153.196 | 165.224 |

Q3 graph wall improves328.965ms/~24.5%, with365.310ms less sampled idle despite36.345ms MORE nonidle. Whole Worker improves289.275ms/~8.4%; before-graph wall grows27.718ms and tail11.972ms. Same-source pregraph canonical Ze726.708→762.851ms inclusive, nested Qe546.491→588.345, private-evidence walker358.601→361.962 and validator Ft321.264→355.704. These nested values are not additive, and their variation is not a claimed codec/validator change.

| Q3 graph-window sampled work, ms | R14 | R15 |
|---|---:|---:|
| Worker producer inclusive | 177.190 | 174.220 |
| Nested encoder inclusive | 145.847 | 137.083 |
| Worker message executor self | 260.150 | 252.095 |
| Worker message executor inclusive | 268.721 | 260.469 |
| Worker graph GC | 42.536 | 88.681 |
| Main accept inclusive | 217.466 | 212.935 |
| Nested property callback self | 135.216 | 131.492 |
| Main graph GC | 114.461 | 118.562 |

R15's beforeSend261.327ms inclusive overlaps the message executor and the producer sequence. These Worker/Main figures overlap elapsed time; none are additional wall. Encoder/accept costs are broadly similar while the delivery envelope shrinks, supporting useful overlap rather than an eliminated hydration pass.

R15 graph-window traceId pairs: Worker→Main124, queue sum458.061ms/max24.855; Main→Worker123, sum66.219/max10.870. R14 has117 each, forward180.315/max4.118 and return3.680/max0.266. Asymmetric counts can arise at sample-window edges; a send in the window may be handled beyond it, and incoming sends can precede it. These are not exact chunk or ACK counts and cannot establish graph-node volume or actual credit occupancy. Queue sums are not additive wall. Larger measured queue sums coexist with a shorter graph interval because work and waits can overlap.

### Why Q3 overall start does not improve

Worker preparation starts703.313ms before action in R15 versus820.852ms in R14:117.539ms LESS lead. Whole Worker is289.275ms shorter. Its end→embedded-countdown interval is1034.354ms versus595.518ms:438.836ms LONGER. Exact action-start accounting is117.539−289.275+438.836=267.100ms later, matching3489.3 versus3222.2ms.

The final activation RunMicrotasks is267609.895→267785.859=175.964ms versus165.884ms:10.080ms longer. Worker-end→activation-start is828.949ms versus398.452ms:430.497ms longer. Those recorded intervals locate the residual delay; they do not prove an exclusive renderer-fence, promise-gate or scheduling cause. In particular, do not call that entire gap CPU work or blame the now-shorter wire. Shader queries remain: countdown sampled nativegetProgramParameter78.897ms versus74.474ms in R14; first-countdown tick178.365ms. No Root/Renderer change or shader fix is claimed.

### Q3 frames, family and CPU coverage

| Q3 >50ms count / max, ms | R14 | R15 |
|---|---:|---:|
| Preview, before action | 6 /378.6 | 6 /412.8 |
| Loading | 3 /201.5 | 4 /207.6 |
| Countdown | 1 /215.9 | 1 /214.7 |
| First native5s | 9 /93.4 | 9 /84.0 |

The14 R15 post-action gaps partition as4 loading,1 countdown,9 first5; no whole straddling gap is asserted wholly inside a phase. Every50ms requirement still fails. Main first5 CPU covers2092.013ms, not5000ms; captured program687.995ms/GC53.700ms are not full5s totals. Frame observation covers5s.

R15Q3 first-playing snapshot has the same five-package StayGold collection8632ab7b…, normal handle/active inclusion and cacheState=pending. Incoming647 is5694704B/exact retained SHA. Next-song642a0d…/4914567B decode starts274343.6,3497.7ms after playing; completion is absent and it is not duplicate647. Entry-song decodes are different content, not a second incoming647. Parent separately confirms Q2 stored-after-play persistence and cleanup; those are not substituted for the first-playing pending snapshot.

## Payload and causal limits

The raw family snapshot establishes all five package IDs, but messages expose only traceId, not per-package boundaries, serialized bytes, operation counts or object/node volume. A CPU-profile node is a function frame, not a transported graph node. No measured single-package counterfactual, five-versus-one ratio or exact avoidable family fraction can be derived. Do not divide aggregate cost by5. The captures also do not provide an exclusive32ms active-work stopwatch or isolate pure structured-clone time from promise/message executor attribution.

Profiles are reconstructed from signed timeDeltas and sorted timestamps, aligned through each actual quest-native-clock-anchor. Recursive ancestors are deduplicated per sample. Inclusive values are nested; Worker/Main costs and queue intervals overlap. Timings are measured one-run/build/device comparisons, not a statistical distribution. These limits do not erase the replicated target-boundary improvement, but prevent a claim that every millisecond saved was exclusively caused by one credit or that overall thread CPU fell.

## Final disposition and evidence

**KEEP recommendation at the intended graph-delivery boundary:** paired ~29.5%/~24.5% shorter delivery intervals and96/289ms shorter whole Worker envelopes, with complete five-package results still present. Unlike R13, this is an actual elapsed-envelope reduction on both devices rather than a callback moving to another stack. It does not deliver faster overall startup in these captures and does not satisfy any failed frame budget. Retain every existing validation, alias/accessor, atomic publication and ownership requirement. No new implementation, architecture proposal, build or public promotion is authorized by this result.

Raw files under `.tmp/` in this repository: `quest{2,3}-native-r15-admin-boxing-performance.json`, `quest{2,3}-native-r15-admin-boxing.trace.json`, and corresponding `-select-preview-workout-cta.json`; Daily/Boxing selection files supply their first-consumed clocks. Baselines are corresponding R14 files. SDKc36 Worker frame mapping uses actual `content-preparation-worker-CvCbptOM.js`, not R14 minifier assumptions. No signed queries, headers or credentials are reproduced.

Both-device analysis complete. Exactly this evidence file is modified and left uncommitted for Parent integration. Parent owns remaining cleanup, shared docs, Bead .24 and final C4 disposition. No new tests/build/source/hardware/API actions. ALLSTOP.
