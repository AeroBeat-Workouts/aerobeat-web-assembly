# TRELLIS high/low body derivation — CPU source prep, not run

Next actual boundary: derive two unrigged working body meshes from the unchanged raw master, report topology before/after geometry operations, then render eight neutral views. Parent checkpoint and separate actual-retopology GO are required. C4 prioritizes this continuous TRELLIS body; the .8 procedural Boolean route is parked and .8 now owns separate proper-hand replacement and R6 31-joint integration. Actual001 failed at HIGH topology and was physically cleaned (see body-result.md); no valid .8 handoff exists. The next explicit recipe is002, NOT an automatic rerun or fallback. The clean slot is NOT permission to load yet. No workload launched for this preparation.

## Diagnosis before the 002 source fix

- **Observed failure / expected behavior:** 001 raises `Invalid derived body surface; stop without fallback` at HIGH validation; expected a closed, one-component budgeted surface. Full actual counts and cleanup are preserved in body-result.md and trellis-body-001/geometry.json.
- **Execution path:** import raw → canonical registration → raw mesh_summary → collapse120k → tiny merge/dissolve/normal cleanup → mesh_summary → rejection. LOW never executes.
- **Root cause:** raw contains225 components/18,872 boundary/35,742 nonmanifold edges; collapse and tiny cleanup leave18,295 boundary/35,141 nonmanifold edges. Neither operation reconstructs a globally closed surface. Visual continuity was an incorrect topology assumption.
- **Alternatives:** decimator defects could contribute but do not explain the already-invalid raw; resource/build failure is contradicted by completed operations and actual low memory use. Inconsistent normals improve539,285→540 but winding repair alone does not close holes.
- **Why the previous recipe failed:** it simplified/repaired local symptoms instead of rebuilding the defective surface before simplification. No prior reconstruction stage was attempted on this raw input.
- **Unknowns / minimal reproduction:** the one retained001 command reproduces rejection; mass preservation/genus and closed output of the explicit new reconstruction remain unknown until a separately authorized002 call.
- **Verification / recommended fix:** raw facts first → existing cleanup/normals → ONE declared native SMOOTH octree9/.9 reconstruction → cleanup/topology/bounds/genus → require_closed BEFORE any collapse; then unchanged high/low recipe. Eight views test retained mass; no algorithm loop or alternative fallback.
- **Build facts:** actual body-run.log line58 confirms the pinned CPU container ran Blender4.0.2. Parent's actual build-option diagnosis reports OpenVDB=false. No actual working OpenVDB evidence is available for this image, so do not propose a voxel call or rerun a sphere/availability probe; use the explicitly supported native SMOOTH path.
- **Debugging record:** Problem=nonwatertight high; symptom=HIGH rejection; cause=invalid raw surface not reconstructed; evidence=001 raw/high counts; failed approach=collapse+tiny cleanup; correction=one declared pre-high reconstruction; test=post-reconstruction topology/bounds/genus then budget/views; components=owned body driver/R5 native remesh/R6 mesh_summary; uncertainty=actual repaired topology and shape preservation.

## Minimal reuse

- New `scripts/ghosts-r7-trellis-body.py` imports the existing R5 decimate/cleanup functions, not its build/rig entry point. It reuses actual R6 rig-stage-005.py's importable mesh_summary only; no rig function is called.
- Small refactor of OWNED `scripts/ghosts-r7-trellis-review.py` exposes load_raw/render_four. The existing canonical mapping, scale3.42/floor0, four camera positions/target1.7/ortho4.15/768/CPU4/12samples remain unchanged. Temporary lights/camera are removed between high/low sweeps so lighting does not accumulate. The standalone raw-review mode still exists unchanged in meaning.
- Topology is first recorded on the raw working mesh before cleanup/decimation, in the canonical viewing registration. Only coordinates have undergone the same rigid rotation/uniform scale/translation; no topology has changed. mesh_summary's degenerate-area threshold is therefore evaluated in canonical scene units, as it is on high/low.
- NEW002 stage BEFORE high collapse: working raw copy → existing R5 cleanup/recalculate normals → ONE supported native SMOOTH Remesh octree9/scale0.9/remove_disconnected=true/threshold0.01 (~7mm grid in the canonical units) → cleanup/report bounds, Euler characteristic, genus and topology → require_closed. Stop invalid BEFORE collapse. Genus is reported only for a closed, oriented, single component; otherwise null. This is the explicit global repair for observed invalid raw geometry, not a method loop or the unrelated procedural-overlap input.
- High AFTER closed reconstruction: unchanged R5 native collapse decimation to120,000, then existing R5 merge-distance0.0001/dissolve0.00001/loose-vertex cleanup and outward normal correction. No post-sculpt or re-normalization.
- Low: from high, the EXISTING R5 planned native Smooth Remesh octree8/scale0.9/remove_disconnected=true/threshold0.01; cleanup, report, then R5 decimate5000/cleanup/report. This remesh is the original successful R5 low recipe, NOT a failure-triggered fallback. Previous R5 direct collapse had stalled above budget, so a new direct-collapse retry is not substituted here. It is surface reconstruction, not authored anatomy, and actual muscle-volume preservation still needs the eight views.
- Every DERIVED stage must be one connected surface with zero boundary/nonmanifold/degenerate/inconsistent-winding edges/faces; otherwise stop and retain geometry.json, no fallback. High must be<=120000 and low<=5000 triangles. The low body budget leaves room for new proper hands later; source curled hands remain explicitly unqualified.

Handoff interface for .8: `trellis-body-002/high-body.ply`, `low-body.ply`, and `geometry.json` (raw and derived stage topology/counts plus body-file vertex/triangle counts). Both PLYs use the existing R5 binary PLY writer; exact canonical coordinates, +Y up/−Z front, raw registration floor0/height3.42 scene units, no second axis transform or rescaling on import. Actual post-operation bounds are included at each stage; surface reconstruction may shift extrema slightly and the derived meshes are NOT independently rescaled. They contain geometry only, no bones/weights/maps; curled hands are still present and must be replaced by .8, not accepted. The separate .8 lane owns proper modeled open T-pose hands and immutable R6 31-joint integration; it must not call the old R5 rig path. Files are written only after BOTH body meshes pass topology/budget checks. Also save body.blend as a native working scene (raw hidden + high/low derived bodies), not a runtime model export. Eight PNGs: high/low×front/side/back/threequarter. Gray clay exposure−0.7 as requested; no score/camera/mask change. No shape sculpt, proportions, mirroring, pose, armature, weights, maps, GLB/exporter, old body payload or hand library. No nvdiffrast, model cache/dependencies or GPU.

## ONE future command, not executed

At GO, copy the two reviewed owned drivers and the existing R6 rig-stage-005.py into the existing R7 remote directory. Existing R5 helper stays unchanged. Verify current claim/host/headroom/output absence and source master SHA3cd38b1d…c4eed. Parent supplies the new absolute deadline.

```sh
systemd-run --user --pipe --wait --unit=aerobeat-r7-trellis-body-002 \
 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
 -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=300s \
 /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
 --log /home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-body-002-memory.jsonl \
 --timeout 270 --container aerobeat-r7-trellis-body-002 -- \
 docker run --rm --pull=never --network=none --name aerobeat-r7-trellis-body-002 \
 --memory=32g --memory-swap=32g --cpuset-cpus=0-7 \
 -e OMP_NUM_THREADS=4 -e OPENBLAS_NUM_THREADS=4 -e MKL_NUM_THREADS=4 \
 -v /home/derrick/aerobeat-asset-pilot:/w -w /w \
 sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 \
 blender -b -t 4 --python-exit-code 1 --python /w/ghosts-r7-reference-001/ghosts-r7-trellis-body.py -- \
 /w/ghosts-r7-reference-001/trellis-geometry-001/master.ply \
 /w/ghosts-r7-reference-001/trellis-body-002 \
 /w/ghosts-r5-001/ghosts-r5-rig-blender.py \
 /w/ghosts-r7-reference-001/rig-stage-005.py
```

No GPU flag. Same native+Docker32GiB/noSwap/0–7 controls and host stop102GiB-used-or-available<8GiB. The prior12-second raw review ended before its separate live snapshot; for this call start the live native/Docker/ALL-thread capture WITH the launch, not as a later turn. Missing live data must remain an honest gap, never a rerun. Collect the job and actual native/container/PID/cgroup/helper/GPU cleanup afterward.

CPU checks: both drivers compile without importing bpy; camera/load functions remain unchanged after refactor apart from object cleanup; exact targets120000/5000 and planned remesh settings verified; topology rejection tested on simple fact dictionaries; command shell syntax parses. These are source-only checks, not high/low geometry or appearance acceptance. No shared root README/plan/.8 source, old helper, staging, commit or hardware load changed.
