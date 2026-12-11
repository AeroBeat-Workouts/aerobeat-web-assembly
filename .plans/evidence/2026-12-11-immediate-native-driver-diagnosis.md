# Immediate native activation rejected by the old dwell latch

## Exact observed failure
The existing latest-game report fails `round5-first-vertical completed trigger hold enter-vr` on Root4dcd5966+/UIa868. Retained actual trace shows success at the product boundary: at8943.1ms the enabled, live, unblocked `enter-vr#18` is hovered and trigger press is requested; at9009ms/frame147 the native ray is pressed, `consumed` is that exact ID, its flash is1/removing=true, and route is Home. Trigger release occurs15008.7ms. The diagnostic attempt nevertheless remains consumed=false/input=null.

Files read directly: `/home/derrick/.cache/aerobeat-latest/runs/20261211-154119-game/game-vr.log` and `game-vr/round5-vr-flow-mouse-native.json`, especially2425–2470,2627–2697 and1111–1140. The final probe retains genuine measured geometry with honest fresh/tracking=false after XR owner cancellation. It records one hidden native DOM VR button, cssVisibleCount0; not an immersive-pixel verdict.

## Expected behavior
A genuine native press activates immediately without dwell/arming. The driver must require actual eligible native input and same-target consumption, but cannot require dwell-only state for this approved interaction. Genuine one-second calibration measurement is a separate requirement and remains strict.

## Execution path
The first vertical enters actual XR, genuinely measures with both controllers, releases grips, and hovers the enabled Continue target. `select()` requests trigger press. Native input consumes the target and its action reaches Home. The default test polls `attempt.input==='ray' && attempt.consumed`. `installNativeObservation` updates that latch only when `arm` exists and agrees with consumption. `arm` is populated exclusively from `s.arming`. Immediate activation has no arming state, so actual consumption is retained in rayEvents but rejected by the latch until the6-second test timeout.

## Most likely root cause
The driver applies the legacy dwell/hold arm prerequisite to immediate native select. This is directly supported by the exact native consumed ID/Home/flash frame and the source predicate around scripts/e2e-integration.mjs3755–3787. The product action did not merely appear ready; it ran before release.

## Alternative hypotheses
Logical disabled or missed native press are contradicted by native consumption/flash/Home. Loss of actual measurement before Continue is contradicted by measured/fresh/tracking=true at press. An unrelated route change alone would not prove activation, but the same native target consumption and flash are present here. Full callback attribution and physical timing remain outside this retained probe.

## Why previous fixes did not address this
Driver270 corrected initial active-XR entry guards and added passive failure facts; it deliberately did not change the independent consumption latch. UIa868 fixed common logical enable state, allowing the next stage to run. Neither change should be reverted because this new failure is a later test predicate.

## Unknowns
The exact new coherent Input862/app/Ghost build is not yet produced. Whether later navigation controls expose the same stale latch needs that planned genuine run. The two genuine webcam-measurement failures remain separate and unexplained; no assertion relaxation is justified for them.

## Minimal reproduction
On the retained4dcd/a868 first-vertical run, measure normally, release grips, hover Continue, and press the native trigger. Observe same-target native consumption/Home with no dwell arming, while the old attempt latch remains false. Do not rerun oldRC4 or fabricate readiness.

## Proposed verification
In existing driver tests, accept a fresh eligible native ray press plus actual same-target native consumption without an arming record. Deny absent consumption, disabled/blocked/removing targets, stale attempt/press, and held-target transfer. Preserve the separate mouse/wrist dwell and strict calibration oracles. Then run the existing genuine first-vertical check on the next coherent candidate; no route-only substitute or callback injection.

## Recommended fix
Change only the driver observation latch: retain existing real dwell path and add the actual immediate native press path with same-attempt, fresh press/release and target eligibility. Reuse existing public native state; do not change product input, add a debug API, force callbacks, lower a threshold, or accept route change/retirement alone.

```text
Problem: first-vertical reports failure after actual immediate Continue succeeds.
Observed symptom: native target consumed/flash1/Home at9009ms; attempt remains false.
Root cause: observer requires s.arming for immediate ray consumption.
Evidence: retained actual4dcd/a868 trace plus exact existing arm-only predicate.
Failed approaches: no attempted fix to this predicate;270/UI fixes cover other boundaries.
Corrective action: bounded existing driver latch correction only.
Verification test: fresh native same-target consumption with no arm; strict negative guards; next actual candidate.
Related files/components: scripts/e2e-integration.mjs; existing driver tests; public hands.onState.
Remaining uncertainty: coherent new-build run and separate webcam measurement reason.
```
