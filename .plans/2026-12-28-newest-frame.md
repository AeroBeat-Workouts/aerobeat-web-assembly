# Compare newest-frame webcam tracking

In progress · aerobeat-web-assembly-dqwve.2 (#2515) · owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Base 80559dbac. Tracker: dqwve-dispatch, dqwve-camera, dqwve-phone-age.

Decision: compare current pacing with newest-frame dispatch on the real game at unchanged 480 px, CPU model and smoothing. Leave ordinary play unchanged during comparison. Next: verify that slower inference coalesces presentations, never overlaps and uses the newest metadata. Retain the 15 fps ceiling, visibility and stop handling. No queued image copies.

1. Trace and test frame dispatch in src/production-cv-service.js and test/production-cv-pacing.test.js.
2. Adapt src/cv-edge.js and src/service-graph.js for cvDispatch=current or newest. Show age from capture when available, otherwise label presentation age separately. Do not confuse either with inference time.
3. Measure matched desktop runs under load 4.5; check phone layout, Flow and Boxing. Get fresh artifact review and Coordinator GO before integration. Publisher owns comparison links. Collect physical phone results separately.
4. Document results, limitations and recommendation here and in the Bead. No model, smoothing, deployment or default policy changes.

References: dqwve.1 phone benchmark 861f435e4; existing cvEdge comparison and production pacing tests. No design mockup.
