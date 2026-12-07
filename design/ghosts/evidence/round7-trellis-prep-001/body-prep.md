# 003 source prep: CPU voxel volume, then canonical high/low decimation

Executed after checkpointc4c99859 and two explicit narrow GOs: both003 stages succeeded; see body003-result.md for actual counts, eight views and full physical cleanup. Valid high119998/low5000 canonical body handoff now exists for .8; hands remain unqualified. The commands and source-only checks below preserve the reviewed preparation, not current unexecuted status. C4 keeps the selected TRELLIS body; the procedural path remains parked. No further native load is authorized here.

## Actual failures and available tools

001 collapse/cleanup left18,295 boundary/35,141 nonmanifold edges. 002 native SMOOTH9 reconstruction/cleanup closed boundaries but left181 nonmanifold edges, so it stopped BEFORE collapse. Actual facts and physical cleanup remain in body-result.md/body002-result.md and their geometry.json files. Neither run emitted qualified bodies or eight derived views. Whether002's181 edges were wires or excess face fans was not observed; do not assume either or delete fans blindly.

ONE approved metadata-only CPU invocation2173 ran successfully in existing image272362ad83946ee92df8610d4f8a885d47e456314f07a457f41a337bffee2924. Actual installed metadata: numpy2.3.5/trimesh5.1.0/scipy1.18.1/scikit-image0.25.2. No numerical package, Torch, CuMesh or TRELLIS was imported. Runtime2.031s. Actual in-process limits and one independent live snapshot verified native60/watch45/32GiB noSwap native+Docker/ALL actual single thread0–7/noGPU/networknone. Cleanup21:49:35: success/inactive/MainPID0, native+exactDocker cgroups absent, both1463755/1463832 absent, no owned watchdog/GPU compute; claim retained. package-run.log/package-live-summary.txt/package-cleanup.txt retain evidence. This is tooling metadata, NOT a geometry/model attempt or a binary compatibility test of numerical imports.

## Minimal new pipeline

- `scripts/ghosts-r7-trellis-volume.py` loads raw master with process=False. It applies the SAME raw→canonical registration ONCE: center rawX/depth, proper rotation(-x,z,y), uniform3.42/rawZheight, floor0. Master remains unchanged.
- Surface voxelization uses trimesh's existing subdivide method, pitch0.007 scene units. Pad1 cell before ONE binary closing with full3×3×3 structure, then fill interior. Keep largest6-connected occupied component. Pad1 more cell; Lewiner marching cubes level0.5/allow_degenerate=False. Subtract TWO index-padding cells, then apply the ACTUAL voxel-grid4×4 transform, including pitch and origin. No guessed translation or axis swap.
- Orient outward by global winding reversal only if signed volume is negative. No coordinate reflection, sculpt, hand repair or normalization. Existing raw binary PLY writer emits canonical-surface.ply BEFORE validation; reconstruction.json retains actual counts/bounds/parameters/transform/component/watertight/winding/Euler/genus facts even if validation rejects. No fill_holes mesh routine, CuMesh, TRELLIS pipeline, Torch, new dependencies, OpenVDB or model/GPU/NVD work.
- `scripts/ghosts-r7-trellis-body.py` explicitly imports this ALREADY CANONICAL PLY through the owned review helper's new canonical=True option. No second rotation/scale/ground shift. Raw-review default retains its original registration behavior.
- FIRST native input topology must be one connected closed oriented surface, without boundary/nonmanifold/degenerate/winding defects. Then collapse high120000+existing cleanup, followed by DIRECT collapse low5000+cleanup. NO legacy SMOOTH modifier at either level. Old direct-collapse stall was on bad raw topology, not this new input; success is still unknown until the actual call.
- Every native stage records actual bounds/Euler/genus plus wire-edge and >2-face-edge buckets. On topology or budget failure, retain that actual stage as a rejected PLY before raising; do not recompute a failed mesh just to save it. STOP; no method loop, automatic retry, fan deletion or fallback.
- After BOTH bodies validate: high-body.ply/low-body.ply/geometry.json, body.blend and eight gray-clay views (high/low×front/side/back/threequarter). Existing768²/cameras/ortho4.15/target1.7/CPU4/Cycles12/exposure−0.7 unchanged. Raw registration floor0/height3.42 is inherited; voxel extrema may shift and are reported, never independently normalized. Curled hands remain UNQUALIFIED. .8 owns later proper open T-pose hands and R6 31-joint integration, NOT the old R5 build.

## Future call1: ONE CPU reconstruction, not executed

At GO copy reviewed volume/body/review sources and existing R6 library into the existing R7 directory. Verify standing B14933/actual host/helpers/Docker/GPU/headroom/masterSHA3cd38b1d…c4eed/unique outputs. Parent supplies a fresh absolute deadline. Existing raw helper081… unchanged. Same-shell independent observer BEFORE each invocation; capture actual native+Docker limits and ALL kernel threads, then physical cleanup. No rerun for a proof gap. Native300/watch270/32GiB noSwap native+Docker/CPUs0–7/CPU4/host102GiB-used-or-available<8GiB unchanged.

```sh
systemd-run --user --pipe --wait --unit=aerobeat-r7-trellis-volume-003 \
 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
 -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=300s \
 /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
 --log /home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-volume-003-memory.jsonl \
 --timeout 270 --container aerobeat-r7-trellis-volume-003 -- \
 docker run --rm --pull=never --network=none --name aerobeat-r7-trellis-volume-003 \
 --memory=32g --memory-swap=32g --cpuset-cpus=0-7 \
 -e OMP_NUM_THREADS=4 -e OPENBLAS_NUM_THREADS=4 -e MKL_NUM_THREADS=4 \
 -e CUDA_VISIBLE_DEVICES= -e NVIDIA_VISIBLE_DEVICES=void \
 -v /home/derrick/aerobeat-asset-pilot:/w -w /w --entrypoint python \
 sha256:272362ad83946ee92df8610d4f8a885d47e456314f07a457f41a337bffee2924 \
 /w/ghosts-r7-reference-001/ghosts-r7-trellis-volume.py \
 /w/ghosts-r7-reference-001/trellis-geometry-001/master.ply \
 /w/ghosts-r7-reference-001/trellis-volume-003 \
 /w/ghosts-r5-001/ghosts-r5-trellis-geometry.py
```

## Future call2: ONE serialized Blender derive, not executed

ONLY after call1 produces a valid surface AND physical cleanup, and within its separately authorized deadline. Not an automatic chained call. It independently requires actual native input topology before collapse.

```sh
systemd-run --user --pipe --wait --unit=aerobeat-r7-trellis-body-003 \
 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
 -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=300s \
 /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
 --log /home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-body-003-memory.jsonl \
 --timeout 270 --container aerobeat-r7-trellis-body-003 -- \
 docker run --rm --pull=never --network=none --name aerobeat-r7-trellis-body-003 \
 --memory=32g --memory-swap=32g --cpuset-cpus=0-7 \
 -e OMP_NUM_THREADS=4 -e OPENBLAS_NUM_THREADS=4 -e MKL_NUM_THREADS=4 \
 -e CUDA_VISIBLE_DEVICES= -e NVIDIA_VISIBLE_DEVICES=void \
 -v /home/derrick/aerobeat-asset-pilot:/w -w /w \
 sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 \
 blender -b -t 4 --python-exit-code 1 --python /w/ghosts-r7-reference-001/ghosts-r7-trellis-body.py -- \
 /w/ghosts-r7-reference-001/trellis-volume-003/canonical-surface.ply \
 /w/ghosts-r7-reference-001/trellis-body-003 \
 /w/ghosts-r5-001/ghosts-r5-rig-blender.py \
 /w/ghosts-r7-reference-001/rig-stage-005.py
```

Source checks are compile/ordering/registration arithmetic/topology and budget rejection/command syntax only, not a geometry or visual pass. No geometry imports or operations have run for003. No old helpers/.8/root plan/staging/commit/publication/deletion changed.
