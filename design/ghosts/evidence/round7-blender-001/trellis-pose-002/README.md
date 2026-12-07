# Combined LOW elbow + alignment002: actual native result

One approved call from ORIGINAL rig001, checkpoint `97c8ffbd6738da119fb34d50d8fb65fefb264c50`. Native exit **0**, service runtime **84.040 seconds**, 2026-12-07 02:50:37–02:52:02 EST. No retry. All24 new native diagnostic images were personally opened. **Not clean-art, production-renderer, installed or score acceptance.** No browser/scorer ran.

## Actual outputs

`pose-export-002/` contains new `high.glb`, `low.glb`, editable `character.blend`, `rig-contract.json`, `build.json` and24 PNGs. All raw native control logs were collected beside this README. Protected B originals/results and claim14933e47ae114fcb9a5479bca18a7c0a retained.

- HIGH SHA256 `087c1d1d31b8293c71c5bf20fe4e0293f69dc3e8b591bdc92f178f150c0cf2a2`
- LOW SHA256 `149dd4bb20ab2ea799373263af37c7957b14b24fcb645e01caa53100e48cb7aa`
- Original rig001 input SHA256 `f6ba9dc816f015264a782d3b32726800a81203df33498806f703d3a1ad2bedca`
- Exact approved wrapper SHA256 `3b339a48d806cbfbdfae6497d8ae5f58173b9825073fff390ae8b300265a3b1a`; unchanged recipe, no extra alignment flag. Adapter default revision `trellis-alignment-002` plus `--low-elbow-024`.

All six runtime sources and input were checked against pushed identities before invocation; `identities.sha256` records them. Two updated sources were staged to B, no Git staging/commit performed. Fresh registry retained the assigned B claim; its reachability probe said offline, but actual named-host SSH admission succeeded. Actual admission:6.604GiB used/115.085GiB available,2.716TB free, no workloads/GPU helpers/container, original input matched, fresh unit/container/output and pinned existing image present. No image pull or package work.

## Actual preservation and functionality

- Native `build.json` validation passed shared31 names/parents/rest, max4, rotation-only clips and current existing export constraints. `rig-contract.json` exactly equals pose001. Both exported inverse-bind arrays equal pose001.
- HIGH56044 vertices/112084 triangles; LOW2756/5508. Both exported POSITION arrays and triangle indices exactly equal pose001. HIGH JOINTS/WEIGHTS exactly equal pose001; LOW outside the205-vertex band unchanged. No image/texture maps.
- Native saved LOW report:205 eligible/205 changed, family weights normalized; zero unweighted vertices, max4, max sum error4.47035e-8. Actual exported LOW differs at204 vertices (98Left/106Right), NOT205: vertex174 remains100% RightElbow after export, while its tiny native remainder was changed.2551 outside-band rows are exactly unchanged. Exported family-mass difference<=1.06171e-7. This is consistent with export dropping the tiny remainder; no exporter change/retry was made.
- Exported HIGH max sum error1.42027e-7; LOW1.26660e-7. All animation channels are rotations, static keys agree; no per-bone translation/scale keys. Root placement remains metadata outside the skin palette.
- **Normal caveat:** LOW NORMAL array is exact. HIGH has4 differing normal rows, max component delta9.16421e-5, despite identical positions/indices/weights. Cause not isolated; do not claim byte-identical HIGH normals. Native base geometry/rest guards passed. No source correction or extra native call attempted.

Common rigid root translations, matching BOTH GLBs animation extras and native report:

| Pose | Translation |
|---|---|
| Neutral | `[0,0,0]` |
| Flow | `[0,-0.15487849712371826,0]` |
| Boxing | `[0,-0.10342365503311157,0]` |

Existing GLB math applied to actual exported streams gives finite world geometry. HIGH minimum worldY: Flow−2.1069e-7, Boxing4.4324e-8; LOW minimumY:+.000963872/+.001487617 respectively. Thus the common pair minimum is near zero, not independently grounded LODs or proof that every sole is planted. World heights HIGH3.271083/3.322538, LOW3.272907/3.324362 (Flow/Boxing).

## Personally inspected ALL24 actual views

Each row covers front, side, back and threequarter at768px, Blender orthographic4.15—not production1024 perspective FOV30.

| LOD/pose | Observed residuals |
|---|---|
| HIGH Neutral | Body/rest intact; dense surface ripples/banding remain, especially back/abdomen/legs. |
| LOW Neutral | Smoothed body but coarse facets/knee dents remain; no rest-body breakup. |
| HIGH Flow | Open, downward hands attached; elbow/forearm stretch bands and dense ripples remain. Knees crease; tilted/asymmetric feet, side heel visibly raised. |
| LOW Flow | Elbows rounder overall but angular contour remains; **black triangular knee slit** obvious in side/threequarter and visible from front. Feet tilted/asymmetric; no claim of planted soles. |
| HIGH Boxing | Open vertical palms, NOT fists; outer-elbow/forearm stretch ridges and ripples persist. Knee/calves remain creased/wavy. |
| LOW Boxing | **Dark triangular elbow wedges/notches remain in front**, subtle from back; side/threequarter still angular. Knees coarse/faceted. Hands remain open, attached. |

Worst direct native views: `pose-export-002/low-boxing-front.png`, `low-boxing-threequarter.png`, `low-flow-side.png`, `low-flow-threequarter.png`, `high-boxing-threequarter.png`, `high-neutral-back.png`. No clean-art or silhouette-score inference. Parent production ALL24 inspection/one final scorer remain separate.

## Actual controls and physical cleanup

Exact approved pinned CPU image, noPull/networknone/GPU hidden; environment OMP/OpenBLAS/MKL4, Blender `-t4`, scene4. Prestarted observer sampled actual native cgroup282 times and Docker279 times. Every sampled kernel TID affinity was exactly0–7; both effective cpusets0–7, memory.max34359738368, swap.max0, sampled swap.current0. Native11/Docker43 unique observed TIDs; peak sampled current memory17,833,984/325,550,080 bytes. First observer heartbeat already saw native root; observer was started before native invocation as in unchanged approved recipe. No claim of a pre-native empty heartbeat.

Native300s/watch270s controls unchanged. Host peak used6.88448GiB, minimum available114.80508GiB; host pre-existing swap about1.9662GiB, while both workload cgroups used0 swap. Host102GiB-used/<8GiB-available stop bounds never reached.

After collection, `postcollection-physical.json` verifies BOTH observed cgroup filesystem paths absent, ALL54 observed TIDs absent, unit inactive/dead/MainPID0/empty ControlGroup, owned container absent, Docker running list empty, helper list empty and GPU process list empty. Host6.621GiB used/115.069GiB available. Claim and protected results retained.

Two standard-addon SyntaxWarnings and two unavailable-Draco ERROR messages were logged, as001. Both new uncompressed GLBs exported and native validation passed. A local exact205-GLB-row assertion exposed exported vertex174 behavior above; investigation was read-only, no native retry. One mistyped image-read path was corrected; all24 actual images were then opened.

**Worker STOP:** ready for parent real-build review/production QA. No source/recipe change, C/browser/scorer/dependency/GPU-model/pub/default/Git-stage/commit/C4 action in this actual slice.

## Lead qualification and next boundary

The Lead independently verified both new GLB hashes, exact prior31-joint contract, all561 native/Docker samples at32GiB/noSwap/CPU0–7, and all54 observed TIDs/two cgroups physically absent after collection. The Lead personally opened `low-boxing-front.png`, `low-flow-side.png`, `high-boxing-threequarter.png` and `high-flow-front.png`; the worker, not the Lead, opened all24 native views. Elbow wedges, knee slit/creases, high ripples and raised/asymmetric feet remain visible. This permits the approved next measurement, not clean-art acceptance.

At03:09ET December7, the Lead issued a separate GO for the actual new-pair production build and one affected functional QA, with absolute03:35ET C stop plus the existing180-second browser bound. The production renderer stays pinned; all24 actual production body views must be inspected before a separately authorized ONE final unchanged original-B comparison. At that native qualification boundary no scorer GO had been issued; the later production002 README and active plan carry the current continuation state.
