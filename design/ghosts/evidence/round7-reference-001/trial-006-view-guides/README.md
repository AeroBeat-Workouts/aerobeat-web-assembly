# Trial006 — view-specific FLUX silhouette candidates

Exactly one conditioned call was made for each personally inspected 2D guide: left profile, back and front-left three-quarter. All three actual outputs were opened by the worker and then by the Lead before the next call. No further calls or repairs are authorized.

## Actual result and decision

The profile fixes trial005's explicit camera/pose error: arms no longer spread across the image plane, and the legs/feet overlap. The back retains the broad full T silhouette. Three-quarter retains shortened horizontal arms, far-arm/root occlusion, overlapping legs and left-pointing toes. Heads and surfaces remain featureless, neutral and fully framed.

These are **provisional silhouette reference candidates**, not an accepted or verified 3D turnaround. They are mostly flat. The profile's outlined shoulder circle is an unresolved end-on hand proxy. Back direction and exact three-quarter angle are not independently verified. Depth, hidden contours, neutral lengths, hands/feet and shortening are authored inferences, not measured B geometry. Do not hide those caveats or claim consistent reconstructed volume.

The Lead opened profile10:05, back10:12 and three-quarter10:17 December6 ET. Alongside the previously opened trial005 front, the exact set was handed to bsgen for a disclosed approval preview. The exact set is now published at https://www.aerobeat-workouts.com/review/ghosts-r7-reference/. Installed functional QA passed3/3; the Lead opened actual desktop/mobile/index screenshots and independently verified all four served candidate hashes. Website QAba3dcb76/staticf26a2e4a/publication4c624ad7 is separate from art acceptance. Explicit Derrick approval is still pending, requested through C4 milestonebb0c49d6. No body model, rig, TRELLIS or score was produced. **Stop modelling until Derrick approves the exact references.**

## Calls and artifacts

| View | Seed | Seconds | Actual output |
|---|---:|---:|---|
| Left profile | 7120607 | 129.36 | side/side.png |
| Back-intended | 7120608 | 132.55 | back/back.png |
| Front-left three-quarter | 7120609 | 104.43 | three-quarter/three-quarter.png |

All three calls exited0 and their managed jobs1876/1883/1886 were collected. Each used the existing offline Apache-2.0 Klein4B/cache and unchanged view-preserving helper introduced at source80e5bff1:1536square,4steps,guidance1,bfloat16/CUDA, `--guide-view`, no ROTATE request. No005 image was supplied as input. Local/remote/actual metadata hashes matched the separately inspected guides in `../../round7-guides-002/`. Full prompts, guide/output hashes, settings and timings remain in each generation.json and raw run log. Back and three-quarter READMEs retain their individual observations.

## Actual resource checks and final cleanup

Fresh native registry and hostname/headroom/GPU/process preflights preceded every call. C4's existing Spark-B14933e47 claim remained in force; C stayed gpu:false. Each native unit had110GiB/noSwap,900second timeout,850second watchdog and CPUs0–7. All thirteen actual live kernel threads were independently verified on0–7. Existing stop guards remained host-used≥102GiB or available<8GiB.

Peak host used/minimum available GiB: side34.151/87.539, back32.644/89.045, three-quarter32.733/88.957. Host swap did not increase. The helper used Torch4/inter-op1; no install, download or new model occurred.

Parent read `final-all006-cleanup.txt`: at10:16:21 ET every side/back/three-quarter unit was inactive/MainPID0/success, every cgroup absent, and all exact watchdog/model PIDs838845/838846,840648/840649,843074/843075 absent. GPU compute was empty/0%/P8 with only unchanged display processes24MiB;115GiB available. No escaped helper or owned workload remained. All jobs collected; standing claim retained, unrelated processes untouched. Per-view preflight/native constraints/all-thread affinity/memory/run/cleanup records remain alongside the raw images. Inert owned remote inputs/helpers/outputs/logs are intentionally retained for this handoff.

Prior trials, guide assets, renderer, public/default/playable content and private recording bytes were not changed by this batch. Lead owns integration and final disposition; publication is not design approval.
