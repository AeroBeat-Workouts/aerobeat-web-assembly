# SDK-only R11a Quest2: smaller tasks, slower start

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
