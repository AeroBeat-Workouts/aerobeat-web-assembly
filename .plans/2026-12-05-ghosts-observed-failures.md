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

## Dec5 04:32 ET — camera classification BEFORE product edits

Current original normal camera QA (`round4-original-sync05f-camera-seek-001`) passes41 snapshot assertions per mode but retains23 Flow/17 Boxing playing/play/menu-closed null calls after first visibility. Deduplication yields363/386 unique facade rows. All hidden rows have healthy device/context and actual renderSongMs equal requested song time; incoming frame is null, not zero-opacity data.

Read the original SHA256-matching camera JSONL recordings through the existing validating parser and camera source. A diagnostic-only parser storage seam was needed because the small unit store intentionally caps512 rows; no product store was added. Flow has2897ticks/1640inputs/952raw poses; Boxing uses its separate original capture. Sequential sampling in exact retained-call order AND cold source sampling agree at every hidden time.

**Classification:**22/23 Flow and17/17 Boxing hidden calls have genuinely available source poses (positive opacity). Flow positive opacity range .14759333432515423–.65; Boxing .571740001487732–.65. One Flow hide at4181.333333ms is legitimate and MUST remain hidden: selected tick4160ms refers to nose evidence566.5ms older than its wall timestamp; at requested time the evidence age is587.833333ms, beyond the existing500ms fade limit. Nose confidence itself is .99941158; this is frozen-evidence age, not low confidence. This observed legitimate null must not be counted as a replay regression or repaired by holding old data.

All retained hidden times (ms; rounded only for readability): Flow213.333,224,426.667,629.333,640,864,1376,1536,3221.333,3562.667,3776,4181.333(legitimate),4256,4565.333,5130.667,5141.333,5237.333,5397.333,6741.333,7274.667,8053.333,8608,8618.667. Boxing213.333,224,416,597.333,608,842.667,1504,3978.667,3989.333,4128,4320,5696,5952,6186.667,6922.667,6933.333,9994.667.

**Root cause and bounded repair:** streamed camera imports expose genuinely asynchronous `readRows`; `movementRows`, endpoint decoding and source sampling remain async even once rows are available. Thus the session can reject a stale cached result while a current valid result is pending. Several consecutive nulls occur only10.667ms apart, so these cannot all be explained by a single >150ms adjacent frame gap; pending-read/cache age also matters. XR current-song synchronous fix does not cover this camera contract. Existing parser already supports immutable legacy raw arrays, while streamed files retain the same original raw table representation in selected temporary storage. Load only the selected camera source's required original raw tables through existing bounded readRows batches before reporting ready, then reuse the same calibrated endpoint/interpolation/measurement-age logic synchronously. Preserve async loading/fallback, epoch disposal and150ms rejection, all original bytes and the legitimate age587.833333ms null. No new format, persistent store, runtime facade, renderer write or threshold change.

### Camera repair and source-boundary verification — 04:40 ET

Implemented selected-camera preparation using the existing readRows contract in32-row batches. Only ticks, inputs, equipment, equipmentHeaders and rawPoses are made resident for the active source, using the original raw row representation. Legacy decoded tables are reused directly. Selection/status-ready waits for this load and checks its epoch again; reset/off owns capture disposal during the load too. Both camera and XR now share the same synchronous binary-seek/four-endpoint sampler. Removed the now-redundant separate asynchronous seek/interpolation implementation. The existing sample-only camera API still returns asynchronous results for non-preloaded disk callers. No facade method was added, no old frame is held longer, and all150ms/500ms rules are unchanged.

Tradeoff: the active camera source's required original row tables now reside in memory rather than only a16-block row cache. This is what permits immediate exact arbitrary-clock and paused-seek reads; no normalized frame collection, extra recording format or new persistent store was introduced. The original temporary imported capture still owns its normal disposal.

Validation:122pass/0fail/1browser-only storage skip across existing ghost session/playback/head orientation/best-store/sharing and movement recorder/parser/source tests. New focused cases cover the affected timestamp set, immediate large advances and both seek directions, no render-time reads, immutable original rows, real pending readRows, inclusive150ms versus150.001ms rejection, pre-ready loading status and late-load generation disposal. Syntax and owned diff checks pass.

A read-only Node source-boundary replay used the actual original matching-hash gzip files, real parser/source, and the production session closure (parser's existing diagnostic storage seam, NOT browser OPFS evidence). All363 Flow/386 Boxing retained facade call times were replayed without microtask turns between render calls. All22+17 valid-data hidden times now return current positive-opacity data immediately. Flow4181.333ms remains null as required. There are zero render-time row reads;204/232 bounded raw-row reads finish before ready. Original bytes remain unchanged. No browser, hardware, SDK, fit/profile, QA runner or publication work performed. Parent owns actual built-camera playback and retained-trace acceptance; new observed nulls must still be classified against actual evidence-age gaps, not blanket-rejected.

Limitation of historical branch reconstruction: retained facade rows do not contain the session's sampledAt/pending fields, so exact per-call internal cache values cannot be retroactively asserted. The old camera adapter always returned a Promise; source availability versus incoming null proves the upstream async/cache mismatch for the39 valid-data calls, and the real asynchronous-read regression directly exercises the unchanged pending and150ms rejection branches.
