# TRELLIS high/low body derivation — CPU source prep, not run

Next actual boundary: derive two unrigged working body meshes from the unchanged raw master, report topology before/after geometry operations, then render eight neutral views. Parent checkpoint and separate actual-retopology GO are required. C4 prioritizes this continuous TRELLIS body; the .8 procedural Boolean route is parked and .8 now owns separate proper-hand replacement and R6 31-joint integration. The slot is physically clean after raw review, but this is NOT permission to load yet. No workload launched for this preparation.

## Minimal reuse

- New `scripts/ghosts-r7-trellis-body.py` imports the existing R5 decimate/cleanup functions, not its build/rig entry point. It reuses actual R6 rig-stage-005.py's importable mesh_summary only; no rig function is called.
- Small refactor of OWNED `scripts/ghosts-r7-trellis-review.py` exposes load_raw/render_four. The existing canonical mapping, scale3.42/floor0, four camera positions/target1.7/ortho4.15/768/CPU4/12samples remain unchanged. Temporary lights/camera are removed between high/low sweeps so lighting does not accumulate. The standalone raw-review mode still exists unchanged in meaning.
- Topology is first recorded on the raw working mesh before cleanup/decimation, in the canonical viewing registration. Only coordinates have undergone the same rigid rotation/uniform scale/translation; no topology has changed. mesh_summary's degenerate-area threshold is therefore evaluated in canonical scene units, as it is on high/low.
- High: R5 native collapse decimation to120,000, then existing R5 merge-distance0.0001/dissolve0.00001/loose-vertex cleanup and outward normal correction.
- Low: from high, the EXISTING R5 planned native Smooth Remesh octree8/scale0.9/remove_disconnected=true/threshold0.01; cleanup, report, then R5 decimate5000/cleanup/report. This remesh is the original successful R5 low recipe, NOT a failure-triggered fallback. Previous R5 direct collapse had stalled above budget, so a new direct-collapse retry is not substituted here. It is surface reconstruction, not authored anatomy, and actual muscle-volume preservation still needs the eight views.
- Every DERIVED stage must be one connected surface with zero boundary/nonmanifold/degenerate/inconsistent-winding edges/faces; otherwise stop and retain geometry.json, no fallback. High must be<=120000 and low<=5000 triangles. The low body budget leaves room for new proper hands later; source curled hands remain explicitly unqualified.

Handoff interface for .8: `trellis-body-001/high-body.ply`, `low-body.ply`, and `geometry.json` (raw and derived stage topology/counts plus body-file vertex/triangle counts). Both PLYs use the existing R5 binary PLY writer; exact canonical coordinates, +Y up/−Z front, raw registration floor0/height3.42 scene units, no second axis transform or rescaling on import. Actual post-operation bounds are included at each stage; surface reconstruction may shift extrema slightly and the derived meshes are NOT independently rescaled. They contain geometry only, no bones/weights/maps; curled hands are still present and must be replaced by .8, not accepted. The separate .8 lane owns proper modeled open T-pose hands and immutable R6 31-joint integration; it must not call the old R5 rig path. Files are written only after BOTH body meshes pass topology/budget checks. Also save body.blend as a native working scene (raw hidden + high/low derived bodies), not a runtime model export. Eight PNGs: high/low×front/side/back/threequarter. Gray clay exposure−0.7 as requested; no score/camera/mask change. No shape sculpt, proportions, mirroring, pose, armature, weights, maps, GLB/exporter, old body payload or hand library. No nvdiffrast, model cache/dependencies or GPU.

## ONE future command, not executed

At GO, copy the two reviewed owned drivers and the existing R6 rig-stage-005.py into the existing R7 remote directory. Existing R5 helper stays unchanged. Verify current claim/host/headroom/output absence and source master SHA3cd38b1d…c4eed. Parent supplies the new absolute deadline.

```sh
systemd-run --user --pipe --wait --unit=aerobeat-r7-trellis-body-001 \
 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
 -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=300s \
 /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
 --log /home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-body-001-memory.jsonl \
 --timeout 270 --container aerobeat-r7-trellis-body-001 -- \
 docker run --rm --pull=never --network=none --name aerobeat-r7-trellis-body-001 \
 --memory=32g --memory-swap=32g --cpuset-cpus=0-7 \
 -e OMP_NUM_THREADS=4 -e OPENBLAS_NUM_THREADS=4 -e MKL_NUM_THREADS=4 \
 -v /home/derrick/aerobeat-asset-pilot:/w -w /w \
 sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 \
 blender -b -t 4 --python-exit-code 1 --python /w/ghosts-r7-reference-001/ghosts-r7-trellis-body.py -- \
 /w/ghosts-r7-reference-001/trellis-geometry-001/master.ply \
 /w/ghosts-r7-reference-001/trellis-body-001 \
 /w/ghosts-r5-001/ghosts-r5-rig-blender.py \
 /w/ghosts-r7-reference-001/rig-stage-005.py
```

No GPU flag. Same native+Docker32GiB/noSwap/0–7 controls and host stop102GiB-used-or-available<8GiB. The prior12-second raw review ended before its separate live snapshot; for this call start the live native/Docker/ALL-thread capture WITH the launch, not as a later turn. Missing live data must remain an honest gap, never a rerun. Collect the job and actual native/container/PID/cgroup/helper/GPU cleanup afterward.

CPU checks: both drivers compile without importing bpy; camera/load functions remain unchanged after refactor apart from object cleanup; exact targets120000/5000 and planned remesh settings verified; topology rejection tested on simple fact dictionaries; command shell syntax parses. These are source-only checks, not high/low geometry or appearance acceptance. No shared root README/plan/.8 source, old helper, staging, commit or hardware load changed.
