# Actual XR cost — visibility-qualified On samples

Production **4abecada**, renderer **eaf4d05**; corresponding `xr-result.json` reports whole-run PASS. This is actual application CPU/staging measurement on **IWER Quest2 / SwiftShader with 4× CPU throttling**, not physical-headset GPU timing.

**Result:** equal-phase mean median is **16.55 ms On / 16.70 ms Off** (On−Off **−0.15 ms, −0.90%**). Mean phase p95 is **27.75 / 23.15 ms** (**+4.60 ms, +19.87%**): little median change but a higher sampled On tail in this short, noisy run. Negative median cost does not mean free rendering.

## Samples and timing

| Phase | Mode | Included samples | Visible frames | Hidden frames | Median ms | p95 ms | Sample window s |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 | Off | 45 | 0 | 45 | 18.20 | 24.60 | 3.939 |
| 2 | On | 45 | 45 | 0 | 17.60 | 31.20 | 3.422 |
| 3 | On | 47 | 47 | **1 excluded** | 15.50 | 24.30 | 3.743 |
| 4 | Off | 47 | 0 | 47 | 15.20 | 21.70 | 3.748 |

Policies are exactly **“all Off frames”** and **“visible On frames only; stale gaps excluded.”** There are **184 included samples: 92 On / 92 Off**, from 185 observed calls. On samples require `ghost.visible` **after the original `runDisplayFrame` returns**; phase 3's single hidden call is counted but excluded. Both On endpoint snapshots are also visible. This qualifies the earlier 20cf hidden-On concern without claiming uninterrupted visibility or changing the old report.

Pairing outer Off baselines with adjacent On phases gives median deltas **−0.60 / +0.30 ms** and p95 deltas **+6.60 / +2.60 ms**; their means are the deltas above. These are arithmetic means of phase quantiles, **not pooled medians/p95s**. The runner retains aggregates rather than raw durations and uses sorted indices `floor(N×0.5)` / `floor(N×0.95)`.

## Chrome counters and heap

CDP duration entries are cumulative seconds; below are after−before deltas converted to ms. Heap is whole-page JavaScript memory in MiB (1,048,576 bytes).

| Phase | CDP window ms | Δ TaskDuration ms | Δ ScriptDuration ms | Used heap before → after MiB | Δ used MiB | Total heap before → after MiB |
|---|---:|---:|---:|---:|---:|---:|
| 1 Off | 4,404.740 | 4,393.468 | 3,969.018 | 25.879 → 47.420 | +21.541 | 96.688 → 96.688 |
| 2 On | 3,810.120 | 3,785.849 | 3,383.643 | 51.104 → 43.285 | −7.820 | 96.688 → 96.438 |
| 3 On | 4,325.885 | 4,310.091 | 3,922.457 | 42.987 → 33.759 | −9.228 | 96.438 → 96.438 |
| 4 Off | 4,146.214 | 4,131.361 | 3,740.844 | 49.880 → 34.959 | −14.921 | 96.438 → 97.688 |

CDP windows differ in duration and include broader page work, scheduling/command overhead and the excluded hidden call. They are **not visibility-filtered per-frame costs**. Task/window occupancy is 99.36–99.74%. Heap changes reflect whole-page allocation/garbage collection, not isolated ghost allocation or proof of leak absence.

## Measured path and resource bounds

Inspected `scripts/e2e-ghost-play.mjs:315–346`: the wrapper times the synchronous original `runDisplayFrame`, then checks visibility; timing stops **before** that diagnostic check. This covers application gameplay/input/equipment work, ghost sampling/model/entity staging and some UI work, not just ghost rendering. In XR, renderer `manualTick` requests `app.renderNextFrame`; PlayCanvas's subsequent native XR draw/GPU completion is outside this wrapper. CDP counters do not supply GPU duration or a frame-rate measurement.

All four phases have `samePartIdentities=true`: the 22 part references match at each phase's start/end. Endpoint pool counts stay **1 pooled actor / 2 meshes / 1 material / 22 pooled parts**. Visible actor/part counts are **0/0, 1/20, 1/20, 0/0**. This supports bounded retained render resources, not a continuous allocation trace, cross-phase reference comparison, or zero transient allocations. Visibility is observed at every wrapped call's end, not continuously throughout native drawing.

Small serial samples span advancing song content and GC. No claim of physical Quest2 GPU throughput, statistically isolated ghost overhead, or a **72 Hz guarantee** follows. Parent owns the local/golden acceptance matrix; no new gate is introduced.

Extraction: Python JSON parsing/arithmetic and `node --check scripts/e2e-ghost-play.mjs` both completed successfully (exit 0). No browser, cost test, source change or old-report rewrite was performed for this summary.
