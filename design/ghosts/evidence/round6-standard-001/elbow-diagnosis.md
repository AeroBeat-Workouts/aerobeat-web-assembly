# R6 elbow frame diagnosis

## Exact observed failure

All24 actual `rigged-003` views were inspected. Boxing's outer elbow is now rounded, unlike002's jagged rim, but a narrow flattened inner V-fold remains. Flow is substantially improved. Knee rear bands remain secondary. These are image findings, not inferred holes. The candidate is not yet a clean visual pass.

## Expected behavior

A natural bent arm must retain joint volume and continuous roll. Bone translations stay rest; scales stay1; the exported clips contain only local quaternion channels. No pose mesh edits are permitted.

## Execution path

`author_static_clips → apply_pose → _aim_world → _set_world_quaternion → glTF export → linear skinning`. `_aim_world` independently rotates EACH bone's original rest axis toward a desired world axis. It does not transport the parent's roll. The elbow helper then bisects those independently rolled frames. Actual Blender renders and actual exported quaternions use that same authoring path.

## Root cause and evidence

The independent axis aims introduce gratuitous relative axial rotation. The rig coder decoded actual `rigged-003/high.glb` using the existing GLB reader/accessor functions and decomposed each rest-relative local quaternion about the bone's longitudinal Y axis:

| Clip | Forearm axial twist left/right | Forearm flex | Wrist axial left/right | Knee axial left/right |
| --- | --- | --- | --- | --- |
| Flow | −28.2725°/+28.2725° |63.1878°|−22.4629°/+22.4629°|−7.0905°/+7.0905°|
| Boxing |−98.0617°/+98.0617°|126.4104°|−13.1573°/+13.1573°|−9.1164°/+9.1164°|

Boxing's half-angle helper still carries29.4409° axial twist. The source authoring method and actual artifact agree. This is an actual roll-continuity defect, not proof that it explains every visible crease.

## Alternatives

1. Ordinary linear-skin volume loss at126° flex can still contribute. The helper preserves the outer rim but cannot cancel arbitrary axial roll.
2. Neutral cross-section/edge flow may contribute, but the neutral mesh is smooth and Flow now bends cleanly.
3. Export/bind corruption is less likely: actual quaternions agree with source intent, both sides are symmetric, and hierarchy/bind validation passes.

## Why prior fixes failed

002 changed weights between conflicting frames and concentrated the fold into a sharper rim.003's helper restored outer volume but still interpolated rolled frames. Neither repaired the frame-authoring error.

## Unknowns

The amount of residual ordinary bend compression after removing roll is unknown. The next real Blender render must resolve it; quaternion math alone cannot approve anatomy.

## Minimal reproduction

Use the preserved003 rig block to apply Boxing and export. ForeArm's actual local quaternion contains±98.0617° axial twist. Inspect the preserved Boxing side/front/three-quarter views. Neutral has no comparable defect; Flow's twist is much smaller.

## Proposed verification

The coder tested parallel transport against actual exported joint axes. Transporting ForeArm from Upper, Wrist from the new ForeArm, and Leg from UpLeg reduces their local axial twist to0° for both sides/clips while retaining desired axes within1.08e−7. This distinguishes roll correction from simply easing the pose. The next actual export must preserve the same rest/binds/root placement/FK targets, and all24 views must be inspected again.

## Recommended minimal fix

Keep upper-arm orientation. Set ForeArm's desired world frame to the shortest upper-axis→fore-axis rotation applied to the upper frame. Bisect this corrected frame for the helper. Transport Wrist/Hand from the corrected forearm, and Leg from UpLeg. Keep foot pure-Y orientation, weights, neutral mesh, hierarchy, pose target axes and rigid placement unchanged. No new framework or runtime convention.

## Debugging record

```text
Problem: R6 Boxing inner-elbow flattening.
Observed symptom: residual inner V-fold in actual003 images.
Root cause: independent rest-frame aims inject gratuitous limb roll.
Evidence: actual glTF±98.0617° forearm twist plus126.4104° flex; transport removes twist without changing axes.
Failed approaches: weight-only rim ownership; half-angle helper without frame continuity.
Corrective action: minimal parent-frame transport in pose authoring.
Verification test: actual exported rotations/FK invariants and the same24 image views.
Related files/components: rig-stage.py apply_pose/_aim_world; main helper hinge weights.
Remaining uncertainty: ordinary residual linear-skin compression and visual joint quality.
```

## Actual verification — rigged-004

Actual Blender export and pair validation passed. The coder decoded the actual GLB bytes: forearm/wrist/knee axial twist is at most0.0000069°. All29 names, parents, rest transforms, inverse binds and both placement vectors are exactly unchanged from003. Joint position changes are at most1.30e−7 and non-helper target-axis changes at most3.96e−7. The helper midpoint orientation changes intentionally when removing the old roll; its joint origin does not move. Forearm flex remains63.1878° Flow/126.4104° Boxing. This confirms the roll defect was repaired in the actual artifact, not merely in source math. All24 actual004 views subsequently passed structural inspection: ordinary inner-bend concavity remains at126°, but the demonstrated slit/accordion collapse is gone.

## Functional shaft-roll correction — rigged-005

Parent explicitly required a usable forearm twist, not a relabelled bend-only stub.004 used the named ForeArmTwist as the elbow midpoint. To retain that successful elbow frame without sacrificing shaft control,005 restores ForeArmTwist to its serial mid-forearm role and adds explicit LeftElbow/RightElbow helpers: all29 core names retained,31 total within32. Actual published contract005 is layoutRevision2 and exactly matches the pair's actual guide.

The exported shaft channels are genuinely axial: Flow±15° and Boxing∓10°. Actual distal shaft weights average about0.75 high /0.72–0.73 low; Elbow weights are zero in that band. A calculation using actual GLB palettes, weights and inverse binds shows removing only the shaft roll moves those radial vertices up to0.02498 units. It is therefore functional distributed pronation, not just a name or key. Main forearm frame continuity and half-angle elbow correction remain; wrist orientation stays continuous.

A separate actual-weight change widens the knee transition fromY0.82–1.06 to0.70–1.18 about the same0.94 pivot. All24 actual005 views were inspected again. Elbows retain004's structural pass; knees are visibly softer, but rear knee shading bands remain. No new collapse, opening, claw or wrist spiral is visible. This is ready for parent engine/art QA, not final anatomy or score acceptance. No posed mesh edits, joint translation animation, scales or Root arc were introduced.
