# R7 neutral001 remesher diagnosis

## Exact observed failure and expected behavior

Actual neutral001 (`bash-2143`, exit1) loaded exact006 and failed at `bpy.ops.object.voxel_remesh()` with **“Voxel remesher failed to create mesh”**, before any render. Expected: union the new anatomy surfaces into one continuous mesh, retaining the frozen R6 armature. No actual body/hand milestone was produced.

## Execution path

The builder loads006, removes old body objects, creates new lofts/ellipsoids/digits, joins the parts, recalculates winding, and requests object voxel remesh. The pinned Blender operator returned the generic failure. Neither skinning nor rendering/export was reached.

## Root cause and discriminator

One authorized short pinned-Blender probe (`bash-2144`, exit0, native runtime2.038sec) used factory-empty state and a normal UV sphere, not candidate geometry:

- Actual Blender4.0.2, build hash `Unknown`, **`bpy.app.build_options.openvdb == false`**.
- Known-positive sphere before:362 vertices/384 polygons.
- `object.voxel_remesh()` on that sphere reproduced the identical generic error.
- Existing non-VDB native `REMESH` modifier, mode `SMOOTH`, depth5, keep disconnected components, **succeeded on the same sphere**:3928 vertices/3926 polygons.

The selected pinned build lacks the OpenVDB backend required by the object voxel-remesh operator. This isolates an executable capability mismatch, independent of candidate anatomy. The conditional joined-body instrumentation was therefore **not run**; no new candidate generation was needed for diagnosis.

## Alternatives, prior fixes and unknowns

Malformed joined geometry or excessive requested grid detail cannot explain the unsupported build option plus the same failure on a single coarse sphere. They are not needed to explain neutral001. No speculative product fix/retry was attempted before this probe. Normal winding was already recalculated in001; it cannot supply a missing backend.

Unknown: whether the full body retains continuous topology, hand detail, silhouette and acceptable weights under the compatible modifier. The sphere test proves availability, not body acceptance. Actual neutral002 inspection remains necessary. No depth/anatomy/rig changes are justified by this backend result.

## Recommended minimal fix and verification

Replace only the unsupported operator with the existing non-VDB native `REMESH` modifier in `SMOOTH` mode. Derive its power-of-two octree depth from current body bounds and existing target spacing, rounding down so it is **not finer** than the original .006 target. Keep disconnected-component removal disabled to avoid silently discarding hands/digits. Preserve all front-fit parameters and armature/rest/clip contracts. Do not install another Blender or introduce an automatic fallback loop.

Source compile/help/self-check/front-only input check should precede parent checkpoint+GO. Only then run one fresh neutral002 under the same caps; inspect front, hand closeups and all actual neutral views. Body topology/detail remains unqualified until that run. No poses/GLBs/scores/publication are authorized by this diagnosis.

## Resource and cleanup record

Fresh registry20:10:20 retained B14933/Cgpu:false. Probe preflight20:10:46:123597279232bytes available; no Blender/GPU compute workload. Configured native120sec/watchdog90sec,32GiB/no swap, CPUs0–7, threads4, GPU hidden, unchanged host-memory guard. The probe itself captured **21 actual Blender kernel-thread masks**, all0–7, in `diagnostic-001/result.json`. This does not retroactively prove the unavailable neutral001 live-thread snapshot.

Cleanup20:11:13: probe unit inactive/MainPID0/ControlGroup empty/cgroup absent; no Blender/GPU compute processes;123593555968bytes available; swap2115747840, decreased from2115796992. Successful transient-unit properties had already disappeared, so cleanup's default/infinity properties are not asserted as live caps. Raw launch command/run/resource/result/cleanup files are retained. No owned workload remains.

## Debugging record

Problem: neutral001 could not union new anatomy.
Observed symptom: generic object voxel-remesh failure.
Root cause: pinned Blender is compiled without OpenVDB.
Evidence: actual build option false + identical known-positive sphere failure; native non-VDB modifier succeeds.
Failed approaches:001 object voxel remesh; no blind retries.
Corrective action: replace only backend call with compatible native modifier.
Verification test: source checks, parent checkpoint+GO, one fresh capped neutral002 and actual image inspection.
Related files/components: own R7 builder, unchanged pinned Blender, diagnostic probe/result/logs.
Remaining uncertainty: actual joined body topology, hand detail and reference fit under compatible remeshing.
