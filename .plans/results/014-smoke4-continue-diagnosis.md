# Smoke4: Continue races temporary tracking loss

## Exact observed failure

The genuine private build failed `trusted native click consumes camera-continue` in `.tmp/m14s4/product/014-smoke4-result.json`. Native first calibration succeeded at 28.083 seconds. At 31.572 seconds the trusted click reached the intended live target, but its capture-time `disabled` flag was true. The route remained `setup-webcam`. There were no page errors or forbidden network requests. This is not a completed Home, restore, Search, Preview or workout check.

Before reading the product, Parent reviewed the original return probes and validated all 231 checks, 24 lifecycle rows, 11 byte pins, complete source union, native invocations and exact closed-node cleanup. Claim9d6 remains held. Runtime4 is consumed and must not be retried.

## Expected behavior

After genuine calibration has been saved, one ordinary Continue gesture should take the user Home when the same native calibration is current. Temporary tracking loss must not manufacture readiness or require another T-pose. Native freshness, tracking, profile identity and ownership requirements remain unchanged.

## Execution path

`pollCalibrationSetup()` reads the native snapshot. In `app.js`, temporary non-current tracking sets `calibrationUi.complete=false` on setup routes. `webcamView()` also requires current native tracking to enable Continue. `onboarding-v2.js` updates the public button's enabled state and guards its callback. `finishCalibrationSetup()` independently requires current native calibration before calling `showRound5("home")`.

The normal mouse helper first resolves an enabled live target, then performs one mouse gesture with an 80 ms down/up interval. The passive click witness records target flags during DOM click capture, before the button action. It correctly rejects a disabled target; this check must not be removed.

## Most likely root cause

The host conflates completed, saved calibration with momentary tracking availability. Tracking is repeatedly lost and recovered after successful measurement. At 31.491 seconds the native status changed to pending/stale; at 31.572 seconds Continue was disabled; at 31.729 seconds the same measured calibration was current again. This directly brackets the failed gesture. The host clears completion and disables the button during that short loss, so the intended action is discarded.

Actual pending samples deliberately hide the public calibration ID while retaining the measured profile: hasCalibrationId=false and hasMeasuredProfile=true at30.228,30.309,31.491 and31.891 seconds. Identity must therefore be retained from the successful save, not read from a pending DTO. Recovery must expose that same saved ID under the unchanged host generation. The focused regression was corrected to this actual DTO shape before any new native launch; the preliminary, unfrozen build5 was not used.

This establishes the tracking/gesture race, not the cause of inference jitter. The native 750 ms freshness rule is not being changed.

## Alternative hypotheses

1. **Click misses or hits an overlay:** contradicted by the exact consumed ID, trusted event, live target and unblocked witness.
2. **Calibration was never genuine:** contradicted by native measured/current tracking, qualified T-pose checklist and measured-profile flags.
3. **Hover prevented navigation:** moving the existing pointer away did not fix the failure. Smoke4 still captured disabled Continue. Earlier late Home could have been a later hover activation; it is not proof of direct click success.
4. **Async teardown makes Home late:** not the leading cause. The actual finish function navigates synchronously after its native-current check; no teardown await appears on this path.
5. **Underlying CPU/screenshot/inference jitter:** plausible contributor to tracking age, but not established. Samples show repeated freshness losses and recoveries, not why they happen.

## Why previous fixes failed

The source4 pointer-away change removed a possible late hover effect, but did not preserve a valid user intent across tracking loss. The strict witness was correctly retained and exposed the disabled click. Another retry, longer timeout or relaxed pose age would not diagnose this host-state problem.

## Unknowns

We do not know the cause of inference-age jitter or whether its frequency differs on physical hardware. We have not completed Home/restore/Search. The next fresh affected-build check must retain the same native rules, fixture and original input deadlines.

## Minimal reproduction

Use the existing complete recorded camera fixture, genuine guest first-run calibration and ordinary native mouse controls. After measurement, perform Continue while native tracking briefly changes from measured/current to pending and back. Smoke4 records this sequence without pose or profile injection.

## Proposed verification

Exercise the actual extracted host functions with a saved genuine calibration identity, temporary pending tracking and later current tracking. Continue may retain an intent for that same identity/generation, but must not navigate while non-current. On recovery it must navigate exactly once. Cancellation, changed identity, changed generation and missing genuine completion must never replay the intent. Then exercise a fresh affected build using the unchanged single gesture and strict witness; do not reuse runtime4.

## Recommended fix

Separate saved calibration completion from live tracking. Keep Continue available only after the genuine saved identity has completed, and retain a requested Continue for that exact identity and existing generation during temporary loss. Finish only after the same native snapshot is current again. Clear the request on cancellation, replacement or navigation. Do not alter native readiness, add pose data, retry a click, extend deadlines or bypass profile validation.

## Debugging record

Problem: first-run Continue is discarded during temporary tracking loss.
Observed symptom: trusted exact-target click captured disabled=true at31.572s.
Root cause: host clears saved completion and disables Continue when live tracking briefly expires.
Evidence: pending31.491s → disabled click31.572s → same measured/current31.729s; actual host and button guards.
Failed approaches: pointer-away timing did not address tracking-state race.
Corrective action: preserve completed genuine identity and identity-scoped Continue intent; retain native-current navigation check.
Verification test: actual host functions across loss/recovery/cancellation, then fresh genuine native build.
Related files/components: app.js, onboarding-v2.js, immutable smoke4 driver and actual result.
Remaining uncertainty: inference jitter cause; fresh built and physical acceptance.
