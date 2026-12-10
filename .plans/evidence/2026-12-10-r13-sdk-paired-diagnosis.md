# R13 paired Quest result: discard the bookkeeping attempt

Date: December 10, 2026. Owner: Lead467. Plan: `../2026-12-08-daily-quest-p0.md`. Beads: `aerobeat-web-assembly-fz8cg.24` and `.25`.

## Decision and next step

**Drop SDKb1 as a performance candidate and restore039.** Its removed property callback merely moves most work into the direct generator. The small Quest2 gain does not reproduce on Quest3. This is lack of demonstrated optimization value, not proof that b1 causes slower acquisition. Do not stack another bookkeeping microfix.

C4 receives cause-first report559d627f before further code and approves ONE next Root activation/configuration/materialization slice targeting the measured219ms/187ms main-thread task. Preserve all validation, public APIs and native readiness. Build and measure both Quests only if that pass produces a meaningful candidate; otherwise drop cleanly. Renderer, UI and Ghost Notes intakes are separate. Public private0.1.4 remains exact approved R10.

## Actual candidate and checks

- Root source `4ceb3d6fb8ef8f525feda76f6477d4561d9fc177`, tree `2692394dbd2b5ae2b25f95c3a4dd1343d1a3929d`, pushed on `menu-integration`.
- Content `b1a9cc78752d857152bd910b5b56d625481ffc5b`, tree `c460f7c58b42592a2c501b263f19ed930d23ef2c`. Only private reference-generator/count/property-callback bookkeeping changes. One in-flight part,4096operations/65536metadata/4096string bounds,4ms host opportunities and complete validation/old atomic API/alias/accessor/abort semantics remain unchanged.
- Renderer `8f1c9c7127e6f2924fcaa9d14c1d4b82e3377934`, tree `4f34bb6b04b45cedefe4b4d43b2d73d74d0a5b47`; Audio3a90 and all19 other suppliers unchanged from R12.
- Parent sourceQA3: two supplier and four Preview lifetime/decode cases plus four static checks PASS. Normal build5 exits0/1550modules. Worker source suite passes50groups/73genuine workers in each of three runs; diagnostic Node graph delivery705ms baseline versus1049/754ms candidate demonstrates no source speedup.
- ONE frozen `dist-dec10-preview-r13`; never rebuild or overwrite it.
- Entry SHA256 `410f2e3840ea6ee9b002541258cb4791c133328cbe02cb7eac07001d64e222e6`.
- Main `assets/integration-CpFIcA1P.js`, SHA256 `14b30871804e2c7f15a5fc62a1fdc36544e818163d6cf0e1f6ef8229fc54736e`.
- Worker `assets/content-preparation-worker-gBL04QVa.js`, SHA256 `a0d43e6987e4b3e6d38c5363279cbbe5ee1fd08af455f0a4d3e703086a852c83`.
- Actual native admin/Daily/Boxing runs15/26 exit0 on Quest2/3 using this same frozen source. This proves driver completion, not performance acceptance. Input is SCRIPTED with genuine two-view XR callbacks, not human-controller, pixel or audible acceptance.

## Startup clocks

All values are milliseconds on each captured performance clock. Embedded gameplay timestamps and the first observed callbacks are different measurements. Intentional countdown time is excluded from startup.

| Clock | Quest2 R13 | Quest3 R13 |
|---|---:|---:|
| Ordinary selectstart |237820.5|69149.0|
| Consumed Workout action |238377.1|69681.1|
| Embedded countdown |240456.2|72953.7|
| First observed countdown |240683.9|73125.0|
| Embedded playing |243483.1|75966.1|
| Press → embedded countdown |2635.7|3804.7|
| Action → embedded countdown |2079.1|3272.6|
| Press → first observed countdown |2863.4|3976.0|
| Action → first observed countdown |2306.8|3443.9|
| Intentional countdown |3026.9|3012.4|

Compared with R12, action startup is65.8ms slower on Quest2 and721.0ms slower on Quest3. Q2's embedded literal value remains below3s; Q3 fails3s under every definition. Neither achieves the near1s aim. The existing120s deadline is unchanged.

## What the actual trace says

| Matched cost, R12 → R13 | Quest2 | Quest3 |
|---|---:|---:|
| Worker graph delivery wall |1701.242→1630.237|1256.157→1256.436|
| Full main host accept, inclusive |206.221→200.826|197.666→203.165|
| Generator + old property-callback self, versus new direct-generator self |163.313→168.841|156.646→172.321|
| Wire-window GC |157.892→151.752|118.344→118.077|
| Freeze, sampled inclusive |90.849→89.837|81.449→79.969|
| Whole Worker wall |4064.538→3916.869|3224.429→3186.290|

The old property callback disappears, but that is not a124/125ms saving. Most of its work appears in the direct generator. Nested values must not be added. Graph materialization spans yielded slices; it is not one1.6s/1.3s task. The patch does not establish a meaningful aggregate host-work or GC improvement across both devices. Sampled nonidle time is not thread CPU.

**Why startup moved:** Q2 has58.338ms less Worker lead before action,147.669ms shorter Worker wall, and155.131ms longer Worker-end→countdown envelope:58.338−147.669+155.131=65.800ms later. Q3 has763.666ms less lead,38.139ms shorter Worker wall and4.527ms shorter remaining join:763.666−38.139−4.527=721.000ms later. Do not assign those response/join waits exclusively to validation, shaders or this patch without per-promise release evidence.

Remaining activation RunMicrotasks takes218.666ms onQ2 versus220.989ms R12, and186.531ms onQ3 versus179.883ms. Unchanged Renderer8f still finalizes late: first-countdown tick230.920/173.288ms, with native link-query139.714/77.648ms nested inside renderer work. No new actual-key defect is demonstrated; no speculative Renderer pin follows.

## Decode, memory and cache

Exactly ONE incoming final OGG uses5,694,704bytes and SHA256 `647ff106179a1dcad8ea9c82bcf55a6c668643a4830de84790b7af8f5ac772b8`. It takes about1.928s/1.490s onQ2/Q3. Observer completion is approximately865ms before Q2 action and714ms after Q3 action. Native completion differs by0.1–0.2ms from observer completion; these are distinct clocks. Decode overlaps Content work, not another additive startup interval.

At first playing, both have the same normal five StayGold packages, collection `8632ab7b17a1eb4fa26456b5c511c2b4bf94fdf966e3d6562695326079aff854`, contentHandle present, active package included and cacheState=pending. Persistence does not gate Start. The later4,914,567byte/SHA642 next-song decode begins after playing; it is not duplicate incoming647. Q3's capture lacks that later decode completion, so no completion claim is made from that capture.

## All frame budgets still fail

Counts are endpoints above50ms, with maximum gap in milliseconds. Pre-action includes the armed Home/Preview period. A gap straddling a state boundary is bucketed by its endpoint, not asserted wholly within that phase.

| Phase | Q2 R13 count/max | Q2 R12 count/max | Q3 R13 count/max | Q3 R12 count/max |
|---|---|---|---|---|
| Pre-action / Preview |7/487.8|6/526.9|5/394.7|7/409.9|
| Loading |2/259.2|2/263.0|3/224.2|2/211.9|
| Countdown |2/268.0|2/277.0|2/209.9|2/206.1|
| First native5s |7/116.2|8/102.8|9/137.7|6/141.7|

The frame observer covers the full first5s. CPU profile coverage is only2104.985/2125.883ms within that window, so sampled program/GC totals are not full5s totals. One run per candidate/device gives limited causal confidence for small deltas; it is enough to reject a performance claim, not to prove b1 causes every regression.

## Evidence and cleanup

Raw prefixes in Root `.tmp/` are `quest2-native-r13-admin-boxing` and `quest3-native-r13-admin-boxing`: `-performance.json`, `.trace.json`, `-select-preview-workout-cta.json`, native entry/calibration/boot and selection files. Same R12 prefixes provide the comparison. Parent independently recomputes both clock sets, frame buckets, exact source/assets and incoming decode/family state; analyst495 supplies one read-only paired CPU comparison and stops.

Native/audio/input cleanup is verified: stopped, suspended contexts, released leases, detached SCRIPTED input. Q2's first cleanup assertion mistakenly expected leaseState=inactive; actual normal post-stop state was correctly released. The separate read-only `-native-stop-verified.json` passes all five checks; the original mistaken observation is retained, not a product failure.

Original RAM keepers12/25 exit0 after deleting all12 synthetic actors, clearing auth and passing their normal full absence/revoked-JWT checks. Both devices are Asleep with fresh original stayon0/timeouts86400000,-1 and guardian0/EMPTY restored. Mute/volume are untouched. Own9240/9238 forwards removed; original5173→5195 reverses preserved. Tunnels7/21 and shared server6 killed/collected; actual local/remote owned endpoints absent. Watchers8/22 expected --off exit1 collected. Q2claim201cadc60de644ec8e9eddabd0c74a04 released12:42:11ET; Q3claimbaeebb516ff842ce88bed4b625d2556d released12:52:59ET. Original records and exact job inventory remain in the two `-originals.json` files. Historical job IDs were reused after runtime restoration: never control them by number.

No live actor, hardware claim, native test, tunnel, server or pending import remains. Only the newly approved Root activation worker continues, initially read-only until baseline restoration finishes. Frozen artifacts/raw evidence and unrelated dirty work are protected. All143 acceptance requirements and knee HUMANFAIL remain; historical evidence is never relabeled as current. Published R10, stable/latest/review index and customer data are unchanged.
