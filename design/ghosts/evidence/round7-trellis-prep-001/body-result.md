# Retopology attempt rejected at high-mesh topology; no valid body handoff

One approved CPU Blender derivation ran, exit1 after38.040 seconds. Jobbash-2164 collected. The requested rejection worked: stop at invalid HIGH, without fallback or retry. Raw master remains unchanged SHA2563cd38b1d1a0c5d27a2b5e20e1d0cf3f85123f6df77bb8b69c83ffd28c03c4eed.

## Actual geometry boundary

`trellis-body-001/geometry.json` records topology FIRST on raw canonical working geometry, then after the reviewed high collapse-decimation/cleanup:

| Stage | Vertices | Triangles | Components | Boundary edges | Nonmanifold edges | Inconsistent winding edges | Degenerate faces |
|---|---:|---:|---:|---:|---:|---:|---:|
| Raw, before geometry operations | 1,091,164 | 2,183,112 | 225 | 18,872 | 35,742 | 539,285 | 0 |
| High after collapse120k + existing cleanup | 59,097 | 119,978 | 1 | 18,295 | 35,141 | 540 | 0 |

HIGH is within budget but NOT watertight/manifold. Visual continuity of the earlier four raw views did not establish topology. Small merge/dissolve/normal cleanup plus decimation does not reconstruct a closed surface. The script raises `Invalid derived body surface; stop without fallback` at require_closed(high).

The planned LOW remesh/decimation was NEVER reached. No high-body.ply, low-body.ply, body.blend or eight derived views were produced. Do NOT hand invalid bodies to .8 or infer a hand/rig/score pass. Existing raw curled hands remain unqualified. This is failure of the reviewed geometry recipe at a real boundary, not a finding that the underlying body shape/muscle mass is unusable.

Next needs parent approval of a concrete closed-surface reconstruction BEFORE high decimation. No algorithm change, source repair or native rerun was attempted automatically. No hand library, armature, weights, pose, model export, score, maps, model/GPU load or publication occurred.

## Actual runtime evidence and cleanup

Fresh standing B14933 registry/C GPU false, actual dgx-spark-b/idle preflight/master hash/unique output checks passed. The independent observer started in the SAME remote shell before the actual invocation. It retained36 actual snapshots: modelPID1457959, maximum19 kernel threads, ALL actual threads within0–7. Native active MainPID1457885, runtime300, memory34,359,738,368 bytes, swap0, effective CPUs/affinity0–7. Docker actually reported32GiB memory/32GiB combined memory+swap (no swap), cpuset0–7, no GPU request, network none. This closes the prior raw-review live-evidence gap for THIS separate derivation call only; it does not retroactively verify the prior call.

The observer's retained `trellis-body-001-live.jsonl` uses literal backslash-n record separators. To parse, replace only `}\\n{` boundaries with newlines and strip the final literal `\\n`; JSON-escaped newlines inside each native property string remain intact. Original observer source/actual command is in body-run.log. No model rerun was used for evidence.

19 host-memory samples over36.01 seconds: peak used8.448925GiB/minimum available113.240631GiB/swap delta−4096 bytes. No guard triggered. Native300/watchdog270/32GiB noSwap native+Docker/CPU4, existing pinned CPU container, no pull/network/GPU. All before21:30 ET bound.

body-cleanup.txt21:16:38: unit failed/MainPID0/result exit-code (preserved genuine failure state), native cgroup absent, named Docker container absent, no Blender process, GPU compute empty/0%/P8/display-only unchanged24MiB,123,595,259,904 bytes available. Follow-up confirmed modelPID1457959 absent, exact Docker6f96371524f6a6fb28b576c60094aab50d12f9208c4e974217d0dd31b23495ba cgroup absent, no owned watchdog helper. All jobs collected; standing claim retained, unrelated work untouched, physical slot free.
