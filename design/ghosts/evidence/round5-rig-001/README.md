# R5 actual high/low rig — ready for engine review

## Current corrected review assets:009

Use `rig-build-009/high.glb` (150,178 triangles) and `rig-build-009/low.glb` (5,990 triangles). Both pass the actual importer/bone-stream checks.009 corrects the observed inward lower-leg rest axes and existing outward foot yaw, keeping exact007 skin/bind/index arrays and its neutral pelvis. Actual rest and unchanged-native-palette Flow/Boxing front/side clay were inspected. See `rig-build-009/README.md`, `rig-validation.json` and `preservation-alignment.json` there, plus the diagnosis in sibling evidence directory `round5-foot-fit-001/`. Engine-GPU, final anatomy and .90 full-person silhouette acceptance remain Lead-owned. All originals/trials remain;008 was not promoted because it also slightly nudged hanging fingertips, corrected in009.

007 is the retained accepted neutral-pelvis checkpoint. See `rig-build-007/README.md` for that earlier bounded cleanup;009 preserves it without further pelvis changes.

## Original005 derivation record

Original retained trial: `rig-build-005/` (superseded for review by007).

| Asset | Vertices | Triangles | Bytes |
|---|---:|---:|---:|
| `rig-build-005/high.glb` | 75,466 | 149,978 | 5,125,872 |
| `rig-build-005/low.glb` | 2,982 | **5,990** | 172,760 |

Both use one identity body mesh, 16 root-sibling canonical joints, the exact default renderer bind/inverse-bind arrays, four weight slots, indexed positions/normals and **zero maps**. No UV, color or animation streams. High uses uint32 indices; low uses uint16. The default actor/presentation offset is not baked into either asset.

`rig-validation.json` is **PASS for both actual GLBs through the real renderer importer**. This is offline asset/bone-stream evidence, not an engine-GPU, silhouette >=.90, Quest, publication or human-acceptance claim.

## Actual preparation and inspection

- Eight raw-master azimuth previews are in `rig-inspect-002/raw-00.png` through `raw-07.png`. All eight were inspected. The actual raw body is +Z up and faces −Y (front raw-06, back raw-02).
- The derived mesh uses rotation `(-x,z,y)` with positive determinant, root-local +Y up/−Z forward and canonical height 3.42 WU. This is a 3D mesh rotation/normalization, not image or camera warping.
- Source anatomical heat-bone landmarks and their canonical target endpoints are retained in `rig-build-005/build.json`. A 3D rest fit closes the raw splayed legs to x±.20 and aligns arm/wrist points to the existing canonical rest pose. No live solver or controller changes.
- Direct automatic heat on raw decimated topology failed. Actual diagnostic found 25,810 nonmanifold edges, inward signed volume and 85 loose vertices. Cleanup applies only to derived surfaces. Supported Blender SMOOTH octree remesh makes an offline closed weight proxy; Blender bone heat assigned all 53,121 proxy vertices, then transferred weights to all 75,466 high vertices.
- Anatomical chain constraints explicitly exclude arm weights from hips/lower body. The source fit needed 69 chain-local fallback vertices; final high pruning needed 140, and final low needed zero. These are nearest segments **within the already selected anatomical chain**, never global closest-bone weighting. Rigid hand regions use only their own hand joint.
- High retains the detailed, cleaned actual surface. Raw seams/holes remain visible in some high clay views; it is not declared watertight or visually accepted. Direct low collapse stalled above budget, so ONLY the derived low surface is rebuilt by supported octree remesh, then decimated to exactly 5,990 triangles. Its weights transfer from the high heat rig.
- `rig-build-005/high-00.png` … `high-07.png` and `low-00.png` … `low-07.png` show both actual derived meshes in CPU Cycles. Front is index04; back00; side02/06. Front, back, side and three-quarter views of both final meshes were inspected. Low smooths fine raw detail, as expected.
- `rig-build-005/rig.blend` retains derived meshes and inspectable conventional offline bones. The custom GLB writer, not Blender's scaled-hierarchy exporter, emits the exact required affine palette.

## Numeric results

- Canonical bind and inverse-bind array difference: exactly 0 for both.
- Bind×inverse maximum identity error: 3.085e−7; maximum rest-position error below 2.21e−7 (tolerance2e−6).
- Four nonnegative weights sum to one; normals unit length; indices valid; exact surface-to-point stream copies.
- Sixteen isolated part-transform cases produce finite positions/cofactor normals.
- Arm influence and arm-only displacement in the conservative lower-body region are exactly zero.
- Rigid own-hand coverage within radius .09 of canonical hand centers is100%: high717 left/459 right, low29 left/15 right. No unsupported fingertip-region assertion.
- High dimensions: 1.58832×3.42047×.64743 WU. Low: 1.58266×3.41993×.64803 WU.
- Raw master retained byte-identical locally/remotely: SHA256 `49b75358351cf1101b3895c15a6f2c223911a82c4adec542318d49687c6b7b59`.

## Execution boundary and retained trials

Only CPU Blender image `sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555` was run on Spark-B, with no GPU flags, model, browser, installation, nvdiffrast or CuMesh. The existing stage wrapper enforced the 102GiB-used/8GiB-available stops and bounded timeout. Final build sampled through34.01s; peak actual host used8.339GiB, swap did not grow. Own containers were removed; `docker ps --filter name=ghosts-r5-rig` and process check returned no live owned work. C4's claim remains C4-owned; CPU lane is free.

Earlier trial scripts/partials and memory logs remain under this evidence directory and the remote pilot. `diagnosis.md` records the actual unsupported OIDN/OpenVDB and topology failures. No failed trial is relabeled as final. The diagnostic blend is a decimated working copy, not the original master.

## Reproduce

Source scripts, from runtime-candidate:

```sh
node scripts/ghosts-r5-validate-rig.mjs --template template.json
python3 -m py_compile scripts/ghosts-r5-rig-blender.py scripts/ghosts-r5-rig-diagnose.py
node --check scripts/ghosts-r5-validate-rig.mjs
```

Copy the Blender script and numerical template to the existing remote pilot's `ghosts-r5-001/`. Run there with a NEW output/log name (example006), sequentially under the assigned claim:

```sh
python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
  --log /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/rig-build-006-memory.jsonl \
  --timeout 1200 --container ghosts-r5-rig-build-3af2 -- \
  docker run --rm --name ghosts-r5-rig-build-3af2 \
  -v /home/derrick/aerobeat-asset-pilot:/w -w /w \
  sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 \
  blender -b -t 8 --python-exit-code 1 \
  --python /w/ghosts-r5-001/ghosts-r5-rig-blender.py -- build \
  /w/ghosts-r5-001/geometry-001/master.ply /w/ghosts-r5-001/rig-build-006 \
  /w/ghosts-r5-001/template.json
```

Local validation of the copied final actual pair:

```sh
node scripts/ghosts-r5-validate-rig.mjs \
  design/ghosts/evidence/round5-rig-001/rig-build-005/high.glb \
  design/ghosts/evidence/round5-rig-001/rig-build-005/low.glb
```

Next: Lead uses these GLBs in the private actual engine importer/review path and performs the unchanged production-GPU motion and fixed silhouette checks. No protected default changed. No staging or commits by this worker.
