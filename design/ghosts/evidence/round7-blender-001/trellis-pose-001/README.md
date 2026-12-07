# Actual pose/export001 — native export PASS; visible LOW folds remain

ONE approved CPU call on B ran **2026-12-07 00:26:00–00:27:24ET**, runtime **84.058s**, native/job exit0 (`bash-2209` collected). ALL24 actual PNGs personally opened individually before reporting. **This is NOT a clean visual-art or production acceptance:** LOW Boxing has obvious elbow folds/pinching. STOPPED for parent qualification/checkpoint; this GO is consumed. Absolute00:45ET bound honored.

## Actual visual review — all front/side/back/threequarter originals opened

| LOD / pose | Observed result and residuals |
|---|---|
| High Neutral | Coherent connected T-pose; no obvious detached part or gross collapse. Existing body contour/ripple detail is conspicuous over abdomen, back and calves; arm/wrist transitions remain lumpy. |
| Low Neutral | Same overall silhouette; reduced detail, visibly angular shoulder/back/knee patches and forearm edges. No obvious disconnected hand. |
| High Flow | Wide bent-leg stance and forward open palms read coherently. Arms/hands stay joined; elbows rounder than LOW, with compressed/bunched transition regions. Body contour ripples remain. |
| Low Flow | Stance/hand placement tracks HIGH, but elbows/knees are more angular. Thin dark knee creases are visible in side/threequarter views; rear shoulder/back facets remain. |
| High Boxing | Raised open-hand guard, not fists. Forearms remain connected but stretched/striated folds and pointed/compressed elbow contours are visible, especially front/threequarter. No catastrophic limb loss seen. |
| Low Boxing | **Clear dark triangular elbow folds/pinching in front and threequarter; angular wedge-like elbow underside in side.** Knee crease/faceting also visible. This is a real deformation-quality concern, not a visual PASS hidden behind successful GLB checks. |

Hands remain the unchanged002 whole open GAMEHAND shape, with fingers/thumbs attached and carried with the wrists; there is no finger articulation or fist authoring in this rig. No new hand/clay loop or approval is implied. Foot bottoms stay near the Neutral image baseline after the specified rigid placements; heel/toe tilt varies in side views. No ground plane/contact test was supplied here, so these images do **not** certify exact sole contact or penetration-free grounding. Dark folds are directly visible; their precise self-intersection topology was not measured. No exhaustive intersection claim.

## Actual data/export result

- NEW `pose-export-001/high.glb` **3185420bytes / 56044v / 112084tri**; NEW `low.glb` **201084bytes / 2756v / 5508tri**. Each has ONE skin,31 joints, zero images/textures, max4 influences. Exported max weight-sum errors high1.4202669263e-7 / low1.2665987015e-7. Existing native pair validator passed; the same existing validator also passed on the collected real GLBs without BPy.
- Both have Flow and Boxing clips, **31 rotation channels each**, no bone translation/scale channels. Rigid placement metadata Flow[0,−.16,0], Boxing[0,−.21,0]; actual report Neutral[0,0,0], FlowY−.1599999964, BoxingY−.2099999934. Unchanged006 TARGETS are recorded in build.json. Native posing guard required every pose-bone location0/scale1.
- Actual31 rest contract is **byte-identical to rig001** (SHA378dde142a64bc2a7970c2e31855ea27f82354a8ab373fd3606213795798f195). Producer's exact before/after raw geometry, faces, group layout and weight preservation guard passed. Shared actual rig/hierarchy/identity guards passed. No rebuild, rest fit or reskin.
- `character.blend`, actual contract, build.json and24 PNGs were produced. Existing CPU Cycles64 / threads4 / 768x768 / ORTHO4.15 / no denoise recipe unchanged. These are diagnostic Blender views, **not** production453d94a/1024perspectiveFOV30, IoU, browser, installed or game acceptance.
- Log retains two standard-addon invalid-escape SyntaxWarnings and two **Draco compression library unavailable** ERROR lines. Both NEW uncompressed exports finished successfully and validated; no compression dependency was installed, no retry or workaround performed.

## Source, limits and physical cleanup

Fresh registry read00:23:41ET and actual B admission00:24:32ET: used6.579GiB/available115.111GiB; Docker/GPU/helpers empty. Retained standing B claim14933e47ae114fcb9a5479bca18a7c0a, NOT released. Staged ONLY unchanged adapter + needed rotation-only source. ALL5 source identities plus exact new rig input matched checkpoint87e1c18b636b51b299d737f61fdc496bce49ba6e before invocation. Single RO input rig001 blend SHA f6ba9dc816f015264a782d3b32726800a81203df33498806f703d3a1ad2bedca. Source snapshot `source.py` is exact adapter6326cba084714711683f41bfb788b0ca0243edb1d7ed5cbaeae8bf1de6a2b621; snapshot copied by the actual wrapper, not a source edit.

- Same-shell LIVE observer started BEFORE the ONE native call. Native **282** nonempty snapshots /13 distinct observed TIDs /17.016MiB sampled peak; Docker **276** /43 distinct TIDs /296.262MiB peak. BOTH actual memory.max32GiB, swap.max/current0 and effective CPUs0–7; EVERY observed kernel TID affinity within0–7. Hard cpusets also bound unsampled short-lived TIDs; snapshots are not a claim to have individually read every such transient thread.
- Exact approved pinned828c…555 CPU image, noPull/networknone/GPUhidden/noGPUrequest, threads/env4, native Runtime300/watchdog270, host stop used>=102GiB or available<8GiB retained. Host sampled peak used6.937GiB/min available114.753GiB; existing host swap unchanged (~1.967GiB), native/container swap0. No guard fired.
- Initial cleanup00:27:24ET: unit inactive/dead/PID0/empty cgroup; owned container absent, Docker/GPU/helpers empty. **AFTER collection00:28:04ET**, BOTH sampled cgroup paths physically absent and ALL56 observed TIDs exited; same empty unit/container/Docker/GPU/helper state. Host used6.651GiB/available115.039GiB. Raw postcollection-physical.json proves this; standing claim retained.

## Collected files and inspection note

`pose-export-001/` holds NEW high.glb, low.glb, character.blend, rig-contract.json, build.json and24 PNGs. This root holds source.py, identities.sha256, run.log, memory.jsonl, live-threads.jsonl, start.txt, native-exit.txt, cleanup.txt, postcollection-physical.json and call.done. `../trellis-pose-001-launch.sh` is the EXACT executed wrapper sent via SSH stdin, not a reconstruction.

Output SHA256: high54b46cd44e4b64806bc53a338f8f8234ed4e141b4e74a331059ca39b060f7f1d; low22636afbb3117b68bbe6474e5fac600905e96d650274ba03ba768ab5bd7a29f2; character a6c346640c57f292589b3b122ece0abe82aac56fa7680662e627145e5244ffec; build1a674524ee64cbab389b96217e6fca1fdb16b1290fc5091a38170b022dc2ddc3.

Consumer inspection diagnosis: the first local inspection script stopped at `<stdin>:9 AssertionError` because it compared entire validation reports including their environment-specific `path` strings. Native reports name `/results/pose-export-001/*.glb`; local validation correctly names collected local files. Diagnostic comparison found ONLY these two path differences; every asset-validation field agrees, and the existing real-GLB validator returned success. No prior fix existed; corruption/native failure alternatives are contradicted by that exact diff and successful validation. Reproducing whole-report equality reproduces this consumer-only error. Correct action is not to treat a relocated path as an asset invariant; no product source or native run was changed/repeated. BPy stayed absent during collected-file inspection; one actual Blender load total. No unexplained native failure remains. The visible LOW folds remain unresolved.

**STOP for parent checkpoint/production QA.** No native retry/probe/second load/source/geometry/rig/weights edit, browser/scorer/publication/default/oldGLBpatch/modelGPU/dependency download, Git stage or commit. No C4 message. Existing R6 engine acceptance rows are not advanced by these Blender diagnostics; parent owns the new production boundary and actual qualification.
