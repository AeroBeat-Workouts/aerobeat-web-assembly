# Why the generated views are not yet usable

## Exact observed failure

Pass001 produced four Saber objects and three Glove objects, missing required views. Fresh critics rejected both. Pass002 produced five slots and improved the long-blade proportions, but its Saber TOP is a short controller-like fragment, SIDE repeats front controls and three-quarter resembles a front. Glove three-quarter adds an ornate cyan frame absent from the other views. Palm/TOP details remain unresolved. These are observations of the actual PNGs, not prompt interpretation.

Both native generation runs exited0 with no containment error. This is an art/projection failure, not an observed CUDA or resource failure.

## Expected behavior

Each sheet must show one unchanged object in true front/side/back/TOP orthographic views at a common scale, plus a distinct three-quarter. Saber total is0.750 asset units/current×2=1.500WU; blade is76% of axial length. Proposed Glove dimensions are0.28×0.32×0.19WU. Rulers cannot fix contradictory views.

## Execution path

`generation-001.json` or `generation-002.json` supplies prompts and image paths to `scripts/generate-equipment-turnarounds.py`. It loads the existing local FLUX.2-klein-4B pipeline, passes conditioning images to image inference at4steps/guidance1, then writes raw PNGs and containment results. Native unit/observed-process return is checked before visual inspection. There is no shared 3D object or actual camera in this image-generation path.

## Most likely root cause

The conditioning does not sufficiently constrain shared geometry and camera pose. This is a hypothesis supported by the output contradictions and the absence of a physical camera/mesh state in the generation path. Pass002's flat three-quarter slot was only a placement sketch, so it did not provide a genuine rotated silhouette. Its Glove three-quarter also resembles the ornate original style image more than its own plain front, suggesting reference identity leaked into that slot. Image evidence does not prove the model's internal cause.

## Alternative hypotheses

1. Ambiguous or weak pose conditioning — strongest: missing/false angles change when layout guidance is added.
2. Conflicting style/object identity — strong for Glove002's ornate three-quarter; needs a same-object front reference to distinguish it.
3. Prompt capacity or model limitations — possible; no controlled comparison establishes their contribution. Increasing steps or changing seeds blindly would not establish a camera constraint.
4. Runtime/resource failure — contradicted by exit0, completed outputs and error-free containment. No inference that resource success means art success.

## Why previous fixes failed

Text-only view lists in001 did not establish five projections or correct blade proportions. Five-slot flat sketches in002 improved count/proportions, but a flat front-like three-quarter placeholder still lacked depth information. Keeping the ornate original as the second image still allowed a different design to appear. Labels were never accepted as proof of camera orientation.

## Unknowns

Whether actual existing-prop camera renders plus the simpler same-object front will preserve geometry through restyling is untested. Whether any final Glove/strap clears the posed hand is intentionally deferred until approved modeling; these are reference targets, not fit proof. Native Blender is absent on B, so the camera-guide attempt003 produced no PNGs or render workload. A cached existing Blender image was found. C4 approved its bounded container route at15:56, with CPUs8–15/64GiB/no swap/300s independent deadline/full return. Worker0b7b95ce is continuing the same guide task; no guide is assumed complete.

## Minimal reproduction

Run the retained001/002 configurations with the recorded local model, dimensions and seeds, then inspect the unchanged raw files. Pipeline completion alone passes; literal view/identity requirements fail. No successful counterexample is claimed.

## Proposed verification and smallest correction

Render only existing prop blockouts with real fixed orthographic cameras and a distinct three-quarter, without changing/exporting geometry. Use those actual pose guides and the simpler actual002 front for style/object identity in one bounded image-edit pass. Inspect actual outputs after full compute return. If projections still change, that result distinguishes insufficient image-edit constraint from merely missing pose guidance. Do not call a failed result an orthographic sheet or expand into new modeling.

## Debugging record

Problem: consistent dimensioned concept turnarounds before modeling.
Observed symptom: missing or false projections; design changes across views.
Root cause: likely insufficient pose/shared-geometry conditioning, not conclusively isolated.
Evidence: raw001/002 PNGs, fresh001 reviews, actual exit0/return records.
Failed approaches: text view lists; flat five-slot sketches plus ornate style image.
Corrective action: existing-prop real-camera guides and same-object front identity.
Verification test: actual next PNGs meet all required views/scale/design before fresh final critics.
Related files/components: generation001/002, layout002, raw001/002, guide003 environment report.
Remaining uncertainty: restyling consistency and later posed fit; no new model/acceptance claim.
