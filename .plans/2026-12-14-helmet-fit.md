# Boxing helmet fit · aerobeat-web-assembly-w23mk

Derrick approved Style A 13% narrower and Style B 16% narrower with tucked hair. Branch ghosts/helmet-fit from 23f8caac. Update the two fitted gear headgear GLBs and add separate fitted/ghost-{male,female}-boxing-meshy-001.glb body variants. Preserve bare heads, gloves, rigs and all poses. Flow and Boxing poses await references and are not approved. No Latest changes.

1. Lead b9d8c50b bakes the approved fit from the comparison, updates normals and bounds, verifies dimensions and documents pairing.
2. Check triangle contacts at rest and in existing Boxing motion. Inspect rendered heads from multiple angles and hand proximity with the local renderer. Review differences, fix visible clipping within the approved fit, report any pose-driven contacts separately. Tracker session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4 keys fit-a, fit-b, contacts.
3. Fresh artifact review, publish scoped changes and hand off for integration. No pose edits or runtime deployment.

## Asset pairing

Under design/ghosts/evidence/meshy-review-fixes-001/fitted, load gear/ghost-{style}-headgear.glb with ghost-{style}-boxing-meshy-001.glb only while equipped. For no helmet use the original ghost-{style}-meshy-001.glb. Style A is male, Style B female. The upstream Blender files remain the original inputs; run tools/boxing_fit.py with Python 3.10+ and commit 23f8caac available to regenerate the fitted GLBs. This final bake changes positions, normals and bounds, not joint weights, maps, UVs, topology or equipment scale.

Widths A .48175 → .41912 and B .52691 → .44260. Worker 42b52006 located a Style B lock crossing the right pad. An additional local tuck removed that crossing. Rest triangle checks still show overlap at the liner, vents and edges (478 pairs A, 848 B). These counts alone cannot establish visible clipping.

Worker 23ff3824 and lead rerun: 360 existing XR Boxing frames per style and version, actual retarget and skin palette. Frames with at least one helmet/glove triangle intersection, left/right: A 280/238 before, 277/233 after; B 264/274 before, 267/269 after. Peak new pair counts at frames 93 and 212 (zero based). Pair counts are not penetration depth. The rejected recording is a diagnostic input only; repeat against replacement poses once references are supplied.

## Render check

Loaded d4a5b75a with GhostActor in CPU Chromium (PlayCanvas 2.21.4, SwiftShader). See inspection/helmet-fit/{male,female}-views.webp beside fitted. Rows 1–2: rest at 0°, 40°, 90°, 145°, 180°, 220°, 270°, 320°. Rows 3–6: frames 0, 93, 212, 359 at 0°, 40°, 90°, 270°. No obvious head or hair breaking through an exterior panel in the rest views. The gloves visibly intersect in motion. Mean absolute RGB difference at the three approved rest views versus the original proposal, normalized to full range: A 0.78–1.10%, B 1.04–1.60%. Fresh reviewer e046f427 gave GO for both assets. The slightly jagged rear hair edge on Style B matches the proposal. No exterior pad breakthrough was evident; glove contacts remain a pose follow-up. This is local fitted asset evidence, not installed acceptance.
