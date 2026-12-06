# Original-B pose-edit diagnosis — CPU inspection only

## Exact observed failure

010 and011 preserve recognizable originalB cyan/dark surface and substantial build but do not produce straight horizontal T-arms or vertical parallel legs.011 has steeper low-V arms and bent elbows. Both actual PNGs were opened by worker and parent; failures are semantic pose noncompliance, not execution exceptions. Exact011 SHA48d8b8f3830838308425b419f1262cc672acd21086110f08be796139c46fd011 remains unchanged.

## Expected behavior

Change only originalB pose into front horizontal joint-line T with extended knees/parallel forward feet; preserve original character build/widths/material/linework. OriginalB must remain actual image input. No design/model approval from an approximate edit.

## Execution path

Inspected actual installed `/home/derrick/aerobeat-remix/venv/lib/python3.12/site-packages/diffusers/pipelines/flux2/pipeline_flux2_klein.py` by copying source to /tmp/r7-klein-cpu-inspection, no model import/load. Helper main loads existing cache locally; opens originalFlow RGB; passes `pipe(image=conditioning,prompt=prompt,width=1536,height=1536,num_inference_steps=4,guidance_scale=1.0,generator=seed)` directly. Original671f…7d00 hash matches both run logs/manifests. No guide/failedPNG/textonly path.

Installed __call__ line618 accepts PILimage OR list[PILimage]. Lines763–782 wrap a single image into list, validate and preprocess EVERY image, shrinking only inputs above1024²; actualB1024² is not area-downscaled. Lines804–811 prepare all image latents; lines514–547 encode each image, concatenate reference tokens along sequence, repeat for output batch. Lines319–367 assign distinct per-reference position coordinates (10,20,…). Lines846–860 concatenate outputnoise+reference tokens and pass BOTH image IDs and prompt embeddings into transformer. There is NO separate editmode/strength/posecontrol switch in this __call__ signature: image conditioning itself activates reference editing. List images are multiple references to ONE generated output, not independent output batches.

Prompt encoding lines740–747 is active. Cached tokenizer-only CPU check (CUDA disabled, localfilesonly) of EXACT run prompts+same chattemplate gives01089tokens and011126tokens, both below512max. Truncation is not the cause. No dropped prompt/image flag found in actual call/source.

## Most likely root cause (hypothesis, not proven)

Soft reference editing has not followed the requested skeletal layout in these two samples; original pose/content prior plausibly dominates the verbal pose constraints. The pipeline supplies reference appearance AND pose together as image tokens, with no hard joint constraint or independent pose controller. Stronger verbal constraints in011 changed output but did not improve compliance. This explains observed behavior better than a missing reference/prompt path, but does NOT establish that the model is incapable, nor isolate source-pose dominance from broader learned pose/instruction bias.

## Alternative hypotheses, ranked

1. Learned pose/instruction-following limits or ambiguity in the requested exact identity+largepose change: plausible; not distinguishable from referencepose dominance in two differentseed/prompt samples.
2. Sampling variability: plausible; two samples are insufficient statistics; blind seed retries provide little diagnostic value.
3. Wrong pipeline/edit settings: contradicted by actual source, cache and logs. Cachedmodel_index Flux2KleinPipeline/is_distilledtrue; transformernamepathklein-4b-distilled/guidance_embedsfalse. CachedREADME explicitly says unified editing/multi-reference and recommends4steps/guidance1. No need to switch frameworks or weights merely to enable editing.
4. Prompt truncation/ignored image: contradicted by89/126tokens<512, actualhash/call/source and strongBstyle retention. This is code/log evidence, not instrumented transformer attention proof.

## Why previous fixes failed

010 added directoriginalBreference editing and recovered source look, not exact pose.011 assumed stronger pose-first language would enforce geometry; it did not. Seed AND wording changed, so neither change is isolated experimentally. These are soft semantic instructions, not skeletal constraints. Do not continue blind wording/seed loops.

## Logs/settings review

011 log finishes4/4 steps/statusgenerated-not-approved/unitexit0. Only observed warnings: torch_dtype deprecation and ignored VAE config force_upcast. Neither warning says prompt/image/editing is ignored. force_upcast controls a VAE numeric-path setting, not pose input. Distilledguidance >1 would be explicitly ignored (source587–596); increasing guidance is NOT a meaningful proposed remedy. Current1.0 matches cachedREADME. Foursteps is intended distilled recipe, not evidence an accidental50stepbase config was used. Cache identity verified via configs/docs, not cryptographic upstream weight verification.

## Unknowns

No causal comparison proves referencepose dominates; no exactidentity/width preservation or 3Dvolumes established. No multi-image GPU run has been attempted here. List support is confirmed in actual installedsource/cache docs, but role separation/style-vs-pose following is NOT guaranteed. Additional reference increases attentionsequence/memory; prior34GiBpeak is not a guarantee for twoinputs. No documented hard pose weighting or per-image roles found in this interface.

## Minimal reproduction

Historical recorded010/011 runs are smallest observed failures: actualoriginalFlow671finput, reviewedprompt, cached4Bdistilled,4steps/guidance1/1536², seeds7120617/7120618. Both completed successfully but failedpose. This establishes two recorded cases, not a newlyrerun deterministic reproduction. No approved successful exactT condition yet.

## Proposed verification and two bounded options

1. RECOMMENDED if parent spends final allowance: originalB FIRST identity/style image plus a simple2D stickjoint T-chart SECOND pose-only image, passed as `image=[originalB,chart]`. Prompt explicitly assigns image1 character/build/material and image2 jointlayoutONLY, never body widths/surfaced silhouette. Exactinstalledpipeline supports this with sameweights/deps/API, no additional library needed. CPUprepare/chart+minimaloptin helper only AFTER parent approval, then parent opens actualchart/diff/checkpoint before ONE separatelyauthorized thirdfront. Result must match jointline/legs AND originalB widths/style; no retry/angles/model until human approval. This distinguishes whether an explicit visual pose reference helps vs languageonly; failure still does not prove model incapability. It is not ControlNet or guaranteed skeleton enforcement.
2. Keep third allowance UNSPENT and stop this cachedmodel experiment. Parent can commission a separately bounded CPU-only shortlist of licence-clean editing systems with explicit skeletal pose conditioning and identity reference, reviewing actual locallyavailable tools/licenses/resources before any download/install/cost/GPU. This avoids spending the last call on another soft-reference experiment, but requires new method approval and may require dependencies/weights. Do not silently substitute a generic silhouette, dropB, manuallyretouch, or begin3D. No specific replacement is asserted installed/qualified by this inspection.

## Recommended fix

No implementation now. Smallest candidate is option1's existing multi-reference input with pose-only stickchart, subject to parent approval; it supplies missing visualjointlayout without replacingBbuild. Must still be treated as experimental, not diagnosed guaranteedfix. Regression checks if authorized: all historical singleimage prompts/calls unchanged, orderedoriginal/chart hashmetadata honest, no surfacedbodywidthguide, livecaps/memory/ALLthread verification and exactcleanup, compare actualPNG tooriginal/chart before approval.

## Cleanup and scope

011 physicalcleanup alreadycomplete13:34:05: exact1048974/1048975gone/unitinactiveMainPID0success/cgroupabsent/nohelper/GPUcomputeempty0%P8/unchangeddisplay24MiB/115GiBavailable. Job2010collectedexit0/129.55sec/67samples/peakhost34.145GiB/minavailable87.545GiB/swdelta−61440bytes; claimretained/unrelateduntouched. All relevant jobscollected. CPUinspection only existing remote source/config/docs/tokenizer; noGPUinference/modelweightsload/sourcechange/download/install/012/chart created. Raw011/010unchanged. Temporary sourcecopies retained /tmp/r7-klein-cpu-inspection, no vendored thirdparty source added torepo.

## Debugging record

Problem: Original-B appearance preserved but exact T-pose not followed.
Observed symptom: Two successful runs yield downsloping/bent arms and splayed legs.
Root cause: Unproven; likely soft reference/instruction pose adherence, not missing edit flag.
Evidence: Actual installedsource image+prompt token path,89/126tokens<512,distilledcache4step recipe,rawPNG/logs.
Failed approaches: OriginalB+verbalT; strongerpose-first wording with newseed.
Corrective action: Stop blind retries; parent choose existingmulti-reference posechart experiment or reservefinalcall/newmethodreview.
Verification test: One approved originalB+stickchart call; inspect exactjointlayout AND sourcebuild/style, no automatic retry.
Related files/components: helper/installedFlux2KleinPipeline/cacheREADME+configs/010+011rawrun evidence.
Remaining uncertainty: Cause not isolated; twoinput API confirmed, actualpose-role adherence and exactidentity retention unproven.
