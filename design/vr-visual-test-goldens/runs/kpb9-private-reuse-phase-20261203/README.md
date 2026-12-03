# Daily transition: latency and visuals pass; whole-run frame limit fails

## Actual tested product

Built assembly `02219025679a9f46a5101294a49a1be682ecc58e`, actual authoring `8f345677b89e04b276f6f9d8bc0520463986a1d2`, audio `0038445dcd6b5c32c2a512eeab08fe492dddf31d`, vendor `86f98830332253cf4fef596865e6e5deececeb8d`. Fingerprint `714e63536412e42cd73d1fe693d4282130c35048f883d668853bc58550664e72`; immutable `dist-kpb9-private-reuse-phase-after`. Entry `integration-QxFCWNe6.js`, API `api-content-BQuXZmeT.js`, worker `package-import-worker-Cqbcx4Er.js`. Combined real-producer suite: 115/115, zero skips; affected static checks and 1424-module build pass. QA HEAD during this run was 14395f18; documentation commits do not relabel the compiled assembly. Other producer versions were unchanged from the prior 43eafafd artifact.

## Results

| Check | Actual result | Outcome |
|---|---|---|
| Genuine public 0.1.2 independent visual control | 1.87% / 1.72% | PASS 5% |
| New candidate visual comparison | 2.06% / 1.69%; runner 10/10 | PASS 5% |
| Real daily 155→849a music EOF→completed matching advancing PLAYING | 5053.0–5131.3 ms | PASS 5500 ms |
| Inclusive transition XR interval maximum | 128.5 ms | PASS 250 ms |
| Entire first live song and preparation | one 292.100 ms interval out of 2443; next 237.6/235.7 ms | FAIL 250 ms |

**kpb9 remains open. No overall pass, Integration clearance, installed release or physical Quest performance acceptance.** The natural run is separate from the visual run and has no screenshots or scene-start barriers. Original 43eafafd failures remain in their original folders.

Current-song score 300, three hits, final rating 2→−0.13579521519653326, native countdown, graph/world/XR session and calibration are retained. The next family finishes during the current song without foreground mutation. There is no late next-song audio decode. The separate visual run's actual renderer state during countdown is `["3","Song complete","Score 300"]`; PLAYING clears the outgoing feedback.

## Corrected genuine reference, authorized by Coordinator at 11:26 ET

`reference/` is the actual public 0.1.2 first capture (assembly78466004/mainBPSfkvfe), not candidate product code. `control/` is a fresh independent browser on that same public version. Candidate references live in `../../candidates/accepted-0.1.2-phase-100-400-own-start/`.

The unchanged own-audio +1 s trigger observes the first matching completed native PLAYING callback after the original XR callback returns. The normal prestart identity seam waits naturally for scene-accumulator 100/400 s. No clock reset, freeze, image manipulation, masks, tolerance change or favorable post-target search was used. The original clock sidecars preserve the asynchronous live screenshot brackets; exact pixel phase within each bracket is unknown. Both barriers reached. The matcher remains 1/8 box average, channel threshold25, maximum5%, no masks. The historical references remain diagnostics, not overwritten goldens.

Parent directly inspected all six new PNGs: reference, independent control and candidate pairs. Track, sky, HUD, targets and world composition agree; small water/shape phase differences remain within the unchanged tolerance. Reference-generation comparison against historical images fails9.06%/8.38%, intentionally retained. The independent old product also fails its legacy timing check, hence its overall runner is9/10, not mislabeled as an overall pass.

## Remaining native delay: cause unknown

Full natural Chrome trace has191327 events. The sole failing XR interval is115304.300→115596.400 ms, about30 s after first-song readiness. A284 ms long task overlaps it. Matching-document navigationStart4382459040826µs aligns the trace to the production clock, not wall time.

On renderer main thread1532775, FireAnimationFrame2890/onDeviceFrame115302.381→115350.776 records48.395 ms of actual HUD texture upload, shader preparation and rendering stacks. That accounts for only about48 ms, not292 ms. The dominant115350.8–115586.5 segment has640 samples weighted235.673 ms, all root→`(program)`, with no identifiable caller or named native task. No recorded GC/resource/microtask event identifies it. Main-thread CPU advances about180 ms, which does not identify the cause.

N+1 acquisition/import was already active: package request88753 ms, metadata92054 ms, ZIP93184 ms. The later family-warm phase at138218.5 excludes only that named phase, not all prefetch work. Do not call this GPU, GC, shaders, cache validation or unrelated platform noise without evidence. Read-only childb8fc3bc7 parsed the complete trace and changed no files.

The full immutable raw trace is retained at the original local QA `.tmp/private-reuse-native-after-control/advance-trace.json` and the same retained Spark run directory. The full natural profile and log are committed here. Smallest next check: extend the existing trace's native renderer task detail in another authorized real run; no speculative product redesign, new framework, new gate or weakened budget.

## Hardware returned

Spark-c Center admission11:50–12:35 ET, cores4–7,8GiB,no GPU. Independent12:30:39 check found all14 known PIDs/process groups and all5 actual listeners absent. Claim04a705706cd34090b156ed4cf4d6e27f released12:31:00; Center complete08489aca delivered12:31:33. No browser, controller, static server, tunnel, waiter or claim remains. No cold or favorable rerun. Retained immutable builds and four run directories are intentional. Any next run requires a fresh Center window and native claim.
