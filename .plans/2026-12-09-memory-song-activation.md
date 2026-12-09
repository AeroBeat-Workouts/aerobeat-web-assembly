# Activate API songs before caching

Status: first implementation slice is source-ready;252/252 final coupled source checks pass. Parent native integration and timing acceptance pending. Owner: worker2e under Lead467/C4. Bead: aerobeat-web-assembly-fz8cg.15. Parent: `.plans/2026-12-08-daily-quest-p0.md`. Branch: menu-integration, start cd0ae7d6 after coherent bb998240.

## Outcome

Use existing public authoring/content validation to activate the exact final API song from memory. Remove package export and IndexedDB writes from the Workout critical path. Start caching only after genuine native gameplay START, never calibration/countdown. Cache failure must not stop play.

## Bounded execution

1. Confirm the actual public final-package/audio/annotation contract and normal Root native selection/audio path. Identify a genuinely missing SDK primitive early rather than inventing trusted handles or validation bypasses.
2. Implement the smallest direct in-memory activation in allowed Root source: index, integration api-content/package-import-worker, service-graph. Preserve recipe identity, cancellation and exact run ownership, prior selection/error recovery and preview independence. No app, SDK, pins, models, clock/judge, 120-second timeout or browser/build/prep changes.
3. Exercise relevant existing source tests plus one observed no-IDB-before-native-START regression through genuine public package validation. Review and commit explicit owned files. Parent then integrates and measures real Quest after this change.
4. Document exact residual costs and remaining native check. Single validation/decode reuse is approved next, not required to expand this first slice.

## Acceptance boundary

Source tests are not physical performance acceptance. Parent measures Workout to countdown under3seconds excluding intentional countdown, no frame above50ms, and EnterVR to first native menu frame under1000ms, separating permission time. No browser/hardware actions in this lane.

## Source-ready result — December9

- `src/integration/package-import-worker.js` now also prepares genuine in-memory wrappers with public validation/hash/annotation-binding operations. Original chosen-package hashes/bindings validate before final shared audio is attached; final bindings are validated again. No AEROPKG1 export, storage write, fake handle, schema backfill or SDK change occurs in this path.
- `src/integration/api-content.js` uses native memory preparation without changing selected request/final-identity checks or server-final audio. The ordinary older-host worker boundary remains unchanged. Preparing a next song does not refresh the currently playing selection.
- `src/index.js` retains only current/incoming families, publishes honest memory choices without package keys, and uses normal direct content/audio/configuration plus public sibling loading. Consumed next-song work binds to the exact foreground deadline before either VR or flat native selection; that signal reaches content validation and audio loading. No service-graph change was needed: memory packages never pretend to be persisted handles.
- Cache starts only from actual native `syncContentPlayback` seeing matching Play/playing, not calibration, requestStart or countdown. It runs once without returning a transport prerequisite. Only a copied song is transferred, preserving active/shared bytes. Success reads real persisted library metadata and replaces only its matching memory row; failure records a cache outcome through import_changed without changing page errors, content, audio or gameplay.

Validation: focused public-package helper36/36; Root native memory/cancellation/cache checks77/77; coupled Root/API104/104. Four source checks pass: JSDoc, public imports, components and CV documentation. Final coupled command passes252/252 in34.4seconds: `node --test test/integration-api-content.test.js test/integration-package-import-worker.test.js test/integration-next-song.test.js test/workout-modifiers.test.js test/webcam-played-input-binding.test.js test/authored-transition-runtime.test.js test/integration-song-preparation.test.js test/integration-run-recipe.test.js`. Actual TAP is `.tmp/memory-final-source.tap`; the earlier stable Root/API104/104 TAP is `.tmp/memory-activation-root-tests.tap`. No build/browser/preparation/publication was run.

Broader existing suite:232/234. Two unrelated baseline harness failures are retained, not hidden or fixed: Preview paid/active admission fixture now admits a Flow run then lacks setWorkoutModifiers; disconnected-teardown fixture lacks the already-existing cancelBodyTracking method. App and Preview fixture match HEAD, and teardown failure was reproduced using HEAD index source. An intermediate final coupled run caught the QA fixture while its new post-cache publication setup was still being corrected; stable Root/API104/104 passes afterward.

Remaining boundary: Parent owns the real coherent build and Quest timing/flow check, then closes fz8cg.15 on native acceptance. Initial background library scanning, repeated validation/JSON cloning and native audio decode are still present. No single-validation/decode reuse or performance-budget pass is claimed; that is the next approved slice after measuring this change.
