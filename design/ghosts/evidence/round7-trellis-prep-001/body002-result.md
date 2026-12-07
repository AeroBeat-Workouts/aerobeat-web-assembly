# 002 reconstruction improved the surface but was rejected:181 nonmanifold edges

One approved CPU call ran, exit1 after22.028 seconds; jobbash-2168 collected. Stop occurred at `require_closed(after_native_reconstruction_cleanup)`, BEFORE any high decimation. No retry or alternate algorithm was used.

## Actual stage facts

| Stage | Vertices | Triangles | Components | Boundary | Nonmanifold | Inconsistent winding | Degenerate | Euler | Genus |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Raw before operations | 1,091,164 | 2,183,112 | 225 | 18,872 | 35,742 | 539,285 | 0 | −1139 | null |
| Cleanup → native SMOOTH9/.9 → cleanup | 219,669 | 439,828 | 1 | 0 | **181** | 0 | 0 | −64 | null |

The declared reconstruction closed the boundaries and removed nearly all topological defects, but181 nonmanifold edges still violate the required manifold surface. Genus is correctly null: Euler alone does not establish genus on an invalid surface. Exact facts are in trellis-body-002/geometry.json.

Post-reconstruction canonical bounds are[−1.7077208757,0.0000152886,−0.3010847569] to[1.7079162598,3.4199512005,0.3013751507]. Extrema remain close to the raw canonical bounds; this is NOT a visual muscle-volume or anatomy pass. No post-sculpt or independent normalization occurred. Raw master.ply remains SHA2563cd38b1d1a0c5d27a2b5e20e1d0cf3f85123f6df77bb8b69c83ffd28c03c4eed.

High collapse120k and all low operations were NEVER reached. No high-body.ply/low-body.ply/body.blend/eight neutral views exist for002. No valid .8 handoff. Source curled hands remain unqualified. No rig/hand integration, GLB, pose, score, maps, publication, new dependencies, OpenVDB probe, GPU/model load or procedural body operation.

The remaining181 edges need a parent-selected next diagnosis/repair. Current evidence does not isolate whether they originate directly in native SMOOTH output or the subsequent tiny cleanup, because this approved call reports after both. Do not assert an unobserved cause or silently modify the algorithm.

## Actual runtime and physical cleanup

Fresh standing B14933/C GPU false, dgx-spark-b, idle processes/containers/GPU,123,611,459,584 bytes available, source hash and unique002 outputs verified before load. Same-shell independent observer began BEFORE the actual invocation. `trellis-body-002-live.jsonl` has22 REAL-newline JSON records, all parseable without conversion. Maximum19 actual kernel threads, ALL within0–7; modelPID1460827. Actual native active MainPID1460756/32GiB/Swap0/effective CPUs+affinity0–7/runtime300; actual Docker32GiB memory+32GiB combined memory/swap/cpuset0–7/no GPU request/network none verified. CPU4 and pinned existing image in retained actual command; no pull.

11 memory samples over20seconds: peak host used8.353672GiB/minimum available113.335884GiB/swap delta0. Host102GiB-or-available<8GiB guard did not trigger. Native300/watchdog270 unchanged; all finished before21:45 ET.

Physical cleanup21:37:33 in body002-cleanup.txt: unit failed/MainPID0/result exit-code preserved, native cgroup absent, named container absent, no Blender process, GPU compute empty/0%/P8/display unchanged24MiB;123,605,999,616 bytes available. body002-live-summary.txt also confirms BOTH PIDs1460756/1460827 absent, exact Docker44312930b1231faa173a366deb42fefd23fd4faf8aa0ff7251ebbfdc4b6e9c79 cgroup absent and no owned watchdog helper. Job collected; claim retained; no active owned workload, unrelated work untouched.

Await parent checkpoint/next authorization. Failed geometry was not handed off as a qualified body.
