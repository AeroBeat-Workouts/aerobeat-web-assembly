# Corrected neutral pelvis — use007 for review

The actual005 front views exposed unwanted genital detail. Trial007 replaces that central front groin feature with a smooth neutral mannequin surface. Original005 and interim006 remain unchanged. The first polish006 removed the main bulge but left a visible crease in the high mesh, so it was not promoted.

Actual007 high/low front04 and side02 clay images were inspected. The protruding genital feature and hanging central crease are removed; the natural pelvis/thigh outline remains. There is no image/camera warp or broad body redesign. The same fixed azimuth camera positions and body bounds remain in build.json.

## Delivered pair

- high.glb: 75,466 vertices /150,178 triangles /5,128,272 bytes.
- low.glb: 2,982 vertices /5,990 triangles /172,760 bytes.
- Both PASS the actual renderer importer and the existing full bone-stream validator; see rig-validation.json.
- Exact bind, inverse-bind, joint AND weight arrays are bit-identical to005. Low topology is also identical. High gained200 triangles closing50 small existing holes within the affected front patch; still~150k. No new vertices.
- Only2,382 high and89 low vertices changed. Zero vertices outside the small anterior patch changed. Maximum final displacement .08499 high/.08135 low WU. See preservation.json.
- Normals were recomputed. Dimensions, all16 binds, skin rules, zero maps, four weight slots and point-stream identity remain valid. Hips/lower-body arm influence/displacement stays0; hand interiors stay rigid.

## Reproduction

New owning source: scripts/ghosts-r5-neutral-pelvis.py. It reads retained005/rig.blend and the existing numerical template. Arguments after Blender's `--` are:

```
/w/ghosts-r5-001/ghosts-r5-rig-blender.py
/w/ghosts-r5-001/rig-build-005/rig.blend
/w/ghosts-r5-001/template.json
/w/ghosts-r5-001/rig-build-NEW
```

Use the existing pinned Blender CPU container and memory/timeout wrapper from the parent README, with a fresh output/log name; substitute `--python /w/ghosts-r5-001/ghosts-r5-neutral-pelvis.py`. No heat re-solve, skin changes, GPU, model, installation, nvdiffrast or CuMesh.

All eight views per mesh, the .blend, script snapshot, numerical reports and wrapper memory record are retained. Owned Blender container/processes are gone; CPU lane is free. No staging/commits. Lead still owns production-engine GPU/motion/silhouette and final visual acceptance.
