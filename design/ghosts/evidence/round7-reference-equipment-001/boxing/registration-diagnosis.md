# New glove registration defect — December 8, 19:46 ET

## Observed failure
C002 LOW/HIGH right TOP shows teal skin through opaque white shell. Source ray inspection reproduces the LOW patch: body12.94mm ahead of shell at pixel(300,550), from100%RightHand triangles. LEFT SIDE also shows a very loose cuff with fingers visible through the opening. Original images and favicon404 failure remain unchanged.

## Expected behavior
The approved new glove is Hand-origin, +Y distal, +X thumb and +Z dorsal. Its cavity must enclose the real posed fist. The reference-only socket maps that authored frame into the Hand frame. Original factory config and original-asset behavior stay unchanged.

## Execution path
`stageGameEquipment` in `src/review/ghosts-r5.js:97–100` combines `Ry(±90)` with the base Euler rotation for BOTH referenceGlove and original-before cases. Base Z is45degrees. It then multiplies the actual posed-Hand rotation and cancels the retained child+.05 translation. Actual SDK `stageGlove` applies that resolved root, child+.05 and right-child X mirror; it adds no extra child rotation.

## Leading root cause
The reference adapter inherits an old-asset45degree rotation despite the new authored Hand-frame contract. Its +Y becomes Hand-local(0,.707,±.707), not +Y. The old bind-design producer omitted that rotation. Therefore its0/1315 result checked a different registration from the actual app. The new inverse-final-transform producer confirms the live old transform includes `Ry*Rz45`.

## Alternatives
Mixed Wrist/Hand weights really move other seams11.58–20.64mm, so actual posed witnesses are still needed after registration repair. They do NOT explain this particular100%Hand patch. A cyan material/window is contradicted by the ray ordering and opaque shell. Triangle geometry defects were repaired in002 but did not fix registration.

## Why earlier fixes did not establish fit
002 corrected its native cavity around the bind-only design cloud. Topology and those volume checks cannot validate a differently rotated app pose. Growing the entire glove around the current wrong-axis cloud would treat the registration symptom and worsen cuff size.

## Unknowns
Correcting this private rotation is not yet browser-verified. Exact residual thumb/cuff clearance still needs the corrected posed fixture and the next actual app capture. The source-derived cuff shape must use local forearm sections, not distal fist width.

## Minimal reproduction
Load frozen Glove002 in the real private002 build; Boxing, LOW right TOP and LEFT SIDE. The saved C002 images and actual camera/body/GLB hashes already reproduce the defect. No new native job is needed to diagnose it.

## Verification before another model export
Use the existing real private-helper/SDK CPU producer to inspect `inverse(posedHandWorld)*actualGloveModelWorld`: reference +Y must map to Hand +Y after the deliberate Y frame mapping; origin cancellation, scale.75 and right mirror ONCE remain. Recompute posed witnesses and cuff-plane points with that actual transform. This distinguishes the frame error from seam skinning. Source tests are not actual fit acceptance.

## Smallest corrective action
For referenceGlove ONLY, use the authored `Ry(±90)` frame without the legacy base Z45; preserve the old original-before branch and all SDK/config defaults. Recompute child-offset cancellation using the corrected quaternion. Add a focused existing regression assertion and regenerate the separate posed fixture before handing it to the artist. Then fit cavity/cuff to actual source data, run one native model export and check actual app views.

## Debugging record
Problem: new glove frame mismatch.
Observed symptom: actual right Hand skin protrudes; left cuff is loose.
Root cause: reference socket reuses old-asset Z45, absent from authored frame and bind producer.
Evidence: app97–100; SDK535–547; actual inverse model transform; C002 source rays/100%Hand vertices.
Failed approaches: bind-only cavity and topology checks without matching live registration.
Corrective action: reference-only frame repair, then actual posed cavity/cuff fitting.
Verification test: existing actual-helper/SDK basis/origin/mirror test plus next real app capture.
Related files/components: private review adapter, focused equipment tests, posed-envelope producer, Glove003 source.
Remaining uncertainty: residual weighted seams, final cuff snugness and literal art remain unaccepted.
