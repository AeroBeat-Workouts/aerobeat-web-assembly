# Actual native review Start failure —4 December

**Resolved,16:48ET:** SDK7a8d3a92 and assemblya6730e0c fix both observed contract/cache failures. Final060eb93c normal native five-cue/audio/gear/body/transport/restart passes on Pico and Spark. The history below is retained for the causal diagnosis; current results are in `2026-12-04-engine-native-qa.md`.

## Exact observed failure

Private build7670c466/e0078d0/d76cd9c/renderer1f0a9c2d/SDK8212b748 boots and imports the genuine15e09Easy package correctly. Its137-event Flow selection and all five authored windows load. Clicking the existing Play in VR button leaves the session calibrating, with no audio playback or sign captures. Native `lastError` is `{code:"authored_mode_plan_invalid",message:"Record contains unknown or symbolic fields"}`. The real browser result is `.tmp/engine-review-7670/result.json`; page/console errors, warnings and HTTP failures are all zero. This is not a five-event acceptance pass.

## Expected behavior

The approved v3 per-plan timing field and manual12→11→12 route must pass through the whole native consumer. Normal VR calibration/Start must then work with the unchanged real chart and audio. Closed records, full demand guards and older detected-route rules must remain intact.

## Execution path

The private-only bootstrap calls normal binary import, persisted library selection and `setAuthoredTransitionSelection`. Existing VR Start prepares both real streams and the five-window timeline. Assembly `configureAuthoredTransitionGameplay` passes `prepared.modePlan` directly to `graph.gameplay.configureAuthoredModePlan` (index.js332). SDK session-coordinator.js341 admits only `variant`, `initialState`, `transitions`. The loaded v3 plan now also contains the approved `cueDurationMs`, so `requireDataRecordFields` rejects it. Assembly's existing error handler records the structured error; XR never starts.

## Root cause and alternatives

Confirmed consumer contract lag: authoring/content support the new optional duration, but the SDK closed whitelist does not. Normal non-authored real304ea VR Start passed on the same engine/input setup. Thus unsupported IWER, missing audio and broken library import are contradicted. The earlier hypothesis of audio/package duration mismatch is not the reported error and is not the leading cause. No product fix has yet been attempted.

Code inspection also finds the next deterministic incompatibility: SDK heading-plan validation requires multiples of four cuts and the old right-side excursion sequence. The approved manual two-cut left/return route cannot pass that branch. This is a source-proven acceptance mismatch, not a speculative new feature.

## Unknowns and minimal reproduction

The root field rejection is resolved by the actual structured error plus the exact whitelist. Whether subsequent real mode/heading rendering and lifecycle work is still unknown. Minimal reproduction: serve the private normal build with the unchanged genuine five-event package, install existing IWER, click the existing VR button. Source-only fixtures previously used the older field/route shape and did not cover this combination.

## Proposed verification and smallest fix

Add the optional duration to the SDK's closed plans, validating a finite positive value and its exact cue-to-cut binding without accepting arbitrary fields. Admit the already-approved authored-only adjacent90° clock route ending at12; preserve old detected sequences and all selected-event safety checks. Add focused native SDK/bridge regressions for2400ms modes,600ms turns and the two-cut authored route, with malformed-field/route negatives. Then rebuild exact pins and rerun this same actual private Start/five-cue/lifecycle driver. Do not replace the genuine package or bypass the SDK.

## Debugging record

Problem: genuine review cannot Start in native VR.
Observed symptom: authored_mode_plan_invalid / unknown fields, calibrating at0ms.
Root cause: SDK closed plan whitelist lags approved v3 cueDurationMs; manual two-cut route also unsupported.
Evidence: actual structured native error, loaded five-window timeline, SDK341/388–410, assembly332–333.
Failed approaches: no product fix; first QA logger stringified the error, then raw structured capture identified it.
Corrective action: bounded owning-SDK follow-up, preserve closed boundaries and demand safety.
Verification test: affected source regressions, then the same real private native Start/five-state/lifecycle run.
Related files/components: assembly index.js; gameplay session-coordinator.js; .tmp/engine-review-7670.mjs.
Remaining uncertainty: subsequent real rendering, scoring/input, fidelity and physical Quest behavior remain unverified.

## Follow-up after the confirmed fix —15:20 ET

SDK7a8d3a92 and assembly regression985a18bc fix the first contract mismatch. Parent pins/build0d5cbdfc with final authoring7bf1625/contentf52a674. Full SDK tests and bridge/timeline19/19 pass, including unchanged genuine binary and accepted native source configuration. Actual new Vite build PASS1380modules/2.21s. The SAME normal browser driver now enters native VR, plays original212.91s audio, prepares all five events and rejects an attempted mid-run selection change correctly. The original structured Start error is gone.

A second real defect appears on the first paused transport seek across Flow→Boxing: console repeatedly reports `xr frame failed: TypeError: Equipment collider poses are invalid`, from renderer `normalizeColliderPoses` through native renderGameplayScene/renderGameplay/runXrFrame. The sign remains enabled with its previous BOXING frame after its end, because the render rejects before the sign update. Actual result/screenshot are `.tmp/engine-review-0d5cbdfc/result.json` and `failure.png`. The first actual BOXING sign screenshot exists, but the normal paused HUD covers it; this is not a readable golden pass.

Execution: normal VR Start→normal pause→seek intoBOXING warning works→seek just after136630.435ms changes native mode→render uses current Boxing presentation but cached XR equipment. Assembly renderGameplay3873–3876 prefers any cached two-pose XR array without checking its mode; renderer strictly requires both poses to match the current presentation (gameplay-scene-model653). The still-visible Flow sabers after the cut support the stale-mode diagnosis. Do not weaken that renderer check or replace data. Owning bridge must reconcile actual XR calibration/pose/cache with the absolute mode/heading after transport seeks, then rerun this same native flow. Continuous playback must also be checked; source-only calibration tests do not expose this cache lifetime.

No speculative product correction has been applied. Native pose details after the cut and the smallest bridge correction/regression remain the next inspection. Capture live normal-game screenshots for readability, retaining paused captures only as exact-phase native ink evidence; do not hide the existing HUD to manufacture fidelity.
