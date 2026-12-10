# Preview acquisition reused by Workout

Status: source ready for Parent integration/QA, December 9 22:55 ET. Normal build and physical comparison remain Parent-owned. Owner: Lead runner/source lane. Parent: session4672642e-3b18-4eaa-b364-1df9269fb221. Bead: aerobeat-web-assembly-fz8cg.20 (leave open for Parent build/device acceptance).

## Decision and next check

C4 approved Preview acquisition and independent request overlap at22:03/22:16. Actual r5 serial picks/package/metadata/ZIP took1.681/1.594/0.592/3.829s; ZIP arrived+7.773s. Start the first known Preview song's normal public BeatSaver acquisition early, retain only that owned raw source, and reuse it on Workout. Do not generate/select/import charts or freeze a recipe from Preview. The frozen Workout still performs normal entitled selected-v1 picks/job/metadata/package validation. After picks DONE establishes final identity, request package and metadata together, validating metadata before materializing/importing the response.

Next passing check: deferred normal vendor/API tests prove in-flight acquisition reuse, cancellation/replacement, ordinary failure retry, unchanged selected recipe/IDs and package+metadata transport overlap. This is source-only proof; Parent owns the normal build and actual Quest comparison.

## Scope and ownership

- Owned: src/integration/api-content.js, src/integration/app.js, focused API/host/next-song tests, this short plan.
- Ordinary child91d97501 implements only selected metadata/package overlap and its API tests; Lead implements Preview raw acquisition ownership and host wiring.
- Worker2e owns src/index.js and package-import-client/worker; do not edit them. Use existing vendor and prepareConvertedSong ports unchanged.
- No devices, actors, cloud, build, pins/supplier preparation, frozenr5 or temporary native script edits. Parent's244 fixture/session remains untouched.
- No new UI, warming gate, button lock, selected identity shortcut, guest paid bypass or receipt layer.

## Tasks

1. [complete] Implement raw first-song Preview acquisition/reuse and cancellation; overlap known selected transport after picks DONE.
2. [complete] Deferred request/reuse/changed-recipe/cancel tests, existing API/host/next-song regressions, syntax and normal source-only static checks passed.
3. [complete] Source results and exact owned commit boundary recorded here. Deliver commit/push verification in Bead notes and Parent handoff; leave Bead open for Parent acceptance.

## Documentation and validation boundary

This plan documents the source behavior and constraints. Parent owns the shared daily-Quest plan/README checkpoint and physical acceptance, so do not alter those unrelated dirty files. No build/device performance claim follows from unit tests. Discover exact existing commands from package.json; use node --test for focused source tests and normal static validators without supplier preparation/builds.

## Source results — December 9 22:55 ET

Implemented one cancellable first-song raw archive slot. Preview does not capture a draft recipe, read audio, submit picks, decode, import, select content or lock Workout. Normal Workout consumes the same pending/completed source once and links its operation signal. New Preview/back/navigation/account changes clear obsolete work. Only ordinary warm failures retry; AbortError never retries the joined operation. Server-delivered audio and denied selected jobs release unused warm work. Existing supplier/vendor and compatible prepareConvertedSong ports are unchanged.

Selected metadata/package GETs now overlap only after actual entitled picks/poll DONE identifies the final chart/digest. Metadata checks still precede audio/render/import; one real package response is reused. No early selected identity or chart substitution.

- Final command (bash-282, exit0): `node --test --test-reporter=spec test/integration-api-content.test.js test/integration-preview-acquisition.test.js test/integration-next-song.test.js test/integration-next-song-recipe.test.js test/integration-run-recipe.test.js test/integration-song-preparation.test.js test/integration-round5-host.test.js test/integration-calibration-app.test.js test/integration-package-import-worker.test.js test/native-continuation-feedback.test.js` — **456/456 PASS**, zero skips. Includes13 deferred Preview cases,29 API cases,21 Preview/run recipe cases and96 native host cases. Worker2e's85c4413a compatible worker changes are already committed beneath this source slice.
- `node --check` passed for all7 changed JavaScript files; `git diff --check` passed.
- `AEROBEAT_BROWSER_CHECKS=0 npm run check` (bash-276, exit0) passed jsdoc/import/component/console-source/doc checks. The existing browser console branch explicitly skipped; no browser was started.
- Existing VM fixtures were brought up to current public camera/teardown ports, retaining original runtime assertions. Recipe tests now separately cover stale free90/360 intent clearing to Off (rather than incorrectly expecting baseline Flow rejection). No runtime entitlement logic changed.
- Broader unrelated Preview UI run (bash-278) was322/355:30 old held-input fixture failures occur before interaction because current public kit requires scene.layers;3 existing Preview geometry checks also fail. Filed **aerobeat-web-assembly-121ri**; neither renderer/SDK nor those test files changed in this slice. No UI repair or gate weakening was attempted.

Source-only acceptance is recorded in this lane's native acceptance tracker: keys `preview-first-audio-reuse`, `selected-independent-http-overlap`, `preview-workout-host-cancellation` (**3/3 source functional rows**). This is not built/installed or physical Quest acceptance. No build, browser, device, actor, cloud, SDK repo, pins, temporary native scripts or Parent244 fixture was touched. Parent must build the combined normal source and remeasure both headsets. The <3s/≤50ms targets remain unproven.

Commit boundary: own API/app, API/Preview/recipe/native-host/teardown fixture tests and this plan only. Worker2e's mixed next-song test file was deliberately not staged here; their85c4413a includes the required VM compatibility ports.
