# Raw R7 TRELLIS: four neutral clay views — CPU preparation, not run

The raw extraction and cleanup are complete in result.md. Next inspect the SAME actual raw master from four fixed cameras. Do not rig, remesh, decimate, change anatomy, pose, score, export models or add textures. Source master.ply stays unchanged. Parent source review/checkpoint and separate GO after a835's physical cleanup are required before any Blender/container workload.

## Reused orientation and render code

Existing R5 `scripts/ghosts-r5-rig-blender.py` documents the result of reviewing eight actual R5 raw views at lines395–406: raw +Z up, -Y front; proper rotation `(-x,z,y)` maps into canonical +Y up/-Z front (determinant+1, not reflection). Its ordinary inspect mode only renders an eight-angle provisional-axis sweep, not the requested canonical four views. Its build mode also changes topology and rigs, so MUST NOT be called for this review.

Small separate `scripts/ghosts-r7-trellis-review.py` reuses R5's safe importable setup_scene/bounds/clay functions, that reviewed rigid axis mapping, with uniform height3.42 and floor0 in canonical scene units for direct current003 neutral framing comparison (the old rig-build floor−0.22 is NOT required here), and the existing R6 canonical render_four camera positions. It does not import R6's executable main body. No new geometry backend or guessed orientation. Raw R7 uses the SAME installed TRELLIS source and raw output convention; actual rendered front/back still need inspection, not an orientation acceptance based only on source.

R6 cameras: front(0,1.70,−8), side(8,1.70,0), back(0,1.70,8), front-three-quarter(5.7,1.90,−5.7); target(0,1.70,0), +Y image-up, orthographic scale4.15. The three-quarter inherits the small original camera elevation. Source object's neutral pose is unchanged. Centering in raw X/depth, uniform scale and ground placement are viewing transforms ONLY, not fitted anatomy. No reflection, nonuniform scaling, skeleton or vertex selection. New working copy is never written over master.ply.

Existing CPU Cycles12 samples/no denoising; 768²/four threads, neutral gray clay/no maps. Lighting is the existing R6 three area-light arrangement. Four actual PNGs and inspection.json report counts/bounds/mapping/cameras. No blend/GLB exports, no nvdiffrast, GPU or model cache imports.

## Next command — NOT RUN

After copying reviewed driver to the existing R7 directory and separate GO:

```sh
systemd-run --user --pipe --wait --unit=aerobeat-r7-trellis-review-001 \
 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
 -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=300s \
 /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
 --log /home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-review-001-memory.jsonl \
 --timeout 270 --container aerobeat-r7-trellis-review-001 -- \
 docker run --rm --pull=never --network=none --name aerobeat-r7-trellis-review-001 \
 --memory=32g --memory-swap=32g --cpuset-cpus=0-7 \
 -e OMP_NUM_THREADS=4 -e OPENBLAS_NUM_THREADS=4 -e MKL_NUM_THREADS=4 \
 -v /home/derrick/aerobeat-asset-pilot:/w -w /w \
 sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 \
 blender -b -t 4 --python-exit-code 1 --python /w/ghosts-r7-reference-001/ghosts-r7-trellis-review.py -- \
 /w/ghosts-r7-reference-001/trellis-geometry-001/master.ply \
 /w/ghosts-r7-reference-001/trellis-review-001 \
 /w/ghosts-r5-001/ghosts-r5-rig-blender.py
```

No --gpus flag: CPU-only existing Blender container from the successful R5 recipe. Fresh B14933e47 registry/C GPU false, actual host/process/container/GPU/headroom and unique output checks before load; ALL live threads0–7, no swap, collect job/native+Docker cleanup afterward. No run while a835 owns the physical slot. Parent supplies the current absolute bound at GO.

CPU checks: compile driver without importing bpy; syntax/tree shows exactly the four canonical cameras, no mesh cleanup/rig/export/decimate operators. Pure-Python determinant+1/axis mapping/uniform scale tests pass. Existing raw master counts/payload/hash validated previously; all R5 functions imported by this driver are defined without top-level execution. No Blender, container, model, GPU or remote workload launched for this prep. Only this document and the small driver are new owned files; no root/shared plan or .8 source edits, no staging/commit.
