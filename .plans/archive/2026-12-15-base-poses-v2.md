# Static base poses v2 · aerobeat-web-assembly-49ft5

Derrick’s 9:45 AM ET review supersedes v1 fit acceptance. Keep the original B Contour targets, both rigs and smaller helmets. No animation changes. Owner session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4. Tracker male-boxing, female-boxing, male-flow, female-flow, local Blender.

1. Diagnose the actual asset source and dimensions, palm direction, footwear and shorts fit against aafb38a1.
2. Correct equipment on the existing poses using Spark C CPU only. Check inward thumbs, both shoe openings, closer A shorts and real game Flow props seated in palms.
3. Inspect all views; seek independent Lead review before copying the three views per rig and mode with original references to Cookie and Explorer.
4. Document residuals and reproduction here. Commit and push on ghosts/helmet-fit. Derrick reviews before any motion work.

## Diagnosis before correction

Problem: v1 used fitted meshes as if they shared a unit system and were already aligned. Observed symptom: palm details face camera, shoes trail ankles, male waist floats and Flow handles end at wrists. Expected: backs of gloves facing front, inward thumbs, close clothing and feet, game-size props through curled hands.

Root cause and evidence: reproduce with `base_poses.load` on v1. `stance` swings the arm but barely rolls it: palm normals point +0.75 to +0.86 forward. `load` applies a rigid joint transform but omits `fit_hand_props.py` lines 56–66 equipment conversion about Hand. The shoe heel trails the rest foot by 0.17 A and 0.13 B. A shorts span to 0.422 vs thigh 0.374, with much more front clearance. Rigid foot weighting misses the bent shin. Camera angle cannot explain rest-space offsets. Failed approaches: triangle contact alone did not establish grip seating; twisting thighs did not repair coverage.

Corrective action: roll forearms and recheck clearance; fit garments in rest space; restore equipment units. Verification test: reopen all scenes, inspect palms, collars, hems and grip placement from multiple directions, retain planted soles. Related components: base_poses, fit_hand_props, bend_fit. Read-only trace f65e76ee confirmed the selected avatar uses detailed Meshy equipment, not the three-part gameplay proxy. Coordinator confirmed this choice at 9:49 AM ET.

## Implementation and checks

- Under `design/ghosts/evidence/meshy-review-fixes-001`, execute `tools/base_poses.py` in Blender and call `run(['male','female'],['boxing','flow'],1024,save=True)` in that namespace. The four scenes and matching JSON store static poses only. The two comparison sheets include back and top checks in addition to the three gallery views.
- Rolled the guard and spread the wrists slightly to separate gloves. All palm normals point toward center and away from camera. No glove pairs or glove/helmet surfaces intersect. Minimum helmet-to-glove vertex gaps: A 0.176, B 0.027. B silhouettes still touch in profile.
- A's trainer had folded toe geometry. Reused B's intact trainer mesh on A's own matching rig, adjusted both pairs in rest space and removed the unused donor widget. Tightened A's waist and legs. Extended neutral body coverage under the shorts, including a narrow B inner-seam adjustment after a ray check. No screen-space retouching. Source GLBs unchanged.
- Restored detailed Flow equipment units once around the hand joint. Full lengths A 2.087, B 2.089 in Blender units. All four hand spans fall within the handles; contact counts A 233/239, B 174/239. Future runtime work must not apply this conversion twice. Pose JSON alone does not include mesh fitting.
- Reopened four CPU scenes: 9 Boxing or 8 Flow meshes excluding actual rig widgets, zero actions, 31 normalized joint rotations matching every layer, no joint translation or scaling. Eight sole offsets within 0.000003 of ground. All 12 unclipped 1024-square views and 16 gallery image links checked; original reference files unchanged. This verifies static renders only, not installed behavior. Arm proportions and inferred depth differ from the concept.

## Delivery · complete

Fresh critic fdfce7b3 flagged ankle tabs. Raising the collars alone left rear overlap, confirmed in a second check. Added an editable Ankle fit shape key to tuck the bent shins into the rigid trainers, compensating for A’s asymmetric ankle positions. Rebuilt all affected scenes and repeated checks. Final fresh reviewer inspected both five-view sheets and all eight rear shoe crops: no actionable corrections. The dark collar interior is visible. No camera-dependent edits.

Open `base-poses-v2/index.html`. All 15 gallery files matched by SHA-256 on Cookie and Pico. Spark C CPU service inactive and task scratch removed. Await Derrick’s static review before motion (l0wy3).
