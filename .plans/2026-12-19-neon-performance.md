# Quest gameplay and menu performance

Owner: Astra (formerly Neon) session-0b3dada8-2539-43c3-bd36-32de19a405b6. Coordinator bb75 assigns Spark C (CPU only) and coordinates actual Quest checks. Lead 467 integrates proven topic branches; no promotion here. Goal cap: Maximum safe integer.

Current decision, Dec 20 10:09 AM ET: 9a cj4my (preshell, winter-menu). Astra measures Latest Game on CPU-only Spark C. Derrick sees ~13 s to smooth 2D on Quest 3 even on refresh, then Winter Home stutters in VR. First compare warm refresh to cold and warm review clicks. Separate repeat scene setup, sky decode/upload, shaders, long tasks and transfers. Check actual theme and rendered frames. Compare the smallest measured intervention, then document limits and results here. Worker 241e901b-f295-44ec-acb0-66f9945b9d18 traces source only (pigah). Compare Winter XR frame percentiles, redraws and uploads with fc2b1 and 1vr2o where comparable. No hardware, plays, profile changes or deployment.

Dec 20 10:18 AM ET — cj4my. Primary outcome is Winter XR entry to steady 90 on Quest 3. Derrick saw 0 → 2–15 → 90 after a long wait; no elapsed time yet. GPU high 70s to low 80s. 2D stabilized at 72, GPU 33; CPU quote “705+” is ambiguous. 5ba9 owns the single combined shader implementation. Astra profiles 2D CPU, Winter draw cost and entry before/after. No device inference from SwiftShader. Worker pigah closed. Fixture owner confirms post-load relay cannot reproduce saved paid startup; no credentials or preferences used.

Warm results first (4× CPU, 1024×640, IWER, 18 s samples). Latest Guest Aqua reload: only 3.9 KB transferred, 1.87 s long tasks, final >150 ms gap ended 7.66 s after navigation. Cold/warm review clicks 9.27/8.24 s. Measure drawn frames, not bare callbacks. The first smooth two seconds missed later stalls. Holiday variants substitute only the Home default in the served bundle locally; CDP transfer adds seconds, so compare after bundle response. New Year/Winter reload: 7.99/7.48 s to final >150 ms gap, cold 9.53/10.40, warm clicks 8.14/7.94. Long tasks 2.76/2.75 s. Program queries blocked 1.65/1.62 s across the sample (may include earlier queued graphics work); compressed uploads 26/31 ms. These are overlapping, not additive. Removing stock playlist rasterization locally did not help New Year reload (7.98 s); reject. Evidence in .neon-sujsv/{shell,local-new-years,local-winter-holidays,skip-new-years}-{cold,reload,warm}.json and PNGs. No installed holiday claim.

Winter local XR Home: 212 prerenders in 12 s, p50/95/99 54.7/66.6/126.7 ms vs 427 XR callbacks 37.5/45/54.8 ms. Five long tasks, two texture uploads, no continuing canvas drawImage/fillText/clearRect loop. Unlike fc2b1 video churn. Do not compare with gameplay or equate callbacks with renders. See local-winter-holidays-home.json.

Winter entry diagnosis, 10:22 AM ET: entry-winter-holidays-home.json shows first XR prerender at +1.52 s, measured Home +4.99 s including calibration, last >150 ms render gap +6.38 s from session start. Only five links and 34 ms program queries during entry. Separate trace-winter-holidays-trace.json: 5484/8027 samples in emulator onDeviceFrame → getParameter, not program queries. A separate steady 2D sample was 4926/5503 idle on the page main thread (entry-winter-holidays-cpu.json). Neither proves headset CPU cause. Next compare Winter GPU workload, then matched runs on 5ba9 candidate when ready. Preserve physical timed-entry gap.

Playback decision, Dec 20 8:21 AM ET: Latest Game serves c3c18990 with UI e3f410e3. Verified the tree matches 73d591f1 plus the fixture repair, manual Next retention and wiring check. Do not reapply them. 467 reports 357 passed after automatic retry. The first VR run failed a thumbstick hold after Resume (20261220-081132-game/game-vr.log:279), not a manual Next assertion. Neither run proves countdown-only transitions. Shader prewarm stays with 5ba9. Next: when Derrick clears playback via bb75, check ready manual Next and natural completion for countdown only, then gameplay, effects, webcam and physical Quest timing. No extra workout, paid picks or 860 replay.

Current desktop (ccjt9): Spark C Guest opened and exited Avatar Preview twice. Home p95 was 16.8 → 16.7 ms (356/361 intervals). Nine models revalidated at 300 bytes each. Both preview contexts released, copies stayed at 145 and no uploads followed exit. Build metadata matched before and after. See evidence-c3c18990/desktop.log 1–3, 75, 259–289 and desktop-avatar.png. No playback.

### Earlier build: 73d591f1

Latest desktop (ccjt9): Guest Mouse → Home → Avatar Preview → Home twice on Spark C. Home p95 16.8 → 16.7 ms over 361 intervals each, no uploads after exit. Both contexts released; nine model revalidations at 300 bytes each. See 73d591f1-desktop.log 1–3, 75, 195–201, 259–289 and evidence-73d591f1/desktop-avatar.png. The copy step requested a nonexistent after-exit screenshot; the actual Preview screenshot and both performance samples were retained. No gameplay.

Latest emulated XR (ccjt9), Dec 20 8:02 AM ET: Guest Home on Spark C with 4× CPU throttling had 195 intervals, p95 52.6 ms. After two Avatar exits, profiling stopped receiving callbacks after 5.4 s despite a visible session (73d591f1-xr-menu.log 103, 236). No valid post-exit p95. A separate run without profiling kept rendering each second before and after: 569 then 619 XR callbacks, 288 then 307 PlayCanvas prerenders in about 16 s each. Both Avatar contexts released and copies stayed at 123 after exit (73d591f1-xr-heartbeat2.log 103, 223–243). This does not isolate the stall or prove headset speed. The page screenshot omitted the XR layer; evidence-73d591f1/xr-after-hero.png shows the Home title panel only. Keep gameplay pending until the approved window.

Latest webcam (ccjt9), Dec 20 8:06 AM ET: on 73d591f1 + e3f410e3 the Guest T-pose fixture reached measured, fresh tracking in Setup and kept it on Home. The capture shows both hand cursors during the Home fade-in. See 73d591f1-calibration.log 21–24 and evidence-73d591f1/camera-home.png. Stopped before gameplay. Remaining tests depend on the combined build from 467 and Derrick’s playback and headset window via bb75.

### Navigation diagnosis and suite recovery

Problem: pause → Next after 23 seconds still shows “Opening your song” for 2.75 s (aecad7cf-fallback.log 336–378). Expected: reuse the prepared song. Root cause: navigateWorkoutSong calls stopHostedForNavigation, which clears the slot before playSong can check readiness or take it. Download reuse ruled out repeated transfers but did not prevent re-import. The countdown-only change cannot recover discarded work. A slow import or changed configuration could also prevent readiness; verify one preparation and one consumption through real navigation functions, then check the actual served transition when authorized. Keep only matching live background work; restart and exit still clear. Native start latency remains unknown.

jy9cp: 5118af4d restored the actual download helpers and readiness boundaries in the host fixture. Late selection now passes. 24f28c7b checks the current map/key guard and the fallback take call. The shared gameplay snapshot predates turn pooling. With the assembly’s 27460161 gameplay pin, the unchanged sparse Mixed/360 test sees six notes per pool, not three. Both checks passed (jy9cp-pinned.log tests 46 and 60). No Auto logic changed.

Runner diagnosis: the pinned run stopped after 112 passes without totals. Running the same file with a 512 MiB Node heap timed out during Preview decode (#97, 3000 ms), then reported “Reached heap limit” (jy9cp-complete.log 579–612). That case passed in the earlier run. Suspect cumulative memory pressure, not the original unresolved host promise; the first interruption’s cause is unknown. The negative name filter also ran Preview again and exhausted the heap. Using an explicit skip pattern for the three already tested groups fixed the overlap. With gameplay 27460161 and UI 8f8e163, all 134 passed in four disjoint Node processes (19 + 10 + 14 + 91), zero failures or cancellations. See jy9cp-part1.log through part3 and jy9cp-rest.log. No timeout changes. This is source-only; neither a single-process pass nor a combined-build check.

### Countdown integration and Guest calibration (5r9nl, ccjt9)

Isolated merge onto 85efea75 with the served UI 8f8e163 built integration-Cz4OPBKm.js. Seven focused matching, recovery and cancellation tests passed. This is not playback proof. Latest Game 85efea75 + 8f8e163, entry integration-C3GO3B9t.js, reached Home with fresh measured webcam tracking using c19’s T-pose recording on Spark C (85efea75-tpose.log 17–23). Stopped before selecting a workout. The prior shifted swing recording was insufficient; no product workaround needed.

### Desktop Guest (ccjt9)

Latest verified before and after, entry integration-C3GO3B9t.js. Guest Mouse → Home → More → Settings → Avatar → Preview → Home twice. Home p95 16.8 ms before and after, 361 intervals each, no canvas uploads. Both preview contexts released; nine models transferred only 300 bytes each on reopen. See 85efea75-avatar.log 73, 192–212, 256–276 and desktop-avatar.png. Earlier scratch copy counter compared a canvas to a set of contexts; tracking the source canvas fixed the measurement. No product change.

Earlier b9178733 camera run: official shifted swing recording reached native feed ready, but Continue left calibration pending for 120 seconds. See latest-camera-state.log 16–26 and camera-setup.png. No webcam gameplay result. Asked bb75 for a known working recording.

### Renderer video compatibility (1vr2o)

UI 8f8e163 pushed. Only the progress redraw condition and regression differ from d101000. All three focused tests and menu-kit passed. Both local builds succeeded. The served run labeled 367e9a59-cost.log actually loaded b9178733 (visible build label and Latest metadata), UI d101000. Guest Aqua 860, ten seconds: 132 song uploads, 131 replacements, p95 107.5 ms under profiling. Use the local pair for attribution.

Same local 367e9a59, UI d101000 → 8f8e163, Spark C IWER Guest Aqua 860 at 4× CPU slowdown. In ten seconds 960×1504 song uploads fell 134 → 25 and canvas replacements 133 → 25. Profiled intervals 133 → 204, p95 97.9 → 81.9 ms. Separate ten-second p95 90.2 → 87.4 ms. The same renderer video element decoded 251 → 250 frames. The song cover remained and no elevated video appeared. See jmtpr-{control,merged}-cost.log lines 278–298; entries integration-CaqLxwjF.js and integration-Cuq3bLaM.js. In jmtpr-merged-playing.png the center was black at 0:26, as on served b9178733. Later merged captures renderer-1.png and renderer-3.png show different readable lyrics at 0:30 and 0:40. The 640×480 video advanced from 772 to 1,029 decoded frames (jmtpr-visual.log lines 299–301). The dark interval is consistent with the lyric transition; no sustained rendering gap observed. Reported the comparison to 467 and bb75. No real Quest claim.

### Song panel result (1vr2o), 3:03 AM ET

UI aaf01e9 pushed. Same local 0a0e7c31 Game, Spark C Guest Aqua 860. Song plate uploads fell from 126 to 23 in ten seconds, with 201 instead of 125 measured intervals. Separate player sample p95 100.2 → 83.9 ms, video advanced 247 frames. Not headset performance. cost-playing.png shows cover, progress and 0:27 / 4:31; center video dark at that instant. See aaf01e9-cost.log and integration-Ck7h-6fd.js. Isolated progress test failed before (11 unnecessary draws); 5/5 and menu-kit passed after. Latest desktop Mouse Home 16.7 ms p95 and no canvas changes. More → Settings → Avatar timed out on the XR-specific copy condition; inspect actual desktop preview dimensions. Webcam fixture found, gameplay check outstanding.

### Song panel diagnosis (1vr2o)

- Problem: Guest Dec 16 Aqua 860, ten seconds of XR gameplay on 0a0e7c31 + 170a302a. Expected stable artwork and readable progress without replacing a full canvas per frame. Observed 125 hud-song replacements in 125 intervals, 126 uploads at 960×1504. Home and Preview had none. See 0a0e7c31-cost.log lines 99, 146, 339.
- Cause: gameplay-v2 passes continuous progress to playing.js update:280. Even subpixel movement triggers song.plate.redraw → kit.js:631–643 creates canvas and texture for a non-live plate. The earlier center video fix only covered the separate player (62 uploads). Fever or changing artwork could independently require redraws; confirm with isolated progress updates and the built route. This does not attribute all frame time to the plate.
- Check: test tiny versus visible movement, time, artwork and video. Compare replacement and upload counts, progress and readable cover on the same build. First limit progress invalidation to visible movement, preserving mipmaps, fever and frame updates. No headset speed claim.

Dec 20 2:45 AM ET: Latest bea6849e + UI 170a302a now includes the cache merge. Guest restart reused all four charts and movies (304), no warm ZIP, and reached Playing in 3,614 versus 13,577 ms excluding Preview. Spark C emulation, not hardware. Next reached 1d742/5062/2005 in 3,922/3,868/4,080 ms including targeting, without repeat downloads. Between still appeared. The browser time cap ended the final dwell before Exit. Reported to 467 and bb75. See bea6849e-{cold,warm}.log and bea6849e-before-1d742.png. Next combine 5ba9’s matching Next preservation and shader warmup with 0a0e7c31 before testing ready and early transitions. No more paid picks.

- 0a0e7c31 pushed, not on Latest. Show the incoming XR HUD directly for settled matching lookahead. Native code owns every digit. Show progress after one second if stalled, immediately for pose or error. Focused tests 7/7 with pinned UI. Full next-song suite cancelled at the late playable selection test; same unresolved promise on unchanged aecad7cf. The shared dependency snapshot lacks workoutGrade, so use UI 170a302a menu exports.

- Combined source checks passed 21/21 for authorization and digest, cancellation, staging, retry and media. See aecad7cf-cancel.log. QA child 95909c18-b81f-45a6-a746-f8356836e2b4 verified running then finished: independent restart and Next review supports cache intake only. Enemy cover visible, no stale center video. Play Again reopened 860 in Aqua. Interception disables native caching: verify repeated chart/cover bodies without fault injection before drawing conclusions.

### Countdown diagnosis (5r9nl)

- Problem and reproduction: Guest Dec 16 Aqua XR, pause after 23 seconds then Next. Expected only native countdown. Observed “Opening your song” for 2,746 ms before countdown (aecad7cf-fallback.log 358–378, merged-1d742-between.png and merged-1d742-xr.png).
- Execution and cause: app.js navigateWorkoutSong → stopHostedForNavigation:623 clears the prepared slot. playSong:2498 draws preparation before nextSong.take. Downloads removed network delays, not reimport or this unconditional card. Timings are sampled phase labels (2,274 ms import, 472 ms XR presentation), not CPU attribution. Unfinished lookahead or stale key could also cause import; no repeat transfers on Next. Natural advance not measured.
- Verification and fix: compare songprep marks and XR frames on ready Next versus early advance. 5ba9 owns preserving matching lookahead. Astra owns avoiding the preparation card for ready swaps only. Keep native timing and visible cancellation, retry, tracking and error paths. Recheck after combining prewarm.
- Spark C Guest XR Dec 16: Workout to Playing 10,816 → 3,567 ms excluding Preview. Four charts and four movies 200 → 304, no warm ZIPs. Next reached 1d742/5062/2005 in 3,394/4,011/3,890 ms including aiming without repeat downloads. Exit reached Results. See .neon-sujsv/aecad7cf-{cold,warm}.log. Not full playback. 5ba9 separately owns shader stalls 11–17 seconds into song one. wsqcx reclaimed and closed; mrb2t closed.

- Local f78d85bb fallback run: missing second movie did not stop playback. Score, title and time readable, center video cleared. Cover rendering still needs verification. Pause Next showed “Opening your song” on the progress panel, not countdown-only proof. Check prepared versus early transitions, exit/reopen and theme reuse. See .neon-sujsv/fallback-hud.log and fallback-1d742-*.png.

- Native Guest Dec 16 restart: 860, 1d742, 5062 and 2005 all returned 304 (264–265 bytes each), all four movies 304, no ZIPs. Workout to Playing 14,077 → 3,834 ms excluding Preview. Home 56fc loaded under initial routing, not part of this comparison. The missing candidate package-import worker returned 403 on Latest. Supplying only that worker after Home fixed the prior retry screen without intercepting workout data. See .neon-sujsv/native-worker-{cold,warm}.log.
- f78d85bb-advance.log: Guest XR Pause → Next across all three transitions, 3,804/3,811/3,702 ms to Playing including controller targeting, no repeat chart, audio archive, movie or KTX2 requests. Exit reached Results. Not full playback or countdown-only visual proof. No more paid picks. bb75 confirmed native public revalidation and selected authorization plus digest. Drop the proposed endpoint unless full-playlist native restart shows repeat package bodies.

- Local build f78d85bb + 170a302a Guest XR: four movie bodies cold, four 304s after restart. Same four staged sizes including the 91,129,891-byte movie. Decoder advanced 250 and 244 frames. Workout to Playing route 12,564 → 4,101 ms excluding Preview. Intercepted build, not native public package evidence. See .neon-sujsv/f78d85bb-{cold,warm}.log. Four staging and validator tests passed.

- 5r9nl native Guest Preview, Dec 16 song 860, no interception: the same browser profile restarted. HTTP 200 / 359,795 bytes cold → 304 / 266 bytes warm. No repeat package body. See .neon-sujsv/native-settled-{cold,warm}.log. The earlier failed warm run stopped before Preview because all setup controls were temporarily disabled. Waiting for an enabled chooser fixed the measurement. This does not prove all four packages or selected recipes.

- fc2b1 closed. Guest bffdb2b9 staged all four chart/audio pairs before countdown. Restart cut archive transfers from five to zero and Workout to Playing from 8,021 to 2,871 ms, excluding Preview. Five package bodies per run under interception, which disables native HTTP caching. c4df9ad9 staged all four videos but interception transferred all four again. bb9e8099 pins compressed covers until route change. Cover and preparation tests passed 23/23. No installed cache or headset claim.

- Latest Game 8c683998 + 170a302a (integration-SVOds-e3) confirmed before and after Guest 860, Aqua Flow, emulated Quest. The panel advanced 246 frames over 10.009 seconds. 63 player uploads, 62 distinct sampled counters, zero player replacements. Frame interval p95 104.1 ms vs earlier 133.8 ms; not headset fps. Two visibly different, centered lyric panels 14.5 seconds apart. Sent 467 .neon-sujsv/latest-capture.log and latest-panel-{0,1}.png. Panel check only.
- Pushed 0d02a1b0 and bffdb2b9. Reuse Preview for the first song and stage compressed audio and chart text for the rest. Import only during normal lookahead. A new song gets its own timeout. Two staging tests and 13 preparation tests passed. The broader five-file run still has 68 failures (198 passing), matching the 0d02a1b0 failure list before the deadline change. Candidate Vite build passed. Check bffdb2b9-cold.log and bffdb2b9-warm.log next.

- Local-built 50619061 (integration-OSWwnou0), Guest XR Dec 16 Flow, fresh Brave then restart using the same temporary profile: both reached playing on 860. Two BeatSaver archives cold (56fc Home, 860 Preview), zero warm. Both logged two audio entries. Package GETs still occurred. Workout to playing route 336/372 ms after speculative preparation, not full load time. No full playlist or Latest cache claim. Logs: .neon-sujsv/cold.log and warm.log.
- Audio coder wsqcx pushed 50619061. Parent verified the focused audio tests and browser restart. 12ba2862 adds selected chart text reuse by digest and selector behind DONE and fresh metadata. 118 focused tests passed. Selected cache not yet tested on the real service. Two unrelated Preview identity tests also failed on bf5daa6c; notified 5ba9. Shared parser handoff sent.
- a0j3y closed: without interception, all nine models revalidated at 300 bytes each on Guest Latest 3324bee9. No repeat bodies. Review mrb2t found no blocking video change. Different lyric frames, 61 uploads, zero player replacements; full HUD and exit not shown. All four video tests passed, including the unchanged-frame case that failed before the fix.

### Dec 20, 1:01 AM ET — resume here

- Guest local panel images 14.5 seconds apart show distinct lyric frames. Review child aec2a7db-6885-475e-8efd-50b08f09f0b8 verified running (mrb2t): inspect panel images, capture-long.log, fallback and lifecycle. Latest 3324bee9 still uses a2310391. Recheck after 467 integrates.
- Closed w5cyu. Both Guest editor contexts were lost on exit. All nine models reported full transfers again on reopen. Confirm without Playwright interception separately (a0j3y). One published model header said no-cache.
- 5ba9 confirmed bf5daa6c. Pushed that checkpoint to perf/sujsv-hosted. Reuse speculativeFirstSong. Keep selected authorization and metadata matching, bearerless baseline, worker text and timing. Next test cache hits and invalidation at package acquisition. Coder c9494002-6587-4e73-b6f5-4de31673e518 verified running (wsqcx): persistent validated source audio and tests only.

### Dec 20 — measured results and next check

- Same 4× software XR setup below. Aqua candidate p95 119.3 ms, 13/120 intervals over 100 ms, 61 uploads. Winter 112.1 ms, 9/127, 62 uploads. No player replacements on either. Video progressed 9.916 and 9.997 seconds respectively. Playing still took 19.042 and 18.749 seconds. No startup or headset-speed claim.
- Served after Avatar exit: Aqua p95 127.6 ms, 43/101 long; Winter 121.2 ms, 41/104 long. Each created and lost one context. Copies/draws/uploads stayed fixed from exit through play at 138/621/29 and 142/639/29. No hidden work detected. Repeating only Guest reopen because the original job result was unavailable after restore.
- All six paid runs consumed. No more paid picks. Check Guest cold versus restart asset transfers, then verify song changes without a loading hold. Keep existing chart authorization and asset rules.

### Matched evidence — Dec 19, 11:30 PM ET

Spark C software XR, 4× CPU for ten seconds after countdown began. Not headset speed. Long intervals below are over 100 ms. Latest module integration-BZ-awyOL; local candidate integration-BCocQjBZ.

- Guest Aqua Flow 860: Latest p95 133.8 ms, 57/98 long, 99 player canvas and texture replacements each. Candidate p95 114.3 ms, 9/120 long, zero replacements. Page-wide draws 198 → 58 (58 different counters at draw), texture creates 297 → 121. Check cadence independently.
- Paid Dec 16 Mix 360 No Hop videos: Aqua Preview 1.511 s, Playing 18.512 s, p95 167.2 ms, 53/91 long, 92 replacements, 184 player uploads. Winter Preview 1.741 s, Playing 18.726 s, p95 120.1 ms, 51/102 long, 103 replacements, 206 uploads. Video advanced 10.03 s in both. Only 860 and 1d742 requested in each run; both confirmed hits. No other writes.
- Avatar worker confirmed creation only on editor entry and destruction on exit in source. Guest startup through gameplay showed no Avatar model in resource timing. bb75 authorized one additional served run per theme after entering and leaving the editor, same cache-hit restrictions. Compare context loss, texture activity and frame timing. Do not replay baseline picks.
- Guest after Avatar: p95 130.9 ms, 55/101 long. One renderer context created and lost. Exit and gameplay both showed 142 copies, 639 draw calls and 29 uploads. The editor deleted 27 of 29 textures explicitly before context loss. No further calls observed. This does not measure GPU memory directly.

### Video diagnosis — Dec 19, 10:11 PM ET

- Problem: repeated video work during gameplay. Reproduce on served Latest 2a7a7a9a / a2310391, Guest Dec 16 Aqua Flow 860 with video, no lanes, knees or modifiers. Spark C software Quest 3 emulation, 1024×640. Preview took 1,667 ms; Workout to Playing took 11,855 ms (still counting down, not first beat).
- Observed symptom: after five seconds, 4× CPU throttle for 10,049 ms yielded 104 XR intervals, p95 122.5 ms, 210 video draws across 100 distinct frame counters and 315 canvas creations plus 315 texture creates/deletes page-wide.
- Root cause of avoidable work: gameplay-v2.js supplies the same ready element to playing.js. Every HUD update redraws the player regardless of frame advancement. kit.js creates a canvas and replaces the non-live texture each time. Expect one upload per changed frame and stable resources.
- Evidence and remaining uncertainty: progress also updates the song card. Other HUD work, video decoding and scene rendering may contribute, in that order of direct evidence. These totals do not isolate the player or prove Quest speed. No prior product fix attempted.
- Verification test: compare the same run and check player resource identity, changing image, fallback, HUD and teardown. Corrective action: gate the VR plate on frame changes and reuse its canvas and live texture. Preserve layout and cover handling.
- Regression test coder 191bafbe-8788-439a-8c3c-262cddfd47a2 verified running for aerobeat-web-assembly-2fqe2: cover unchanged, advanced and cleared frames.

### Setup diagnosis

- Problem and reproduction: open Latest integration at 1024×640 with Quest 3 emulation. Waiting for setup-vr reports `page.waitForFunction: Timeout 12000ms exceeded` instead of reaching calibration.
- Evidence: XR available, card shown but disabled, scroll arrows present. The setup screen applies scroll clipping and capability checks. The test assumed a DOM button and then a public selection callback. Neither exists here. Waiting for focus did not enable the card.
- Verification and correction: check enabled targets, click the projected down arrow and check VR again. Use real pointer input as in the integration test. If still disabled, check capability state rather than overriding the control. Confirm an active XR session before timing.

- Result at 9:29 PM ET: two native down clicks enabled VR. The served module integration-DMm58crh.js entered XR twice. The Pro relay returned paid and the controller pose measured fresh with tracking. All four Dec 16 maps advertise video, not yet proven playing. The Pro account check then needed a read of the athlete's own profile.
- At 9:41 PM ET the fixture owner had resolved the missing handle. Latest advanced to music rights consent, not Home. Requested a cleared account through bb75. Do not accept terms or write the shared profile. Guest reached Home and the Dec 16 Preview (first track 860) using the controller. This does not verify paid play. Timing counters prepared but not yet exercised. Next reach paid Home, select the Dec 16 daily and verify settings before measuring.

### Current route — Dec 19, 11:16 PM ET

The session error is resolved. Verified paid Home with active XR and hero on Latest at 10:53 PM ET. Restored sujsv notes from Dolt vbuprle9 without replacing bb75’s summary. Claimed fc2b1 (video) and w5cyu (Avatar). Verified worker 7e3a5c0f-11de-4454-83f5-80cb4ae4f899 tracing Avatar visibility. Measure load timing, hidden rendering, copies and animation. Compare frame p95 and long intervals with Avatar enabled and held back without extra picks. Guest Flow isolates shared behavior, not paid Mix. Send reviewed slices separately via 467 and check Guest on Latest before closure.

## Delivery order

1. Complete — sujsv emulated Guest and paid Aqua/Winter baselines reported. The overarching Quest performance issue remains open.
2. Complete — matched video reuse and Avatar exit measurements. Software rendering cannot establish headset speed.
3. Complete — fc2b1 video review and earlier Latest delivery through 467. Model reuse verified under a0j3y.
4. In progress — aerobeat-web-assembly-ccjt9 (#1928), 5r9nl. At Workout start download all charts, audio, video, covers and theme once. Persist by version or hash. Test restart and countdown-only transitions with 5ba9.
5. In progress — 1vr2o. Profile remaining theme, Mix, 360 and menu costs. Verify steady 90 fps (11.1 ms budget) on Quest 2 as the floor and Quest 3, both themes. bb75 books Glitch. Derrick does the final headset check.
6. Document checks, review and gaps here and in Beads. Push owned files only. Live acceptance rows under the owner above: aqua, winter, video, avatar, cache, quest2, quest3, desktop, xr-menu.

## Dec 19 direction and checkpoint

The target is a full playlist ready before countdown, reusable after restart, with countdown-only transitions and a steady 90 frames per second on headset. Sent the six-asset assessment to bb75. Source review only (menu-integration 2a7a7a9a and UI 7420297), not a measurement of Latest:

- Chart and audio: a ready second song can wait for the third for up to 12 seconds. Library saves begin after play starts. Catalog playback does not reuse those saves. Keep encoded songs on device and prime only the next decoded song.
- Covers and video: menu art lives in memory. Video opens on Playing and falls back to art. The VR video panel replaces its canvas and texture on redraw. Preserve own-server covers and KTX2 fallback.
- Theme and Avatar: worlds load on startup or switch, not between songs. Check animation cost during play. The Avatar editor uses a separate rendering context. Check retention after exit before changing it.

Use only served Latest for the baseline. The local Spark D smoke build was not a baseline. Keep synthetic Pro login on Pico; this does not prove browser login. All four Dec 16 metadata reads returned matching Mixed 360 charts with lanes and package identity (knees off). Latest still requires native pick authorization. bb75 permits cache hits only for these four songs, once per track per matched Aqua/Winter run before and after the fix. Stop and report any non-hit. Only 860 and 1d742 submitted per paid baseline. No generation, retries, scores, uploads or Pro Auto. Today's daily has no video. Use the Dec 16 daily or a catalog video song. Verify theme and settings after Play.

After video: Astra owns whole-playlist persistence and catalog reuse by authorized version/hash on kft3r. Lead 5ba9 owns queue and next-song priming. Check cold start, restart, swaps and failure fallback before delivery through 467.
