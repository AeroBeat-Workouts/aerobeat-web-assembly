# R4 observed failures and next executable corrections

## Exact observed failure

1. Actual fixed-arm GPU loop912 best056 is Flow .8311713446 / Boxing .8310777660, below .90 each. Production torso operator915 gives .8349034708/.8301996749. Real forward-knee/shallow-pelvis trial920 worsens Flow .8151761433, Boxing .8314738062. No forbidden contacts were reported. All trials remain retained.
2. Actual private cd53 traces show FOUR unexpected Boxing and FIVE Flow playing-null/invisible calls BETWEEN the passing assertion snapshots. Therefore31/31 assertions did NOT prove continuous visibility. All nine have playing/play/menu-closed, healthy device/context, and adjacent song advances160–245.333ms. Incoming nonnull opacity is .65 and those calls are visible. The earlier042 failure has no facade traces; its exact cause remains unknown.

## Expected behavior

One shared production body must match both locked B masks at IoU >=.90, with physical limbs/grounded stance. Normal replay must supply a genuinely current-song pose without transient hiding after scheduling gaps, while retaining150ms freshness, strict identity, raw inputs and original recordings/scores.

## Execution path

Fit: profile -> production SDF mesh -> explicit fixture bones -> uploaded production palette/vertex shader -> actual solid render -> locked mask comparison. Arms now use the actual fixed-length solver. Torso now uses the actual waist/chest midpoint operator, but independent anchors do not reproduce the whole production inference. Fixture legs still derive knee and ankle Y by forward kinematics; normal GhostActor149 solves to an independently held floor target, then aligns leg frames152. Thus fixture legs are NOT yet the same grounded production operator.

Replay: index4023–4025 permits the ghost for the observed state/menu, calls ghost.render(songMs), then facade307 hides on null. ghost-session55–67 starts an asynchronous sample. The preceding resolved sample time cannot exceed the immediately preceding render time. All nine adjacent jumps exceed150ms; the new promise cannot settle synchronously, so freshness line67 returns null. Next call sees the resolved current sample and restores visibility.

## Most likely root cause

The nine current replay hides are conclusively stale-cache suppression on the first render after a long song advance. This is not a device/style/opacity failure. The cause of the long scheduling gap itself is unknown. For silhouette failure there is no single proven shape cause: fixture/production leg-operator mismatch is observed, and must be removed before treating a fit as actual grounded parity. Restricted shape controls or unknown generated-reference projection may also contribute; neither is proved dominant.

## Alternative hypotheses

Replay missing data/opacity is contradicted by both current original parser replays:253Box/221Flow rows,12001 samples each,0null, all nine exact hidden times .65. Device/context/style is contradicted by1083deduplicated actual trace rows. GPU contention causing the scheduling gap is plausible but not measured.

For fit, head/calves/pelvic/arm residuals are visible in actual diff images. A single shallower pelvis plus forward-knee trial did not solve them. Camera/mask search is forbidden and is not proposed.

## Why previous fixes failed

Better anatomy alone cannot fix an asynchronous stale cache. Passing snapshots missed inter-frame suppression; 'no recurrence' was too strong and must be corrected. Offline valid sampling does not prove live freshness. Repeated coordinate fitting while independently scaling arms was not physical acceptance. Fixed arms and torso improved consistency, but the .92hipHeight/low-Flow-pelvis/knee-forward hypothesis920 lowered Flow IoU and is not adopted.

## Unknowns

The old042 hide branch is unknowable from its snapshots alone. Timing instrumentation would locate scheduling cost, but is not needed to explain the nine current nulls. Inspect the existing loaded-playback sampler contract to find the smallest way to obtain a genuinely current synchronous sample after loading, instead of guessing a new cache API. Inspect actual rig eye-height/floor/foot offsets before changing fixture legs; do not invent a floor. Profile-to-bind-scale parity must be checked before final runtime adoption, not assumed.

## Minimal reproduction

Actual cd53 private import -> complete real12s capture -> matching PB replay -> treatment traversal under existing concurrent GPU/QA load. Inspect adjacent trace rows after a >150ms song advance: null/invisible, then recovery. This is a demonstrated sequence, not a guarantee that every replay reproduces it. Paused rows remain visible.

## Proposed verification

For visibility, use the existing decoded original data and actual normal replay. Supply a real current-song sample before the guard, keep150ms rejection for truly stale asynchronous results, then verify zero unexpected playing-null calls during genuine traversal/stress and paused seeking, unchanged strict PB bytes/scores, and source regression coverage for large render gaps. For anatomy, use the SAME existing production leg solver/floor offsets in design fixtures, fixed .64/.72 lengths and actual frame alignment; retake BOTH actual GPU masks before any further anatomy claim.

## Recommended fix

First inspect/reuse the existing loaded recording sampler. Prefer a synchronous read from already decoded immutable local data after asynchronous load, with the current asynchronous fallback retained only where genuinely required. No freshness relaxation, fabricated frame, hidden stale pose, new public facade or new recording representation. For anatomy, replace the remaining design-only forward-kinematics leg construction with the existing production grounded IK; preserve raw head/wrist anchors and actual geometry/materials. Neither proposal authorizes publication.

## Debugging record

Problem: R4 fidelity fails; actual replay transiently hides.
Observed symptom: both IoU <.90; nine current playing-null calls after >150ms advances.
Root cause: replay asynchronous stale cache proved; dominant silhouette cause not yet isolated, grounded leg parity mismatch observed.
Evidence: actual912/915/920 GPU artifacts; current cd53 Flow/Box result traces; GhostActor131–152 and ghost-session55–67.
Failed approaches: stretched design arms, repeated shape-only fitting, passing assertion snapshots as continuous-visibility proof, unmeasured pelvis/knee hypothesis.
Corrective action: reuse current decoded sampler without async first-call lag; align design legs to actual existing production IK/floor.
Verification test: actual normal replay trace with no unexpected null, preserved strict bytes/head/tools, and paired actual GPU retakes.
Related files/components: ghost-session, loaded recording sampler, ghost-actor, design fixtures, existing shared observer and E2E drivers.
Remaining uncertainty: old042 hide cause, scheduling cost, optimal common anatomy and generated-reference 3D pose/projection.
