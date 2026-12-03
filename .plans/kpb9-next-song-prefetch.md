# kpb9: prepare the next playlist song during playback

Status: source ready for Integration and assigned runtime QA; installed acceptance pending. Parent Bead: aerobeat-web-assembly-kpb9 (VR Lead c19 retains ownership).
Owner: worker 143a803d-b6ed-4255-b4eb-6b19abf1683f. Base: pushed 64d92da9c8111e2047ec2e1390ae051394ba95a5.

## Current decision
Prepare only queue[position + 1] once the current hosted session actually plays. Reuse API acquisition, audio rendering and package import; never select background content, attach a world or plan adaptation early. Keep one run-local result/in-flight preparation and use it on advance. Yield through real background-priority host tasks between pipeline stages; cancellation stops subsequent stages and stale results cannot start a song. BeatSaver fallback remains the existing foreground path when API packages are unavailable.

Next check: focused Node regressions, existing owning static/Node gates and integration Vite build. Actual built performance and E2E belong to runtime QA worker15c under parent c19; no browser slot assigned here. Measure end→first-frame together with maximum XR gap over current playback AND advance, so moving work earlier cannot hide a stall. Source tests are not acceptance.

## Runtime QA handoff (runner owned15c; not edited here)
Use existing `scripts/e2e-hosted-scene.mjs --integration --integration-build=<built directory> --journey=advance --maps=daily --quest2 --cpu-rate=4 --profile --stop-after-next-start` with natural daily playback (no duration/timer substitutions for acceptance). The worker15c version already records native XR intervals from requestSession and observes OfflineAudioContext.decodeAudioData. Its transition calculation currently filters frames after end−1500ms; additionally report maximum nativeXR interval from song1-playing through song2-first-render, so earlier preparation stalls remain visible. Pair that maximum with end→first-next-render, not merely ready time.
The existing Worker.prototype.postMessage wrapper can observe the accepted package worker's `{bundle,song,source}` request and `{ok,selection}` response without changing services. Assert the next-song import request begins while graph.gameplay session is playing song1, and current package/chart/calibration/audio/scoring identities remain unchanged through that response. At advance the same collection/package is selected, with no duplicate acquisition/render/import. The normal adaptive preparation must still occur after finalization. Repeat stop/new-playlist while preparation is pending and a deliberately short-song diagnostic for fallback; do not label that shortened run the natural daily timing proof. Runner changes stay with15c/separate commit; no new runner here.

## Tasks
1. Inspect hosted advance, source and service contracts — complete. Existing API prepare acquires/renders/imports without selection; import refresh uses autoSelect:false. Existing hosted end finalizes adaptive results before next selection.
2. Implement one-next preparation, yielding and stale isolation; focused regressions — complete.
3. Run Node/static/build gates; inspect diff; commit and push — complete at source handoff.
4. Document exact hooks/results and hand off combined real-built QA — ready; c19/15c own actual built/installed runs. Parent Bead remains open. No UI change; no new proof framework. Update this plan and affected source comments rather than unrelated historical README release notes.

## Boundaries
No sibling SDK/node_modules/public/review edits. Vendor inspection yielding remains separately owned. No new runner, toggles, parallel player, scene switch, early adaptive plan, score/calibration/audio lease changes, or timer that excludes work from measured frames. Parent Bead remains open until actual installed acceptance.

## Diagnostic record — existing Node harness
Observed failure: full Node suite235/236; `actual integration menu start retires overlays and rebinds host before new-menu mounts` throws `prepareNextSong is not defined` in extracted menu-start callback.
Expected: menu startup registers the playback observer while preserving overlay retirement/rebind order.
Execution: integration-friends.test.js extracts only app.js's theme-switcher start callback and evaluates it in a VM with an explicit fake scope. The newly referenced callback is not in that scope; the fake app also lacks app.on.
Root cause: incomplete isolated test harness after a new real host callback registration, not a missing binding in production (the function is hoisted in the complete module). Alternative: production missing binding is contradicted by the declared function and successful Vite build. No previous fix attempted. Unknown: browser behavior awaits assigned QA, not this source fixture.
Minimal reproduction: run node --test test/integration-friends.test.js. Verification/fix: add prepareNextSong and app.on only to this existing VM fixture; assert the real update callback registers, then retain original overlay assertions. This tests the changed boundary rather than suppressing it.

## Results
Final full owning Node test list:239/239 PASS, zero skips. Final affected rerun after hosted-start guard:48/48 PASS, zero skips. Built artifacts: `integration-DdEXAbMt.js`, `api-content-hCqVSOLH.js`, `package-import-worker-BTEOoSGC.js`; Vite built successfully in1.01s. Logs retained locally in `.tmp/kpb9-prefetch/{node-suite-final,focused-final,build-final}.log`. Static JSDoc/import/component/docs gates PASS. Integration Vite build PASS; final artifact name recorded below. Initial umbrella `npm run check` inadvertently reached the browser-backed check:console gate and did not complete; that gate was not repeated, no browser/runtime acceptance is claimed, and its full log was not retained. Assigned runtime browser QA remains15c; no browser slot booked here.

Acceptance tracker belongs to worker143a803d with required installed rows `next-song-playing-advance` and `next-song-stale-fallback`, both pending (0/2). The Node fixtures are source-only, including actual production import/persistence functions; the Vite result is a real build, not installed acceptance. Tests of the extracted actual menu update verify calibration/countdown/pause/Test do not prepare, real playing does, and an old session cannot trigger a new run before its hosted start completes.

This minimal change warms the existing API-backed daily/playlist generated-song pipeline (package+audio acquisition, rendered audio and verified package persistence). Non-API BeatSaver playlists and API-unavailable fallback retain their existing foreground import; adaptive plan and active runtime/audio preparation deliberately remain after current-song finalization. It does not claim that every remaining transition task is eliminated.

Code inspection found refreshLibrary(autoSelect:false) clears the current library selection even though it does not load content. Background worker now defers refresh until advance consumes the prepared selection. The current content/chart/audio/adaptive state is never selected or planned early. A regression covers deferring this refresh.
Read-only review found cancellation during signed upload URL lookup could launch the abandoned audio request. Added signal propagation and a checkpoint before that request, plus regression. Map lookup also checks/yields before vendor acquisition. No SDK edits.
