# R12 paired Quest check: modest shader gain, frame limits still fail

December 10, 2026, 11:48 ET. Owner: Lead467. Real native two-view callbacks with SCRIPTED inputs; not pixel, audible or human-controller acceptance. Public private0.1.4 remains approved R10.

## What changed

Root e0575d1c8c737b909f84f5ba71259224c21b523f, tree e393fd628ff718de2e177de3df346e245422c39c, pushed. Renderer8f1c9c7127e6f2924fcaa9d14c1d4b82e3377934/tree4f34bb6b04b45cedefe4b4d43b2d73d74d0a5b47 replaces d8; SDK039, Audio3a90 and every other supplier stay unchanged. Product diff is the Renderer pin plus matching supplier fixture. All workers stopped before staging.

QA11 passes two supplier cases, four relevant Preview warm/join/abort/decode cases and four static checks. Build12 exits0, 1550modules. Frozen `dist-dec10-preview-r12` is never overwritten. EntrySHA44e1d14731b74b714cd03bbaae015e26d1e0e1c087119b106711461b461fe323; main integration-DJkCwNGo.js SHA0ea1f31a9fcc5b36b3bf17d71d45b3038031b3434aca194ada8921016c13fe7f; unchanged ContentWorkerCtuo42VE SHAb07d5324168f1ea695f1aa3b17df07e2ac7b5046623dccd873312d69e3ad8960. These are source/build results, not native acceptance.

## Actual start clocks

| Clock, ms | Quest2 | Quest3 |
|---|---:|---:|
| Ordinary press |102364.1|90455.3|
| Consumed action |102900.5|91012.8|
| Embedded countdown |104913.8|93564.4|
| First observed countdown callback |105150.8|93734.2|
| Embedded playing |107931.9|96592.1|
| Press→embedded countdown |2549.7|3109.1|
| Action→embedded countdown |2013.3|2551.6|
| Press→first observed callback |2786.7|3278.9|
| Action→first observed callback |2250.3|2721.4|

The intentional countdown3018.1/3027.7ms is excluded from startup. R11a embedded press3827.0/3981.8 and action3231.2/3448.8ms are slower, but aggregate improvement is not all a Renderer effect. Literal3s still fails on Quest3; action clocks are not literal press clocks. Existing120s deadline is retained, not expanded into a new gameplay gate. Near1s activation is not achieved.

## Direct shader result and its limits

First-countdown main tick falls285.525→238.876ms on Quest2 and187.691→171.954ms on Quest3. Sampled native getProgramParameter self falls164.631→123.385ms and84.964→80.088ms, respectively. Query time is nested in shader finalization, not additional independent CPU. Actual Q3 finalization/query samples begin93627.297, after countdown starts93564.4. Late stock linking/reflection remains.

Preview warming runs, and source does perform original stock draws after the prepare-only/fence step. However, the trace does not retain every program key and readiness transition. It cannot distinguish a newly selected native key from an unwarmed existing key or routine reflection. No concrete key-mismatch source defect is established. A no-KHR fence is not successful-link proof. Do not invent another Renderer patch or readiness gate from that uncertainty.

## Other preparation explains much of the total start change

Q3 Worker starts1472.986ms before action versus373.582ms on R11a:1099.404ms more preparation lead. Whole Worker3224.429 versus3304.802ms and sampled nonidle2142.160 versus2141.191ms are nearly unchanged. Nonidle is not asserted thread CPU. Graph delivery spans1256.157ms versus1288.681ms; host acceptance197.666ms inclusive, property callback125.110ms self and freeze81.449ms remain costly.

Q2 unchanged-SDK Worker4064.538ms versus5295.623ms varies substantially. Graph delivery1701.242ms versus2111.618ms, host acceptance206.221ms inclusive and property callback123.600ms self remain. Do not call that variation a new SDK patch or credit the full1217.9ms action-start gain to Renderer8f. ACK return queue is not the dominant measured cause.

Each device decodes the same final5,694,704B OGG SHA647ff106179a1dcad8ea9c82bcf55a6c668643a4830de84790b7af8f5ac772b8 ONCE. Observed decode wall1962.0/1550.4ms; native doneAt101986.8/91008.6 leaves913.7/4.2ms before action. Observer finished101986.9/91008.8 is a separate clock. Distinct next-song642 bytes start after playing, not a duplicate incoming decode. Same normal five-package memory family contains the active package; cachepending is not a start prerequisite.

## Every frame budget still fails

Endpoint buckets use consumed-action and embedded engine-state boundaries; whole straddling gaps are not wholly attributable to their endpoint phase. The pre-action bucket includes the armed Home→Preview interval.

| Bucket: count over50ms / maximum ms | Quest2 | Quest3 |
|---|---:|---:|
| Pre-action, including Preview |6 /526.9|7 /409.9|
| Loading |2 /263.0|2 /211.9|
| Countdown |2 /277.0|2 /206.1|
| First native5s playing |8 /102.8|6 /141.7|

First5s CPU samples cover only2111.367/2094.097ms, not all5s. Observed frame counts cover the requested window. CPU cache-key generation/JSON and main GC are separate from native link costs; neither captured totals nor nested render calls may be added or extrapolated carelessly.

## Cleanup, evidence and next source work

Q2 native20/keeper19 and Q3 native27/keeper26 exit0. All12 actors deleted through the original keepers, RAM auth cleared and normal JWT absence checks pass. Actual XRfalse/audioStopped+suspended/leaseReleased/inputDetached verified before account deletion. Exact original settings restored: bothAsleep/stayon0/timeouts86400000,-1; Q2guardian0, Q3EMPTYguardian explicitly restored after helper off sets0. Original reverse5173→5195 retained; owned9240/9238 removed, mute/volume untouched. Watchers16/24 expected --off exit1 collected; tunnel15/23 and sharedserver14 killed+collected, actual endpoints absent. Q2 claim5375 released11:35:49; Q3 claim3b001 released11:43:24. No live hardware, actors or device jobs.

Parent independently recomputes start/frame/decode values. Analyst495 performs one read-only paired task/profile comparison and stops. Raw evidence: `.tmp/quest{2,3}-native-r12-admin-boxing-performance.json`, same-prefix `.trace.json`, `-select-preview-workout-cta.json`, and original-settings/keeper metadata; corresponding frozen R11a files are the baseline. This report is evidence for the measured candidate, not a relabeling of historical public acceptance.

C4 milestone9dd45ca9 receives the cause before the next source pass. Next: one approved normal SDK private graph-throughput change, retaining bounded turns, all validation and old atomic/alias/accessor contracts, then one coherent new build and both-device measurements. No new Renderer pin without concrete actual-key evidence. No public promotion, extra gate, artificial Preview dwell, timeout relaxation or acceptance-scope reduction. All143 requirements and knee HUMANFAIL stay unchanged.
