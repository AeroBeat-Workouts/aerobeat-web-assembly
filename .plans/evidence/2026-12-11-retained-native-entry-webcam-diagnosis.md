# Retained native entry and webcam failures

Bead: aerobeat-web-assembly-0ruxr.15, a6f7a0b1 for Parent467. Existing plan: .plans/2026-12-11-shared-screens-release-candidate.md. Read-only diagnosis; no product/driver/build/browser/retry/device/model work. App belongs to9f, index to f324; pipeline checkout/driver isolation belongs to872.

## Exact observed failure and expected behavior

Two distinct failures, not one calibration regression:

- VR: `round5-first-vertical native part enter-vr is ready` fails7/8 after21s on actual db51a4ef+/UI5047760, matching driverdb51a4ef. Expected: once actual XR is active, proceed to genuine controller measurement, then explicit Continue. Do not require another entry action first.
- Webcam: `native webcam T-pose is genuinely measured and current` fails12/13 after131s on actual db51a4ef+/UI5047760. Native production video/CV readiness and initial Next already passed. Expected: genuine fresh/tracking measured webcam calibration with an ID, then exact-generation explicit Continue. This assertion must remain strict.

## Retained evidence

Base `/home/derrick/.cache/aerobeat-latest/runs/`:

| Artifact under base | Concrete state |
| --- | --- |
| `20261211-141256-game/game-vr/round5-vr-flow-mouse-native.json`222–265 | SetupVR consumed at3844ms/frame23; at4502ms/frame24 route setup-vr and xrVisibility visible. |
| Same3260–3460,3659–3776 | Final20229.2ms/nativeFrame535: route setup-vr, xr=true, XR requests1/ends0, gameplay session idle, no native error. enter-vr#18 exists but disabled (Continue); native calibration source xr/status pending at20237ms. |
| Same directory `failure-round5-first-vertical.png` | Inspected actual screenshot: immersive VR setup/ring, Hold a T-pose, disabled Continue, ExitVR control. Not a failed session entry. |
| `20261211-141256-game/game-vr-retry.log` | Same7/8 entry-readiness failure after20s; retained retry is not a retry performed by this lane. |
| `20261211-141256-game/game-flat/round5-flat-flow-mouse-native.json`192–199,9819–9932 | Initial Next#23 became final Continue#32, checkpoint8943.4ms, measured=null. Final129815.7ms/frame1936 remains setup-webcam; Continue disabled; native video active/readable, CV running with poseFrameCount400, no native errors. |
| Same flat JSON75–156 | Actual trusted click8920ms at1046,914 hit Next#23; next frame removes it. Failure is after native initial Next, not inability to click it. |
| Same flat failure PNG | Inspected: calibration ring still empty, Hold a T-pose, Continue disabled. |
| `20261211-141256-game/game-flat-retry/metrics.json` and log | Served4030bdd7+/UI5047760 (not db51), driverdb51; same measurement failure131s. Record exact build drift rather than claiming identical immutable builds. |
| `20261211-141256-game/game-webcam-retry/round5-startup-flat-flow-mouse-native.json`192–199,9820–9928 | Served4030/UI504, final nativeFrame1952, CV poseFrameCount414, checkpoint9208.7ms, measured=null. |
| `20261211-133218-game/game-webcam/metrics.json`, log and native JSON | Independent matching ca903ee2+/UIa2ceca2, driverca903ee2: same genuine measurement failure133s; checkpoint11071ms, measured=null; finalframe1965 and native CVposeFrameCount434. This predates UI504/db51. |
| `20261211-135058-rc/game-webcam/metrics.json` and native JSON192–199 | Served1767df83+/UI5ebed6b vs driverdb51; checkpoint9349.4ms, measured=null. Retained symptom is real but mismatched RC driver/build cannot establish a new latest-game regression. |

Important interpretation: top-level probe camera.session=false/poses0 reads legacy x.camera (driver2113–2115), not the native game CV. Use final startup.video/CV for native resource facts. CV poseFrameCount counts processed frames; it does not prove T-pose eligibility, detected landmark quality, adequate sampling rate, or current native calibration.

## Execution path and most likely root cause

**VR: demonstrated driver defect.** app.js chooseCalibrationInput930–932 calls enterCalibrationVr on native selection. enterCalibrationVr945–947 enters actual XR then requests calibration. Retained one request/zero ends and xr=true prove success. e2e-integration.mjs3796 uses `if (!nativeBriefMenu || !xr.active) select('enter-vr')`. For a nonbrief firstVertical journey, !nativeBriefMenu is true even when XR is already active. It therefore waits for an enabled entry target before reaching grips/held-calibration setup3816–3821. The already-active calibration presenter deliberately disables its enter-vr-keyed Continue until measurement. The driver waits for completion before supplying the genuine measurement stimulus. The brief-only double-entry guard did not fix the nonbrief path. This is not evidence against the XR-only both-button capture change; that stimulus was never reached.

**Webcam: genuine boundary failure, underlying cause not established.** Initial native tracking passes and Next advances to the calibration generation. app.js806–840 transitions trackingPassed and calls native requestBodyCalibration; Root1734–1794 owns handoff/camera/CV/calibration frame pump. Root1806–1826 processes current pose samples into Input and marks measured only when real calibration geometry exists. Driver3693–3707 observes the new Continue and records measured only when source webcam/status measured/fresh/tracking/ID are genuine. That observed measured record stays null. Exact failure may be in native owner handoff/cancellation, pose eligibility/freshness, or observer sampling; retained data does not distinguish them.

## Alternatives and unknowns

1. Webcam calibration never obtains eligible fresh T-pose geometry: consistent with empty ring and no measured record, but no retained final Input calibration reason or pose timestamps/landmarks proves why.
2. Native owner was cancelled/replaced or did not progress after tracking handoff: possible; running CV alone does not prove a live calibration owner. Retained lastAttempt.calibration idle/null was sampled BEFORE Next, not final state. Do not mislabel it final native idle.
3. Observer missed a transient valid candidate: possible but not demonstrated. Final disabled Continue and120s duration argue against a simple stable-success observation miss; final native calibration snapshot is absent.
4. Resource throughput/fixture problem: possible. Four hundred processed pose frames over the long window is not a freshness guarantee. No per-frame timestamp gap or eligible-landmark evidence is retained. No generic timeout increase is justified.
5. New VR held-buttons or UI504 callbacks caused webcam regression: contradicted by source branch separation and matching ca903/UIa2 failure before those changes. UI504 is A3 plus audio-close/song-change callbacks, not an entry/input redesign.

Admitted wrong RC target/driver identity and gitclean runner ENOENT are pipeline faults, not product failures. 872 owns checkout/driver isolation. No diagnosis here requires another build or duplicated pipeline repair.

## Minimal reproduction and proposed verification

Retained VR reproduction: nonbrief firstVertical → genuine SetupVR selection → auto-enter succeeds → driver waits on disabled premeasurement Continue. Smallest owner fix/check: apply actual xr.active guard to ALL initial-entry paths, not just nativeBrief; retain genuine held two-controller measurement and the final explicit Continue3823. Verify one request/zero ends before measurement, genuine measured/current snapshot, then Home. Do not invoke a second session or force readiness.

For webcam, no threshold or product fix is justified yet. Smallest next authorized check is ONE passive sample at the existing failed assertion in the pipeline owner's isolated matching build/driver run: game.getBodyCalibrationSnapshot(), native owner source/status/running, Input getCalibrationModel()/captureBodyMetrics(), latest CV frame timestamp and freshness, and native camera identity. Capture after Next and at failure, without changing pose/state/readiness. This distinguishes owner cancellation from real pose rejection/freshness and observer-only failure. No new retry/run was executed in this diagnosis. Preserve the genuine measured/current assertion.

## Debugging record

Problem: retained latest pipeline native entry and webcam measurement failures.
Observed symptom: VR disabled enter-vr readiness; webcam no witnessed genuine measurement.
Root cause: VR nonbrief driver ignores already-active XR; webcam root cause unknown.
Evidence: exact retained states/times/frames/builds above, actual PNGs and source paths.
Failed approaches: brief-only entry guard misses nonbrief; repeated long webcam waits do not capture missing native reason; wrong RC identities/ENOENT do not test latest product.
Corrective action: owner-generalized initial active-XR guard; webcam passive native/Input failure snapshot before any correction.
Verification test: same genuine measurement/Continue assertions on pipeline-owned matching build/driver; no fake readiness or relaxed thresholds.
Related files/components: e2e-integration.mjs3796/3693–3707/3850–3857, app.js806–840/930–947, index.js1734–1826.
Remaining uncertainty: webcam final owner/model/landmark timing; physical Quest acceptance and broader product flow remain unproved.
