# Native Camera tracking preparation in the calibration host

Owner06 under Parent467; Bead `aerobeat-web-assembly-9rqwm`, discovered from `kuszq` and `fz8cg`. Branch `menu-integration`. Approved12:32; Parent BUILD GO12:45 after freezing S1. Parent owns the SDK pin, builds, browser/model checks, fidelity, metrics and release documentation. No publication or installed acceptance in this slice.

## Approved behavior

Explicit Camera choice starts the same native model preparation alongside native camera permission and live video. Tracking never resets saved calibration or starts a T-pose/calibration loop. The existing bottom-right host Next begins actual native calibration only after the model is genuinely ready, the native camera is live, and the same native CV service has started. Framing never gates Next. Model already ready on entry skips Tracking and uses the existing native flow.

The host uses92's public `createCalibrationScreen({kit,menu},{model,actions})` tracking body, retaining its existing Back and Next. There is no second camera, CV pipeline or custom body layout. Progress is verified received/total bytes or indeterminate. The borrowed native feed requires positive dimensions and a real presented/decoded frame count; elapsed time is never a version. Before ready there are instructions only. Ready while visible adds soft upper-body advice, never a framing gate. Actual errors expose synchronous fire-and-observe Retry through native preparation.

## Requested soft-check correction (13:28)

Parent reopened9rqwm after reviewing the initial handoff. Source custody is back with06 until this correction is committed; Parent's frozen candidate and sole browser lane remain separate.

Problem/observed symptom: the ready Tracking model hardcoded `inFrame:null`, while Root only prepared the model and video. Model readiness also exposed ready before permission settled. Reproduce by choosing Camera, completing model load while permission waits, then inspecting Next; complete permission and deliver body frames and the label still never acquires facts.

Root cause/evidence: `cv.prepare` intentionally performs zero estimates. Existing input framing facts update only in `input.processPoseSample`, which also changes input identity and advances calibration. The prior readiness-only implementation therefore could not produce an actual soft check. Alternatives ruled out: changing the SDK body cannot create native facts; reusing stored input framing could show an old camera/profile; processing samples through input would violate no-calibration-before-Next. No earlier soft-inference correction was attempted.

Correction/verification: after genuine model preparation AND native camera play, start the SAME CV service on the SAME native video, then project its actual fresh normalized head/shoulder/wrist landmarks using native confidence/bounds/freshness defaults. Do not process these frames through input. Unknown remains unknown until a real frame; positive/negative facts are informational only. Stop this owned inference on cancel/handoff. Require live camera and successful native CV start for active Tracking readiness; preserve cached-model entry skip. Focused tests must deliver genuine CV frames, retain an existing measured input profile with zero resets/process calls, and cover model-ready/permission-pending or denied. Remaining uncertainty is actual browser/model inference and screenshot fidelity, which Parent owns.

Correction source checks:139/139 native/CV/calibration/Continue/profile/host cases and2/2 actual SDK Tracking adapter cases PASS. The live seven-suite working tree has234/235 PASS: the sole failure is an existing `applyAthlete` source-order regex after concurrent Preview-owner changes insert the paid-choice cleanup before account loading. That is outside this correction; preserve the owner's work and assertion for reconciliation rather than claim the entire gate is green. One bounded read-only QA found and reproduced failed-inference Retry reusing its completed `cvTask`; explicit Retry now clears that completed start and restarts the same service/video with the replacement adapter. Its actual-service regression passes. Visibility suspend/return now stays with the soft observer rather than calling the calibration-resetting camera attach/main gameplay frame; a real-function test retains an existing measured profile unchanged. JSDoc/import/component/diff gates PASS. No further QA chain or new runner.

## Queued Parent clarification and cheap5eb fixture review (14:11)

The requested actual-framing correction is already delivered in production `a242c117`, with test-only freshness-boundary correction `26c936bc`; no second product/QA pass or current-source build is needed. Parent's frozen2639 S1 publication/stage400 and real webcam/fidelity checks remain untouched. This follow-up only reconciles cheap source fixture drift against final published5eb.

Observed: fresh full SDK run is22/55 PASS. `all routes use public single-panel geometry across palette, phone and XR` filters for obsolete height650 and finds0 panels. `live framing changes rebuild phone geometry and native XR entry always returns to wide` expects760, actual1560. Public5eb `onboardingGeometry` reports wide760×646 at(800,489), phone600×1048.3384615384616 at(800,489), nominal XR1560×1128 at(800,489), with published header/footer coordinates; the consumer uses this public layout. These are obsolete numerical expectations, not a demonstrated consumer override. Preserve exact published numerical checks and actual part-to-public-geometry parity, including phone/XR transitions; do not loosen to arbitrary bounds.

`webcam displays actual status/frame and never fabricates readiness or progress` reaches native `drawCalibrationArt` then throws `Path2D is not defined`. Published5eb `scripts/validate-menu-kit-api.js:13–15` already defines the faithful Node call-boundary recorder `class { constructor(data) { this.data=data; } }`. Reuse that exact port locally around text inspection and restore the previous global. This does not simulate/render pixels or replace native art. No earlier correction of these ports was attempted.

All30 held-Preview cases stop before host execution at published `createKit` reading missing `menu.app.scene.layers`. The current published constructor also requires the runtime World layer, camera layer composition and a real `pc.Layer` painter domain. This is fixture omission, not observed host/adapter behavior; do not grow a parallel renderer to make it pass. Minimal repro is the existing two-suite command. Verify cheap changes through full onboarding and retain exact held failures if no existing faithful complete fixture is available. Actual browser geometry, layer rendering and real-model behavior remain unknown here and Parent-owned.

## Delivered source

- Root `prepareBodyTracking`, `getBodyTrackingSnapshot`, `cancelBodyTracking` reuse the graph, native camera, lifecycle queue and exact lease generation. Preparation attaches the feed directly rather than calling the calibration-identity reset helper. Next hands off to the existing `requestBodyCalibration`.
- The host enters Tracking immediately on Camera choice, observes current native status/feed through its existing updates, and keeps account/profile work in the existing actual-calibration flow. Next changes the view before asynchronous native calibration begins. Back, source/route change and teardown invalidate preparation; existing VR, profile and returning gates remain.
- The thin SDK adapter owns its child screen separately from host chrome, exposes their current combined parts and removes structural replacement parts exactly once.

Only the existing Root calibration/video lifecycle, host setup routing, onboarding adapter, focused tests and this plan changed. No producer/vendor/pin/build/runner/theme/authored-selection changes. Foreign README, release fingerprint, release plans and build directories remain untouched.

## Initial validation before the13:28 correction

One bounded read-only QA reused child `adc17a12-de04-496e-8829-31d2002aa097`; registration was verified. It reproduced model ready + permission pending → Next → Back → obsolete permission settles starting a new camera/calibration. The native fix invalidates queued calibration requests even before a calibration state exists and checks that request generation before side effects and after awaits. A focused actual-function regression protects that sequence. No further QA chain.

Source-only results:226/226 tests PASS across native preparation, webcam-only lazy loading, native body-calibration facade, host calibration/profile/Continue and Round5 host suites. Two additional cases execute the actual public SDK tracking body through the thin adapter and PASS, including unchanged real-frame facts and exact child cleanup. JSDoc, public imports, component rules and `git diff --check` PASS. Controlled adapter/DOM ports are not actual browser/model or installed proof.

Existing current-SDK check gaps remain explicit: the full older onboarding suite has three failures (650-high/760-wide geometry expectations, XR width, and a missing Path2D DOM port); the held-Preview fixture fails before host execution because the current public kit requires `menu.app.scene.layers`. Assertions were not weakened and an exploratory renderer-port expansion was reverted. Round5 host Preview/calibration regressions pass. These failures are not claimed as actual browser regressions or accepted fidelity.

Initial source commit `43afb2b5a897bcdee846b936e52086f51bc83d55` is pushed on `menu-integration`. Parent reopened9rqwm for the soft-check correction above; correction delivery and custody release are recorded in its commit/Bead handoff. Parent's actual integration acceptance remains open.

Live source acceptance is in owner session `06ce70bd-68e3-41db-86cf-8e88161b0dae`: retain the existing five `native-*` rows and add `host-camera-explicit-parallel`, `host-model-next-only`, `host-real-feed-progress`, `host-error-retry`, `host-cancel-handoff`, `host-preserve-native-gates`, `host-public-sdk-adapter`, and required `host-sdk-baseline-regressions`. The latter records the unresolved full-SDK check failures above rather than waiving them. Parent's built/installed/golden rows remain separate and open.

## Final5eb fixture result and exact remaining names

The cheap published-port/profile changes make all25 onboarding cases PASS, including the2 actual Tracking adapter cases. They change only this source fixture, not product/SDK/mockups. Exact numeric published geometry checks remain; the native Path2D call recorder is scoped/restored. Combined onboarding+held-Preview is25/55 PASS,30 FAIL. All30 remaining cases expect successful native kit construction followed by their original input/admission/cleanup checks; actual is the same constructor TypeError `Cannot read properties of undefined (reading 'layers')` at published `src/menu-kit/kit.js:265`, before any host behavior assertion. No complete reusable shared test fixture was found; no renderer simulator was added and no consumer defect was demonstrated at this boundary.

Exact remaining `integration-preview-held-input.test.js` names:

- stationary mouse starts fresh hold after initial loading → ready
- stationary mouse starts fresh hold after ready → loading → ready
- returning admin ready physical hold and release-click reach actual host action
- actual removed screen cannot activate through old native hit cache
- loading suppresses physical click and hold callbacks
- unrelated refresh preserves native modal muting when logical disabled is unchanged
- free baseline Flow reaches the actual host action through ready held input
- actual free Boxing admission remains intact for native hold
- actual paid Boxing admission remains intact for native hold
- actual admin Boxing admission remains intact for native hold
- returning restored guest hold admits cached Preview while unrequested session is calibrating
- returning restored guest release-click admits cached Preview while unrequested session is calibrating
- returning restored admin hold admits cached Preview while unrequested session is calibrating
- returning restored admin release-click admits cached Preview while unrequested session is calibrating
- native ready guest CTA still rejects requested calibration before startRun
- native ready guest CTA still rejects countdown before startRun
- native ready guest CTA still rejects playing before startRun
- native ready guest CTA still rejects paused_manual before startRun
- native ready guest CTA still rejects paused_tracking before startRun
- native ready guest CTA still rejects menuStarting before startRun
- native ready guest CTA still rejects pending action before startRun
- native ready admin CTA still rejects requested calibration before startRun
- native ready admin CTA still rejects countdown before startRun
- native ready admin CTA still rejects playing before startRun
- native ready admin CTA still rejects paused_manual before startRun
- native ready admin CTA still rejects paused_tracking before startRun
- native ready admin CTA still rejects menuStarting before startRun
- native ready admin CTA still rejects pending action before startRun
- restored returning guest still requires Premium for boxing/knees:true
- restored returning guest still requires Premium for flow/knees:true

## Parent integration check

Parent's final normal shared-UI intake357 is published commit `5eb7c533a52e9e542a815b228bf3a45b12940455`, tree `e79d0f9079acb965ea1d3196214c23cba852c8b4`, containing the8da tracking contract plus pause-gap/glyph-padding fixes. Fresh-Node source checks against this final archive again pass226/226 primary checks and2/2 Tracking adapter cases. The same three older onboarding and held-Preview fixture gaps remain. The test kit now uses the public nominal `menuLayout(menu)` rather than inventing a projection scale; that removes an artificial fixture-only XR eye-plane exception without changing any assertions. Production source and Parent's pin/archive remain untouched. Use this final normal published92 pin. Build the combined source, then test cold VR/controller with zero MediaPipe/model/WASM requests; explicit Camera with immediate Tracking and live feed during real load; real error/Retry; ready while still visible without T-pose; Next into actual native calibration; ready-on-entry skip; Back/source change and the permission-pending Next/Back sequence; returning saved calibration/account gates. Capture actual wide/phone/XR fidelity through the Parent runner and record real model/browser/build results in the Parent matrix. Source custody is released after the explicit owned-file commit/push. Overall `kuszq` and `fz8cg` stay open for Parent acceptance.
