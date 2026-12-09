# Native 90 and 360 lane host binding

Approved bounded P0 under fz8cg; Bead aerobeat-web-assembly-n9y27. Parent Lead467 owns actual built/installed tests. Branch menu-integration. Source-only lane: app.js and existing focused tests; no supplier edits/pins, build, browser, actors, cloud or release. Mirror and speed are out of scope.

## Diagnosis and decision before editing

Observed: Preview disables and refuses every non-Off lane before content requests. Expected: paid VR users select genuine90 or360; exact frozen selected-v1 recipe reaches the normal API, imported package-bound selection and existing native directional path. Webcam must remain rejected, including stale choices after XR exit.

Confirmed producer: bsgen-service pipeline selected-musical-baker emits v4 lane-turns for90 (literal90-degree out/return,4500ms cue), and v3 full-circle for360 (complete12 adjacent30-degree cuts). generate.selectedMetadata reports laneChangesAvailable=false when no genuine route survives; the existing host API rejects that negative result. No substitute forward route is accepted. API final-profile and package identity checks remain unchanged.

Confirmed consumption: run-recipe maps90 to lane-turns,360 to full-circle. Native Start prepareAuthoredTransitionContent requires the matching loaded plan and XR, then configureAuthoredHeadingPlan owns native heading at exact cuts. index.authoredXrCalibrationForFrame rotates real equipment projection; rendererFrame supplies gameplayLaneFrame at the same song time. Pinned renderer applyGameplayLaneFrame rotates the real gameplay entity root about the calibrated athlete pivot; environment and camera are not rotated. Native heading and rig/cache lifecycle already exist. No new runtime is required.

Root cause: obsolete host refusal, not missing renderer capability. Alternative actual failures (no safe producer route, wrong package/plan, tracking loss) stay explicit. No previous fix attempted in this slice. Minimal reproduction: paid/admin VR Preview →90 or360 →Play; host refuses before producer request.

Smallest correction: replace obsolete unsupported refusal with explicit VR-only condition in Preview plus common admitWorkout (covers stale/direct startRun). Include lane choices in Preview paid-lock indication, matching existing paid admission. Preserve all active-run, calibration, immutable snapshot, cancellation and navigation code.

## Validation and documentation

Run actual Preview/admission→immutable recipe→API request composition for90/360, reject webcam/paid/active cases, and genuine export→closed content loader→host binding→native SDK heading for both lane formats. Assert literal90 and complete360 rather than relabeling old ninety; use existing XR pose/renderer projection tests as source evidence. This record documents behavior; Parent owns broader README/publication notes. Next actual check: Parent captures old refusal then tests new actual build through standing suite, observes authored directional spawns, native movement/judgement, video/stills and installed repeat. Source-only does not satisfy installed acceptance.

## Source-ready results

Owned product patch replaces the obsolete lane refusal with genuine VR-only admission and paid-lock display matching existing admission. No runtime or supplier code changed.

197/197 source tests PASS: `node --test test/integration-next-song-recipe.test.js test/integration-run-recipe.test.js test/authored-transition-runtime.test.js test/authored-transition-timeline.test.js test/authored-xr-transport.test.js test/integration-api-content.test.js test/integration-preview-held-input.test.js test/integration-calibration-app.test.js test/integration-gameplay-v2.test.js`. TAP retained uncommitted at .tmp/lane-host-tests.tap. Six actual Preview→immutable request cases cover Flow/Boxing/Mixed ×90/360; paid/active/non-VR cases deny without a request. Explicit service refusal remains an error with no pretend readiness. Two new positive composition cases execute actual host playLibrarySong→applyRunAuthoredSelection, real exported synthetic binary→closed content loader→native configureAuthoredHeadingPlan, exact cut seeks, actual authoredXrLaneState equipment projection and real PlayCanvas renderer.applyGameplayLaneFrame entity transforms.90 checks literal90→0;360 checks all12 distinct headings and return0. These are synthetic source tests, not generated service, browser render or installed acceptance.

check:jsdoc, check:components and check:docs PASS. check:imports FAILS on unrelated `test/iwer-flow-actor.test.mjs: imports a sibling repo source path`; this lane did not alter that file. No claim that all source gates pass. Initial test-only failures for Boxing were the preexisting Mixed-specific host mock refusing its ordinary native selectGameplayAxes call; corrected the fixture to assert only the two genuine base rulesets while still rejecting any single-ruleset renaming of Mixed. Product behavior did not change for that harness correction.

Next boundary remains Parent's actual build/standing suite and installed repeat. Observe actual selected service metadata, authored turns, native judgements/movement, rotated target geometry and video/stills; no generated no-gap/empty route may be counted as positive. No browser, build, actors, supplier pins, cloud or publication in this lane. Broader README update deferred to Parent's integrated QA/publication record. Bead remains in_progress awaiting that boundary.
