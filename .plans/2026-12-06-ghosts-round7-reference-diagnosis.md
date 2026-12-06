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

## New evidence at08:23 — single-image edit also fails

Lead personally opened trial003's full front PNG. It still has the same separated pectorals/nipples/navel, lowered elbows/wrists and bent/splayed legs. The model run exited0 but the requested geometric changes did not happen. Therefore four-view coupling alone does NOT explain the surface/pose failure. Strong preservation of image-conditioned anatomy/pose is now the leading hypothesis; an inability of the model to interpret the requested unisex T-pose remains an alternative.

The discriminating check was ONE text-only front with the existing same model and no conditioning image. Lead opened its actual trial004 PNG at08:31: it also FAILS, with male pectoral/nipple/ab/navel detail, a briefs seam and low/bent arms. Thus conditioning preservation is NOT a sufficient explanation either. The entire morning batch stopped; no fifth front/angle inference. GPU/PIDs/cgroups were physically clean08:31–08:36 ahead09:00.

Read-only installed-source checks found the actual distilled Flux2KleinPipeline/Qwen3 architecture, four-step configuration and exact prompt delivery. Same cached tokenizer/chat template counted509/359/202/148 tokens for the four actual prompts against512: none was truncated. Trial004 passed image=None and the installed code skipped conditioning. These findings reject wrong pipeline class, dropped/truncated instructions and a retained image as explanations; an appearance/instruction-following limitation is still a hypothesis, not a proven model defect.

C4 approved a new measured2D guide strategy08:33, then selected B only after Form clears at12:00 or later. The guide supplies explicit shoulder/limb/head outer widths and true-T joint positions without anatomical shading. One conditioned front will test whether the model follows those spatial constraints without reintroducing anatomy. Parent inspects the guide before inference and the front before other views. No new model/ControlNet download or 3D modelling. If geometry matches but muscle shading returns, appearance bias is implicated; if pose/shape diverge, image-space control is insufficient. Neither outcome is assumed now.

## Actual005 result and the next controlled input

C4 released B early09:32 after verified Form completion/cleanup09:28. The guide-conditioned front preserves the measured build, exact image-space T and smooth no-anatomy surface. It is nearly flat, but flatness alone is not an additional acceptance gate for a front orthographic silhouette. Parent opened and accepted it ONLY for one already-budgeted strict-profile test.

The actual profile creates body volume, rejecting a claim that the flat input can only produce paper. But it turns the head/torso left while retaining both arms across the image plane. A true world-space T-profile requires arms toward/away from camera with foreshortened overlap. Legs/feet also fail precise overlap. Parent opened this exact PNG; the batch stopped after2/4 calls. No back/3Q, correction loop or model work followed. Physical B cleanup09:45:41 is recorded in trial-005-guide-front/side-final-cleanup.txt.

This result demonstrates useful guide control over front shape/surface, but not reliable text-driven camera rotation. It does not establish universal model incapability. C4 approved09:51 separate2D guides for profile/back/FRONT3Q, inspected before ONE conditioned call per view. These supply each projection directly rather than re-asking a frontal image to rotate. Depth and hidden shapes are authored inferences, not measurements from B. This is2D reference-art preparation, not3D modelling. No new model, install or ControlNet; Derrick's exact-reference approval gate remains.

## Actual006 result — projection input works, reference quality remains provisional

The Lead opened the actual profile, back and front-three-quarter after one call per inspected guide. The profile now collapses the arm span and fully overlaps legs/feet; the explicit005 camera/pose failure is absent. Back retains the broad neutral T outline. Three-quarter retains shortened arms, far-arm/root occlusion and leg overlap. No muscle or facial detail was added.

The outputs remain mostly flat. The profile hand is an unresolved outlined disk, while back direction and the exact three-quarter angle are visually ambiguous. This demonstrates useful control over the supplied2D projections, not verified3D reconstruction or exact hidden B geometry. The complete provisional set, including005front, was handed to bsgen with those limitations for Derrick's decision. No qualified-reference pass, modelling or further inference is inferred. All006 jobs exited0 and were collected; parent read final physical cleanup10:16:21.
