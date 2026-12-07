# Trial 013 actual result: hand correction failed; stopped after one call

Worker opened the actual final and raw paired-hand output at 19:31–19:32 ET on December 6, 2026 and immediately sent both to the parent for inspection. The left fingers splay downward, with visible cutoff/fading near the fixed mask boundary. Right fingers still curl/downturn. Neither hand meets the requested flat, fingers-straight-and-together pose. No hand acceptance is claimed. Preserve this failed result; no retry, other view, model work or publication is authorized by this run.

- Final `front.png`: SHA256 91d2c227de22c05de8a4b2880636288a08052cac5b73b650631161ae0fbfac6f.
- Raw `raw-hand-pair.png`: SHA256 545bc4f72175f1a35ced9bda378c075f5db03ac993e49de41133d3152aaf32ce.
- Unchanged approved source 012: SHA256 ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228.

## Actual execution and preservation

Exactly ONE native Flux2KleinInpaintPipeline invocation edited the paired close-ups, then fixed-mask patches were composited into 012. This is a localized crop-and-composite result, not an untouched full-frame generation. Exact reviewed mask bounds, prompt, crops and seed 7120620 were used without modification. Four steps, guidance 1, strength 1, 1024×384, bfloat16 CUDA, existing local Apache-2.0 Klein-4B cache; no new weights/dependencies. Parent authorized the call after checkpoint 367a729a and actual mask/source review. Helper SHA73b12b920464170bfdb22c30f3f3d7e95a827b558ff4c11073e83f8a00a708a9 matched local and remote.

Actual decoded RGB comparison against `source.png`, independently repeated after collection using the fixed BINARY `mask.png`, passed: ZERO changed pixels outside the approved hand-mask union. Changed bounding box is (104,394)–(1432,503); only the two mask rectangles within that enclosing box can change. This proves body/background preservation outside the masks, NOT acceptable hand anatomy. Source 012 itself was never modified. Source copy, binary mask, blend alpha, input atlas, atlas mask, overlay, raw atlas, final and full actual prompt/settings/result manifest are all retained here.

## Resources and physical cleanup

Fresh registry 19:27 confirmed standing C4 B14933e47 claim and C GPU false. Actual hostname dgx-spark-b, no competing helper or GPU compute process, 115 GiB available before load. Native 110 GiB/no-swap/CPUs 0–7/900 seconds and existing watchdog 850 seconds/102 GiB host used-or-available<8 GiB guard remained unchanged. Torch 4/inter-op 1; all 13 actual live kernel-thread affinities independently checked within 0–7. Native caps, all-thread list, live processes, run log and 66 memory samples are in the parent directory.

Job bash-2121 collected exit 0. Model load plus edit/composite took 124.79 seconds, finishing 19:30:44 ET. Peak host used 29.425 GiB; minimum available 92.265 GiB; host swap delta zero. No guard triggered or was relaxed.

Final physical cleanup at 19:33:01 ET: unit inactive, MainPID 0, result success; exact watchdog/model PIDs 1344158/1344159 absent; cgroup absent; no escaped R7 helper; GPU compute empty/0%/P8; unchanged Xorg 18 MiB and GNOME 6 MiB only; host available 115 GiB. See `../run-final-cleanup.txt`. All relevant jobs collected. Standing claim retained; unrelated processes untouched; no owned workload remains. Inert owned remote inputs/output/log remain for evidence. No staging or commit; parent integrates and records final disposition. STOP after the single call.
