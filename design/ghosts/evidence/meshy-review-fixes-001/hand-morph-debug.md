# Female hand first-pass failure: the thumb transform crosses onto the index finger

## Exact observed failure

The first female `grip` render has a large triangular flap over the index/thumb web, sharp stretched points and black folded surfaces. See `inspection/hand-pass1-female/grip-front.png` and `grip-threeq.png`. The untouched nude hand is intact. The male first pass is less affected. These are render-only candidates, not exported or accepted art.

## Expected behavior

The actual naked-base hand must curl around the unchanged saber hilt without stretched triangles, seams or collapsing fingers. Body rest shape,31-joint skeleton and separate garments must remain unchanged. Final exports need only `grip` and `fist`, initially zero, with dense POSITION/NORMAL deltas.

## Execution path

`tools/shape_hands.py` reads immutable rest positions → curls vertices beyond the measured mid-hand plane around a cylinder → independently rotates a thumb region → blends the two results by a Y-coordinate mask → writes shape keys → Blender evaluates and renders those keys.

## Root cause and evidence

The thumb mask incorrectly includes part of the female index finger. The inspected female index region reaches Y0.118; the mask starts at wristY+0.075=0.0967. Thus adjacent index vertices receive different thumb and finger transformations. The resulting shear stretches three edges over2×, with a maximum3.622×.

A controlled test retained the identical finger curl and removed only the separate thumb transform. Maximum edge stretch fell to1.288×, with zero edges over2×. The large web flap disappeared in `inspection/hand-debug-female/threeq.png`. This directly implicates the added thumb transform rather than the31-joint rig, textures or renderer.

## Alternative hypotheses

1. Sparse finger topology may still give angular bends or internal overlaps. The control retains some angular detail. This is a possible remaining quality issue, not proof that the entire body needs replacement.
2. Incorrect skeletal weights cannot cause this particular failure: the defect is reproduced in the unposed rest armature using shape keys alone.
3. Normals may accentuate facets, but cannot explain the measured3.622× edge stretch.

## Why the first attempt failed

It assumed the same wrist-relative thumb-mask band separates fingers on both sexes. Actual body measurements disprove that assumption. Do not repeat a broad mask or blame all Meshy topology without inspecting the remaining curled hand.

## Unknowns and minimal reproduction

Load the current female nude base, run `tools/shape_hands.py`, set `grip=1` with no armature pose, and view the thumb/index web. `tools/debug_hand_curl.py` reproduces the control and then removes its temporary diagnostic key. No game or headset reproduction is claimed. Actual saber contact, all-view silhouettes, left-hand symmetry and final morph normals remain to check.

## Verification and smallest correction

Use the demonstrated no-thumb-transform control as the next candidate instead of guessing another broad mask. Re-render both sexes and both hands in grip/fist, fit the actual saber, and inspect the web/palm from all sides. Keep base geometry unchanged at this stage. If visible angular collapse persists after the causal mask defect is removed, fix the demonstrated local topology/UV problem; do not hide it with equipment or claim a pass. Fresh critics and actual Flow/Boxing build checks remain required.

## Debugging record

Problem: first female grip morph is visibly broken.
Observed symptom: large web flap and three edges stretched beyond2×.
Root cause: a thumb selector overlaps the index finger and blends incompatible transforms.
Evidence: rest landmarks and controlled removal; maxstretch3.622→1.288, edges>2×3→0.
Failed approaches: first broad wrist-relative thumb blend.
Corrective action: remove the independent thumb transform; inspect actual fitted contact before further sculpting.
Verification test: both-sex multiview grip/fist renders, edge stretches, actual saber fit, then fresh critics and real game motions.
Related files/components: tools/shape_hands.py, tools/debug_hand_curl.py, inspection/hand-debug.json.
Remaining uncertainty: sparse-topology angularity and actual equipment contact have not passed.
