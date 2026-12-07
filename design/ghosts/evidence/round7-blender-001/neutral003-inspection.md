# Neutral003: run succeeded, candidate quality failed

## Actual outputs and disposition

One authorized call, `bash-2149`, exited0. Native runtime30.044sec; CPU time84.819sec; native memory peak583.8MiB and swap peak0B. All outputs were copied from Spark-B:8 neutral body images,8 high/low hand closeups,1 front overlay, editable `character.blend`, `build.json`, and source/parameter snapshots. No poses, GLBs or scores were produced.

I personally opened all17 actual images. **FAIL: do not proceed to posing, scoring or publication.** Exit0 proves execution, not character acceptance.

## Observed visual failures

- All four high body views show a crude segmented body with visible seams around shoulders, pectoral volumes, hips and wrists. Pectoral/glute volumes look like attached rounded pieces rather than the approved continuous musculature. High hands have four straight fingers and thumbs, but visible palm/digit-root/wrist seams.
- All four low body views are severely collapsed, with long spiked triangles through head, torso, arms and legs. Both low hands, in both views, have collapsed/spiked palms and fingers. Low-budget hand quality clearly fails.
- The real front overlay shows substantial body-shape mismatch, especially chest, hips, legs and feet. No numerical score was run or inferred.

`build.json` corroborates topology/budget failure: high119998triangles, low8512triangles (**exceeds strict<6000**), both1021nonmanifold edges and3connected components. Both have zero boundary edges, so visual seams are described as observed seams/open-looking rings, not falsely asserted boundary-edge counts. Skin summaries report max4 influences and no unweighted vertices after fallback; low heat weighting required spatial fallback. These weight summaries do not cure geometry failure or prove an unperformed GLB export.

## Actual resource and cleanup proof

Latest source SHA52352911648135734977508da47e1179232d93882b60aa4ece9dde859cbc0c5b matched local/remote. Fresh20:26:44 host preflight: dgx-spark-b, no Blender/GPU compute workload,123618795520bytes available. Standing claim14933 was present; no new claim or GPU task was started.

At20:27:15 actual cgroup snapshot captured both watchdog+Blender PIDs1401944/1401945 and **all26 live kernel threads**, each restricted to0–7. Actual native properties: CPUAffinity/AllowedCPUs0–7,32GiB memory,swap0,runtime782sec. Watchdog752sec from unchanged shortening rule, fresh absolute bound20:40ET. CyclesCPU/threads4/GPU-hidden launch and render logs retained; host guard unchanged at102GiBused or available<8GiB.

15 host-memory samples: maximum sampled used7609237504bytes; minimum available123053928448bytes; swap decreased from2114523136 to2114514944. Whole-host measurements are not represented as per-process peaks.

Physical cleanup20:29:06: unit inactive/MainPID0/Resultsuccess/ControlGroup empty; native cgroup absent; no Blender, stage helper or GPU compute processes. Host available123605807104bytes. No owned workload remains. Successful transient native properties unload after exit; live caps come from the retained live snapshot, not cleanup defaults.

## Next boundary

Parent/C4 inspect these failed actual views and choose the next approved route. No automatic anatomy/mesh fix, candidate retry, pose/export/score, publication, commit or release follows this run. Prior001/002 failures and backend probe remain intact. Native Remesh availability was proven, but full-body union/low reduction/reference fit are not acceptable.
