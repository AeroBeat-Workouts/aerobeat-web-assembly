# Native Camera tracking preparation in the calibration host

Owner06 under Parent467; Bead `aerobeat-web-assembly-9rqwm`, discovered from `kuszq` and `fz8cg`. Branch `menu-integration`. Approved12:32; Parent BUILD GO12:45 after freezing S1. Parent owns the SDK pin, builds, browser/model checks, fidelity, metrics and release documentation. No publication or installed acceptance in this slice.

## Approved behavior

Explicit Camera choice starts the same native model preparation alongside native camera permission and live video. Tracking never resets saved calibration or starts a T-pose/calibration loop. The existing bottom-right host Next begins actual native calibration only after genuine model readiness. Model already ready on entry skips Tracking and uses the existing native flow.

The host uses92's public `createCalibrationScreen({kit,menu},{model,actions})` tracking body, retaining its existing Back and Next. There is no second camera, CV pipeline or custom body layout. Progress is verified received/total bytes or indeterminate. The borrowed native feed requires positive dimensions and a real presented/decoded frame count; elapsed time is never a version. Before ready there are instructions only. Ready while visible adds soft upper-body advice, never a framing gate. Actual errors expose synchronous fire-and-observe Retry through native preparation.

## Delivered source

- Root `prepareBodyTracking`, `getBodyTrackingSnapshot`, `cancelBodyTracking` reuse the graph, native camera, lifecycle queue and exact lease generation. Preparation attaches the feed directly rather than calling the calibration-identity reset helper. Next hands off to the existing `requestBodyCalibration`.
- The host enters Tracking immediately on Camera choice, observes current native status/feed through its existing updates, and keeps account/profile work in the existing actual-calibration flow. Next changes the view before asynchronous native calibration begins. Back, source/route change and teardown invalidate preparation; existing VR, profile and returning gates remain.
- The thin SDK adapter owns its child screen separately from host chrome, exposes their current combined parts and removes structural replacement parts exactly once.

Only the existing Root calibration/video lifecycle, host setup routing, onboarding adapter, focused tests and this plan changed. No producer/vendor/pin/build/runner/theme/authored-selection changes. Foreign README, release fingerprint, release plans and build directories remain untouched.

## Validation

One bounded read-only QA reused child `adc17a12-de04-496e-8829-31d2002aa097`; registration was verified. It reproduced model ready + permission pending → Next → Back → obsolete permission settles starting a new camera/calibration. The native fix invalidates queued calibration requests even before a calibration state exists and checks that request generation before side effects and after awaits. A focused actual-function regression protects that sequence. No further QA chain.

Source-only results:226/226 tests PASS across native preparation, webcam-only lazy loading, native body-calibration facade, host calibration/profile/Continue and Round5 host suites. Two additional cases execute the actual public SDK tracking body through the thin adapter and PASS, including unchanged real-frame facts and exact child cleanup. JSDoc, public imports, component rules and `git diff --check` PASS. Controlled adapter/DOM ports are not actual browser/model or installed proof.

Existing current-SDK check gaps remain explicit: the full older onboarding suite has three failures (650-high/760-wide geometry expectations, XR width, and a missing Path2D DOM port); the held-Preview fixture fails before host execution because the current public kit requires `menu.app.scene.layers`. Assertions were not weakened and an exploratory renderer-port expansion was reverted. Round5 host Preview/calibration regressions pass. These failures are not claimed as actual browser regressions or accepted fidelity.

Source commit `43afb2b5a897bcdee846b936e52086f51bc83d55` is pushed on `menu-integration`; owned source/test status is clean and source custody is released. Bead9rqwm is closed for this bounded source delivery; Parent's actual integration acceptance remains open.

Live source acceptance is in owner session `06ce70bd-68e3-41db-86cf-8e88161b0dae`: retain the existing five `native-*` rows and add `host-camera-explicit-parallel`, `host-model-next-only`, `host-real-feed-progress`, `host-error-retry`, `host-cancel-handoff`, `host-preserve-native-gates`, `host-public-sdk-adapter`, and required `host-sdk-baseline-regressions`. The latter records the unresolved full-SDK check failures above rather than waiving them. Parent's built/installed/golden rows remain separate and open.

## Parent integration check

Parent's final normal shared-UI intake357 is published commit `5eb7c533a52e9e542a815b228bf3a45b12940455`, tree `e79d0f9079acb965ea1d3196214c23cba852c8b4`, containing the8da tracking contract plus pause-gap/glyph-padding fixes. Fresh-Node source checks against this final archive again pass226/226 primary checks and2/2 Tracking adapter cases. The same three older onboarding and held-Preview fixture gaps remain. The test kit now uses the public nominal `menuLayout(menu)` rather than inventing a projection scale; that removes an artificial fixture-only XR eye-plane exception without changing any assertions. Production source and Parent's pin/archive remain untouched. Use this final normal published92 pin. Build the combined source, then test cold VR/controller with zero MediaPipe/model/WASM requests; explicit Camera with immediate Tracking and live feed during real load; real error/Retry; ready while still visible without T-pose; Next into actual native calibration; ready-on-entry skip; Back/source change and the permission-pending Next/Back sequence; returning saved calibration/account gates. Capture actual wide/phone/XR fidelity through the Parent runner and record real model/browser/build results in the Parent matrix. Source custody is released after the explicit owned-file commit/push. Overall `kuszq` and `fz8cg` stay open for Parent acceptance.
