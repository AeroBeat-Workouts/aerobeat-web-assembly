# R7 reference generation — diagnose the failed sheet before changing strategy

## Exact observed failure

Lead opened both actual1536px raw sheets. Trial001 retains reference linework and separated pectorals. Trial002 removes most painted lines but retains pectoral bulges/navel. Both have a false side view with two arms spread across the picture, drooping back arms and a rear rather than front three-quarter view. They are NOT usable approval references.

## Expected behavior

One smooth athletic unisex body in a straight-arm horizontal T-pose and straight neutral legs, with true front/profile/back/front-three-quarter views. Concept B defines build, not anatomy marks. No modelling before Derrick approval.

## Execution path

scripts/ghosts-r7-flux-reference.py lines15–17 request all four views and many surface/pose changes in one image. Lines40–46 condition trial001 on both posed concepts, and trial002 on the complete failed sheet. Lines78–80 make one four-step FLUX image call; lines83–88 crop quadrants, which cannot correct the generated camera or pose.

## Most likely cause

The single-sheet edit couples four identities, cameras, poses and surface corrections. Conditioning on the failed whole sheet preserves its wrong layout/geometry. This explains nearly identical views after the correction. It is a hypothesis supported by the actual images, not proof that FLUX cannot make the requested body.

## Alternatives

Strong concept-image conditioning imports muscle cues: supported by surviving pectorals. A fundamental model limitation is possible but not demonstrated. Wrong crop labels alone cannot explain a side camera visibly showing both spread arms in the raw image. Runtime failure is contradicted by both exit0 runs and saved outputs.

## Why the correction failed

It edited the same complete four-view sheet while asking for more simultaneous changes. It improved surface lines but preserved the pose/camera errors. A third repetition of that sheet prompt is not justified.

## Unknowns and smallest reproduction

Can this existing model make one satisfactory front T-pose when only that view is requested, then rotate that accepted front to a real profile? Test those two images before generating more views. Reproduction of the failure is the two retained trial prompts/inputs and raw sheets, not a new rerun.

## Proposed verification and fix

Switch to one view per inference with the existing pipeline. First edit only the front crop into a smooth neutral straight-leg literal T-pose. Inspect it before continuing. Then use that front master alone for direction-first profile/back/front-three-quarter edits, never the failed whole sheet. Stop if the front/profile still visibly fail; no uncontrolled loop, new model or modelling workaround. Keep the09:00 hard GPU cleanup deadline.

## Debugging record

Problem: unusable R7 approval references.
Observed symptom: wrong cameras/pose and anatomy detail after two sheet edits.
Root cause: likely coupled sheet constraints plus preservation of failed conditioning geometry.
Evidence: personally opened trial001 and002 raw sheets; actual generator source.
Failed approaches: concept-conditioned2x2 sheet; whole-sheet corrective edit.
Corrective action: bounded single-view front master and angle edits using existing model.
Verification test: personally inspect actual front first, then strict profile, before completing four views.
Related files/components: R7 FLUX script and round7-reference-001 trials.
Remaining uncertainty: whether this model can meet the neutral surface and cross-view consistency requirements.
