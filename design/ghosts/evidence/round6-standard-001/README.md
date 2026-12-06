# R6 clean standard character

Artist Bead: `aerobeat-web-assembly-gje5p`, under approved R6 umbrella `aerobeat-web-assembly-yddvd`.

## Ready for actual-engine QA: rigged-005

Use `rigged-005/high.glb`, `rigged-005/low.glb` and editable `rigged-005/character.blend`. Actual CPU Blender and export/pair validation completed exit0. All24 actual neutral/Flow/Boxing front/side/back/three-quarter images were inspected again: artist eight high posed views; independent QA high neutral four and low twelve.

The earlier collapsed/cut Boxing elbow remains repaired. No visible thigh opening, torn sheet, groin rupture, claw, shoulder collapse or twisted/collapsed wrist appears in those views. Wider knee weights soften the side/three-quarter bend. **The rear knee shading band remains visible; it is improved, not eliminated.** It does not appear to be an open cut or collapsed narrow joint.

This is ready for parent engine inspection, **not final anatomy approval, a concept-mask score, recorded-motion acceptance or default adoption**. The character remains a simple mannequin with plain closed mittens, sometimes edge-on, without proven tool grips. High105k is below the approximate150k detail target. Parent owns those art judgments and actual-engine acceptance.

## Current standard rig:31 joints

All29 core names remain. Two explicit elbow bend helpers, `LeftElbow` and `RightElbow`, bring the actual skin to31 joints, within the renderer's32 limit. This preserves the real forearm-twist function instead of renaming it as a bend-only helper.

- `ForeArmTwist` is restored to mid-forearm, parented under `ForeArm`. `Wrist` follows it.
- `Elbow` is a sibling under `ArmTwist`, at the elbow pivot. Its actual quaternion bisects Upper/MainFore orientations and preserves the bend rim.
- Main forearm orientation is transported continuously from the upper arm, eliminating the old unintended axial roll. The real shaft-twist clips then intentionally author mirrored15° Flow /10° Boxing pronation.
- Shaft weights blend from ForeArm to ForeArmTwist over restX1.02–1.34. Elbow weights stay nearX0.889 and are zero in the distal shaft band.
- Knee UpLeg/Leg weights blend smoothly over restY0.70–1.18, centered on the same0.94 pivot, rather than the old0.82–1.06 interval. No posed vertices are patched.

Actual `contract-005/rig-contract.json` was emitted and reported **before** the new pair. It has `layoutRevision:2`, `jointCount:31`, actual parents/rest matrices/unit scales/inverse binds. The pair's guide matches it exactly. Old contract003 applies only to the retained29-joint iterations.

## Actual validation results

| Item | High | Low |
| --- | --- | --- |
| Vertices |52,610|2,902|
| Triangles |105,216|5,800 — strictly<6,000|
| Neutral connected components |1|1|
| Neutral boundary/nonmanifold/degenerate/winding faults |0|0|
| Maximum influences |4|4|
| Unweighted vertices |0|0|

Both exports have one primitive and zero maps; all30 non-root joints carry weights. Both LODs share exact31 parents, rest transforms, inverse binds and clips. Exported objects/ancestors are identity; bone translations remain rest and scales stay1. Exact marker: `asset.extras.aerobeatRig='standard-v1'`. Exact clips: `Flow`, `Boxing`, local quaternion rotation channels only, constant samples. There is no second engine pose convention.

Actual GLB-byte checks confirm pure shaft-axis rotations: Flow±15.000003° and Boxing∓10.000000°. Distal shaft vertices have substantial encoded Twist weights: high1,164 per side, mean0.7498; low37/38, means0.731/0.722. Removing only the shaft-roll quaternion in an actual-data palette calculation moves those radial vertices by up to0.02498 world units. Thus the control genuinely deforms the shaft; it is not just a label or unused key. Actual Elbow midpoint rotations and continuous wrist orientation also pass. These are asset-boundary checks, not a runtime GPU claim.

Root rotation remains identity. Whole-character scene placement is `animation.extras.rootTranslation`: Flow `[0,-0.16,0]`, Boxing `[0,-0.21,0]`. Preview applies this rigid offset once; export resets objects to identity. There are no animated joint translations or stretched legs. Actual evaluated high sole minima are within3e−8 of floor0; low about4.1e−5. Foot joint positions after placement remain X±0.60,Y0.22,Z0 within float tolerance.

Actual `build.json`, executed `run-script.py`/`rig-stage.py`, all24 PNGs and editable blend are retained in005. The768² CPU Cycles orthographic clay images are diagnostic views, not fixed-reference-camera scores or actual-engine screenshots.

## Reproduction

Owning helper: `scripts/ghosts-r6-standard-blender.py`. Owned rig block: this directory's `rig-stage.py`. Use the approved pinned CPU container and a fresh output directory:

```text
blender -b -t 4 --python-exit-code 1 --python /w/ghosts-r6-001/ghosts-r6-standard-blender.py -- posed /w/ghosts-r6-001/neutral-004/neutral.blend NEW_OUTPUT /w/ghosts-r6-001/rig-stage.py
```

The posed stage keeps neutral004 geometry, removes its older armature and rebuilds the actual current rig/guide. It skins both meshes, authors both clips, renders24 views, validates both GLBs and saves `character.blend`. To view a pose in Blender, apply its bone action and documented rigid rig-object placement; reset placement to zero for neutral. Exported glTF quaternions remain authoritative.

Other stages: `-- neutral procedural NEW_OUTPUT RIG_STAGE.py` and `-- contract procedural NEW_OUTPUT RIG_STAGE.py`. The base body is a fresh connected Skin/Subsurf cage with mitten/thumb branches, not R5 geometry/groups.

## Retained iteration history

- `neutral-001`: reconstructed-input voxel operation failed.
- `neutral-002`, `neutral-003`:321 nonmanifold edges; actual003 views also showed underarm/wrist defects. Reconstruction strategy discarded.
- `neutral-004`: first clean neutral body; all eight actual views inspected and accepted as this stage's base, not final anatomy.
- `rigged-001`, `rigged-002`: valid exports but all24-view QA rejected elbow folding/sharp rims. Still rejected.
- `rigged-003`: helper restores outer volume, but a pinched inner fold remains. Actual exported forearms revealed98.06° unintended axial twist plus126.41° flex. Still rejected.
- `rigged-004`: frame continuity removes the blocking collapse; first24-view visual pass. Its named Twist was still serving the elbow role, so it did not satisfy the separate usable shaft-roll requirement.
- `rigged-005`: separate elbow helpers plus real shaft twist and wider knee weights. Actual31-joint functional checks and24-view structural inspection pass, with art limitations above.

All prior outputs remain immutable. `elbow-diagnosis.md` records the observed frame defect and the narrow repair.

## Resource and ownership boundary

Spark-B standing C4 claim `14933e47ae114fcb9a5479bca18a7c0a` remains untouched. New005 contract and pose jobs ran sequentially: **one light CPU job, four CPU cgroup limit, four Blender/render threads,16GiB memory/no container swap**,900s watchdog. Host guard stops at used≥102GiB or available<8GiB. No model, GPU or browser workload was started. Pinned Blender image: `sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555`.

The published modeling skill was read after005 completed. Its Spark rule requires a user service with the Coordinator-assigned `AllowedCPUs` range. The recorded four-CPU quota and thread count alone do **not** establish that cpuset confinement; the completed job's assigned user-service cpuset has not been verified. Future Spark jobs must use that prescribed mechanism, not treat a plain SSH launch or CPU quota as equivalent.

All owned jobs are collected. Actual post-run Docker/process check found no R6 container or Blender process; B had about123.68GB available. Remote task sources/results are intentionally retained. No R4/R5 overwrite, native/importer/default edit, staging, commit or publication occurred in this artist lane.

## Parent actual-engine result

The parent integrated this actual005 pair with renderer453d94a. The production build and one real software-WebGL run passed24 Mesh views,12 style views, skin/palette/grounding checks, controls, reference comparison and desktop/mobile checks with no errors. Parent, artist and QA each individually opened ALL24 original Mesh PNGs before scoring. Written findings and originals are in sibling `round6-engine005-001/`; visible knee shading, inner-elbow folds, low faceting and plain mannequin/mittens remain explicit limitations.

Original fixed-camera silhouette scores then **FAIL0.90 in all four cases**: low Flow0.5977389201/Boxing0.5017051200; high Flow0.6002548579/Boxing0.5019658277. Masks/regions/camera are unchanged. This fit is materially worse than009, not a new final-design approval. Native framebuffer captures, original references, masks, diffs, overlays and exact numbers remain in `round6-score005-001/`. Do not publish this as a fidelity pass, recorded31-joint retargeter, hardware/Quest proof or default adoption. The parent owns the coherent checkpoint and C4/bsgen qualified evaluation handoff; installed public QA is still pending.
