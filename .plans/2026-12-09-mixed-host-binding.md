# Genuine Mixed host binding

Status: source-ready bounded P0 slice; actual built/installed check pending Parent. Bead: aerobeat-web-assembly-x0dff, discovered from fz8cg. Parent: Lead467, pico/session-4672642e-3b18-4eaa-b364-1df9269fb221. Branch: menu-integration.

## Decision and next check

Enable Mixed through the existing selected-v1 request and package-bound authored transition runtime. Keep lanes blocked. No supplier edits, pin changes, builds, browser, actors, cloud or publication in this lane. Parent owns actual built/installed video acceptance; source checks cannot satisfy that requirement.

Tasks: (1) inspect producer/runtime and diagnose; (2) smallest host repair plus focused regression; (3) source validation, documentation here, owned-file commit/push and parent handoff.

## Diagnosis before editing

Observed failure: app primaryView marks Mixed disabled and the actual Preview Play callback refuses it with “Mixed and lane charts are not ready yet.” This happens before admission/startRun, not at generation or native Start. Expected: paid Mixed with lanes Off requests the exact selected-v1 Mixed profile, imports the real returned package and binds that package's authored Mixed plan, with genuine native calibration and lifecycle checks.

Execution: Preview Play → admitWorkout → startRun captures frozen createRunRecipe → playSong → nextSong.take → apiContent.prepare → selected POST /v1/picks, returned job Location and matching metadata/package/audio → applyRunAuthoredSelection → native hosted Play. The latter already calls prepareAuthoredTransitionContent, requiring loaded annotations plus both native Flow and Boxing streams, then configureAuthoredModePlan. rendererFrame reads authoredContentAt/authoredRenderEventsAt at real song time, selecting the genuine event family and renderer presentation. No `mixed` ruleset is invented.

Root cause: obsolete host refusal predates the connected API/runtime plumbing. Evidence: run-recipe.js package-bound {packageId, mode:'mixed', direction:null}; api-content.js selected profile and final identity checks; index.js setter, Start preparation and rendererFrame; authored-transition-runtime.js real stream selection and immutable per-cut segments; pinned gameplay configureAuthoredModePlan. Alternative: actual service could reject/unavailable selected profile, or a returned package could lack plans/native streams. Those remain explicit errors, never baseline fallback. No earlier fixes attempted in this lane.

Minimal repro: paid/admin → Preview → Mixed with lanes Off → Play. Host refuses before content request. Verification: execute actual Preview callback, admission/startRun/preparation and selected HTTP adapter, plus existing actual exporter→closed loader→native Mixed SDK tests. Unknown: actual installed service/package/spawn behavior for today's selected song; Parent must exercise the new actual build and record both native event families/run state/video. No physical acceptance inferred.

Corrective action: remove only obsolete Mixed refusal from lane-only guards; retain paid/active/native readiness, immutable recipe, package validation, cancellation and navigation owners. Update stale comments about the existing contract. Documentation is this bounded record; broader README wording belongs to Parent's integrated publication update.

## Results

Product change is limited to the two obsolete Mixed refusals and their explanatory text/comments in app.js. Existing selected-v1 API and package-bound native binding are reused unchanged; no new runtime, supplier capability or readiness state was invented.

Source regression now executes actual primaryView/showRound5 Preview Play → admitWorkout → startRun → playSong → nextSong preparation → real prepareApiSong/createApiClient POST. It asserts the exact Mixed/off/knees request and explicit service denial, with no import, fallback or pretend readiness. Separate success regression executes actual playLibrarySong and applyRunAuthoredSelection, loads a real exported synthetic binary through the closed content loader, prepares both genuine native streams, configures the actual gameplay SDK and checks Flow→Boxing→Flow identities plus exact corresponding render event projections. This is synthetic source proof, not a service generation or rendered/installed pass. Existing source tests exercise Start, judgements, canonical knees, cancellation and unsafe-cut rejection.

Validation: 189/189 source tests pass using `node --test test/integration-next-song-recipe.test.js test/integration-run-recipe.test.js test/authored-transition-runtime.test.js test/authored-transition-timeline.test.js test/authored-xr-transport.test.js test/integration-api-content.test.js test/integration-preview-held-input.test.js test/integration-calibration-app.test.js test/integration-gameplay-v2.test.js`. Browser-free `npm run check:jsdoc`, `check:imports`, `check:components`, `check:docs` all pass. TAP: .tmp/mixed-host-tests.tap (not committed). An initial harness-only failure omitted flatUi; corrected that fixture, without changing production behavior.

Next actual boundary: Parent captures old installed refusal, builds this source through normal frozen tuple handling, then selects real admin Mixed/lanes Off on the actual new build. Confirm selected-v1 pick/poll/metadata/package/audio identities, successful native hosted Start, both Flow and Boxing event families/spawns across authored cuts, real advancing song/run state and video/stills; verify Pause/Exit/navigation and repeat installed after authorized publication. Any real missing profile/plans/streams remains an error and a P0 to fix, not an accepted fallback. No browser, actor, build, supplier pin or release operation occurred in this lane. Timer tooling is unavailable here; no replacement polling loop was created.
