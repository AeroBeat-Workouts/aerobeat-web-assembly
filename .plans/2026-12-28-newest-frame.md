# Compare newest-frame webcam tracking

In progress · aerobeat-web-assembly-dqwve.2 (#2515) · owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Base 80559dbac. Tracker: dqwve-dispatch, dqwve-camera, dqwve-phone-age.

Decision: compare current pacing with newest-frame dispatch on the real game at unchanged 480 px, CPU model and smoothing. Leave ordinary play unchanged during comparison. Next: check silent Flow and Boxing when Chip browser slot 2 is free. Gameplay admission exited 75 before launching a browser. Keep current scheduling by default: the desktop comparison showed no benefit. The slower Moto still needs a direct comparison. Do not change slots or the load guard. Retain the 15 fps ceiling, visibility and stop handling. No queued image copies.

1. Trace and test frame dispatch in src/production-cv-service.js and test/production-cv-pacing.test.js.
2. Adapt src/cv-edge.js and src/service-graph.js for cvDispatch=current or newest. Show age from capture when available, otherwise label presentation age separately. Do not confuse either with inference time.
3. Measure matched desktop runs under load 4.5; check phone layout, Flow and Boxing. Get fresh artifact review and Coordinator GO before integration. Publisher owns comparison links. Collect physical phone results separately.
4. Document results, limitations and recommendation here and in the Bead. No model, smoothing, deployment or default policy changes.

Source check: 21/21 pacing tests pass. Existing service already samples live video and limits inference to one operation. The candidate avoids a timer turn when the worker finishes late with a fresh presentation waiting. Both comparison modes track the latest presentation while busy. Browser frame timestamps are the last reported presentation, not proof of sensor-to-display latency. Supplier preparation passed. Readout coder b691058b-ea91-4bcb-bdeb-e6d6e3e6177d delivered 16a524d9a. Combined pacing and readout tests passed 25/25. The local game built as DL_hkt6o. Both modified readout source files match the built inputs. Scratch runners in .review/webcam27: run-newest28.sh for 8-second Home windows in alternating order and run-dispatch-play.sh for silent synthetic Flow and Boxing screenshots. Neither is a physical phone result.

Dec 28, 9:15 PM ET: six local Home checks passed on DL_hkt6o (Chip load 0.16–0.74, held pose, CPU worker). Full 8-second desktop windows in current/newest/newest/current order: median capture ages 92.8/94.9/94.7/92.7 ms, median inference 26.8/27.7/27.4/27.8 ms and 14.61/14.75/14.62/14.62 poses/s. Phone viewport on the same desktop: 93.4 vs 94.0 ms age, both 24.5 ms inference and 14.62 poses/s. No missing timestamps. The readout uses a shorter rolling window. Offline Home is intentional; the diagnostic overlaps the upper left header in portrait. Inspect gameplay separately. Evidence: .review/webcam27/newest-DL_hkt6o/{desktop,phone}-*.json and PNGs.

References: dqwve.1 phone benchmark 861f435e4; existing cvEdge comparison and production pacing tests. No design mockup.
