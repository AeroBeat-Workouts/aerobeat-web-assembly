# R7 front-fit Blender candidate lane

C4's19:55 approval selects the simpler route: fit a new Blender body to exact approved012 front, model proper flat open hands, and render coherent side/back/three-quarter views **from that actual mesh**. Failed013/014 images are not inputs. Hidden volumes are authored/inferred, not automatic reconstruction or a qualified reference match.

The builder loads exact006 `R6Rig` and retains its31 joints/rest transforms. Old body geometry is removed only from the loaded scene. New continuous anatomy and four straight adjacent fingers plus relaxed thumbs use existing Wrist/Hand bones, with palm planeXZ and palm normal-Y. No finger bones/runtime API are added. New spatial weights reuse the existing R6 elbow/shaft fields and add distal wrist/hand weights.

Actual neutral001 failed before rendering: pinned Blender lacks OpenVDB, and its object voxel-remesh operator also fails on a known-positive sphere. One capped diagnostic proved its non-VDB native REMESH modifier works on that sphere. See `design/ghosts/evidence/round7-blender-001/diagnostic.md`. The builder now uses that native modifier with a power-of-two grid no finer than the original target spacing; anatomy parameters are unchanged. Actual neutral002 passed remeshing/decimation/skinning, then failed before images because `literal_eval` cannot load the real pose targets' `dict(...)` calls. See `design/ghosts/evidence/round7-blender-001/neutral002-diagnosis.md`. Neutral-only now skips all pose setup; full-stage setup uses only the extracted trusted target assignment/function AST, never the old module stages. The CPU self-check exercises this exact loader against real R6 targets without bpy. Parent checkpoint+GO is required before fresh neutral003; no automatic retry.

Actual neutral003 completed (exit0,30.044sec), but **failed visual/topology acceptance**. All17 images were inspected: high body seams/shape mismatch, collapsed/spiked low body and hands, low8512triangles (>6000), both meshes1021nonmanifold edges/3components. See `design/ghosts/evidence/round7-blender-001/neutral003-inspection.md`. Outputs/26-thread native cap proof/resources/physical cleanup are retained. No posing/scoring/export/publication or automatic retry follows; parent/C4 chooses next direction. Commands below describe the historical003 call, not a new authorization or reusable output directory.

## Source-only checks

```sh
python3 -B scripts/ghosts-r7-reference-blender.py --help
python3 -B scripts/ghosts-r7-reference-blender.py --self-check
python3 -B scripts/ghosts-r7-reference-blender.py --check-inputs \
  --front design/ghosts/evidence/round7-reference-001/trial-012-concept-b-pose-reference/front/front.png \
  --out design/ghosts/evidence/round7-blender-001/neutral-003 --neutral-only
bash -n scripts/launch-ghosts-r7-blender.sh
```

Only front is required, pinned to SHA256 `ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228`. Other three reference options remain optional for genuinely valid future references; do not fill them with duplicates or failed edits. With front-only input, only a front backdrop/overlay is created. No reference mirroring is needed or implemented in this route. Optional `--params JSON` overrides the existing source volume/alignment dictionary; no search/fitting framework is used.

## First actual run — only after parent checkpoint + GO

The proposed bound is20:40ET on December6; compute a fresh absolute Unix timestamp at launch, never reuse an R6 deadline. Recheck standing Spark-B claim14933e47, actual host/headroom and physical FLUX cleanup immediately beforehand. No launch may overlap the image-model workload. Parent-owned claim/window decisions remain external to this script.

Stage only this lane's new builder/launcher/README plus required unchanged sources into `/home/derrick/aerobeat-asset-pilot/ghosts-r7-001/`, preserving repo-relative layout:

- `scripts/ghosts-r7-reference-blender.py`, `scripts/launch-ghosts-r7-blender.sh` and this README;
- unchanged `scripts/ghosts-r5-run-stage.py`, `scripts/ghosts-r6-standard-blender.py`, `scripts/ghosts-r6-rotation-only-blender.py`;
- unchanged `design/ghosts/evidence/round6-standard-001/rigged-006/{character.blend,rig-stage-005.py,rig-contract.json,high.glb,low.glb}`;
- exact012 front at its existing repo-relative path above.

Copied source files are read-only inputs. Use existing pinned Blender at the R6 path; no install or whole-repo copy is needed. Old outputs remain untouched.

```sh
# ON assigned Spark-B, from the staged root, AFTER fresh admission and GO:
AEROBEAT_COMPUTE_STOP_AT=$(TZ=America/New_York date -d '2026-12-06 20:40:00' +%s) \
AEROBEAT_RESOURCE_LOG="$PWD/neutral003-memory.jsonl" \
bash scripts/launch-ghosts-r7-blender.sh \
  --front design/ghosts/evidence/round7-reference-001/trial-012-concept-b-pose-reference/front/front.png \
  --out design/ghosts/evidence/round7-blender-001/neutral-003 --neutral-only
```

Launcher uses new R7 unit/layout, CyclesCPU/no GPU, threads4, all-thread native CPUs0–7,32GiB/no swap, native runtime at most900sec and watchdog at most850sec, shortened to the fresh absolute bound. Host guard is unchanged: stop at used>=102GiB or available<8GiB. Retain actual run/job/resource evidence, inspect every live thread's affinity, and prove physical process/cgroup cleanup afterward. The launcher is prepared source, not evidence of admission or a run.

First render order is high-neutral front, then four512² hand closeups (both hands, dorsal and palm-oblique), then remaining neutral views. The low detail level also gets four hand closeups after its front image: low-budget fingers must be inspected too. Hand filenames include high/low so images are not overwritten. It flushes `R7_IMAGE_READY`, `R7_HAND_READY` and `R7_FRONT_AND_HANDS_READY` to the run log so the parent can inspect early images while the rest complete. Final neutral-only output contains eight full-body views, eight hand images, one front overlay, editable `character.blend`, source/parameter snapshots and `build.json`. **No pose clips, GLBs or scoring.**

After actual neutral inspection/tuning, the parent may authorize the full stage with reviewed parameters, a fresh directory and no `--neutral-only`. That path reuses006 rotation-only clips and actual export/validate_pair for24views/high+lowGLBs. Low remains strictly below6000tri. It never invokes the old thin-body stage or frozen005 geometry-payload writer. Inspect actual posed four views before any original-B score.

## Unchanged R6 review camera conventions

+Yup/-Zfront, resolution768², ORTHO scale4.15, look target `(0,1.70,0)`, image-up constructed from worldY. Front `(0,1.70,-8)`, positive-X side `(8,1.70,0)`, back `(0,1.70,8)`, positive-X/front three-quarter `(5.7,1.90,-5.7)`. Original R6 area lights are reused. The separate original-B scoring camera is untouched. Rigid placement remains neutral0/FlowY=-.16/BoxingY=-.21, never animated bone translations.

## Front012 starting width calibration

The existing012 README measures head138px and mid-upper-arm80–81px. At authored head width.35, mid-arm radius is.102 (~.583heads), not the old.185. Deltoid stays heavier at.150. Forearm radii.110/.097 taper.060/.052 are approximate full-frame visual readings (~.55–.63heads), not exact endpoint measurements. Documented thigh mean.9655heads gives radius.169; calf.7825 gives.137. Waist1.507 gives.264, lowerchest1.993 gives.349, hip1.906 gives.334; pectoral outer extent.340 avoids overriding chest calibration.

Axis positions/rest hierarchy remain frozenR6. Depth radii and hidden anatomy remain provisional/inferred until the actual neutral mesh is inspected. Pixel measurements carry approximately±4px endpoint uncertainty. Union/smoothing and neighboring volumes may change projected widths: actual renders, not these input parameters, determine fit. No publication, playable/default/private changes or commits are performed by this script.
