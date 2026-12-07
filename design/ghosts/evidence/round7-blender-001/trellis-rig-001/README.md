# Actual proper31 rig-only001 — technical checks PASS, stopped

ONE approved CPU deliverable ran on B, 2026-12-07 **00:09:45–00:09:51ET**, service runtime **6.035s**, native/job exit0 (`bash-2207` collected). Absolute00:30ET bound honored. No retry, source fix, standalone native probe, second Blender load, hand/body rebuild, cut, render or new image. Parent review/checkpoint next; this GO is consumed.

## Actual inspected result

| Actual | High | Low |
|---|---:|---:|
| Vertices / triangles | 56044 / 112084 | 2756 / 5508 |
| Connected components | 1 | 1 |
| Boundary / nonmanifold / degenerate / winding errors | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| Raw geometry unchanged / maps | true / 0 | true / 0 |
| Heat complete / heat error | true / null | true / null |
| Max influences / unweighted vertices | 4 / 0 | 4 / 0 |
| Max weight-sum error | 4.9010850489e-8 | 4.0978193283e-8 |
| Existing hinge / actual-axis distal vertices | 36162 / 4068 | 1953 / 623 |

**Heat genuinely completed for BOTH LODs; no fallback was needed.** Raw initialization outcomes are retained in run.log and final result.json, not hidden by the hinge/distal post-fields.

Personally inspected actual producer JSON/source and cross-checked all31 names/order/parents against frozen R6 bone_spec. Actual contract object matrix is identity. Exactly10 allowed rest-change rows exist: Left/Right ForeArm, ForeArmTwist, Wrist, Hand, Elbow. Wrist/Hand heads+tails translate by the actual HIGH saved wrist-anchor delta. ForeArm and Elbow heads stay unchanged; ForeArm/ForeArmTwist meet at the elbow→actual-wrist midpoint; Elbow tail meets that midpoint. Native before/after assertions preserved the other21 rest matrices within1e-6; independently checking their actual heads/tails against frozen source gives max error1.1444091808e-7. No feet, fingers, parent or whole-skeleton changes.

| Actual fitted coordinate | Left | Right |
|---|---|---|
| Wrist head | [1.300137043,2.585543394,.112950131] | [−1.290137053,2.584195852,.107860722] |
| Anchor residual | 4.6856463074e-8 | 1.0163904236e-7 |
| ForeArm tail / ForeArmTwist head / Elbow tail | [1.090068460,2.602771759,.056475066] | [−1.085068464,2.602097750,.053930361] |
| Hand head → tail X (same actual wrist Y/Z) | 1.380137086 → 1.560137033 | −1.370137095 → −1.550137043 |

Native assertions passed for ONE shared R6Rig/31 bones, both LOD parents and armature modifiers pointing to it, exact before/after raw vertices/faces/material slots/world matrices, identity mesh/rig transforms, neutral bone bases and no rig animation action. Source makes no camera/clay edits. Inspection used actual saved producer reports/guards, not a prohibited second Blender load. No posed-deformation, visual-art, exhaustive-intersection, motion, GLB, game integration or production acceptance is claimed.

## Real resource and cleanup evidence

Fresh registry list read00:07:13ET; assigned standing C4 B claim `14933e47ae114fcb9a5479bca18a7c0a` retained, NOT released. B was serialized/idle. Pre-call host used6.561GiB / available115.129GiB, Docker/GPU/helpers empty. Staged ONLY changed helper + required AST hinge source. All five ROOT files and actual input identities matched local checkpoint c4823a662b79439196ab79d8ca3dffd5596aa3fb before invocation; see identities.sha256. Single RO input hands.blend hash14aa22dbb7d38614c2ac743b11ebfd1f51ef46aa82b954f6b05c6fa827f375b1. ROOT/input RO, fresh results RW, pinned CPU image828c…555/no pull/networknone/GPU hidden/no GPU request, threads/env4, native Runtime300/watchdog270. Same-shell observer started BEFORE invocation; existing used>=102GiB/available<8GiB host guard retained.

- Native: **21** nonempty live snapshots, **12** distinct observed TIDs, peak sampled16.297MiB. Docker: **17** nonempty live snapshots, **22** distinct TIDs, peak sampled451.563MiB. BOTH actual cgroups memory.max32GiB, swap.max/current0, effective CPUs0–7; EVERY observed kernel TID affinity within0–7. This is sampled coverage, not an assertion that an unsampled short-lived TID was individually read; hard cpusets bound those too.
- Host sampled peak used7.087GiB/min available114.602GiB. Existing host swap unchanged (~1.967GiB), NOT container/native swap; no host guard fired.
- Initial physical cleanup00:09:51ET: native inactive/dead/MainPID0/empty ControlGroup, owned container absent, Docker/GPU/helpers empty. **AFTER collection00:13:46ET**, both recorded cgroup paths physically absent and ALL34 observed TIDs exited. Unit still inactive/PID0/empty cgroup; Docker/container/GPU/helpers empty. Host used6.597GiB/available115.092GiB. See postcollection-physical.json. No cleanup or claim-release shortcut.

## Files and exact output identities

- `rig-001/rigged.blend` — SHA256 f6ba9dc816f015264a782d3b32726800a81203df33498806f703d3a1ad2bedca
- `rig-001/rig-contract.json` — actual loaded/fitted31 rest, SHA256378dde142a64bc2a7970c2e31855ea27f82354a8ab373fd3606213795798f195
- `rig-001/result.json` — actual10 before/after rest rows and both LOD outcomes, SHA256855501c87b4cd01683a099ade71854c7730f5a233daf6eb9914ba5883b956444
- `rig-001/source.py` — exact approved helper d057a375131dd2977f823336468fda6dc637098af2794d6ec5e43487c5f3c713
- `run.log`, `start.txt`, `native-exit.txt`, `memory.jsonl`, `live-threads.jsonl`, `cleanup.txt`, `postcollection-physical.json`, `identities.sha256`, `call.done` — retained actual raw evidence.
- `../trellis-rig-001-launch.sh` — EXACT local wrapper sent to B via SSH stdin for this call, same approved guard/watchdog/observer recipe; only rig-only paths/command and fifth source changed from002.

**STOPPED for parent qualification/checkpoint.** No pose adapter, export, scoring, publication, old-GLB patch, model GPU, dependencies/downloads, source commit or Git staging. No further call is authorized. Later poses/export require a separate GO; this technical rig pass does not reopen the accepted002 hand/clay loop.
