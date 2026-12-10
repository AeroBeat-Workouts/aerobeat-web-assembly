# SDK-only R11a paired diagnosis: smaller tasks, no startup win

December10,2026. Owner Lead467; parent P0 plan/fz8cg.24. Source09abe916, SDK0397087, Renderer d8fbf2c and Audio3a90 unchanged. Actual SCRIPTED native Quest2 run687; not human-controller, pixel or audible acceptance. No product edit in this diagnosis.

## Exact observed failure and expected behavior

Same Daily/Boxing incoming647 song: literal selectstart→embedded gameplay countdown3827.0ms versus R10 3141.6ms; action→countdown3231.2 versus2597.7ms. Expected literal<3000ms, near1s activation aim, every frame<50ms including Preview. Both builds fail frame budgets. R11a completes within existing120s deadline, not a new120s capture requirement.

First-observed native callbacks differ from embedded engine timestamps: literal4109.9 versus3431.9ms; action3514.1 versus2888.0ms. Observer delay282.9ms versus290.3ms. Never compare an observed clock with the other's embedded clock.

## Execution path

Actual selectstart300039.6→consumed action300635.4→residual family work→sampled first graph send301228.483→last sampled main result delivery303340.101→last prepareConvertedSong continuation303551.107→embedded countdown303866.6→first observed native countdown304149.5→native playing306895.1. Elapsed action stages approximately593.1/2111.6/211.0/315.5ms; these are sampled boundary envelopes, not added CPU measurements. Intentional countdown3028.5ms is excluded from start latency.

## Most likely cause, with measured limits

The new serialized graph delivery/materialization stage dominates. Old148.379ms result handler disappears. New wire-window main onmessage122 calls total346.571ms, max14.607ms; counts include checkpoint traffic, not122 proved data chunks. Explicit graph property materialization samples274.882ms inclusive, nested property callback166.332ms self. Source039 awaits each chunk acknowledgment and creates properties with Object.defineProperty. This trades one large task for more allocation and serialized servicing.

Worker profile whole envelope5295.623ms versus5223.525ms; sampled nonidle3393.064 versus2664.238ms, an increase728.826ms. Within wire, sampled idle1275.536/nonidle836.082ms; nested GC197.320ms is not additional time. Main loading sampled GC296.631ms versus80.562ms. Nonidle sampling is not asserted thread CPU.

Trace-paired Worker→main122 deliveries have queue sum353.961ms/median1.8805/max38.301; main→Worker121 returns sum11.522ms/median0.035/max4.522. Checkpoints are mixed in. ACK RETURN QUEUE IS NOT demonstrated dominant. Serialized host servicing and allocation are evidenced; not every idle interval is labeled ACK versus checkpoint. Do not add nested queue sums to wall time.

## Alternatives and why previous fixes did not finish the job

- Duplicate decode or IDB gate: contradicted. One incoming5,694,704B final OGG/SHA647ff106179a1dcad8ea9c82bcf55a6c668643a4830de84790b7af8f5ac772b8 decodes298040.2→300630.2 (2590ms), ending5.2ms before action. Same five StayGold packages/collection8632ab7b…, normal handle/containsActivePackage, cachepending at playing. R10 decode completed913.5ms before action; Preview lead is tighter, but decode does not remain after action.
- Hydration remains the whole blocker: contradicted by improvement. Freeze samples121.517ms inclusive versus302.487ms; it is outweighed by wire cost.
- New renderer regression: no renderer change. Activation remains315.493ms envelope/main task266.746ms, versus319.475/270.496. Main tick303864.084 spans285.525ms across first countdown; native getProgramParameter self164.631ms versus159.320ms. SDK chunking does not fix stock shader finalization.
- Post-start cache/next-song work: real competing work, not preceding startup cause. Separate642a0d… decode/4,914,567B begins309959.7 after playing; it is not duplicate647. Package-import worker begins307190.445,295.345ms after playing.

## Frames and unknowns

Endpoint buckets by actual action/engine timestamps, not stored phase strings: Preview8>50/max552.1ms; loading4/312.0; countdown2/331.4; first-native5s10/126.9. R10:12/513.6,4/316.4,2/335.7,9/165.1. Stored pre-queued-press Preview is7 gaps; an eighth65.9ms gap ends before action. A straddling gap is endpoint-bucketed, not wholly attributed to that stage.

The first5s CPU profile covers only2218.907ms; no extrapolation to all5s. Exact per-chunk versus checkpoint idle partition, exclusive GC attribution, all shader/texture readiness and Q3 behavior remain unknown. NoKHR/fence readiness is not proved by this SDK run. Source code inspection and one-device measurements are not paired native improvement proof.

## Minimal reproduction and proposed verification

Use exact frozen dist-dec10-preview-r11a, ordinary six-owned-actor admin, same Daily/Boxing native input, no artificial Preview dwell, existing trace-flow driver and real XR two-view gate. Pair unchanged source on Q3 after C4's10:45 restart before Renderer intake. For the next SDK-owned change, compare first graph op→ready, task max, allocations and actual queue/checkpoint envelopes on the same Q2 flow. A bounded in-flight/batched wire policy is a candidate; do not assume ACK return delay or patch Root with a second serializer/validator.

## Debugging record

Problem: bounded result delivery worsens first-song startup.
Observed symptom: embedded literal3.827s/action3.231s; all50ms frame budgets fail.
Root cause: measured dominant serialized graph materialization/delivery stage with increased sampled work/GC; exact exclusive allocation/scheduling partition remains uncertain.
Evidence: .tmp/quest2-native-r11a-admin-boxing-performance.json, .trace.json, -select-preview-workout-cta.json; matched R10 quest2-native-r10-proxonly-flow2 equivalents. Parent independently recomputed both timing conventions; analyst495 mapped source/tasks/queue and stopped.
Failed approaches: smaller per-task bounded wire helps responsiveness but not total readiness; memory-first/cache-after-start/single-decode already remove different gates.
Corrective action: pair unchanged candidate, then fix the measured SDK throughput boundary and separately test Renderer8f; preserve all validation/API/atomic semantics.
Verification test: same real admin/Daily/Boxing start/frame capture on both Quests, with no new gate or timeout/assertion relaxation.
Related components: Content039 private wire/preparation, Root normal family activation, unchanged Rendererd8.
Remaining uncertainty: Q3, exclusive idle/GC costs, complete shader/texture preparation.

## Owned cleanup

Trace finished before Pico restart~09:52. Original keeper metadata marks all six actors deleted09:52:44 through normal cleanup. Direct Chip CDP verifies XRfalse/authfalse/audioStopped+suspended/leaseReleased/inputDetached. Fresh originals restored; Q2Asleep/stayon0/guardian0/timeouts86400000,-1; original reverse5173→5195 retained; owned9240removed; mute untouched. Claimc8cf0ec831fa4fc4a752e15897e75d6c released10:26. Old managed job IDs vanished across restart and may be reused by foreign sessions: never kill by stale ID. Actual local/Chip owned ports are absent. No source imports or workers remain live.

## Quest3 paired result and acquisition cause — December 10, 11:23 ET

Same frozen R11a, actual native job7 completes exit0. Press135892.0, action136425.0, embedded countdown139873.8, first observed countdown140059.6, embedded playing142912.8. Embedded literal3981.8/action3448.8ms versus R10 2540.1/1983.6; separately first-observed4167.6/3634.6 versus2738.8/2182.3ms. The3039ms intentional countdown is excluded. Endpoint Preview/loading/countdown/first5s over50 counts5/3/2/6, maxima425.6/218.4/220.6/116.9ms; R10 counts7/3/2/7, maxima424.1/223.4/237.6/141.3. No frame-budget pass.

The one exact final647 OGG starts decoding135997.6 and finishes137560.7 (1563.1ms); it begins105.6ms after the literal press and finishes1135.7ms after action. R10 finished402.8ms before action. Same five-package collection8632ab7b and normal memory handle; cachewriting at playing. Separate next-song642 OGG begins146499.1 after playing. Import Worker begins143028.015,115.215ms after playing; neither is an earlier startup gate.

**Check requested by C4 before Renderer intake:** Parent verifies Root runtime/API sources are identical80372e57→09abe916; only SDK pin, fixture and docs changed. Analyst495 traces the actual request sequence. Relative to Daily, signing issuance253.755→252.287ms is earlier, not delayed. Signing request→finish1909.976→2463.039ms adds553.063; signing finish→S3 issuance1.749→1.456 saves0.293. S3 request→finish975.284→1803.349ms adds828.065. Final bytes→Content Worker start135.382→101.287 saves34.095. Actual Daily→Workout interval5126.1→4995.0ms loses131.1ms Preview lead. Including1.468ms earlier signing issuance, these components sum exactly1476.372ms lost Worker preparation lead. Worker starts only373.582ms before action instead of1849.954ms.

Signing/S3 changes are almost entirely before the first recorded response (+553.247/+827.751ms), not response-body processing. The trace cannot separate remote service, network, connection and browser-network delay. No >50ms main task spans those response arrivals. Package request also slows1101.731ms but overlaps and finishes1015.495ms before audio; do not add it. Decode final-bytes→call46.936→47.469ms is effectively unchanged. No demonstrated SDK acquisition bug warrants a source fix before the approved Renderer slice.

**Interpret the earlier Q2 cause narrowly:** graph delivery is a measured dominant remaining stage, but smaller tasks do not establish better total SDK throughput or make every input→start regression a graph regression. Whole Worker envelope is5295.623 versus5223.525ms on Q2 and3304.802 versus3337.468ms on Q3, approximately flat. Q3's lost preparation lead nearly equals its1465.2ms action→countdown regression. Do not label sampled nonidle as CPU or SDK039 as the cause of upstream acquisition latency.

Q3 action→countdown approximate disjoint envelopes:1492.285ms residual preparation,1290.431 graph delivery/materialization,147.773 hydration,302.778 remaining join/continuation,215.533 activation. Decode overlaps residual preparation. The join includes programsReady but has no exact promise-release mark; do not call all303ms shader delay. New main onmessage118 includes checkpoints, total238.745ms/max14.285; materialization208.209ms sampled inclusive, freeze86.524 versus235.651ms. Worker→main queue sum161.980ms, main→Worker4.486ms; ACK return queue is not dominant. Main activation task183.938ms and countdown tick187.691ms remain. Native getProgramParameter self84.964 versus87.230ms is unchanged in class. First5s CPU samples cover only2091.435ms, not all5s.

**Cleanup and next check:** normal keeper6 deletes all six original fixtures/auth and passes absence checks. Native/audio/input ended, lease released/context suspended; Q3Asleep/stayon0, original EMPTYguardian restored after helper off sets0, timeouts86400000/-1, original reverse retained and owned9238 removed, mute untouched. Owned server2/tunnel3 killed+collected and endpoints absent; claim9bff3c6a8990445d8c034c4758de716a released11:13. Analyst stopped. Next isolate reviewed Renderer8f on SDK039, build once and check both headsets. Then improve measured SDK graph throughput while retaining bounded turns, complete validation, atomic old-object API and alias/accessor semantics. No public change, artificial Preview dwell or new gate.

Evidence: `.tmp/quest3-native-r11a-admin-boxing-{performance,select-daily,select-preview-workout-cta}.json` and `.trace.json`; matched baseline `quest3-native-r10-proxonly-admin-boxing` equivalents. Parent independently recomputed timing/frame/decode clocks and actual Preview duration; analyst495 supplied request and sampled-task analysis. All timestamps are observed clocks, not fabricated server CPU timings.
