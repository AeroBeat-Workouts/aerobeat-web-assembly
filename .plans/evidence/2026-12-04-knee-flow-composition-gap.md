# Flow knee composition: diagnosis and observed resolution

## Resolution — Dec4, 12:49 ET

The approved minimal renderer fix resolved the observed Flow failure. Renderer0d254f1 removes only the Flow exclusion; the existing visual regression now enforces Flow/Boxing parity, single-hand/progress/Seated and unchanged negative safeguards. Assemblyc4b6da19 pins it with unchanged GPb8/content294. Existing source checks passed; the normal build passed1376modules/1.69s.

The ONE affected actual Flow VR Both Normal case then passed (job103 exit0, service14.072s). Normal binary import, persisted Flow/flow_colliders_v1 selection, upper-body modifier/local identity, real XR calibration and guarded Start reached shared native rendering and native hold/path scoring. Exactly one non-shadow Great hit at3328ms, center3317ms (+11), Score100/Combo1, noise[]. Parent inspected both actual images: normal Flow paired blue/green shields and trails/endpoint in preparation, then Score100/Combo1 without ghost legs or an ordinary-note substitute. The prior failed R1 image/result remain preserved, not retagged.

Raw result, two images, containment and independent absence are LOCAL `.tmp/knee-flow-r2`. Prepare SHA25654ad5372e1ccbde5a40b6ac3e76c55f705761fa1071d2ad9740ca060267c1ef5; scored04d08ec10481ab336b09e631cc92282a3730a22d4d17e83ec96efc6f319bfbdd. All77 actual startup IDs/threads had4–7 masks, cgroup8GiB before context. Exact unit/CG/all77IDs/profile/process/listeners absent12:34:34.812886ET; C4 released claim07238d4eeba541159b878cbd33f4e52e at12:36:43, both owners done, Center completion94c9f5bd accepted. No extra case/retry/carryover; no peak-memory claim from the systemd footer.

This is bounded locally built play with emulated XR controllers. New Flow camera/onehand/Seated, broader negatives/transforms and physical comfort/timing are not accepted by this one result. Native all-mode row remains pending with observed positive evidence, not full pass. Bead8 is closed for its explicit one-Flow-case scope. C4 approved the next private Flow+Boxing review build and review-index button; private build1377/1.82s is ready and handed to authorized publisher6364, awaiting actual HTTP publication proof. Public0.1.3 remains unchanged.

The four-repo search also filed non-blocking P3.10 (possible Flow expiry omission at a supported authored mode cut; contract/repro unknown) and.11 (old leg-row calibration wording). C4 accepted these as non-blocking; no speculative extra GP/UI patch was bundled.

## Preserved diagnoses before their respective edits

## Dec4, 12:03 ET — missing Flow visuals: diagnosis completed before renderer edits

### Exact observed failure

The ONE normal built Flow VR Both Normal case on app040828c5/GPb8/content294/renderer1f41 failed: `AssertionError [ERR_ASSERTION]: no native cue/trail objects`, scored-play driver161. Job60 exit1; service runtime9.859s. Raw `.tmp/knee-flow-r1/result.json`, actual failed PNG, containment and independent absence are LOCAL. Parent inspected the actual PNG: normal Flow lake, two sabers, Score0/Combo0, no knee shields; **not paused**. No contact/scoring pass.

### Expected behavior and execution path

The existing typed two-hand action should display its authored preparation cue and trails in genuine Flow, using the same shared upper-body sequence as Boxing. Normal import → actual Flow variant → knee toggle → XR calibration → guarded Start now succeeds. The runtime has canonical/bound/active knee counts1, inputKindxr, a distinct local composite identity and session playing565.333ms. Audio is active, visibility visible, lastErrornull, noise[]. Preparation is117–2117ms. Driver156–158 found the event in the app renderer frame and public gameplay sequence and deep-equaled them;159 confirmed no ordinary Flow target fallback;160 confirmed no fake knee collider. It fails only when checking the native renderer's model objects.

Assembly `src/index.js:3580–3584` forwards the gameplay sequence without a mode restriction and sets kneeEnabled from its length;3610 returns overlaynone. Renderer `renderer-facade.js:351` builds lastModel from buildGameplaySceneModel. **`gameplay-scene-model.js:250` constructs knee objects only when `frame.kneeEnabled===true && frame.presentation!=="flow" && frame.overlay!=="tracking_lost"`.** Thus genuine Flow is unconditionally excluded before rasterization. The matching legacy knee targets are intentionally removed from ordinary target motion at251–256, so there is no legitimate fallback visual.

### Most likely root cause and alternatives

The explicit Flow exclusion is a demonstrated sufficient cause of zero objects, independent of calibration quality or shader behavior. Parent independently read the source in the original clean renderer1f41 root after worker4f31's read-only trace. The existing `scripts/validate-knee-visuals.js:45` even expects Flow to produce zero objects, encoding the obsolete scope.

A stale renderer frame is possible in principle, but no amount of waiting can defeat this unconditional mode exclusion;565ms is not a preparation boundary. Missing measured progress does not suppress preparation cues: model625–640 skips inactive/missing hands, but creates cue, endpoint and trail for each active authored hand; progress is optional. Raster/depth/material faults cannot explain absent model objects. Prior camera input service being uncalibrated is expected in this XR case; the actual XR calibration is valid. The raw failure did not separately retain the full prepared object array/frame flags, so do not invent them. Existing source and passing shared-sequence assertions establish the relevant data path; the fresh positive model regression and next actual build will verify the correction.

### Why previous fixes did not finish the behavior

The app/content pair corrections enabled canonical Flow composition. GPb8 then removed the native configuration exclusion and now demonstrably allows binding/start. Those changes addressed real earlier barriers, but none altered this renderer restriction. Eight earlier Boxing positives did not exercise Flow; the old renderer test actively preserved Flow suppression. This is a later, newly reached boundary, not evidence that the GP fix failed or that its safety/clock rules need weakening.

### Minimal reproduction and proposed verification

Source reproduction: pass the existing valid shared sequence fixture to buildGameplaySceneModel with kneeEnabledtrue, presentationflow and no tracking-loss overlay. The obsolete condition yields zero target-owned objects; the same fixture under Boxing yields eight. Actual reproduction is the normal genuine Flow import/calibration/Start case above, without injection or relabeling.

Before another booking, update the **existing** visual regression to require Flow/Boxing target-owned object parity for the same shared sequence, including explicit single-hand/moving progress and Seated cases. Keep disabled/empty/inactive/tracking-loss/legacy negatives. Normally build the corrected pinned source, then ONE newly assigned actual Flow case must show native cues/trails and complete measured hold/path with unchanged native Great100 scoring and strict console checks. No new framework or broad green rerun.

### Recommended fix and remaining uncertainty

Remove ONLY `frame.presentation!=="flow"` from the existing model250 condition. Preserve enabled/tracking-loss guards, active-view validation, shared authored coordinates, paired raster state, no leg/ordinary-target fallback and all scoring/safety behavior. Use the original clean renderer branch and a new exact pin. No product edit has been made at this diagnostic checkpoint. Actual Flow scoring and physical comfort remain unverified; a later genuine case may reveal a separate boundary, which must be observed rather than guessed.

### Resource outcome and debugging record

New C claim4eb6597987f2422eace4f5363fe270c7 was released by C4 at11:56:16ET. Independent11:53:27.709 exact unit/cgroup/all99 startup IDs/profile/process/listener absence:true; local raw recovered before closure. Both owners got done. Center completion attempt was accepted by destination but timed out15s awaiting response; delivery is unconfirmed, no blind retry. No further remote or new booking.

```text
Problem: genuine Flow knee action starts but has no native cue/trail visuals.
Observed symptom: driver161 fails at playing565ms; active shared knee1, no native objects; actual PNG has no shields.
Root cause: renderer model250 explicitly excludes presentation flow.
Evidence: source condition; obsolete negative test45; driver158 shared-sequence parity; actual result/PNG.
Failed approaches: composition and GP admission corrections removed earlier real barriers, not renderer exclusion.
Corrective action: proposed removal of only Flow exclusion; preserve all existing safety/geometry guards.
Verification test: existing scene-model Flow/Boxing parity, then corrected normal build and one new actual Flow case.
Related files/components: assembly rendererFrame; GP sequence publication; gameplay-scene-model; renderer-facade; validate-knee-visuals.
Remaining uncertainty: corrected actual cue/scoring result and physical Quest comfort/timing.
```

## Historical: initial composition diagnosis

## Exact observed failure

The private-review builder found two explicit restrictions in frozen app0772/content8536. Assembly `src/index.js:210` returns the ordinary snapshot unless mode is boxing and the ruleset is boxing_collider_v1 or boxing_collider_vr_v1. Canonical `src/knee-timed-actions.js:31` rejects a nonempty Flow composition with `knee_timed_action_invalid`: “Knee drops require an ordinary Boxing collider or VR collider variant”. The parent read both restrictions. No genuine Flow knee artifact was built or run; this is an observed source exclusion, not a claimed new device failure. All eight earlier actual cases selected Boxing explicitly.

## Expected behavior

C4 requested a genuine Flow knee review using the normal theme and normal imported-content/Start path. Approved upper-body behavior must not be replaced by a Boxing wrapper labeled Flow. Valid Flow collider variants must compose the same canonical timed action while preserving ordinary Flow content, real chart identity, distinct local-only scoring identity, and the existing motion/safety gates.

## Execution path

A genuine binary package is loaded and its actual Flow variant selected. `composeSelectedKneeContent` reads the enabled knee setting and imported version2 knee plan. The assembly guard returns the untouched ordinary Flow snapshot before the compositor runs. Removing only that guard would reach `composeKneeTimedActions`, whose separate Boxing-only validation would throw. No canonical knee event can reach binding/native Flow gameplay through the existing path while either restriction remains.

## Most likely root cause

Two old mode/ruleset restrictions exclude the requested Flow composition. This is directly established by both conditions, not inferred from screenshot timing. The existing successful driver explicitly selects Boxing, so its success cannot expose this gap.

## Alternatives, ranked

1. Missing or malformed imported plans could independently produce no action. They do not explain the unconditional valid-Flow exclusion; a focused valid version2 plan test separates this case.
2. Native Flow binding/judging may impose another mode constraint. This is unknown until a real Flow action reaches it; do not preemptively change the gameplay reducer.
3. Rendering or browser timing is unlikely to cause this particular gap because composition exits before any action exists. The previous eight-case repair remains valid for its tested Boxing scope.

## Previous fixes

The clock and raster/readback repairs addressed observed Boxing failures. None changed the two Flow restrictions. No attempt has yet been made to fix this Flow gap; no blind retry or mislabeled Flow build was attempted.

## Unknowns

Whether the native Flow calibration/binding/judgement path accepts the composed action remains unknown. A normal new build and one genuine imported Flow knee through ordinary guarded VR Play is the next boundary check. Physical Quest comfort, other transforms and negative cases remain pending.

## Minimal reproduction and verification

Use a valid ordinary Flow snapshot (`mode:flow`, `rulesetId:flow_colliders_v1`) and a nonempty valid imported knee plan with knees enabled. Before correction, assembly preserves the ordinary snapshot and a direct compositor call throws the error above. The focused regression must compose that valid pair, preserve event/chart/hand/phase and local-only identity semantics, and continue rejecting mismatched mode/ruleset pairs. Existing Boxing composition checks must remain green. Then exercise one actual Flow import → library → calibration → guarded Start/VR Play with native timed contact and strict console assertions. Source success alone is not Flow runtime acceptance.

## Recommended smallest correction

Extend only the existing assembly dispatch and canonical compositor accepted-pair checks to genuine Flow/flow_colliders_v1, retaining the valid Boxing pairs and all other validation. Re-pin the corrected content source, normally rebuild, then make the actual Flow check. Change native gameplay only if that check demonstrates a further constraint. No new UI, action injection, wrapper relabeling, legacy fallback, relaxed phase/scoring/console rules, or stable publication.

## Debugging record

Problem: requested private Flow knee review cannot contain a canonical knee.
Observed symptom: assembly returns ordinary Flow; canonical nonempty composition rejects it.
Root cause: two explicit Boxing-only pair restrictions.
Evidence: frozen app0772 index.js208–210 and content8536 knee-timed-actions.js25–31; worker handoff .knee-private-review-c19/HANDOFF.md.
Failed approaches: none; previous eight-case successes were Boxing, not Flow proof.
Corrective action: accept the genuine Flow pair in the two existing gates, with focused regression coverage.
Verification test: valid Flow composition and mismatch rejection, then one actual normal-built imported Flow VR action.
Related components: assembly dispatch, canonical content compositor, existing review packaging and scored-play driver.
Remaining uncertainty: downstream native Flow behavior and physical comfort.

## Correction and first actual launch — Dec4

The two accepted-pair gates are corrected in app4a9b5d50 and canonical content2946623 (based directly on8536). The real-compositor assembly lifecycle regression passes12/12, including genuine Flow, both Boxing pairs and crossed-pair refusals. Content's admitted-Flow and unchanged retention/identity checks pass. Normal exact-isolated build455 passes1376modules in2.39s. These are source/build results, not a Flow contact.

The first approved Spark A launch did **not reach a browser context or game case**. App entry hashes matched the local normal build. Chromium then aborted with `Socket path too long` for `/home/derrick/aerobeat-c19-knee-flow-4a9b5d50-r1/tmp-knee-flow-r1/org.chromium.Chromium.mqcxbp/SingletonSocket` (110bytes). Service runtime469ms, ChromePID2716149, signalSIGABRT. No test result, preparation/scored PNG or startup containment proof was produced. Job470 collected exit1. This is a runner configuration failure, not evidence about native Flow.

No retry was made under that grant. Independent10:45:06.444552 ET observation confirms the exact service absent, its app.slice cgroup absent, known ChromePID/profile absent, no owned-root processes and neither36928 nor36929 listening. Raw observation is LOCAL `.tmp/knee-flow-startup-absence-r1.json`. C4 confirmed claim20c164c8a6a04ce0a3e47b7f9030be04 released10:46:05; both owners received done. Do not touch that remote assignment again.

The smallest correction needs **no source or helper edit**: supply the existing root parameter as fresh short owned `/home/derrick/c19kf2`. The same socket path becomes82bytes, below the108byte Unix limit. All four fully read helper hashes remain unchanged: runnerbf4bd2ee/native8df53972/launcher0fa00a33/observer0bc41505; syntax checks passed. Center grants NEW A10:55–11:05, compute stop11:01, independent absence11:04 and owner release/complete11:05. Require its NEW C4 native claim/assignment/live check and10:55 before any probe or transfer. Still exactly one normal-built imported Flow VR Both Normal case, strict console/scoring unchanged, no extra case/retry/installation/shared SDK copy.

The generic development console suite separately has a stale fake content getter and non-isolated dev resolution warnings, filed cj4yw.9. No full npm-check pass is claimed and no production fallback/filter is added. Its finally closes its browser and servers. The next meaningful product check remains the normal built Flow case above.

## Second actual attempt: a third Flow exclusion in gameplay —11:14ET

### Observed failure and expectation

Actual compiled4a9/content294 Flow VR Both Normal failed with `page.waitForFunction: Timeout 90000ms exceeded` at driver130, awaiting a kneeHandSequence in activeGameplayConfiguration. Result records checks[], noise[], frames[]. Actual failed PNG shows the normal Flow landscape/sabers and `Paused Score0`, not a knee. Expected: genuine committed XR calibration binds/publishes the canonical Flow knee, followed by guarded Start and native contact scoring. No contact/pass is claimed.

### Execution path and demonstrated constraint

App805–811 composes knees;837 configures ordinary content;879 defers explicit Start. After calibration,196–204 assigns prepared.bound, calls configureGameplayFromContent202, then would request XR Start203. Configure calls GP2150 before active configuration publication2152. Frozen GP18 session-coordinator.js2658 requires every knee action to have modeboxing/a Boxing collider ruleset plus the upper-body modifier. Genuine Flow necessarily throws knee_hand_variant_invalid during normalization2641, before configuration completes. Parent and read-only worker independently inspected this third admission exclusion.

### Likely cause, alternatives and unknowns

This gate explains a bound-but-not-installed knee: the rejected configure skips both active publication and explicit XR Start. App handleError5098–5106 stores lastError/emits an app event without console.error; noise[] does not exclude it. The run did not preserve lastError/calibration ID/prepared-bound state, so exact runtime error order and pause reason remain UNKNOWN. Prior pause or failed calibration could also block binding; the demonstrated GP exclusion still requires correction regardless. Ordinary GP initial calibration state is mode-independent. A later camera-default/audio-only lease pause is source-consistent but unproven; do not describe it as observed.

### Earlier fixes and minimal reproduction

The app/content pair fixes and real composer regressions do not invoke native GP normalization for a Flow knee. Prior eight actual positives were Boxing. Short root corrected the separate socket failure and reached this real boundary. Smallest genuine reproduction remains real binary import→persisted library→genuine Flow→knee choice→T-pose→VR Play. Raw result/failed PNG are LOCAL `.tmp/knee-flow-r1-recovered/`; image SHA296c3932207b42ba46aa62a42db13cd01c7212a145cc77753a1f60cbd549a11f. Containment is LOCAL `.tmp/knee-flow-r1-containment.json`.

### Verification and recommended correction

C4 explicitly approved11:11 the smallest GP pair extension: accept flow/flow_colliders_v1, retain both Boxing pairs and the upper-body modifier. Add focused real-GP valid Flow/mismatch/scoring regression, update GP pin and normally build, then ONE real Flow case. Hand GP source to71 for combined SDK. Capture existing lastError/native session/prepared versus active counts on future failures, not a new proof framework. No timing/reach/freshness/safety/scoring relaxation, legacy fallback or new UI. Owned GP worktree is clean detached18ebb/source tree272440ba; no product edit preceded this report.

### Resource result

New922e8 claim/live assignment verified;8GiB/all99 actual startup IDs/threads4–7 proved BEFORE context. Job486 became unavailable after runtime transition; no final job exit is asserted. Raw result/failed PNG/containment recovered LOCAL before release. Independent11:03:24.714927ET confirms exact unit/cgroup/all99startupIDs/profile/owned-process/listener absence. Correction: early messages called the list98; it contains99. Done BOTH owners; C4 confirmed OWNERrelease11:04:01. No further remote/retry on old claims.

### Debugging record

Problem: genuine Flow knees do not reach installed native gameplay.
Observed symptom: normal Flow binding wait times out; final HUD paused/score0.
Root cause: proven native GP pair exclusion; exact runtime error/pause order unrecorded.
Evidence: real result/failed PNG/containment; GP2658, app196–204/2150–2152/5098–5106.
Failed approaches: app/content admission was necessary but incomplete; short root corrected an unrelated startup limit.
Corrective action: approved smallest GP pair extension, focused native regression, new pin/build.
Verification test: real GP valid-Flow/mismatch/scoring plus one real imported Flow VR contact/strict console.
Related components: native coordinator, existing knee coordinator regression, assembly fingerprint/scored-play driver.
Remaining uncertainty: actual next Flow contact, prior pause/error order, physical comfort.
