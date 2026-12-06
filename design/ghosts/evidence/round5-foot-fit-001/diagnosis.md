# Inward lower legs: diagnosis before asset correction

## Exact observed failure
The actual production-WebGL Flow silhouette `round5-low005-fixed-gpu-001/flow/render.png` has lower legs/feet too near the midline relative to its intended foot roots. Reported full-person IoU is .6514, below .90. That score is not solely a foot score.007 retained005 lower geometry and skin, so its pelvis polish cannot repair this defect.

## Expected behavior
The imported neutral lower-leg axes should surround native DEFAULT knees `(±.2,.72,0)` and ankles `(±.2,0,0)`. The native neutral foot points toward -Z with yaw0. Its affine center `(±.2,-.12,-.10)` is NOT the ankle. Native fixture, camera, targets, masks and runtime pose must remain fixed.

## Execution path
`ghosts-r5-rig-blender.py:151–182` assigns approximate source knee/ankle XY landmarks but assumes their Z=0, then bakes per-bone source-to-target transforms into rest vertices. The source and target foot helper vectors are identical and do not neutralize the source foot's original yaw. Actual generated lower-leg geometry therefore retained posterior depth offsets even though exported bind arrays were exact. In `ghosts-r5.js:30–36`, fixtureBones supplies the fixed pose and alignGhostLegFrames transports the foot frame to the shin/thigh. `GhostBodyRender` applies `currentPart * inverseBind` to each rest point with its four stored weights. It does not recenter a mesh around the bind axis.

## Most likely root cause — confirmed affine mechanism
This is an asset-space rest-axis mismatch, not a palette fault. Actual native reconstructed Flow palette matches all256 retained uploaded values EXACTLY (before-valid.json). The measured contour center at neutral y=.08 is left XZ(-.163656,+.163562), right(+.128799,+.208731), instead of the canonical vertical axes(±.2,0). At y=.72 it is left(-.191207,-.001648), right(+.187124,+.054905). These are topology-based section centers, not certified internal joint detection.

The actual shader palette maps posterior rest depth to inward X: left shin/foot dX/dZ=+.868976/+.867423, right=-.962586/-.963558. Applying ONLY the measured ankle-depth correction to the original four-weight foot vertices predicts an outward Flow mean displacement(-.141959, +.006034,-.080527) left and(+.201062,-.004199,-.055548) right. This quantitatively explains the direction and most of the observed error without changing the pose or camera. Native posed section-axis X is-.555364/+.546024, while actual rest-section axes under the same shin matrices are-.395272/+.325925.

The sole section at y=-.16 also has an already-outward principal long-axis yaw of+20.4946deg left/-18.1766deg right. The native neutral yaw is0, so this is added to the fixture's existing+60.1606/-74.4845deg foot yaw. It is a secondary anatomical mismatch, not a global180deg rotation.

## Alternative hypotheses
1. Original rest geometry depth and local neutral yaw: strongly supported by exact palette sensitivity and actual mesh sections; leading cause.
2. Different foot/shin weight distribution can affect local bending. Current evidence does not prove a weight bug. Keep all weights unchanged and inspect actual posed geometry.
3. Native knee/ankle Y mismatch: contradicted. Native endpoints are.72/0, exactly the offline targets apart from Float32 rounding. Offline hip1.38 versus native1.36 is real but only.02Y and cannot explain.15–.21 inward X.
4. Broken alignGhostLegFrames: contradicted. Independent direct test preserved both legs' segment endpoints exactly; foot pose unchanged.
5. Camera/mask/default pose: not an admissible repair and unnecessary to explain this affine error.

## Why previous fixes failed
Exact bind identity proves array compatibility, not placement of anatomy around those binds.007 only neutralized front pelvis detail. Neither check establishes ankle alignment under a yawed native palette. No prior foot fit correction has been attempted. An exploratory Node diagnostic mixed two PlayCanvas module instances and yielded NaNs; this was a diagnostic-only Quat class-identity mismatch, not a product defect. Retained before.json is INVALID for palette/pose values. Corrected before-valid.json uses renderer's actual engine identity and has exact upload parity.

## Unknowns
An internal anatomical joint cannot be recovered exactly from a generated surface alone. Use the thin ankle and knee section centers as explicit, reproducible joint-axis proxies and inspect front/side clay. Principal sole yaw is a surface-axis estimate; inspect toe/heel shape after neutralizing it. The actual post-correction WebGL score and final concept silhouette remain Lead-owned. No claim is made that this one correction solves full-body .90 fit.

## Minimal reproduction
Import actual007 low GLB. Construct the unchanged native fixtureBones Flow pose, call the actual alignGhostLegFrames on both legs, compute the native skin palette and compare it to the uploaded005 palette. Slice actual triangles at y=.08/.72/-.16. Apply the native matrices to measured versus canonical section axes and original four-weight foot vertices. `node scripts/ghosts-r5-foot-fit.mjs INPUT.glb OUTPUT.json UPLOADED.json` performs these exact data checks without a browser or GPU.

## Proposed verification
A correction must move the rest ankle/knee section axes toward(±.2,0) and sole principal yaw toward0 while leaving all bind/skin arrays identical. Under the unchanged native Flow AND Boxing matrices, measured ankle-section axis should approach its canonical posed location. Inspect actual front/side rest and posed clay meshes. Rerun the existing importer/bone-stream validator and confirm no pelvis geometry changes, zero maps and low<6000. Keep all trials.

## Recommended smallest fix
In a new Blender-derived trial, shift only lower-leg X/Z by the linearly interpolated measured ankle/knee axis offsets. Hold the ankle offset below y=.08; fade the knee offset to zero by y=1.20, leaving pelvis untouched. Preserve the existing calf shape relative to that line rather than flattening each cross-section. Unwind only the measured sole yaw about the canonical ankle, full below y=.02 and smoothly fading to zero by y=.30. No Y changes, skin re-solve, bind changes or runtime/profile edits. Recompute normals and export through the existing writer. If actual posed geometry regresses, retain the trial and diagnose rather than changing the fixture.

## Debugging record
Problem: inward Flow lower legs/feet.
Observed symptom: actual WebGL outline fails .90; rest ankle geometry is posterior to native axis and skins inward.
Root cause: approximate offline source joint Z/yaw did not match actual generated anatomy; exact bind arrays concealed rest-axis mismatch.
Evidence: exact native/uploaded palette parity; measured ankle sections+.16356/+.20873Z; actual affine dX/dZ coefficients and predicted outward correction; sole yaw+20.49/-18.18deg.
Failed approaches: bind-only identity checks and pelvis polish do not test posed lower-leg alignment; mixed-PC exploratory Node output invalid, corrected with one engine module identity.
Corrective action: bounded lower-leg rest-axis and neutral-foot-yaw correction only.
Verification test: actual topology sections, fixed native Flow/Boxing matrices, real Blender rest/posed views, existing importer checks.
Related files/components: rig-blender.py rig_segments/heat_and_fit; foot-fit.mjs; ghost-body.js; ghost-actor.js alignGhostLegFrames; ghosts-fit-fixtures.js; ghost-body-render.js.
Remaining uncertainty: exact internal anatomy and final engine silhouette; section axes are explicit surface proxies.

##008 scope check and009
Actual008 rest and fixed-palette posed clay confirmed the leg correction. Its ankle-axis error fell from.16755/.22054 to.004574/.004021WU; sole yaw became approximately0. A direct skin-chain check then found28 low/597 high hanging-hand vertices had also moved, by at most.00130WU, because some fingertips are below y=1.20. That was an overbroad height selector, not a required hand correction.008 was retained and not promoted.009 repeats the same leg operation from untouched007 but explicitly excludes all arm/hand skin groups. No new pose/camera/skin changes were introduced.
