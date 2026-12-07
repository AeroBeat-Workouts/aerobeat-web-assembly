# Pose alignment002 — source candidate, NOT native-tested

One bounded R7-local forward-kinematics (FK) correction, on elbow-source checkpoint `0f6765b2cc0815934b7d4fdbf3c1605c099ac41f`. Parent review/checkpoint and separate native GO are required. This is not a score/browser/native GO and does not predict0.90 success.

Only product source changed: `scripts/ghosts-r7-trellis-pose-export.py`. It reuses the existing extracted006 torso/arm function, then re-aims the actual leg chains through the same unstretched two-link solver. Frozen R6/006 sources, the hands/rig helper, and the approved `--low-elbow-024` hook/guards are untouched. No new pose-helper module or fitting framework.

## One authored candidate: trellis-alignment-002

All coordinates are physical +Y-up/-Z-forward directions or metres, not image offsets. Pairs are Left/Right anatomical sides.

| Control | Flow | Boxing |
|---|---|---|
| Forearm direction |(.68,-.10,-.73)|unchanged|
| Open-hand finger direction |(.35,-.80,-.48)|unchanged|
| Ankle half-span |.60 unchanged|.64, formerly.74|
| Knee pole |(.25,0,-1), formerly(.75,0,-.66)|(.15,0,-1), formerly(.35,0,-1)|
| Hip descent used to author leg flexion |.16 unchanged|.10, formerly.21|
| Ankle depth |+.16/-.08|+.10/-.08|
| Toe-out yaw |25°/20°, formerly30°/30°|55°/25°, formerly30°/30°|

Flow's upper arms and entire torso/neck/head rotation chain remain the original006 values. Forearms lift the wrists slightly and the open fingers turn down/forward toward the reference grip region; no fist is invented. Reduced lateral knee bias and mild stagger address calf contours and differing foot depths. Boxing becomes a narrower, less-compressed staggered guard; asymmetric foot yaw follows the reference lead/rear foot directions. Its arms/hands remain unchanged and OPEN.

All skeletal changes are local quaternions: rest translations, scales1, actual31 rest/hierarchy/inverse binds, geometry/materials and shared high/low rig stay unchanged. The only weight changes in a future combined export are the separately approved existing LOW elbow hook.

### Physical grounding, not a height/image fit

The reduced Boxing leg flexion changes unplaced sole height. After posing, read the actual evaluated high AND low meshes and put their common minimumY at floor0 using existing rigid `rootTranslation` metadata outside the skin palette. No root bone animation, X/Z object translation, camera move, arbitrary height offset or image-fit parameter is added. The exact Y value is unknown until the real meshes are evaluated. Neutral remains unchanged. Minimum-surface grounding does not certify that both entire soles contact the floor or that folds/intersections are gone.

## Actual baseline and source checks

Existing actual001 `low.glb` was read with the retained pure-Python GLB/FK routines; no bpy. Actual rest leg lengths.64/.72 match the reused rig specification. Placed Flow/Boxing ankles bothY.220. Flow kneesX±.560; Boxing anklesX±.740, head jointY2.790. Baseline low minimumY is Flow−.01057/Boxing+.00320, confirming the old fixed root offsets only approximately ground the soles. This explains using actual surfaceY, not blindly increasing root height.

All four existing raw fronts and their existing SCORE001 composite overlays informed this ONE authored candidate. Original whole IoUs remain FlowLOW/HIGH.735316/.732814 and Boxing.656628/.656952; these are failures, not results for002. No new images or scores were produced.

Adapter compile and `--self-check` passed without bpy. The existing analytic solver reaches all four authored ankles with unchanged.64/.72 lengths; exact source-only knees/targets are in `source-check.json`. `git diff --check` passed. These checks do NOT validate Blender evaluation/export, actual deformation/art, production views or scoring. No new test framework or acceptance gate.

## Proposed actual combined export — NOT EXECUTED

Inside the existing pinned CPU Blender container/native containment recipe, with a fresh002 results leaf and the original rig001 mounted read-only as `/input/rigged.blend`:

```sh
blender -b -t 4 --python-exit-code 1 \
  --python /repo/scripts/ghosts-r7-trellis-pose-export.py -- \
  --input /input/rigged.blend --out /results/pose-export-002 --low-elbow-024
```

Input is `design/ghosts/evidence/round7-blender-001/trellis-rig-001/rig-001/rigged.blend` (SHA256 `f6ba9dc816f015264a782d3b32726800a81203df33498806f703d3a1ad2bedca`), NOT a patched old GLB or posed blend. Reuse the existing001 guarded launcher with fresh identifiers/output and explicit GO; do not execute this bare inner command outside its native limits.

STOP for parent source review/checkpoint. Separate actual export/build/ALL24view review and ONE final original-B scorer must be authorized later. If still well under0.90, stop for C4→Derrick, not another candidate/search/score. No B/C workload, Blender/browser/QA/scorer/dependency/publication/default/staging/commit was performed. Parent's original38-row metadata repair is independent and untouched.
