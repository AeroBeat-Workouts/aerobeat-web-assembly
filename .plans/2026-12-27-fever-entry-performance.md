# Fever entry on low-end webcam phones

**Parked P3 — aerobeat-web-assembly-ra5vg #2460**, linked to cuck7 #1822. Diagnostic lead: Pico session-ca010869-8681-4c6d-8e62-e388edf20df5. Coordinator bb75 owns browser scheduling and GO. Goal cap: Maximum safe integer.

Dec 27, 2:27 PM ET: Derrick reported a hitch whenever Fever starts on a Moto G Power. Next check: compare frames around first and repeated ×8 entries on a CPU-throttled local Game webcam run, separating transition cost from normal play. No Pico browser. Both quiet pairs improved entry pacing. A first-entry spike remains. At 5:26 PM ET bb75 approved a separate Latest install via 81cf, not closure. Requested that install and asked 5ba9 for Quest 2 timing tonight at ≥50% battery well before the 5:00 AM ET Daily. Latest Game carries the improvement. The first-entry control below still implicates Fever. The bounded HUD text trial did not show a consistent win. Do not promote. Fresh QA concurred; reported NO-GO for the cache to bb75. Quest 2 failed 90 fps. Neither profile reproduced the paired stall. Shared the separate next-song blockage with 9d8e. The unprofiled repeat also missed the paired stall. Per bb75, park #2460 at P3 pending a fresh reproduction. No further runs. No browser slot held. Demo held separately per 81cf. No direct headset use. QA 983ad2e4 and research a6c7de46 completed the trace and input checks below. Original Quest acceptance remains separate under web-ui/.plans/2026-12-17-fever-gameplay.md.

1. Filed and claimed ra5vg. Prepare the current Assembly build and existing input and trace tools in isolation from shared edits.
2. Profile entry, steady play and re-entry. Correlate CPU stacks, WebGL programs, texture uploads and allocations with frame times before choosing a fix.
3. Test the smallest measured fix. Preserve the exact look and timing; no delays or frame splitting. Document any changed lifecycle in the owning README.
4. Compare matched before/after frames and visuals, including Quest 90 fps (11.11 ms budget). Record evidence separately for mobile emulation and Quest. Obtain fresh artifact review and request GO before integration. Commit and push scoped changes only; coordinate tracker updates and closure after verification.

## Final unprofiled repeat — Dec 27, 9:26–9:29 PM ET

5ba9 repeated the Guest diagnostic on 1cf60c7 without profiling. Two songs queued; stopped after the second ×8 in song one. Battery 55% at start, 53% minimum, 54% restored asleep. All nine checksums passed in `20261227-2126-rep2`. Within ±1 s the first and second entries had medians of 13.04 and 11.805 ms and peaks of 46.12 and 18.96 ms. No paired first-entry stall in three newer runs. This is not a 90 fps pass or evidence that the phone hitch is gone.

Raw intervals show a 91 ms gap ending at +1163 ms around a 68 ms browser task. Track mid-play next-song work separately under Assembly 3vjb2 #2489, linked to ra5vg and tn7go. On Dec 28 at 1:04 AM ET, 9d8e confirmed Offline Home installed and accepted assignment. Sent both captures. The measurements predate the worker bundling in 13c5b8fc. At the second entry a 100 ms gap ended at +1469 ms. A 379 ms gap crossed the +2 s boundary (+1658 to +2037 ms); its cause is unknown. Neither was at entry. No more tests scheduled.

## Two-song Quest profile — Dec 27, 9:18–9:21 PM ET

Guest Wild Ride, normal scripted input, stopped at second ×8. Assembly 1cf60c7 `integration-D4mrs3gJ.js`. Battery 56% → 54%, restored asleep. Evidence `20261227-2118-prof2` beside the initial capture. Trace offset +181154042571 µs; 350,632 events without reported loss. First ×8 at page 27302.3 ms: ±1 s median 15.23 ms, peak 50.21 ms before entry and 35.69 ms after. Second median 12.19 ms, peak 18.65 ms. Neither sustained 90 fps. No 303/199 ms pair.

Next-song work blocked frames separately. A 35.9 ms parse of 7,585,241 characters preceded the −909 ms gap endpoint. A 114 ms gap from +1134 to +1248 ms contained an 83 ms main-thread task with song preparation and digest calls. Audio decoding took 2.7 s asynchronously, not a 2.7 s main-thread stall. The older run had similar preparation timings. They do not establish the cause of the earlier paired stall. Sent evidence to 9d8e. No product changes from this profile.

## One-song Quest profile — Dec 27, 8:30–8:35 PM ET

5ba9 used Guest Wild Ride with one song on 2c5a7b5 `integration-BGbd87x8.js`. Battery fell from 51% to 47%, below the requested floor. Headset restored. Verified `20261227-2030-prof` beside the previous capture: 356,461 events, no reported loss. Add 178269366980 µs to page time in µs. First ×8 at 26686.6 ms: peak 38.46 ms within ±1 s; median 11.88 before and 15.66 ms after. Longest main-thread task 35.05 ms. No shader events found. Still not 90 fps, but neither large stall recurred.

The earlier two-song stalls fell between a large parse and audio decoding. This profile omitted the next song, so it cannot rule out that work. Do not warm shaders on this evidence. At 8:42 PM ET bb75 approved one short two-song profile through 5ba9, stopping at the second ×8. Same diagnostic rules. Start at ≥55% reported battery, maintain ≥50% through restoration and finish before 5:00 AM ET Dec 28. Request sent.

## Quest 2 diagnostic — Dec 27, 7:42–7:50 PM ET

5ba9 ran fresh Guest Wild Ride with scripted controllers and normal judging. Not human acceptance. Game `integration-fdVKoLnE.js`, Assembly f01c8ee, UI 652224147, renderer aaac425, gameplay 2b50f1c. Evidence: `/media/derrick/gambit-sdxc/aerobeat-kft3r/notes/ra5vg/quest/20261227-1942/{fever,frames}.json`. Tracker `fever-quest-entry` failed.

Under The Sea first ×8 at song 7.937 s: gaps +21.65→324.69 and +324.69→523.34 ms. The first 150 ms summary misses both. Within ±1 s, 21 of 109 intervals exceeded 16.7 ms. Repeat peaks 29/22/19 ms. Hocus Pocus first peak 45 ms, later outlier 144 ms. Overall XR median 13 ms exceeds 11.11 ms even apart from the paired stalls.

Browser long tasks start at 27080.9 and 27383.9 ms and last 300 and 196 ms. Measured XR callback work of 18.3 and 15.6 ms cannot account for them. No corresponding slow wrapped GL call. A 7.6M-character JSON parse took 38.9 ms about a second earlier. Check browser work outside the game callback, including next-song preparation, before blaming cold Fever rendering. Neither is proven. Compare synchronized stacks with both long tasks, not just the ×8 callback. Rerun only through 5ba9, same diagnostic rules, ≥50% battery and finished before 5:00 AM ET Dec 28. No new implementation approved.

## Local text cache trial — Dec 27, 6:21 PM ET

bb75 approved a bounded local experiment at 6:11 PM ET. Isolated UI 1eaa6a1, Game candidate3 `integration-mefYJQ7W.js`, cached up to 128 measurements per playing screen. Syntax checks and 3/3 playing-center-video tests passed. No release pin change. QA 711101ee-bd31-44a6-b2d6-9466a8f3efef verified running: independently review trial build, control timing, visual gaps and complexity.

Alternating `onB7`, `onC7`, `onC8`, `onB8` (B = existing reuse, C = trial). All started under the load guard, but last 20 s median loads reached 5.22, 4.55, 7.77 and 6.63. First 150 ms frame peaks improved 66.6→33.4 and 49.9→33.4 ms. However, 5.7–6.55 s peaks changed 116.7→100 and 100.1→116.7 ms. Frames over 25 ms: 12/27→14/33 and 11/33→12/25. Even the preceding 0.9 s had 10–17 slow frames in each run. These data do not justify shipping extra cache logic. Visual parity untested for this trial. Slot 2 returned to 4e22. At 6:22 PM ET QA independently confirmed the counts and rejected promotion: just 3–6 early samples per run and pair 8’s callback peak worsened 34.7→39.6 ms. Keep direct measurements rather than adding a callback, key construction and cache clearing. Trial commit stays local only.

## Reversed control — Dec 27, 6:11 PM ET

Old CPU start brackets spanned 805–1282 ms. New `on6` and `off6` traces align the animation callback with a browser performance mark at song second 5.7. Reversing run order reproduced 6/43 frames over 25 ms on and 0/52 off (load 1.18/1.41). Same local build and first right straight control. Slot 2 returned to 4e22.

Problem: the first ramp still drops frames. The hit callback itself takes about 24/27 ms both ways. Subsequent calls run longer on. From song seconds 5.85 to 6.45, sampled cumulative HUD redraw time is about 63 vs 8 ms, including uploads of 23 vs 4 ms. The sampled on window is slightly longer (642 vs 589 ms). The gameplay update calls the playing screen, which repaints score, heartbeat and hit words as intensity changes. Reusing surfaces removed allocations, not painting or uploads. No evidence for shader warmup. Text measurement alone is only about 9 ms across the on window. A scoped trial must show a measured gain without changing the draw, timing, font or color. This does not isolate a first-only cost or exclude GPU waits. Use uninstrumented controls to judge any trial, not these diagnostic timings.

## First-entry control and installation — Dec 27, 6:04 PM ET

One valid local pair under `/media/derrick/gambit-sdxc/aerobeat-92/ra5vg/` (`off5`, `on5`, `control_summary.py`). The same eighth hook scored at 5.936/5.973 s. Resting the first right straight kept Fever off. Note nine missed both times. In song seconds 5.70–6.55, frames over 25 ms were 0/51 off and 6/43 on, peaking at 16.8 and 66.7 ms. In the first 150 ms after the hit, peaks were 16.7 and 33.3 ms. The preceding 0.9 s had no slow frames either way. Last 20 s median load 4.27/3.91. Fever is implicated, but one pair cannot identify the cause. Rejected off1 (wrong event) and off3 (next stroke scored the resting hook). Existing CPU profiles have no dominant named entry-only leaf.

81cf installed the improvement separately on Game e36b1f25a then retained UI 652224147 on 77a2f6e4f. Fresh Guest mobile check (`installed/`) confirmed CjnKCq4x with surface reuse, Webcam setup to Home. Demo 79957cc5 opened setup only and remains held. Neither counts as installed ×8. 5ba9 owns the approved Guest Quest diagnostic via controller poses, normal judging, ≥50% battery and finish before 5:00 AM ET. Not human acceptance.

## Baseline — Dec 27, 2:34 PM ET

The isolated Vite integration build of Assembly 4e82c27bc with all 20 published supplier revisions produced the same integration-DSpinjqI.js bytes as Latest Game (SHA-256 57b75536fd2277084777f4d023a994825f573ee0d2754f6a2ffb69970e0e2c01). Scratch: `/media/derrick/gambit-sdxc/aerobeat-92/ra5vg/`. No browser run yet. Assembly app.js:839–852 passes intensity and beat phase to the theme, renderer and HUD. Renderer setFever only updates two existing values; downstream shaders, canvas painting, uploads and theme work remain unmeasured.

Both workers finished. 5ba9 and QA found no timed ×8 marker in 19 Quest 2 frame captures. The one setFever CPU sample in 20261226-211300/s4-profile-6 has no state. Song-change timing cannot establish Fever performance. Research identified the local webcam score bot at c2dd45f67. Use Boxing A without forced Fever to attempt repeated entries, verifying actual transitions. Synthetic landmarks bypass inference; do not treat this as handset or installed timing.

## Ready for local profiling — Dec 27, 3:25 PM ET

Score planner 15/15 and Assembly Fever tests 2/2 passed. Scratch `scripts/score-bot/run.mjs` and `chip/run-mixed.sh` passed syntax checks. The runner uses a 390×844 Android viewport at 2× pixel density, 4× CPU throttling, local synthetic routes and 640×360 webcam input. The playing route exposes the actual ×8 flag and intensity. Capture frame intervals separately from CPU/WebGL diagnostics and before/full/after screenshots. Require at least two observed entries. Check achieved grade separately from transitions.

Next: once cleared, stage the untouched baseline and runner in Chip scratch with the existing local fixture and dependencies. Verify navigation and actual ×8 entries before interpreting timings. No product edit or causal conclusion yet.

## Diagnosis — Dec 27, 4:10 PM ET

Problem: the ×8 transition should keep normal frame pacing without changing the 320 ms easing. Reproduce on the matched Game build via Webcam → Home → Boxing A preview → play to Results, 4× CPU throttle on Chip Intel Xe, synthetic pose. The first attempt missed Setup because the runner scaled CSS coordinates twice. Using PlayCanvas client coordinates reached Results twice. I started before the install queue had finished; released slot 2 at 4:10 PM ET and notified bb75.

Observed symptom: `before2/frames.json`, 11 entries. After song second 1, consecutive animation timestamps over 25 ms: 11/202 entering, 7/3052 off and 38/2885 at full intensity. Entry p99 was 33.4 ms vs 16.8 ms off. The first active callback arrived 22.4–29.4 ms after its predecessor, but timestamp spacing at the exact switch was normal. The slowdown is concentrated in the ramp, not a universal dropped first frame.

Root cause under test: `playing.js` update redraws feedback, score and progress as intensity changes. In `menu-kit/kit.js` redraw replaces and destroys non-live textures. Separate `profile1/frames.json` shows 572 texture creations and uploads in 191 ramp frames vs 483 in 3073 off frames. No shader compilation or program linking during entry. Canvas text and heartbeat painting are a second candidate; theme and normal hit costs remain possible. No product fix attempted. The profiler start bracket spans 805 ms, so align CPU samples from the end before attributing individual frames.

Corrective action to test: inspect existing live texture reuse and its visual settings before changing the affected plates. Verification: compare creation counts and uninstrumented frame intervals on the same fixture, then check matching screenshots and score behavior. No new shader warmup justified. Remaining uncertainty: causal share of texture replacement vs painting, actual handset inference load and Quest 90 fps.

## Candidate — Dec 27, 4:20 PM ET

UI `62230f56b` on `review/ra5vg-fever-entry` reuses the canvas and same-size texture for gameplay plates in `src/menu-kit/kit.js`. Texture filtering, initial paint budget, drawing and Fever timing are unchanged. README updated. Syntax and all three playing video tests passed. The isolated Assembly test pin produced `candidate2/assets/integration-QUVRsUVa.js` with the new UI stamp and reuse condition. Exclude candidate1: it still carried the old UI pin. No shared release pin changed.

Requested the slot handoff from 4e22. Once cleared, transfer candidate2 and run `chip/run-mixed.sh` for clean timing, separate diagnostics, and separate baseline/candidate visuals. Compare the actual HUD before, during and after Fever. Reuse alone is not evidence of faster frames. No Quest timing or rollout yet.

## First comparison — Dec 27, 4:36 PM ET

Problem: `after1` reached Results with 11 entries but missed the target. Ramp intervals over 25 ms rose from 11/202 to 60/157, p99 from 33.4 to 49.9 ms. Off intervals also worsened from 7/3052 to 403/2608. `profile2` had zero ramp texture creations and 493 subimage uploads across 166 ramp frames. Slow frames across all states fell from 45% to under 1% between adjacent 20 s windows. Load interference is plausible but not measured. A real regression is not ruled out. No GO. After 81cf then 4e22, wait for bb75 to announce 15 quiet minutes. Alternate baseline and candidate with load logging throughout.

Visual failure: `visualBefore` reported “Transition during visual capture; do not compare this run”. The baseline Boxing A path in `run.mjs` waited for the first full-intensity frame, then captured while the fixture kept playing. The span crossed a real Miss: 6.44 s full to 6.95 s off. Both timing runs exit at 6.62 s. Before and after anchors were stable; this is not evidence of a broken render. Reject the entire comparison. Target the longer third streak (20.19–26.67 s), not the first. Require stable intensity throughout all three captures and check song position. Duration variability remains possible. Keep visual runs separate from timing.

## Quiet comparison — Dec 27, 5:24 PM ET

After 4e22 handed off, the load guard waited about a minute. `chip/quiet.sh` then ran `quietB1`, `quietC1`, `quietB2`, `quietC2` in order, 11 entries each. Last 65 two-second load samples per run had medians 2.45, 1.84, 1.73 and 1.15. The candidate had lower host load in each pair. All finished with A. Pair two matched 186 hits and 11 misses; C1 had one more hit than B1.

Ramp animation intervals over 25 ms: 16/194 → 3/216 and 15/197 → 2/217. Both p95 values fell from 33.3 to 16.8 ms. Entries with a slow frame fell from 20/22 to 4/22. First ramps improved from three slow frames each to one and two. First peak 50.0 → 50.0 and 50.0 → 33.4 ms; all four runs still spiked near song second 6.06. Repeat entries with a slow frame fell from 18/20 to 2/20. No claim of eliminating all stalls or matching device performance.

`quietBvis` and `quietCvis` captured stable states at 18, 22 and 28 seconds. Score ×4 → rainbow ×8 with rainbow Great, track and heartbeat → normal ×1. Full-frame mean absolute RGB differences 0.22%, 1.23%, 0.78%. Pixels differing by >12/255 in any channel: 0.66%, 7.11%, 5.57%. The latter two exceed 5% by that metric; moving wall, note, lane and water positions differ. Not pixel-identical goldens. QA 67c42158-9a22-4d18-bb45-ec62fda20cf1 verified running: independently inspect UI diff, real captures, loads and first/repeated entries.

Fresh QA 67c42158 completed: no new visual defect or avoidable complexity. Active to full intensity sampled 317–333 ms. First callback spacing barely changed (27.3 → 26.9 and 28.5 → 28.4 ms). Investigate the first 150 ms before calling the hitch resolved. Requested bb75 decision on integrating the measured improvement separately, a short matched control with no ×8 at second 6 and a Quest timing assignment. No install or further browser run authorized yet.

References: Assembly verification standard and release process; existing Fever plan. Acceptance keys: fever-mobile-entry, fever-quest-entry under the owner session. No rollout or original Quest signoff implied.
