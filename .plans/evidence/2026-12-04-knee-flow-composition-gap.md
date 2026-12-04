# Flow knee composition: diagnosis before the source correction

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
