# VR hit haptics: native judgement to the correct controller

Status: Root and authorized renderer producer source corrections ready for Parent combined review; whole-producer pin/build and physical Quest confirmation pending. Owner06, Parent467 (`pico/session-4672642e-3b18-4eaa-b364-1df9269fb221`). Bead `aerobeat-web-assembly-fz8cg.13`, child of `fz8cg`, assigned06/in_progress in this Root ledger. Repository `aerobeat-web-assembly-menu-integration`, branch `menu-integration`.

## Current decision and next check

Reproduce the proven Root Great-tier mismatch with real native judgement output, actual Root dispatch and the actual renderer actuator method using only controlled WebXR actuator ports. Then correct only Root's hit dispatch semantics. Keep the existing before/after native-advance boundary and60ms duration. No speculative rate limit, queue, longer pulses or score/judge changes. Parent has been asked to route the actual SDK actuator promise rejection issue to its existing renderer owner; no snapshot edit or Root fork.

Announced Root ownership before writes: `src/index.js` native advance boundary3351–3355 (inspect/preserve) and `pulseXrHits`4411–4421 (minimal patch); no camera/calibration, knee3593–3704, WebFlow played-chart transform, integration app or menu edits. Leave shared index UNSTAGED for Parent combined review/commit. Only own new test/helper/this plan may be committed/pushed. Parent plan/README already dirty: do not append into their live edits.

Next check: every real newly emitted native hit produces the expected pulse request on exactly the event's required physical controller(s); Great1.0, other hits0.7,60ms. No miss/ignored/shadow pulse and no re-pulse on the next advance. Current-source build/browser/hardware/SDK server/model/paid actions are explicitly prohibited. Physical Quest confirmation remains pending, not inferred from these ports.

## Diagnostic report before product edits

**Exact observed failure.** Derrick15:08 reports VR Flow Great sometimes gives no controller haptic. Physical reproduction and which modifiers/controllers were in use are unknown. Source-observed deterministic defect: Root compares `judgement.result === "great"`, but current native `makeJudgement` produces `result:"hit", tier:"great"`. Therefore every genuine Great requests0.7, never the intended1.0. This proves wrong amplitude, not the entire intermittent physical symptom.

**Expected behavior.** Every newly committed native hit, irrespective of grade, requests a pulse on the actual required hand actuator. Great uses the already documented1.0 strength; other hits retain0.7; all retain60ms. Misses/ignored/shadow remain silent. Native judgement dedup remains authoritative.

**Execution path.** Root display frame snapshots `graph.gameplay.getJudgements().length`, calls real `gameplay.advance`, then `pulseXrHits(graph,before)`. Gameplay `recordJudgementAt` resolves a scoring tier, appends one immutable judgement and marks the event judged. Root resolves its event from the current render stream and dispatches `renderer.pulseXrHaptics`. Published renderer `renderer-facade.js:963` reads current PlayCanvas `app.xr.input.inputSources`, matches handedness, gets the native `inputSource.gamepad` actuator and calls `pulse` or `playEffect`. Actual PlayCanvas `XrInputSource` exposes both native `inputSource` and current `gamepad` getters.

**Most likely source defects.** Proven Root amplitude defect is confusing collision result with presentation tier. Root also reads only `event.authoredBeat` for hand selection; direct resolved events/canonical hand lists are discarded and fall back to both controllers. Its event selection should respect the actual resolved hand(s), including canonical explicit hands, without interpreting a knee endpoint suffix as the sole scoring hand. Native ordinary content mirror/Onehand already transforms authored beats before timeline resolution; no claim that these ordinary transforms are stale.

**Alternative hypotheses.** SDK async actuator rejection is independently real: `void actuator.pulse(...)`/`void playEffect(...)` discards its promise, so surrounding sync try/catch cannot handle rejection. This implementation belongs to the renderer producer; Parent routing requested. Fresh-source lookup already occurs per call; no cached actuator is present. There is no app pulse rate limit, in-flight promise lock or judgement-ring eviction in the inspected path. Overlap cancellation, duration perception, hardware rejection and controller reconnect behavior on physical Quest remain unknown; do not tune speculatively.

**Previous fixes.** None for this new haptic report. Prior camera commits are accepted and outside scope. No pulse duration/rate workaround attempted.

**Minimal reproduction and verification.** Drive the existing production XR equipment conversion/coordinator with reference-space controller movements; genuine native Great produces `result:hit,tier:great`. Feed the new judgement range through unchanged Root haptic method and actual renderer actuator method. Observe0.7 where1.0 is expected. Direct resolved single-hand events demonstrate both-hand fallback; canonical explicit hands must retain their actual list. Use actual PlayCanvas input wrappers and controlled actuator calls. Subsequent advances must not duplicate haptics. Reconnect port replacement must route later genuine hits to the new source, not old source. These are source-only API checks, not device-feel evidence.

**Recommended fix.** Read `tier` for strength, require an actual `hit`, and choose required hands from the current resolved event/beat rather than dropping direct-event data. Preserve the existing synchronous post-advance boundary, native dedup and pulse duration. Producer handles promise rejection at the actual actuator boundary without suppressing later requests. No framework/queue added.

**Remaining uncertainty.** The cause of the reported intermittent physical no-feel is not conclusively established. After normal producer intake/Parent combined build, Derrick must verify real left/right Great and Good hits, repeated/chord hits, deliberate misses, controller reconnect and pause/resume on Quest. Confirm felt hand and consistency; record rejection/unsupported conditions truthfully.

## Tasks

1. Diagnose and claim: complete; current README and active Parent plan read; exact file regions announced; producer owner question sent.
2. Native boundary regression and minimal Root patch: complete. Own `src/xr-hit-haptics.js`, `test/xr-hit-haptics.test.js` and this plan; shared index import/dispatch wiring stays unstaged. The helper is a small private translation function, not a new haptic queue or backend.
3. Relevant source/syntax checks: complete; see exact results below. Parent combined Root commit and normal renderer producer handoff are next; no additional research/QA chain or camera edits.

## Debugging record

Problem: intermittent missing felt VR Flow hit haptics.
Observed symptom: physical report; deterministic native Great request is0.7 instead of intended1.0.
Root cause: Root reads result instead of tier for strength; ignores direct resolved event hands. These are demonstrated source defects, not complete physical diagnosis.
Evidence: Root4412–4419, gameplay2441–2451/3068, actual renderer963, PlayCanvas native input getters.
Failed approaches: none.
Corrective action: focused native regression, minimal Root dispatch patch; producer-owned rejection handling via normal owner.
Verification test: real coordinator/XR conversion → actual Root dispatch → actual renderer method → controlled correct-hand actuator; source-only.
Related components: native gameplay judgement, Root haptic dispatch, renderer SDK actuator boundary.
Remaining uncertainty: real Quest feel, hardware rejection/overlap, producer repair/intake and Parent actual build.

## Final Root source handoff (15:35)

Product correction: `src/xr-hit-haptics.js` reads native `tier`, accepts only nonshadow `hit`, respects direct `hand` or canonical `hands` before type suffix, and retains ordinary private authored beats. Existing unknown-event both-hand fallback remains unchanged. No every-frame pulse, queue, promise lock, rate limit, duration change, native judgement/score edit or SDK snapshot fork. Shared `src/index.js` has only our new helper import and delegation inside `pulseXrHits`; the existing before/after `gameplay.advance` boundary is unchanged. Foreign index hunks in `prepareSession`/`selectGameplayVariant` remain untouched and unstaged.

Reproduction before Root wiring: genuine native Flow left/right Great was `result:hit,tier:great` but actually requested0.7 on BOTH controllers for a direct resolved event. Ordinary authored Boxing would also read the wrong strength. Five initial Root regressions exposed wrong strength/broadcast/duplicate actuator requests. Two initial Boxing fixtures lacked the existing measured-depth option and therefore missed; corrected the test port (`depth:true` for Boxing), not the judge or expected result. No claim that this fixture issue was a product defect.

After the minimal Root delegation:
- `node --test test/xr-hit-haptics.test.js test/xr-equipment-source.test.js`: **43/43 PASS** (11 new native-haptic cases +32 existing XR cases).
- New cases cover genuine Flow/Boxing left/right Great, native Good through canonical Boxing, required canonical Onehand/both-hand mapping despite opposite endpoint suffix, native wrong-direction miss silence, exact native dedup, both-/same-hand chords while earlier pulse promises remain pending, and replacement PlayCanvas input source on a later genuine hit. No score/judgement was injected. Public native renderer class and real PlayCanvas input wrapper are used; no renderer simulator.
- `node --check src/index.js` and helper: PASS. `npm run check:jsdoc`, `check:imports`, `check:components`: PASS. `git diff --check`: PASS.
- Also ran adjacent `native-continuation-feedback.test.js`: combined144 cases, **143 PASS/1 FAIL**. The one existing fixture fails at `host end/release and disconnected teardown restore default native HUD ownership` with `this.cancelBodyTracking is not a function`; its extracted teardown fixture lacks the current camera method. Our changes do not touch that method. No more camera changes were made. Full evidence is `.tmp/vr-hit-haptics-regressions.tap`. Do not claim the adjacent full suite green.

Parent next steps:
1. Review/commit the two owned index hunks together with the other owners' index work; helper/test/plan are the only files staged by this lane.
2. Producer owner routing resolved15:42: Parent authorized06 only `pulseXrHaptics`963 in `.mixed-engine-renderer` branch `review/014-quest-ar-c19`, Bead `aerobeat-web-renderer-2bz`;03 retains knee scene/DTO/caller. Two silent Promise rejection handlers now fix the demonstrated unhandled rejection while retaining lookup/fallback/per-call/boolean semantics. Producer7/7 PASS (before:3 PASS/4 unhandled-rejection failures), types/jsdoc/import/components/XR-mode source checks PASS. Newest16:00 authorization allowed the source commit because the facade had no foreign pending edits. Producer `adc5ff7` now includes the two handlers, after test/plan `36c31fe`, retaining03's `62d8d81`. Producer worktree is clean/pushed; Root index alone remains unstaged for Parent combined commit. Normal whole-producer pin follows coherent combined changes, not a Root fork. Producer record: `.mixed-engine-renderer/.plans/2026-12-09-xr-hit-haptics.md`. Root43/43 freshly rerun against its existing pin; no premature producer intake or combined/physical proof claimed. Current duration60ms unchanged; Great1.0/other true-hit0.7. A handled rejection is not proof of felt delivery.
3. After normal producer intake and Parent actual build, Quest: hit real left/right Flow Great notes and Boxing Good notes, verify only required controller(s) buzz; repeat chords/rapid hits, deliberately miss, pause/resume, disconnect/reconnect and hit a later note. Record missing feel/rejection honestly. **Physical Quest confirmation PENDING; no browser/hardware/server/model/paid actions taken.**

Live acceptance remains in worker06's existing tracker: prior Camera source rows/required full-SDK failure are retained as historical evidence, not deleted or waived for this new assignment. New Root-only source row is `vr-hit-haptics-native-root`; producer/physical acceptance belongs to Parent. Previous26c936bc Camera source evidence is not rerun or promoted to current haptic source/build proof.
