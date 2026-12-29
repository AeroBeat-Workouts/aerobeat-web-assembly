# Compare newest-frame webcam tracking

In progress · aerobeat-web-assembly-dqwve.2 (#2515) · owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Base 80559dbac. Tracker: dqwve-dispatch, dqwve-camera, dqwve-phone-age.

Decision: compare current pacing with newest-frame dispatch on the real game at unchanged 480 px, CPU model and smoothing. Leave ordinary play unchanged during comparison. Coordinator GO for URL-only comparison. Installed checks passed. Combined page and physical comparison received. Next: isolate why tracking slows on Moto before considering any default change. Keep diagnostics opt-in.

### Dec 28, 11:39 PM ET — installed comparison

Latest tesTc7qV passed both portrait Guest checks on Chip with the held webcam. Default had no readout. Normal/reduced/normal drew 60/9.2/60 frames per second, delivered 14.7/14.7/14.8 poses per second at 100% detection, and averaged 24.7/22.8/23.4 ms inference. Normal rendering returned. Peak load 0.55. See .review/webcam27/probe-tesTc7qV-installed3.log and newest-tesTc7qV/phone-*-2*. Sent the comparison to bb75. Await Moto results before drawing conclusions or changing defaults.

### Dec 28, 11:22 PM ET — shared diagnostic panel

The integration check caught a private panel in the probe on 9697794a3. Both modes now use the same cv-edge panel factory. The guard and supplier pins are unchanged. Pushed f1b0afa27 on feat/render28-host. All 31 checks passed, including both shared UI checks. On local build C4cmwrPY, Chip Guest portrait passed both cases: default had no overlay; comparison showed 14.8 poses/s and 100% fresh poses in each window. Draws/s went 60 → 9.4 → 60, with mean inference 25.0 → 22.8 → 23.5 ms. See .review/webcam27/host31.log, probe-C4cmwrPY.log and newest-C4cmwrPY/phone-*. Fresh QA 5f36db33-90a2-48e0-a07b-22b1c9dd7048 gave GO on the shared host, default, readout and restoration (dqwve-render-probe). Peak load was 0.95 on C4cmwrPY; the earlier 0.65 was on N5e3Lk7H. Staged tesTc7qV passed 2/2 on Chip at 11:33 PM ET. Default had no panel. The comparison held 14.8 poses/s at 100%, mean inference 25.0/23.0/23.5 ms and draws/s 60/9.2/60. Peak load 0.63. Sent to 81cf for Latest. Next: rerun both installed cases as round 2 to preserve staged evidence (dqwve-render-installed), then share the Moto link.

### Dec 28, 10:44 PM ET — render comparison

Coder `2a4460cc-ee66-4609-afd0-1d87bed86e85` verified running, then delivered `c29f08011`. Count timed worker completions, cumulative inference and fresh normalized landmark presence before hold. The last is an approximation of benchmark pose presence. Parent verified the diff and push. Combined source tests passed 28/28. Local game N5e3Lk7H uses the same temporary UI pin as CTbK-6K7. Test `?cvDispatch=current&cvRender=compare` on webcam Home. After settling, measure ten seconds each with ordinary draws, draws limited to roughly ten per second, then ordinary draws again. Keep updates and input active. Check actual draw rates and restored settings. At 11:07 PM ET, Chip portrait Guest passed default and comparison (load 0.04–0.65). Normal/reduced/normal draws per second were 60.0/9.2/60.0. Worker means were 24.8/22.6/23.4 ms and 14.7/14.8/14.7 poses per second with 100% fresh landmarks. Normal rendering returned and the default had no diagnostic. This desktop result cannot explain Moto. See .review/webcam27/probe-N5e3Lk7H-2306.log and newest-N5e3Lk7H/phone-*.{png,json}. Extra interruption and timing regression passed (29/29). Fresh reviewer 811e502f-fae2-449b-859f-a6fd7db380f3 verified running to inspect the actual portrait results. At 11:08 PM ET the reviewer gave GO with no required changes. The 480 px label matches the locked dispatch size. Sent c29f08011, b639c77e3 and 31051de69 to 81cf. Next: check the installed link and send it to bb75 before the separate signed Boxing check.

### Dec 28, 10:39 PM ET — game versus benchmark

Problem: the same phone should be compared at the same input, pose visibility and detector timing boundary. The original comparison changed dispatch, not detector cost.

Observed symptom: bb75 relayed Derrick’s 480 px screenshots. Current Home/gameplay: 5.0/4.7 fps, age 340/334 ms, last inference 193/183 ms. Newest: 5.7/5.7 fps, age 307/301 ms, last inference 195/235 ms. CPU benchmark reported 63–65 ms at 10–11 fps. The throughput loss is real; a sustained threefold inference slowdown is not yet established.

Root cause: unresolved. Render contention could slow the worker even on Home. Other possibilities are different pose visibility (detector alone versus detector plus landmarks), heat or power management. Model, delegate and main-thread mismatch are less likely. Both CPU paths load Lite for one pose in VIDEO mode in a worker.

Evidence: benchmark worker times detectForVideo; benchmark.js averages completed samples over ten seconds after warmup. The game service graph selects the locked adapter. Its worker times timestamp and dimension preparation plus detectForVideo, excluding normalization. cv-edge.js displays the latest sample alongside rolling three-second age and rate. At 5.7 fps, a serial worker has about 175 ms per completion in steady state, not 235 ms. DP8xhePb passed all three installed portrait Guest runs on Chip, 480 px CPU worker, load 0–0.52. Current/newest median capture ages 95.2/96.3 ms, median inference 24.45/24.6 ms. Both links correct. Default header clear; opt-in overlaps version text. Evidence: .review/webcam27/newest-DP8xhePb/phone-*.{json,png} and installed-DP8xhePb.log.

Failed approaches: newest alone improved Moto age by 33 ms but did not restore benchmark throughput. Do not switch defaults on this evidence.

Corrective action: if lower render demand restores throughput, reduce redundant mobile webcam draws without slowing input. Recheck both dispatch modes afterward.

Verification test: on Moto, use the same visible pose at 480 px CPU, compare benchmark pose percentage and mean to settled webcam Home. Measure normal/reduced/normal scene drawing in matched ten-second windows, retaining one camera and worker. A reversible improvement only in the middle supports contention; progressive slowdown suggests heat. Check gameplay separately.

Related files/components: design/cv-benchmark at 861f435e4, src/service-graph.js, src/production-cv-service.js, vendor mediapipe-worker.js, src/cv-edge.js.

Remaining uncertainty: benchmark pose percentage, matched inference means and heat. At 10:39 PM ET bb75 confirmed all four ages are capture-based and approved opt-in normal/reduced/normal ten-second Home windows with mean poses/s, then a targeted fix if confirmed. Keep the default unchanged. Tracker: dqwve-render-probe.

Dec 28, 10:23 PM ET: Latest BIwm4UKi (94f8fb629, UI 50119bbc) passed 3/3 Guest webcam checks. On Chip portrait emulation, load 0.85–1.16, each 8-second window produced 117 poses. Default had no readout. Current/newest at 480 px had 96.4/90.4 ms median capture age across 480 frames each and 24.6/24.1 ms median inference. This single pair does not establish a gain. The opt-in readout covers part of the Guest header, not the menu button. Evidence: .review/webcam27/newest-BIwm4UKi/phone-*.{json,png} and installed-BIwm4UKi.log. Integration and both camera page owners have results. Sent the direct links to bb75.

Local checks: Four local early gameplay checks passed (dispatch-early-DL_hkt6o-2126.log): held pose triggered normal tpose pause at 1.97–2.05 seconds, so capture before pause. Fresh QA found the readout clear of Flow and Boxing HUDs, not sustained note readability proof. Keep current scheduling by default: the desktop comparison showed no benefit. The slower Moto still needs a direct comparison. Do not change slots or the load guard. Retain the 15 fps ceiling, visibility and stop handling. No queued image copies.

1. Trace and test frame dispatch in src/production-cv-service.js and test/production-cv-pacing.test.js.
2. Adapt src/cv-edge.js and src/service-graph.js for cvDispatch=current or newest. Show age from capture when available, otherwise label presentation age separately. Do not confuse either with inference time.
3. Measure matched desktop runs under load 4.5; check phone layout, Flow and Boxing. Get fresh artifact review and Coordinator GO before integration. Publisher owns comparison links. Collect physical phone results separately.
4. Document results, limitations and recommendation here and in the Bead. No model, smoothing, deployment or default policy changes.

Source check: 21/21 pacing tests pass. Existing service already samples live video and limits inference to one operation. The candidate avoids a timer turn when the worker finishes late with a fresh presentation waiting. Both comparison modes track the latest presentation while busy. Browser frame timestamps are the last reported presentation, not proof of sensor-to-display latency. Supplier preparation passed. Readout coder b691058b-ea91-4bcb-bdeb-e6d6e3e6177d delivered 16a524d9a. Combined pacing and readout tests passed 25/25. The local game built as DL_hkt6o. Both modified readout source files match the built inputs. Scratch runners in .review/webcam27: run-newest28.sh for 8-second Home windows in alternating order and run-dispatch-play.sh for silent synthetic Flow and Boxing screenshots. Neither is a physical phone result.

Dec 28, 9:15 PM ET: six local Home checks passed on DL_hkt6o (Chip load 0.16–0.74, held pose, CPU worker). Full 8-second desktop windows in current/newest/newest/current order: median capture ages 92.8/94.9/94.7/92.7 ms, median inference 26.8/27.7/27.4/27.8 ms and 14.61/14.75/14.62/14.62 poses/s. Phone viewport on the same desktop: 93.4 vs 94.0 ms age, both 24.5 ms inference and 14.62 poses/s. No missing timestamps. The readout uses a shorter rolling window. Offline Home is intentional; the diagnostic overlaps the upper left header in portrait. Fresh independent QA reviewed both the samples and screenshots and cleared the comparison for physical phone testing only. Evidence: .review/webcam27/newest-DL_hkt6o/{desktop,phone}-*.json and PNGs.

References: dqwve.1 phone benchmark 861f435e4; existing cvEdge comparison and production pacing tests. No design mockup.
