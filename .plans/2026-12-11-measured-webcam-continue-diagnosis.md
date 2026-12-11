# Measured webcam Continue: retained actual-run diagnosis

Owner:9f4bb0a7-ac0d-42fd-b597-9ead90eae6ab. Parent:session-4672642e-3b18-4eaa-b364-1df9269fb221. Bead:aerobeat-web-assembly-0ruxr.22. Read-only source/artifact diagnosis authorized December11 17:16. Parent's standing acceptance tracker remains authoritative.

## Decision and next check

The latest flat and webcam runs actually reached Home. The failed assertion requires a native dwell/arm witness that the actual tracked-camera mouse-click path does not retain. This demonstrates an observer/input-contract mismatch, not a failure to reach Home. Exact callback execution/payload was not recorded, so do not convert these observations to an exact-generation acceptance PASS. No demonstrated Root calibration consumer bug or SDK defect justifies a product patch or supplier intake.

Next owner/action: Parent and its driver owner decide the smallest approved click-aware passive observation at the existing native selection dispatch. Preserve exact ID, eligibility, trusted gesture and real post-callback route; do not accept Home alone, fabricate consumed state, force dwell while tracking or relax genuine measurement. No driver/product edit or new run is authorized by this diagnosis. Parent's independent selected-A4 P0/VR execution continues unchanged.

## Exact observed failure

Run /home/derrick/.cache/aerobeat-latest/runs/20261211-170051-game, test ca999169. Webcam metrics identify Root190ff7b6+, UI8b874ed, Input862f506, Rendereraf66d00 and Audio07a8773 (game-webcam/metrics.json:9–33). Genuine current measured webcam T-pose passes; `round5-startup exact-generation native Continue reaches Home` fails (same metrics:95–118). Flat fails the corresponding exact-generation assertion. The separate403 status.json error is not a Root/SDK stack or established cause; Parent reports872 fixed it17:10. Do not conflate this with the older1767 release or the old VR arm false-negative.

Artifact shorthand F = game-flat/round5-flat-flow-mouse-native.json; W = game-webcam/round5-startup-flat-flow-mouse-native.json, both relative to that run directory.

- F319–332: Next is camera-continue#23; final checkpoint is camera-continue#32 at9906.60000038147ms. Genuine measured webcam snapshot has fresh/tracking true and calibration ID aero-game-1-calibration-1.
- F213–294: trusted down at14360ms, up/click14490ms on native canvas, at1046/914 inside #32 bounds. Exact #32 is enabled, live, unblocked, show=want=1 before/capture microtask. Next frame it retires with want0/removingtrue/flash.8335, still enabled/live/unblocked.
- F1870–1903: frame159/ms14360 is setup-webcam; frame161/ms14542 is home. F2748–2767: final-or-failure is home/menu/guest/sessionidle; actual Home parts follow. This is not a failed Home transition.
- F1996–2098: attempt #32 starts14036.699999809265; latch consumedfalse/inputnull, no arm or consumed-target ID. The pre-dispatch click row is not an after-callback receipt. Its measured/fresh/tracking snapshot is healthy.
- W213–294: the same exact #32 trusted-click/eligible-target/retirement sequence. W1695–1819: actual Home by13040ms/frame142 and retained through final frame151. W1822–1925: latch consumedfalse/inputnull with no arm/consumption witness. W2574–2583: final routehome. W2865–2926: final genuine measured profile and calibrated input model remain; freshness/tracking true.
- Webcam retry repeats Home and missing witness. Its later pose age781.4ms exceeds trackingLossPause750ms, yielding live fresh/trackingfalse/idnull while measured profile remains (retry W2841–2902). That later sample does not negate the earlier Home transition or establish capture failure.

## Expected behavior

A real enabled final Continue after genuine measurement should use the existing native input path and navigate Home with the compatible browser-local profile. Acceptance additionally requires attribution to that exact generation, not merely Home. Mouse click is an intentional parallel native path while real camera wrists own hover; dwell is not required for this path.

## Execution path

1. scripts/e2e-integration.mjs3894–3917 observes Next #23, genuinely measures, captures final #32 before consumption, then calls existing select. The final exact-generation predicate is evaluated after this selection.
2. Driver2349–2380 checks actual hands.tracking. Without tracking it waits for mouse dwell; with tracking it sends a real native mouse click instead. Retained actual-pointer events confirm that branch.
3. src/menu/runtime.js imports Root's local createHands. src/menu/hands.js314–323 computes the real hit, assigns state.consumed, cancels arming and invokes hit.onSelect('click'). It does NOT synchronously emit an onState notification at this click dispatch.
4. Root onboarding-v2.js61–66,79 retains actual current-chrome/allowed guards; continue invokes app continueCameraSetup. app.js784–790 routes completed, non-tracking setup to finishCalibrationSetup. app.js945–962 verifies completed/notbusy and actual saved-compatible profile, disables measurement and shows Home. There is no demonstrated failed guard in the retained trace; actual Home and retiring #32 agree with this path. Exact callback payload/count is not recorded.
5. Subsequent hands frame update195–199 clears consumed when genuine wrist agreement does not match it. With both recorded hover slots null, onState can observe only null consumed/arm and Home. It is not a complete stream of click dispatches.
6. Driver3760–3768 assigns inputnull for tracked non-ray frames and only latches consumed for immediate ray or eligible arm. round5-checkpoint-witness.mjs3–20 separately demands an eligible exact-ID arming row followed by a later Home+consumed#32 row. Neither exists for these retained clicks. Therefore the assertion rejects them even though Home is observed. This is a different missing-input-contract case from the previously repaired immediate VR press path.

Git object comparison confirms current and ca999169 versions are byte-identical for native hands, driver and witness: hands73034979e9b1ed70b7bc9de8269ba64f36398bad; driver989ff18f929f20e31b87118d74e3e7d715a7dbe1; witnessb0715d5c4ed42d9af6b8d6c24a63af204c0e6b3f. This avoids attributing the retained failure to a newer driver edit. These Root input/observer sources are also common to the selected A4 candidate; this is not evidence that UI8b is required or that A4 has a calibration product defect.

## Most likely root cause

The failed acceptance predicate only represents dwell-style webcam consumption, while the actual driver intentionally used direct click under tracked wrists. Native click dispatch is not synchronously emitted to the frame observer; later wrist update may clear its transient consumed value before observation. The observed predicate failure follows directly from the absent required arm/consumed rows. Actual callback attribution remains unproved rather than rejected.

## Alternative hypotheses

1. Callback rejected by stale ID, disabled chrome, busy setup or missing profile: contradicted by exact #32 eligibility, its retirement/flash and actual Home immediately after click; callback payload remains unrecorded, so do not claim direct execution proof.
2. Later stale pose invalidated completion: contradicted by healthy measurement at click and actual Home; one retry's later truthful tracking loss is downstream.
3. UI8b-only failure: unsupported. Selection/observer behavior is Root-owned and shared with A4. No UI SDK error or failed public guard is retained.
4.403 status JSON blocked setup: no causal evidence; actual measurement/Home proceeded, and separate owner fixed this resource.

## Why previous fixes did not close this assertion

The held T-pose fixture repaired genuine measurement, which now passes. It did not change the click observation contract. Earlier immediate-ray latch repair covers real XR press edges, not tracked-camera clicks. Earlier app57/producer128/affected309 source passes do not prove this installed acceptance boundary. No previous product fix was retried here.

## Unknowns

The actual click callback payload/call count and exact native dispatch receipt are absent. Retired part/flash plus Home are strong temporal evidence, not a recorded callback receipt. Selected-A4 physical acceptance is owned by the running P0 lane, not supplied by these UI8b artifacts. Persisted profile across reload/account changes and broader gameplay are not tested by this narrow artifact.

## Minimal reproduction and proposed verification

Retained sequence: fresh guest Setup → native Webcam → genuine held-T-pose tracking → native Next #23 → actual measured calibration → enabled final #32 → trusted click while camera tracking → actual Home but no retained eligible-arm/consumed frame → exact-generation witnessfalse. Both latest flat and webcam plus webcam retry show this class. No new reproduction was run.

Before any code change, inspect/capture one existing native click dispatch with exact target ID and pre-dispatch eligibility plus actual post-callback route, without wrapping/replacing callbacks or changing pose/profile/selection state. It must distinguish accepted #32 from stale #23, disabled/current-generation rejection and unrelated automatic Home. Dwell/ray evidence stays separate. Parent must approve that bounded driver observation/change and any eventual single run; this lane does not start one.

## Recommended fix and ownership

No calibration consumer or SDK patch. Root driver owner should make the existing witness represent the already-supported native click path only after direct dispatch attribution is available. A blanket Home check or synthesized consumed event would weaken the gate and is not recommended. If actual dispatch evidence instead shows callback rejection, inspect its real guard/owner before proposing a product change. No SDK92 coordination is needed absent an SDK-owned demonstrated defect.

## Debugging record

Problem: measured webcam exact-generation Continue assertion fails.
Observed symptom: actual Home with enabled #32 retirement, but predicatefalse and consumedfalse/inputnull latch.
Root cause: observer demands arm/consumption frames absent from intentional tracked-camera click path; actual callback payload remains unknown.
Evidence: retained170051 F/W lines above; exact ca999/current source identities; native onClick lacks synchronous emit, frame update clears unmatched consumed, witness requires dwell arm.
Failed approaches: held-Tpose fixes measurement only; XR immediate-press latch and source suites do not establish click attribution.
Corrective action: no runtime/SDK/config/driver edit. Parent driver owner decides click-aware passive attribution, preserving exact ID and genuine measurement.
Verification test: approved direct-dispatch observation distinguishes accepted exact-generation click from disabled/stale/unrelated Home; no relaxed acceptance predicate.
Related files/components: src/menu/hands.js; src/integration/onboarding-v2.js; src/integration/app.js; scripts/e2e-integration.mjs; scripts/round5-checkpoint-witness.mjs.
Remaining uncertainty: actual callback receipt/count; selected-A4 actual P0 outcome. All runtime190/pins/foreign plans preserved; no new browser/hardware/actor/cloud/model/build/config/intake/test run.
