#011 original B edit, attempt2: pose failed again

Actual front.png SHA256 `48d8b8f3830838308425b419f1262cc672acd21086110f08be796139c46fd011`. Worker opened actual1536squarePNG and sent parent13:33:35 ET Dec6. Arms slope steeply down in a low wide V, elbows bent: worse horizontal T compliance than010. Legs remain wide/feetturnedout, not vertical parallel legs. Bcyanlinework/darkmaterial/roundedbuild look retained, all head/hands/feet framed and equipmentabsent. No success/exactBwidthidentityclaim. SourceBstyle preservation allows depicted body detail; oldneutral-surface requirement not current.

This is SECOND of THREEtotal originalBfront allowance. Wait parent actualinspection and separateGO before any thirdattempt. No auto retries/angles/model/retouch/publication. FailedrawPNG unchanged; originalFlow/010/oldhistory preserved. Parent width/projection comparisons remain approximate, not volume proof or design/model approval.

## Diagnosis before spending the final attempt

### Exact observed failure
The Lead opened actual011 at13:33. It has downward-sloping, bent arms and wide turned-out legs, despite a prompt explicitly requesting a straight horizontal joint line and vertical parallel legs.010 had the same class of error. Both retain B's appearance; neither is an accepted T-pose.

### Expected behavior
Re-pose the original B character, preserving build and surface look, into a front T with straight horizontal arms and straight parallel legs. Do not substitute a generic body or silently accept a lower-arm pose.

### Execution path
`parse_args` selects concept-B editing → `select_prompt` returns the pose-first text → `Image.open(actual original B).convert('RGB')` → existing offline `Flux2KleinPipeline(image=conditioning, prompt=prompt,1536square,4steps,guidance1,seed7120618)` → saved raw PNG. The manifest records the correct original hash and full intended prompt. No guide or generated image was passed instead. No reported runtime error or interrupted generation explains the pose.

### Most likely root cause
The current single-image reference edit preserves source appearance but does not reliably obey the requested large skeletal pose change. Retaining the original spread-leg/low-arm configuration while reproducing B's material and contour style supports overly persistent pose conditioning or limited spatial instruction following. This is a working model-level hypothesis, not a proven internal mechanism or proof that all FLUX edits fail.

### Alternative hypotheses
1. Prompt-only instructions lack an explicit spatial target: plausible, not yet distinguished from model limitations.
2. Seed-dependent pose variation: plausible; the second seed worsened the arms. A random third seed would not test a new explanation.
3. Wrong input/prompt routing: contradicted by the read source, actual manifest/hash, and matching source appearance.
4. Incorrect edit-model configuration or unsupported options: still check the installed pipeline's actual signature/configuration; do not infer support from a model family name.

### Why previous fixes failed
010 used direct source-preserving T-pose wording.011 strengthened the same text and changed the seed, but supplied no new spatial conditioning. Both assumed text alone could override the source pose. The clearer instruction did not resolve that assumption.

### Unknowns
Whether the installed cached pipeline accepts several image references, whether a second pose-only chart would be followed without copying its body style, and whether a different clean-licensed edit model is needed. Inspect the actual installed API/configuration first; no speculative installation or new weights.

### Minimal reproduction
The two saved original-B edit commands/manifests reproduce the observed failing cases under their recorded seeds/settings. Failure was observed2/2; failure for every possible seed is not established. Do not rerun merely to duplicate it.

### Proposed verification
If the installed pipeline supports multiple image references, retain original B as image1 for all identity/build/style and add a simple2D stick T-pose chart as image2 for joint positions only. In the final authorized front attempt, inspect whether arms become horizontal and legs vertical while B remains recognizable. This tests added spatial conditioning instead of repeating a text/seed retry. A failure would not prove universal model incapability, but would exhaust this bounded three-front allowance.

### Recommended fix
Conditional on confirmed installed multi-image support: the smallest optional second-image input plus one2D pose chart and a prompt assigning each reference its role. Keep original B, existing model/settings and front-only gate. No chart-defined body widths, neutral/unisex wording,3D blockout, automatic retry or alternative-model installation. If unsupported, report the concrete API limit and choose a licensed edit alternative under the approved direction rather than pretending the pose passed. Recheck old CLI/default prompt selections if the input path changes.

```text
Problem: Original B reference edit does not reach strict T-pose.
Observed symptom: Two actual outputs retain sloped/bent arms and splayed legs.
Root cause: Suspected persistent source-pose conditioning/limited spatial instruction following; not proven.
Evidence: Correct original hash/full prompts and actual010/011 PNGs; source/main path inspected.
Failed approaches: Direct T-pose text, then stronger pose-first text plus new seed.
Corrective action: Inspect installed multi-image support; test pose-only second reference if supported.
Verification test: Final bounded raw front must retain B build/style and actually achieve T/parallel legs.
Related files/components: Single-view helper; original B Flow;010/011 manifests and PNGs.
Remaining uncertainty: Multi-image support and its effectiveness; exact3D build is not established by image widths.
```

## Actual source and execution

Authoritative ORIGINALFlow SHA256 `671fb46914c25c3509be07f0470d74e6f6a4b8d001897ac971507551b3ca7d00` matchedlocal/remote/manifest. NEVER010failedPNG/guide. Reviewed pose-first CONCEPT_B_EDIT prompt only refinement; existingpipeline(image=originalB)/concept-b-edit/front/seed7120618/no buildguideflags. Fullactualprompt/hash/settings/conceptBedittrue/buildsource-concept-B-character/shapeIdentity recorded unchanged in generation.json. HelperSHAa46bbc91b9b386234d63ba8d4c63fdcb1d12707a408630bb1504a45267b4477a matchedremote. Parent GO13:30 after b83808fdcheckpoint; no prompt/sourcechange now/cache/API/model/install/download change.

Freshactualregistry13:30 C4B14933e47GPUtrue/Cgpu:false; hostname dgx-spark-b/115GiBavailable/nohelper/GPUcomputeempty/uniqueoutputabsent beforeload. Native110GiB/noSwap/CPUs0–7/900sec/watchdog850sec/hostused102GiB-or-available<8GiB guard unchanged. ALL13actual livekernelthreads independently verified0–7/helperafterloadchecked/torch4inter1. bash-2010collectedexit0,129.55sec finished13:33:14.67samples peakhost34.145GiB/minavailable87.545GiB/hostswapdelta−61,440bytes(noincrease).

## Physical cleanup complete

13:34:05 ET: exact1048974/1048975absent/unitinactiveMainPID0success/cgroupabsent/noescapedhelper/GPUcomputeempty0%P8/displayonlyunchanged24MiB/115GiBavailable. ../front-final-cleanup.txt. Jobcollected/noownedworkload/standingclaimretained/unrelateduntouched. Inertremoteownhelper/originalcopy/output/log retained,usefulevidencecopiedlocally. FullrawPNG/prompt/hash/native/allthread/process/preflight/resource/run/cleanup evidence closed. Source/originalB/closed010/oldtrialsuntouched,nothingstaged; parent integrates/disposition next.
