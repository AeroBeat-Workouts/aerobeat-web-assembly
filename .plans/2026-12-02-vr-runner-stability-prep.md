# VR runner stability preparation for 0.1.2

Status: isolated preparation complete; ready for parent review, actual browser QA pending.
Parent plan: ../aerobeat-web-assembly-release-tooling/.plans/2026-12-02-release-0.1.2.md.
Beads: aerobeat-web-assembly-1swv, discovered from aerobeat-web-assembly-sndk.
Owner: runner preparation child 545c616d-df3a-4da0-bee8-173416f9a694; reports through parent result.
Branch: review/vr-runner-stability-0.1.2, based on e6da0d4.

## Theme runner portability — 19:11 ET

19:13 correction from actual Spark dependency inspection: root node_modules/iwer is absent, while root Playwright and the exact recorded camera fixture exist. The initial requested root-IWER choice in5312395 would fail there; supersede it with the existing VR runner's AEROBEAT_IWER override and sibling aerobeat-theme-frutiger-aero fallback. No new resolver, install or fixture copy is needed. This correction changes only the IWER expression/comment; all prior CPU flags and functional/golden checks remain unchanged. Syntax/diff and expression/path equivalence checks pass; actual browser acceptance still pending parent.

Bead aerobeat-web-assembly-xhhp, approved urgent isolated preparation only. Before-edit diagnosis: parent observed actual0833 theme-review failing immediately with module-not-found at review-e2e.mjs26. The script imports Playwright from a Pico-specific absolute installation, resolves IWER from a sibling theme node_modules, and launches Vulkan with enable-gpu despite CPU-only Spark allocation. Root cause is machine-specific runner dependency/renderer selection, not a failed product assertion. Expected: resolve installed candidate Playwright/IWER and use the existing VR runner's CPU SwiftShader flags. Minimal fix changes only these locations and their explanatory comment; all assertions/goldens/fixtures/5% unchanged. No prior repair attempted for this failure. Actual camera fixture remains the recorded MP4 in sibling aerobeat-input-camera-tracking/.testbed/assets/fixtures/flow/swings/left-and-right-hands/same-direction/lr6->lr12/flow_swing_lr6->lr12_repeat_04_take_01.mp4; ffmpeg transform/cache untouched. Parent must copy this exact owned recording to Spark if missing; no synthetic fallback. Verification: syntax/diff and source invariant check, followed by parent's actual theme-review on CPU-only Spark. No browser/install/Spark mutation here.

Theme preparation checks: `node --check design/theme-demo/review-e2e.mjs` PASS; `git diff --check` PASS; bounded source invariant check PASS (new runner equals HEAD except the three approved dependency/launch replacements and two explanatory comments; SwiftShader flags match existing VR runner exactly). Fixture source/ffmpeg cache, assertions and golden logic byte-for-byte unchanged. No actual theme browser pass claimed. Parent next: apply this separate commit, supply exact recording if absent, then rerun actual theme-review against candidate build on CPU-only allocation.

## Approved follow-up — 18:08 ET

Coordinator explicitly approved deterministic handoff capture at first actual chart event minus500ms, clamped to0 when the first event is earlier than500ms. Round the requested millisecond to the existing transport's integer resolution. Use real pause/seek/resume before the existing hit step; verify actual package and both clock owners at capture, await observed playing/audio after resume. Bead aerobeat-web-assembly-vftg owns this separate preparation commit, based on404c001 (parent applied prior patch as172010d).

Approved candidate reasons for parent's later actual browser recapture: handoff `fixed song phase; unchanged geometry/theme`; flat `approved m5ix.22 theme colours`. No golden bytes are changed here. Earlier paragraphs below describe the initial diagnosis and approval boundary, now superseded only for this bounded capture-protocol implementation. Existing geometry/functional checks, masks and5% remain unchanged.

Diagnosis before follow-up edits: live700ms capture has no stable audio/gameplay sample. Existing element.pause and enqueueVisualTestSeek + transportIntentTail align the actual owners and preserve paused state. No new API or model override is needed. The next actual check is parent test+handoff on the affected build when its browser is free.

Follow-up milestones: [complete] inline handoff pause/seek and capture observations; [complete] focused source/syntax checks; [complete] separate local commit preparation and parent handoff. No browser/Spark/install/publication.

Implementation: after all unchanged geometry assertions, pause through the element, find the minimum finite centerTimestampMs from actual content.resolvedEvents, seek via the real coordinated transport, then pitch/settle the view while paused. Before screenshot, require content/session package equality, paused_manual, audio not playing, and both owner clocks within1ms of the integer target. Restore view, await element.resume and audioSyncTail, then wait for observed gameplay and audio playing before the unchanged later hit step. No event, clock or package model is written directly.

Observation log prefix: `handoff floor capture:`. Requested fields: packageId, rulesetId, eventId, firstEventMs, requestedMs, clampedToZero. Observed fields: packageId, sessionPackageId, state, timelineMs, audioMs, audioPlaying. These are future actual-browser observations, not fabricated local values.

Follow-up validation: `node --check scripts/e2e-vr-visual-test.mjs` PASS; `git diff --check` PASS; `node --test test/xr-equipment-source.test.js test/theme-kit-gameplay.test.js` 29/29 PASS (source-only, reused existing main node_modules through a temporary link removed afterward; no install). Actual browser comparison NOT RUN. Parent must run affected journeys and record new candidates only from real captures using the approved reasons above. No golden bytes, masks,5%, product/runtime source or existing functional assertions changed.

## Initial decision and next check

Prepare only a small runner fix for the rest-pose sampling race. Do not apply it to the release candidate, change product rendering, repin goldens, add masks, change the 5% threshold, install dependencies, run a browser, or touch Spark. Parent owns actual test+handoff journeys when its browser is free. A source pass is not golden acceptance.

1. Complete: read README/release plan, isolate worktree, claim preparation Bead, trace failures.
2. Complete: persisted diagnosis before source edits; added a bounded observed-rest wait before the pause/exit buttons.
3. Complete: runner syntax and focused source tests pass; diff reviewed; isolated local commit prepared for parent review. No push/publication requested.
4. Pending parent QA: run unchanged pinned comparisons; approve any deterministic capture protocol/new candidate separately.

Documentation is this bounded diagnosis/handoff. No player documentation changes are needed for a runner-only preparation.

## Exact observed failure

Parent reports actual 0833ef4 full VR run 228/230, all functional checks passing; only flat-after-exit (7.02%) and handoff-track-floor (20.49%) fail the unchanged 5% golden gate. Preserved images are in ../release-qa-evidence/0.1.2/vr-0833ef4. I viewed actual/reference flat-after-exit: reference paused at displayed 00:13 with side pink/cyan sabers; actual at 00:10 with forward cyan/green sabers and gray handles. Parent observed handoff note-phase drift while floor geometry was the same. No browser reproduction is available in this assignment.

## Expected behavior

The exit journey must put controllers at rest, observe those poses in the real game, then pause and exit. A floor-join comparison must retain the actual floor/ramp geometry and compare a repeatable real package/song phase, not arbitrary elapsed wall time.

## Execution path

- journeyTest installs the swing timer, scores through hitRealNote, holds both controllers, captures vr-after-hit, calls rest, and immediately starts the two B-button pause/exit sequence.
- installSwingDriver.rest writes IWER controller transforms; this is not a consumed XR frame.
- Production runXrFrame calls pollXrButtons before runDisplayFrame. The B edge invokes pause, which synchronously stops the display loop before its first await. xrTestProductionFrame only consumes fresh grips while the session/audio are playing. Thus B can arrive before a rest input frame has replaced the held equipment.
- While paused, runXrFrame renders retained currentEquipmentPoses. Exit onEnd clears XR presentation/equipment and invalidates interaction, but a paused flat display loop is not restarted. A screenshot can retain the previous rendered equipment until another legitimate render-triggering control action.
- Handoff waits for the first icon, performs geometry reads, pitches the headset down, sleeps 700 wall-clock milliseconds, and screenshots a still-playing song. No package time is pinned.

## Most likely root cause

A real runner ordering race exists between setting the rest controller pose and pressing B. Source evidence: runner lines 687–688, production runXrFrame/pollXrButtons, pause, and xrTestProductionFrame. Wait for both real currentEquipmentPoses anchors to reach the existing rest coordinates before pressing B; do not fabricate model state.

There are independent reference/protocol issues. The flat-after-exit manifest still names build 9907a5d, dated December 1, while surrounding states were refreshed for December 2 m5ix.22 theme colors/geometry (3682fe3). The old pink/cyan reference is not proof that current theme cyan/green should be reverted. The floor sample is live and unpinned. Neither issue is solved by clearing a timer plan.

## Alternative hypotheses

1. Unconsumed rest pose before B: strongly supported ordering race; actual images are consistent, not runtime proof.
2. Stale flat golden theme/geometry: directly established by manifest history and reference colors; must be decided by Coordinator, not silently repinned.
3. Handoff song phase differs: strongly supported by uncontrolled live sleep and parent image review. Exact old clock is not in the manifest.
4. Lingering swing plan overrides rest: disproved for this execution path. hitRealNote already sets __swing.plan = null at line 584, before returning to journeyTest. Adding another clear at line 687 would not fix the reported cause.
5. Product floor geometry regression: parent saw the same floor; existing numerical geometry assertions passed. Actual future comparison remains required; no waiver inferred.

## Why previous fixes failed

No previous runner fix is applied in this assignment. Two full candidate runs reported the same pair of golden failures. A proposed plan-clear fix assumes hitRealNote leaves the plan active; exact source contradicts that assumption. Masks, threshold changes and recapturing at arbitrary times would conceal symptoms rather than control the sample.

## Unknowns

- Whether waiting for the consumed rest frame alone brings flat-after-exit below 5%; parent must run the actual journey.
- Exact fractional reference song times and package identities were not recorded in the golden manifest. A displayed 00:13 only identifies a one-second interval, not an exact seek target.
- Whether paused flat redraw needs separate source-owner repair rather than a capture change; diagnose from the next actual sample, do not edit product source here.
- Independent read-only worker 48b29c60-659e-434f-beef-8969e9827496 completed the artifact/history check. PNG first added in c33fd14 has no timing metadata; manifest has no exact package/time. Historical menu data identifies first map 9e9d (Dreams of an Absolution, Hard), not exact fetched/generated bytes. The original 8d4b66f capture logic also used the live700ms delay. Exact sample cannot be reconstructed from these artifacts. No browser or edits delegated.

## Minimal reproduction

On a slow emulated XR frame, set held equipment, set controllers to rest, then press B before the next production input frame. Pause can retain the held frame. Waiting for real rest anchors before B distinguishes this from a still-active timer plan. For floor drift, repeat the existing handoff journey with different renderer/network timing; the first-icon wait and subsequent operations do not constrain screenshot song time.

## Proposed verification

Source: syntax-check the runner and run existing xr-equipment-source/theme-kit-gameplay unit checks. Actual: run test and handoff journeys on the affected built page, preserve original candidates and metrics, inspect rest anchor log before B, compare both images at unchanged 5%, and retain any failure. No actual pass is claimed from source checks.

## Recommended fix and capture decision

Implement only the observed-rest wait now. Use a bounded predicate over the game's read-only currentEquipmentPoses and require both wrists near (-0.6, -0.7) and (3.6, -0.7). Do not catch-and-ignore its timeout.

Existing legitimate APIs for future deterministic sampling are element.pause(), enqueueVisualTestSeek(milliseconds) and transportIntentTail; drainTransportSeeks supports both real Visual Test and Play, seeks audio plus gameplay together, and preserves paused status. element.resume() resumes through the normal path. These are not direct model mutation. A floor sample could pause and seek the actual imported package to an explicitly chosen event-relative song time, assert both audio and gameplay clocks, screenshot the real geometry, then resume before hitRealNote. This changes the capture protocol (and may show a paused HUD). Exact original time cannot be inferred from the wall-clock delay alone. Require Coordinator approval of the chosen package/time/protocol and any new candidate reason before implementing or repinning it. Do not add notes masks or loosen tolerance.

## Validation and handoff

- `node --check scripts/e2e-vr-visual-test.mjs`: PASS.
- `node --test test/xr-equipment-source.test.js test/theme-kit-gameplay.test.js`: 29/29 PASS, source-only, using existing local main node_modules via a temporary symlink. Initial isolated attempt failed before executing assertions because web-contracts/web-gameplay dependencies were absent. No install was performed. Temporary symlink removed after validation.
- `git diff --check`: PASS.
- Patch changes only journeyTest: await real rest anchors (10s bounded timeout, no ignored failure), then use the unchanged two-B pause/exit path. No extra plan-clear, render API, fake state, golden, mask or threshold edits.
- Actual browser/golden check: NOT RUN (browser explicitly unavailable). Parent should first review/cherry-pick the local commit in its own controlled lane, then run `node scripts/e2e-vr-visual-test.mjs --local --journey=test,handoff` with the existing assigned browser connection/environment against the affected built pages. Preserve unchanged candidates, raw output and diffs. A rest timeout is a real failed journey, not a golden bypass.
- Floor capture change is deliberately NOT implemented: exact old sample is unrecoverable and an approved deterministic protocol/new candidate is required. Suggested reason for approval: replace a wall-clock-dependent live-song capture with a recorded real package/chart/time while retaining the actual floor/ramp geometry, existing masks and 5% gate.
- No avoidable architecture was introduced. The simpler option is the one local wait; a general capture framework or duplicate plan reset would not address the observed ordering issue.
- No scheduled-timer tool exists in this child; no polling/sleep replacement was created. Work is handed back through the parent result and no independent lane remains open.

## Debugging record

Problem: two existing VR goldens fail while functional checks pass.
Observed symptom: flat sample has held equipment/different clock; floor sample has different note phase.
Root cause: verified source ordering race before pause, plus stale flat reference and uncontrolled floor clock; actual causal contribution awaits browser QA.
Evidence: hitRealNote clears plan; runXrFrame polls buttons before consuming grips; manifest flat build9907a5d vs surrounding3682fe3; live700ms floor delay.
Failed approaches: none applied here; proposed duplicate plan clear is disproved.
Corrective action: await consumed rest pose; retain gates/references; propose approved deterministic sample separately.
Verification test: node syntax + existing unit tests; parent actual test/handoff golden run.
Related files/components: scripts/e2e-vr-visual-test.mjs; src/index.js pause/XR/transport; golden manifest.
Remaining uncertainty: actual visual result and exact legacy sample times.
