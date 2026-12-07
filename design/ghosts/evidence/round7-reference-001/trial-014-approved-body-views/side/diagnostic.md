# Side projection failure and approved next step

## Exact observed failure
The Lead opened actual `side.png` at19:52. The head faces image-left, but the torso still shows both front pectoral surfaces. Both arms spread across the picture instead of overlapping end-on. This is not a strict90-degree side view. It is not an approved three-quarter substitute. Material, full framing and absence of dangling arms do not cure the projection error.

## Expected behavior
The entire approved012 character rotates90degrees. Head, torso and shoulders become edge-on; world-space T arms point toward/away from the camera. The body must remain the same character.

## Execution path
`--approved-body-view --view side --seed7120621` selects the explicit90-degree prompt. `load_conditioning` supplies one RGB approved012 image to the existing Flux2KleinPipeline. Actual `generation.json` records source SHAab550a19, the complete correct prompt, approvedBodyView:true, inferredDepth:true,1536square/foursteps/guidance1. The one invocation generated new image SHAf82d59c3. Job2137 exited0 and was collected. Final physical cleanup19:52:46 confirms unitinactive/MainPID0/success,1346304/1346305 and cgroup absent, GPUcomputeempty,115GiBavailable.

## Most likely root cause
This is an observed image-model composition failure, not an identified argument-routing error. The correct input and prompt reach generation, but the result combines a turned head with a partially retained frontal torso/arm layout. The leading hypothesis is incomplete whole-character rotation under the model's single frontal-image conditioning. Its internal cause is not proven; a diffusion edit is not a geometric camera transform.

## Alternative hypotheses
1. Wrong prompt/input: contradicted by actual manifest and independently tested input routing.
2. Stale output: contradicted by the new image/hash and changed head/body appearance.
3. Ignored settings: no evidence; the cached distilled pipeline uses its existing four-step/guidance1 configuration. Earlier CPU inspection found no missing edit flag.
4. Seed sensitivity or different conditioning might help: unknown, not a reason for blind retries.

## Why earlier approaches do not establish success
Text-only instructions did not yield the required global projection in this attempt. Earlier guide-conditioned profile attempts had other pose failures. The successful012 front used a joint-only second reference, but that does not prove a correct profile can be generated. Neither hand failures nor a surviving cyan style are the side-view failure criterion.

## Unknowns
No deterministic image-edit recipe for this exact profile has been demonstrated. The hidden body depths are also not measured by the approved front. Another bounded conditioning experiment could test a different recipe, but C4 selected the simpler modelling route instead. This fixed-seed execution is recorded once; statistical repeatability is not claimed.

## Minimal reproduction
Use the recorded source, complete prompt, seed and cached pipeline invocation in `generation.json`. This one actual run produced the failure. It was not repeated after inspection.

## Proposed verification
Use actual camera transforms around one Blender mesh. Inspect front, side, back and three-quarter renders from the same neutral body, plus hands. This distinguishes a true camera projection from another partially rotated image. Front silhouette/build matching and inferred hidden volumes still require visual inspection; a correct camera alone does not prove a faithful body.

## Recommended fix — explicitly approved by C4 at19:55
Stop further2D view retries. Fit a Blender model to approved012 front with proper open flat hands on the R6 skeleton. Derive side/back/three-quarter from that actual mesh. Inspect four neutral views before posing and unchanged original-B scoring. Failed013 and014 are not reference inputs or public art. This changes the sequence explicitly; it does not relax the approved body, proper rig or original score targets.

## Debugging record
Problem: Whole-character90-degree side projection fails.
Observed symptom: Turned head, frontal torso surfaces and widely spread arms.
Root cause: Model composition failure observed; incomplete frontal-conditioning rotation is the leading unproven internal hypothesis.
Evidence: Actual source/prompt manifest, new output, personal image inspection and complete cleanup.
Failed approaches: This one single-source text-directed side edit; no seed retry.
Corrective action: C4-approved front-fit Blender draft, then true geometric turnaround.
Verification test: Inspect actual four neutral mesh views and hands before poses/scores.
Related files/components: single-view helper, side/generation.json, side.png, R7 Blender builder.
Remaining uncertainty: Reference fidelity and hidden depths until the actual authored model is inspected.
