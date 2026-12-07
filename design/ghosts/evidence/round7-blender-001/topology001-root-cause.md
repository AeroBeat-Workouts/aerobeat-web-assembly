# Actual topology diagnostic: first defect is native Remesh, not binding

## Observed failure and expected behavior

Neutral003 had seams, collapsed low geometry/hands,1021nonmanifold edges and a missed low budget. Expected: union the existing closed anatomy volumes into a usable manifold surface, then reduce and skin without collapse. One actual unchanged-builder diagnostic (`bash-2153`, exit0,14.043sec) recorded every requested boundary using actual003 parameters and stopped before pose/camera/render/export.

## Actual execution path and earliest bad stage

| Stage | Vertices | Triangles | Nonmanifold edges | Components |
|---|---:|---:|---:|---:|
| Join existing primitives |6142|12188|0|24|
| Native SMOOTH Remesh |224398|451924|**1021**|3|
| Two smoothing iterations |224398|451924|1021|3|
| High decimation |58435|119998|1021|3|
| Low decimation |2681|**8490**|1021|3|
| Skin high |58435|119998|1021|3|
| Skin low |2681|8490|1021|3|

All stages have finite coordinates,0boundary edges,0degenerate faces and0inconsistent-winding edges. The24 joined input surfaces are individually closed; joining is not a Boolean union and does not eliminate their overlapping interiors.

**First measured topology defect: the native Remesh application introduces1021nonmanifold edges.** Smoothing and both reductions retain them. Thus decimation/binding cannot be the origin of these edges. The current native remesher is not a valid union operation for these actual intersecting anatomy volumes, despite succeeding on a simple sphere.

Low reduction already misses5800 before skinning (8490triangles in this diagnostic). Raw bounds change from highY[.000712,3.418290],Z[-.447857,.259327] to lowY[.046224,3.365016],Z[-.504047,.272609]. This is a reduction-stage geometry change on an already invalid input, not a bind-only effect. The diagnostic low count differs slightly from003's8512; both miss the target and share exactly1021nonmanifold edges. Do not claim byte-identical low reduction or infer a newly rendered image: no diagnostic render was authorized.

## Binding discriminator

Raw/evaluated local and world bounds match throughout. Maximum per-index raw-to-evaluated neutral displacement after skinning is3.332e-8high and3.032e-8low world units. Object/world/parent-inverse matrices are identity, rig basis error0. Raw counts/bounds do not change during skinning. Neutral binding is therefore **not the cause of the observed gross collapse**; changing weights/binds would target the wrong stage. This does not qualify untested posed behavior.

## Why previous fixes were insufficient / alternatives

The backend fix only established that non-VDB Remesh executes; the actual intersecting body now disproves its assumed clean-union behavior. The AST fix was unrelated to geometry. No product anatomy/remesh/decimation/skin changes were made for this diagnostic.

A reduction-only origin for1021edges is contradicted by their presence before reduction. A binding origin for gross spikes is contradicted by unchanged raw geometry and negligible evaluated displacement. Separate manifold components at join are expected input volumes, not proof of a valid combined solid. Exact intersection semantics inside the remesher were not independently reverse-engineered; the causal stage is directly isolated without needing that speculation.

## Smallest recommended direct fix and verification

Perform a **true EXACT Boolean union of the existing closed primitives before the current remesh/reduction pipeline**, recalculating outward normals on each operand first. Keep all authored positions/radii/rig, existing remesh spacing, smoothing, budgets and cameras unchanged. This addresses the overlapping-volume input at the first failing stage, rather than moving anatomy, increasing budgets, changing binding or silently retrying algorithms.

This is a recommendation, **not implemented or validated**. Parent checkpoint+GO precedes source fix/next native call. Verify actual manifold counts immediately after union and current remesh, then the actual low budget and images. Stop/report if the result is invalid; do not auto-tune, try alternative solvers or continue to posing/scoring. Boolean availability and preservation of the intended hands still require that genuine next check.

Rounded-volume authoring remains a separate failure. Height/leg/foot claims from the unregistered003overlay remain unproven. Any later fit alignment is only uniform scale+XYtranslation with disclosed manual uncertainty; no bone moves or score-camera/mask changes follow this report. Actual003 and earlier history are untouched.

## Resources, retained evidence and physical cleanup

Fresh20:44:30 dgx-spark-b preflight: no model helper/Blender/GPU compute process;123607130112bytes available. Only existing DSH proxy/sudo-broker host services were present. Standing claim14933 remained; no new claim/GPU task.

Tight native180sec/watchdog150sec, fresh20:55ET bound,32GiB/noSwap,CPU0–7/threads4/GPUhidden/unchanged host guard. An authorized read-only in-process observer was added to the temporary diagnostic driver, not product geometry, to capture live threads **at all7 boundaries**. Actual22threads before skin/25after skin, every mask0–7, live memory.max34359738368/memory.swap.max0/cpuset0–7. Raw unit's256KiB peak is not presented as a credible per-Blender peak. Seven host samples: maximum used7654129664bytes, minimum available123009036288; swap unchanged2114494464.

Physical cleanup20:46:35: unitinactive/MainPID0/Resultsuccess/ControlGroup empty/cgroup absent; no Blender/model/stage helper or GPU compute process. Available123578351616bytes; swap2114433024decreased. Native compute job collected. A20sec initial output-copy timeout did not involve or restart Blender; subsequent background copy `bash-2155` completedexit0 and was collected. All7boundary blends, source/actualparams, stage facts, live observer, raw run/resource/preflight/cleanup logs are retained locally in `diagnostic-topology-001` and adjacent `topology001-*` files. No workload remains.

## Debugging record

Problem: invalid union followed by destructive low reduction.
Observed symptom:1021nonmanifold edges and low collapse/budget failure.
Root cause: native SMOOTH Remesh first introduces bad topology on joined overlapping body volumes.
Evidence:0→1021edges precisely at remesh; preserved afterward; neutral skin displacement<3.4e-8.
Failed approaches: sphere/backend availability did not prove body union; no blind new fixes.
Corrective action: recommend one explicit Boolean union before existing pipeline, pending parent checkpoint+GO.
Verification test: actual post-union/remesh topology, low budget and actual body/hand views; no source-only acceptance.
Related files/components: unchanged R7 builder, temporary instrumented driver, actual stage blends/facts.
Remaining uncertainty: proposed Boolean union runtime/manifold/detail result; later authoring/registered-fit quality.
