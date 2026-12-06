# View-specific guide conditioning — source ready, no calls launched

CPU-only preparation on HEADb8211745, Dec6 about09:53 ET. Guide worker owns this directory's assets and README; this note does not change them. All005front/failedside artifacts remain stable for parent integration.

## Changed approach

Existing helper adds mutually exclusive `--guide-view` alongside historical `--text-only` and `--guide-front`. It takes an image already drawn in the selected camera/view and asks only to preserve that view/outline/pose while adding gentle neutral featureless shading. It does NOT ask FLUX to rotate a front image. Side preserves end-on overlapping arms and superimposed legs; back preserves strict back; three-quarter preserves FRONT LEFT three-quarter. Same outline, appendages/overlaps, full margins and white background. Old prompt constants/modes and input-image API/cache/settings unchanged.

Metadata includes selected `view`, `guideView`, actual reference SHA256 and explicit view-specific2D/inferred-depth/hidden-contours/not-design-truth inputStatus. These guides are constructed depth hypotheses, not measurements of B's hidden contours or a qualified cross-view set. No exactDesignTruth claim.

## Future execution boundary

- WAIT for parent to open EACH actual new guide and explicitly authorize ONE conditioned call for that view. No current guide acceptance or GPU authorization is implied by this source prep. No noon hold applies; actual fresh clearance/headroom still required.
- Reuse SAME C4 Bclaim14933e47ae114fcb9a5479bca18a7c0a/existing environment/cache/watchdog. One workload, native110GiB/noSwap/CPUs0–7/allthreads,900sec native/850watchdog, hostused102GiB-or-available<8GiB stop. C remainsgpu:false. No installs/models/ControlNet.
- Future batch: at most ONE call each profile/back/FRONT3Q with its own parent-inspected guide, no free prompt/rotation/repair loop. Parent opens each actual output before continuation. Stop on unusable result. No front regeneration, modelling/rig/TRELLIS/scoring/publication.
- Keep future outputs separate from005, e.g. trial006-view-guides, after parent confirms guide filenames/hashes. Example helper CLI ONLY, to run inside the same approved guarded wrapper after authorization:

```sh
python ghosts-r7-flux-single-view.py PARENT_INSPECTED_SIDE_GUIDE.png NEW_TRIAL006/side --view side --seed 7120607 --guide-view
```

Back/three-quarter use their OWN inspected guide, corresponding `--view back`/`--view three-quarter`, unique output and seed. This is an example, not permission to execute. Never feed005front or failed005side to the guide-view strategy.

## Actual local checks

py_compile and --help PASS. Standard-library-only checks:10valid prompt selections PASS (all six historical selections plus all four guide-view choices);7invalid combinations rejected with parserexit2 (three mutual-exclusion pairs, guide-view reference `-`, old guide-front side/reference`-`, text-only with image). Guide-view prompts contain no ROTATE instruction and preserve identical camera. Asserted Torch/diffusers/transformers/Pillow were not imported. git diff --check PASS. No model weights loaded, SSH/hardware access, native unit/job or inference during preparation.

Only existing single-view helper and this note changed. Leave unstaged; parent integrates. Source ready; next step is parent's actual-guide inspection/authorization, not an automatic job.
