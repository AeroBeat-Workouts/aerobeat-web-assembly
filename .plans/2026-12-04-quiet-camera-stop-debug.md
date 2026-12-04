# Keep a stopped camera page quiet while its video saves

Owner: Task Lead session-aea0dbac-1652-439d-97e6-f016fdc9eb49. Bead: aerobeat-web-assembly-f0hw.18, discovered from d6qs6. Parent plan: `.plans/2026-12-03-form-recording-design.md`. Diagnosis completed Dec4,06:30 ET before changing product code. `ui_fidelity: not_declared`; the approved camera-only behavior, not a new mockup, is the reference.

## Exact observed failure

Actual Spark-B run `local-20261204-111115`, product a1884b2f, runner961ec857, API82decef, passed177/177 assertions in311 seconds. Its Front recording stopped locally, Side and VR continued, and both videos saved and decoded. But the screenshot `workout-paired-front-paired-local-front-after-stop.png` shows the ordinary Form Tips settings panel, Back/role/enable controls and Settings/Fullscreen chrome BEFORE player End. The earlier `workout-paired-front-camera-ready.png` shows the dedicated quiet Front page. This is a real visual/navigation regression hidden by a weak assertion, not a media-save failure.

## Expected behavior

A dedicated Front/Side page must stay quiet while its retained recording waits for the player to end and finishes saving. Stopping its camera must not restore setup/navigation controls or imply the page can be closed safely. Keep borrowed computer-vision tracks alive but ignore their navigation input. Pre-start Stop may still cancel setup; the combined player/front page must not acquire the camera-only restriction.

## Execution path

1. The native Stop target calls feature `stopCamera()` in `src/integration/workout-recording.js:237–245`.
2. `controller.endCapture()` correctly retains the device, polling and upload drain, entering saving. The feature releases only its own camera lease: `releaseStream()` sets `stream = null`.
3. Feature `view():211` consequently projects `cameraArmed: false`, which correctly describes the released lease.
4. The panel's `cameraOnly && cameraArmed` branch at `src/menu/workout-recording-panel.js:58` becomes false. It renders ordinary setup controls instead.
5. `src/integration/app.js:146` uses the same condition for the quiet screen; related route/chrome gates use it too. The feature Back guard at line273 checks the released stream and therefore allows Home. Existing role/gameplay and CV-input guards still prevent camera-only gameplay/body navigation, explaining their green assertions.

## Most likely root cause

Presentation lifetime is incorrectly equated with live camera-lease lifetime. The save/controller lifetime deliberately outlasts that lease after the earlier d6qs6 repair. Both the actual screenshot and the exact branch conditions establish the causal chain.

## Alternative hypotheses

1. A normal transition after saving: contradicted by the capture preceding actual player End and the retained saving state.
2. A stale screenshot or route race: less likely; the before/after screenshots and deterministic lease-dependent branches agree.
3. A player/Side abort or CV navigation: contradicted by the accepted later player End, continuing Side bytes, zero CV navigation violations and two decoded files.

## Why previous fixes failed

The a1884b2f fix repaired the real upload cancellation: it stopped disposing the active controller when the local camera stopped. It correctly released the camera lease, but retained the old assumption that only a live lease requires the quiet page. Source tests and the native assertion checked controller identity, same world, quiet body input and media saving; they did not check the rendered quiet layout or absence of normal controls. No attempted quiet-lifetime fix has yet failed.

## Unknowns

There is no native observation of manually clicking the newly exposed Back button; source explicitly permits it. A fixed build has not run. The exact smallest public view field and tests should be chosen by the implementer without changing controller/transport behavior. Actual hit/pause, natural completion, interruption and installed storage/model proof remain separate gaps.

## Minimal reproduction

Use two signed-in camera-only pages and a genuine camera-less IWER player. Start the real playlist, wait for Front and Side recording, then click Front's native End camera recording target without changing foreground/focus. Inspect Front before ending the player. a1884b2f restores setup controls; Side and player keep running. Before-start cancellation and normal post-save return are distinct cases.

## Proposed verification

Add focused feature/panel/route checks covering a released local camera lease with a retained saving controller. Require the quiet native page and reject normal Back/role/enable/chrome targets after local Stop. Preserve existing live-CV, player/Side continuation, single encoder, later global End, ordered drain and decode checks. Build the affected application, then run this same actual local-Stop case in a NEW authorized Spark window. Source checks do not close native acceptance. No counterfactual or extra proof framework is required.

## Recommended fix

Project one simple camera-only presentation-lifetime flag from existing stream/controller state; do not lie that a stopped lease is armed. Use it consistently in panel, route, chrome and stale-action guards until saving completes. Show the existing quiet page with Stop disabled and a short keep-open instruction while waiting/saving. Preserve pre-start cancellation, terminal/error recovery, full application disposal, sign-out and combined-player behavior. Do not retain/restart the encoder, borrow additional CV tracks, alter upload/clock/server behavior, or add new screens.

## Debugging record

Problem: camera-only page loses quiet presentation after local Stop.
Observed symptom: actual after-Stop screenshot exposes ordinary setup and navigation before player End despite a green177-step flow.
Root cause: quiet UI/route gates depend on a lease that correctly ends before saving does.
Evidence: native111115 before/after screenshots; feature release/view; panel and app conditions; actual silent515/646frame files.
Failed approaches: no quiet-lifetime repair attempted; prior media repair omitted this UI state.
Corrective action: keep existing quiet presentation for the retained pending save, separate from camera-armed truth.
Verification test: focused feature/panel/route regressions plus native-render assertions and new actual rebuilt local-Stop case.
Related files/components: integration/workout-recording.js, integration/app.js, menu/workout-recording-panel.js, existing tests and e2e-integration.mjs.
Remaining uncertainty: fixed-build/native result pending; no installed/full-workout/model claim.

## Repair checkpoint, Dec4 after07:01 ET

Worker53's4ff1fc8f was reviewed and integrated as a9ed0805 after Parent's actual-render driver3dd8a57c. The small `cameraOnlyScreen` projection separates the existing quiet presentation from the released lease and is shared by app route/chrome, panel and stale-action handling. Media/controller/server behavior is untouched. Parent passed226 affected source tests plus the actual-app quiet-route/panel case; syntax/JSDoc/import checks passed. Actual QA a9ed0805 built1445 modules (job295, collected exit0). The full app suite's sole failure is the unchanged difficulty ordering assertion, also false against supplied0ca8 baseline; no assertion was weakened. f0hw.18 remains open for new authorized native visual/functional proof. No new browser or remote authority exists yet.
