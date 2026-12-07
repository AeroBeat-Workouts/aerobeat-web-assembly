# Trial 014 side: incorrect angle; stopped after one call

Actual side.png SHA256 f82d59c32241ed1dd757c0f7e5dfc79b154615917b1dc3806c33f001c70fa192 was opened by the worker at 19:52 ET, December 6, 2026 and immediately sent to the parent. It is NOT a true 90° side reference. The head faces left, but the torso remains front-three-quarter with both pectoral front surfaces visible. Both arms spread broadly across the picture rather than projecting end-on and overlapping. No vertical dangling arm; full frame and cyan/dark material remain. Known hand pose defects are not the failure gate: orientation/projection fails independently. Do not relabel this as an approved three-quarter or complete profile.

ONE authorized side call only. No retry, back or three-quarter load until parent actual inspection and a separate explicit decision. No models, publication or retouch. Approved 012 remains unchanged and is the only source for any subsequently authorized views. Failed 013 was never used.

## Actual input and settings

Input approved012 front SHA256 ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228, opened as a single RGB image. Existing Flux2KleinPipeline/local Apache-2.0 Klein-4B cache; no guides, pose chart, masks or extra references. Helper from parent checkpoint29a0be60 SHA7806e360b00e2544e8ba6141f9b8f5914a5b81ba4e35761b40c61351237afbdf matched remote. Opt-in approved-body-view side, seed7120621, four steps, guidance1, 1536², bfloat16 CUDA. Actual full prompt/reference path/hash/approvedBodyView=true/inferredDepth=true/source-body metadata retained in generation.json. Unseen volumes and linework are inferred, not verified original3D truth.

## Resources and physical cleanup

Fresh registry 19:48 confirmed standing B14933e47 and C GPU false. Actual hostname dgx-spark-b; no competing R7 helper/GPU compute process; 115 GiB available. Native110GiB/noSwap/CPUs0–7/900 seconds and watchdog850 seconds/102GiB host-used-or-available<8GiB guard unchanged. All 13 actual live kernel-thread affinities verified within0–7; Torch4/inter-op1. No cap relaxation or guard trigger.

Job bash-2137 collected exit0; 133.53 seconds, finished19:51:39 ET. 69 resource samples: peak host used34.166GiB, minimum available87.524GiB, host swap delta−20,480 bytes. These are host shared-memory measurements, not a supported dedicated GPU total.

Physical cleanup19:52:46: unit inactive/MainPID0/success; exact watchdog/model PIDs1346304/1346305 absent; cgroup absent; no escaped R7 helper; GPU compute empty/0%/P8; unchanged Xorg18MiB+GNOME6MiB only; 115GiB available. ../side-final-cleanup.txt is the actual proof. All relevant jobs collected; no owned workload remains; standing claim retained, unrelated processes untouched. Inert remote owned inputs/output/log retained. Full PNG/prompt/manifest/native/thread/resource/run/cleanup artifacts copied locally. No staging or commit; parent owns integration/disposition. STOP pending actual review, no automatic angle load.
