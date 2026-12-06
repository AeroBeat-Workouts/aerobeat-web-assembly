# Trial005: front retained; profile fails camera geometry — batch stopped

ONE guide-conditioned front ran after explicit C4 clearance09:32 ET Dec6: Form finished09:28 and cleared B. That instruction superseded the earlier noon hold. Worker verified HEADbccc5750, read current source/inference plan, queried native hardware registry, confirmed hostname dgx-spark-b and fresh09:35 preflight (115GiB available/no GPU compute/no model workload). Standing C4 claim14933e47ae114fcb9a5479bca18a7c0a retained.

## Actual output and disposition

`front/front.png`:1536×1536, SHA256 `47eae6ac5f35147fcd0059df0d2c9fbca03bb3d1d9f90a2043de2418034959c0`. Worker personally opened full actual PNG and sent exact local path/observations to parent immediately09:38.

The result preserves the guide's horizontal T-pose, straight parallel legs, smooth featureless torso, blank oval head and full margins. No male pectoral/abdominal grooves, nipples, navel or clothing seam appeared. But it remains essentially a FLAT2D silhouette with very faint head/neck shading, generic mitten hands and blocky feet. It does not provide useful volumetric body/depth cues. Worker verdict: requested gently shaded mannequin reference not achieved; no approval-ready reference claimed. No side/back/three-quarter inference or correction launched. Batch stopped pending parent's actual-image disposition; no modelling/rig/TRELLIS/scoring/publication.

At09:41 parent personally opened actual full front and accepted it ONLY for the already-authorized ONE strict-profile cross-view test. Flatness alone is NOT an additional style gate for the orthographic front silhouette: required outer build/head/limbs, T-pose/parallel legs, smooth neutral surface and margins are present. The earlier worker rejection of front usability on flatness alone is superseded by this parent disposition. This is not qualified volumetric/four-view reference, design approval or permission to publish/model. ONE existing side-mode inference seed7120606 now tests whether the model interprets body volume or cardboard. No back/three-quarter until parent opens side; stop on unusable profile.

This distinguishes the earlier anatomy-heavy results: a plain guide can preserve smooth surface and image-space pose, but this single run did not convert it into a useful shaded volumetric reference. No claim of cross-view consistency or exact B neutral-body truth. Guide neutral lengths/depth/hands/feet remain inferred and torso/upper arms deliberately fuller than measured projections.

## Profile continuation: actual geometric FAIL, batch stopped

Parent's09:41 actual-front disposition authorized exactly ONE strict LEFT SIDE PROFILE using existing side mode and direction-first prompt. Fresh09:42 hostname/headroom/GPU/process preflight:115GiB available, compute empty, front hash unchanged. Inference input was the actual005front ONLY, SHA47eae6ac…4959c0; no guide, source concept or failed male image used directly. Same existing cache/API/4steps/guidance1/1536square, seed7120606. Front and prior outputs unchanged.

Actual `side/side.png`:SHA256 `c4be9c28609b7d9df7e2a6d3f114e02531bfb5c8bd1c478b6d478107e29e9d8d`. Worker opened actual full PNG and sent parent exact path09:45. Head/torso turn left and have visible depth, so it is not simply paper-thin. BUT both arms still span the IMAGE PLANE. A true world-space T-pose from side requires arms toward/away from camera, foreshortened and overlapping; that explicit instruction was not followed. Added face/ear detail and shaped chest/glute/limb contours also depart from featureless neutral reference. Feet/legs not precisely superimposed. Geometric failure is sufficient; flatness is not used as a separate front style gate.

STOPPED as scoped: exactly2/4 batch calls used (front + one profile), no back/three-quarter/correction/free-prompt loop. No full-reference acceptance, publication or modelling. Actual next step is parent disposition, not another inference.

Managed jobbash-1865 collected exit0;135.05seconds, finished09:44:38 ET. Same110GiB/noSwap/native900sec/watchdog850sec/102GiBused-or-<8GiBavailable guards. All13 live kernel threads independently checked0–7, plus helper's after-load check, torch4/inter-op1.70watchdog samples: max host used34.135GiB/min available87.555GiB/host swap delta0. Max torch CUDA allocation21,824,347,136bytes. Prompt/run/hash metadata, fresh preflight/live caps/all-thread affinity/memory samples retained in side-prefixed files and `side/generation.json`.

Final profile physical cleanup09:45:41 ET: unit aerobeat-r7-guide005-side inactive/MainPID0/success, exact watchdog/model PIDs836012/836013 absent, cgroup absent/no escaped helper. GPU compute empty/0%/P8/display-only unchanged24MiB; host115GiB available. All jobs collected, no owned workload remains; standing claim retained. `side-final-cleanup.txt` is current final evidence, earlier `final-cleanup.txt` remains historical front cleanup. No unrelated process stopped, no source/model/package change; parent owns integration.

## Actual front execution

Existing offline FLUX.2-klein-4B/distilled pipeline, unchanged source/cache/environment. `--guide-front`, seed7120605,1536square/4steps/guidance1/bfloat16/CUDA. Actual input SHA256 `3b36dce5c361a623742d8982be44a7671b8ea5a68d7adf9a832dce99ac0c2298`; `guideFront:true` and honest inputStatus/reference hash recorded in `front/generation.json`. Full positive shading/preservation prompt retained there and in `front-run.log`.

Managed jobbash-1856 collected exit0. Finished09:37:52 ET;130.39seconds. Unit aerobeat-r7-guide005-front used900sec native/850sec watchdog bounds. Existing watchdog102GiB host-used/8GiB available limits retained. Native MemoryMax118111600640bytes/MemorySwapMax0/AllowedCPUs0-7/CPUAffinity0-7 captured. All13 live model kernel threads independently checked via sched_getaffinity, all within0–7, plus after-load thread manifest. Torch4/intra-op and1/inter-op.

68 watchdog samples: peak host used31.432GiB/minimum available90.257GiB/host swap delta0. Max torch CUDA allocation21,824,347,136bytes. Preexisting host swap about2GiB is not this job's swap.

## Physical cleanup

At09:40:27 ET unit inactive/MainPID0/Resultsuccess, exact watchdog/model PIDs834399/834400 absent, cgroup absent, no escaped helper. GPU0%/P8/no compute applications, unchanged Xorg18MiB and GNOME6MiB display processes only. Host115GiB available. All jobs collected; no owned workload remains, no unrelated processes stopped and standing claim NOT released.

Raw output, prompt/settings/hash/run log, preflight, live process/native constraints, all-thread affinity, memory samples and final cleanup retained here. Inert remote own helper/guide/output/log retained; useful outputs collected locally. No package/model install or controller changes. Source unchanged from parent-integrated HEAD; previous trials untouched. Parent owns integration/commit and plan updates; worker staged nothing.
