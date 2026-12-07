# Later TRELLIS rotation-only poses and native export (.8 source prep)

**Actual pose/export001 completed; its GO is consumed.** One real CPU call exited0 in84.058s, produced new high/low GLBs and24 diagnostic images, and preserved the fitted31 rest contract byte-for-byte plus raw geometry/weights. Worker and parent opened all24 originals. LOW Boxing shows clear elbow folds/pinching; knee creases, low-detail facets and high surface ripples remain. Native export success is not clean visual-art approval. Physical cleanup is complete and the standing claim is retained. Next is actual production-renderer qualification, then unchanged original-B scoring only after production-view inspection; no retry or lighting loop is authorized by this note.

## Smallest safe reuse

The old R6 rotation-only CLI cannot be run unchanged: it expects `R6 high/low` plus old GLBs and patches those frozen GLB payloads with new rotations. That would export the WRONG body here. The R6 standard CLI's posed stage also rebuilds/reweights the rig. Neither whole CLI is called.

New `scripts/ghosts-r7-trellis-pose-export.py` is a thin adapter around:

- Existing R7 `load_pose`: executes ONLY the REAL R6 `TARGETS` assignment and `apply_pose` definition. The actual `dict(...)` calls remain supported; no literal_eval regression or old module stages.
- Existing R6 `author_static_clips`, `export_glb`, `validate_pair`, `reset_pose` and root-placement metadata. Exporter preserves its basis (`export_yup=False`), strips ONLY redundant rest T/S animation, writes `aerobeatRig=standard-v1`, checks31hierarchy/max4 normalized/shared skeleton and low<6000/zero maps.
- Existing R6 `render_four` function, extracted by AST without executing its module. Same four768² ORTHO4.15 diagnostic cameras for eachLOD and Neutral/Flow/Boxing (24PNGs).

It opens ONLY the supplied NEW rigged TRELLIS scene, using `R6Rig`, `TRELLIS high` and `TRELLIS low` as produced by the .8 hand/rig helper. Both bodies must already share the actual R6 armature. It never generates geometry, builds another rig, reweights, changes rest alignment, adds fingers/bones/maps or copies an old body/GLB. It snapshots the actual input body/rest/weights and verifies they remain unchanged after posing/export. Initial006targets are unchanged. Bone animation is quaternion-only; existing rigid entity rootTranslation is separate metadata/diagnostic placement, not a bone translation channel. Neutral pose is identity.

`rig-contract.json` is packed from THIS loaded actual armature using the existing R6 guide fields, column-major matrices and xyzw quaternions. The historical guide schema label remains `aerobeat-r6-full29-v1`, as in the existing helper, with actual jointCount31/layoutRevision2. The runtime GLBs carry `standard-v1`; no new contract format or old-payload copy is introduced.

## Minimal dependencies and future command

Stage only these FIVE source files in the existing repo-relative layout:

1. `scripts/ghosts-r7-trellis-pose-export.py`.
2. `scripts/ghosts-r7-reference-blender.py` (safe data/loader import only).
3. `scripts/ghosts-r6-rotation-only-blender.py` (TARGETS/apply_pose AST only).
4. `scripts/ghosts-r6-standard-blender.py` (render_four AST only).
5. `design/ghosts/evidence/round6-standard-001/rigged-006/rig-stage-005.py` (safe library import).

No baseline character.blend, high.glb/low.glb, hand generator or old native rig-contract is needed. Real input is the approved NEW .8 `rigged.blend` after hands+rig qualification; matching object names/weights/rest/skin must genuinely exist. Use ROOT mounted read-only at `/repo`, input parent read-only at `/input`, and a fresh writable result parent at `/results`. Both adapters'ROOT and frozen-library paths then resolve correctly.

```sh
# CPU source-only checks; no bpy/native/GLB build:
python3 -B scripts/ghosts-r7-trellis-pose-export.py --self-check
python3 -B scripts/ghosts-r7-trellis-pose-export.py --help
# FUTURE native inner command ONLY, inside separately approved CPU image/caps:
blender -b -t 4 --python-exit-code 1 \
  --python /repo/scripts/ghosts-r7-trellis-pose-export.py -- \
  --input /input/rigged.blend --out /results/pose-export-001
```

At later GO, use the same existing pinned4.0.2 immutable CPU image and parent-owned native/Docker memory/noSwap/CPU0–7/all-thread observer/fresh deadline controls. No installs/downloads, remote staging or execution are part of this prep. Output: NEW high.glb/low.glb, actual native rig-contract.json, neutral-saved character.blend, 24diagnosticPNGs and build.json with actual export-pair validation. Actual001 is recorded under `design/ghosts/evidence/round7-blender-001/trellis-pose-001/`; the command above documents that consumed call, not permission to repeat it.

## Not production scoring evidence

Blender768ORTHO diagnostics are separate from actual production1024perspectiveFOV30 original-B camera/masks and renderer453d94aa/.90 score. Renderer, scorer, thresholds, goldens and isolated-build/browser code are untouched. Native GLB checks are NOT an installed/browser/production silhouette pass. Those later real production checks must load THESE new GLBs and measure against the unchanged originals; none is run or claimed here.
