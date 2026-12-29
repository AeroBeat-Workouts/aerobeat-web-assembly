# Compare newest-frame webcam tracking

In progress · aerobeat-web-assembly-dqwve.2 (#2515) · owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Base 80559dbac. Tracker: dqwve-dispatch, dqwve-camera, dqwve-phone-age.

Decision: compare current pacing with newest-frame dispatch on the real game at unchanged 480 px, CPU model and smoothing. Leave ordinary play unchanged during comparison. Next: run matched measurements when Chip browser slot 2 is free. The first attempt exited 75 before launching a browser; the slot was occupied. Do not change slots or the load guard. Retain the 15 fps ceiling, visibility and stop handling. No queued image copies.

1. Trace and test frame dispatch in src/production-cv-service.js and test/production-cv-pacing.test.js.
2. Adapt src/cv-edge.js and src/service-graph.js for cvDispatch=current or newest. Show age from capture when available, otherwise label presentation age separately. Do not confuse either with inference time.
3. Measure matched desktop runs under load 4.5; check phone layout, Flow and Boxing. Get fresh artifact review and Coordinator GO before integration. Publisher owns comparison links. Collect physical phone results separately.
4. Document results, limitations and recommendation here and in the Bead. No model, smoothing, deployment or default policy changes.

Source check: 21/21 pacing tests pass. Existing service already samples live video and limits inference to one operation. The candidate avoids a timer turn when the worker finishes late with a fresh presentation waiting. Both comparison modes track the latest presentation while busy. Browser frame timestamps are the last reported presentation, not proof of sensor-to-display latency. Supplier preparation passed. Readout coder b691058b-ea91-4bcb-bdeb-e6d6e3e6177d delivered 16a524d9a. Combined pacing and readout tests passed 25/25. The local game built as DL_hkt6o. Both modified readout source files match the built inputs. Scratch runners in .review/webcam27: run-newest28.sh for 8-second Home windows in alternating order and run-dispatch-play.sh for silent synthetic Flow and Boxing screenshots. Neither is a physical phone result.

References: dqwve.1 phone benchmark 861f435e4; existing cvEdge comparison and production pacing tests. No design mockup.
