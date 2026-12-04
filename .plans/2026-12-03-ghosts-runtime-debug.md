# Ghost runtime browser diagnosis

## 21:36 checkpoint — diagnosed before the next genuine run
**Product failure fixed:** ordinary Boxing identity has `recipe:null`. Client `copyIdentity` rejected it before any HTTP request. Backend canonical identity permits null but requires the key. Consumer4abecada now permits only null or the existing nonempty recipe text; other identity guards remain. Regression source checks:74 pass,2 existing browser skips. Rebuilt actual Boxing60700 subsequently allocates201, uploads and publishes200 on LIVE87.

**Upload observation:** the next QA check reported empty `uploads`, although publication succeeded. Authorized owner readback proves the actual private object is272497 bytes, SHA169b7c6d50eaa62527a16444060d5d1f5de885a1414bc9a02dde660f2c1d1dfa, exactly the real current export. The old observer conflated URL mismatch, absent CDP Blob body and observer exception; that exact branch remains unknown. Installed Chromium exposes a body only when CDP supplies postDataEntries. Do not infer corruption from unavailable request bytes. The helper now requires actual authorized object readback equality and retains the later actual Pro browser-download equality. It records safe branch/status counters, never private URLs. Old redacted S3 ERR_ABORTED remains unclassified. Future exceptions require the same current-object PUT, observed200, publication and verified readback; no general S3 error filter.

**Camera pause timeout:** current local Boxing completed, retained and replayed; then waitState timed out90s while still playing. The new async visibility predicate can return false before calling pause. Minimal installed-Playwright reproduction, under the browser lock: `waitForFunction(async()=>false, null, {timeout:500})` resolves false in39ms instead of polling. This explains why the first missing-pose gap skipped pause; it does not demonstrate a product pause failure. XR happened to satisfy the first predicate and passed. Corrected only the runner to poll awaited evaluation results in Node, preserving the same visible-pose/opacity condition and public pause call. Next verification is genuine complete Boxing/PB/pause/resume/Off plus LIVE Friend journey, not a simulated score or forced completion.

**Existing lifecycle scope:** the next runner also exercises the existing real Play seek only after retaining the natural completed run. The seek must remain ineligible for a new best, preserve the previous bytes and keep actual graph/gameplay/audio/camera/scene references. This covers the already-declared seek/isolation row; it does not fabricate completion.

## Exact observed failure
Built consumer b6c1f80e, real camera/CV with controlled landmarks, completed real Bad Hatter Play, saved/restarted the matching best and froze/resumed its transforms. Runner then timed out at e2e-ghost-play.mjs:246 waiting for `playing` after closing the Ghost Off menu. Actual session was `paused_manual`, reason `configuration_menu`, and ghost status was `Ghost off`.

## Expected behavior and execution path
Opening configuration pauses real Play and audio. Closing it recovers the retained webcam/CV. The athlete separately resumes manual pause. Existing `scripts/validate-bomb-core-browser.js:101–109` explicitly documents and exercises that public transport contract.

`setMenuOpen(true)` pauses with `configuration_menu`; closing calls `recoverPlayCamera()`, which starts camera/CV/frame loop but does not call gameplay.resume. The new runner incorrectly assumed automatic resume. It already uses public pause/resume correctly in its earlier isolated pause check.

## Most likely root cause
Confirmed runner expectation error, not a demonstrated webcam product regression. Both observed terminal state and existing contract agree. Correct the runner to await recovery and invoke the existing public resume transport after menu close, then require advancing music with ghost hidden.

## Alternatives and previous attempts
No previous menu fix attempted. Storage failure is contradicted by successful IDB admission, exact bytes after prior-recorder cleanup, ready source, and successful earlier pause/resume. A source seek is contradicted by unchanged eligible identity. XR menu recovery may separately request camera; this is not yet reproduced and must not be reported as confirmed.

## Minimal reproduction and verification
Real Play → open configuration → choose Ghost Off → close configuration. Observe manual pause, then public resume should produce playing/audio without changing score identity. Rerun the genuine built journey, including real media gates, rather than suppressing the timeout.

## Separate observed visual failure
Actual `camera-best-playing.png` does not visibly show the mannequin despite visible actor counters and real pose transforms. The earlier native renderer candidate used a blank background and unrealistic head height. Renderer worker is diagnosing real camera/framing/environment layering against the actual built page before editing. Counters alone do not pass visual acceptance.

## Debugging record
Problem: Off/menu browser journey timeout.
Observed symptom: paused_manual/configuration_menu after menu close.
Root cause: runner assumed auto-resume contrary to documented transport contract.
Evidence: failed actual camera result; setMenuOpen/recoverPlayCamera source; existing bomb-core browser test101–109.
Failed approaches: none.
Corrective action: await lifecycle recovery, explicitly resume through public transport in runner.
Verification test: real built retained-best camera and IWER journeys.
Related files/components: e2e-ghost-play.mjs; AeroGame menu/transport; renderer visual actor.
Remaining uncertainty at this checkpoint: actual XR recovery and missing visual actor were separate pending checks.

## Resolved actual checks — 18:55 ET
Camera R2 proves the complete flat actor over the real environment; no flat layer/shader fix was justified. Actual XR later exposed clipping at the left edge. Real IWER renderer projection reproduced this; XR-only root depth changed from−1.5 to−4.5, leaving flat unchanged. Production20cfb259/rendererc5 then passed its entire actual XR retained-best/restart/pause/resume/Off/cost runner. Parent inspected its complete visible mannequin/equipment. Earlier failed reports are not rewritten.

## Boxing camera fixture — 19:01 ET
### Exact observed failure
`page.waitForFunction: Timeout30000ms exceeded` at runner198, waiting for a real calibration ID. Actual session remained `calibrating`, ruleset `boxing_collider_knee_v1`, calibrationIdnull. Evidence: `runtime-20cfb259-camera-boxing/camera-result.json`.
### Expected behavior
A qualified measured T-pose must calibrate normally before countdown; do not bypass calibration or fabricate completion.
### Execution path
The runner selects Boxing, starts the real camera/CV/input path, and feeds numeric T-pose landmarks. Current game settings include knee work. The input service checks visibility plus level, straight arms before calibration. The fixture emits nose/shoulders/elbows/wrists/hips only.
### Root cause and evidence
The fixture omits both knees. Actual input `body-grid-service.js:1510–1513` requires both visible knees when knee visibility is required. The actual selected knee ruleset and the runner's complete points map explain why Flow passed but Boxing cannot qualify.
### Alternatives
A ghost failure is contradicted by the separate render-only path and normal calibration entry. Lost CV is less likely because the identical source lifecycle passed Flow and this input gate deterministically lacks required points. Actual post-fix measured checklist remains to be verified.
### Previous fixes
No Boxing calibration fix was attempted. Earlier transport/XR-readiness fixes addressed different observed runner assumptions and cannot supply missing knees.
### Unknowns and minimal reproduction
Reproduce by selecting Boxing with knee work and the current upper-body-only feed, then Start. Whether the full subsequent boxing swing driver scores adequately is still unknown; genuine whole-song judgements will decide that separately.
### Proposed verification and recommended fix
Add realistic numeric knee/ankle points to the controlled full-body fixture; retain all real calibration/media gates. Require a real calibration ID, normal countdown/Play and complete scored capture/replay. This changes test input only, not product calibration, score or clock.
### Debugging record
Problem: Boxing camera runner stalls in calibration.
Observed symptom:30s timeout; actual knee ruleset; null calibration ID.
Root cause: upper-body-only fixture omits knees required by the active mode.
Evidence: actual result, runner points map, input calibration visibility check.
Failed approaches: none for this failure.
Corrective action: provide full-body numeric landmarks, without bypassing gates.
Verification test: actual built webcam Boxing natural Play/retention/restart.
Related files/components: e2e-ghost-play.mjs; input body-grid calibration.
Remaining uncertainty at this checkpoint: subsequent Boxing scoring and actual replay/fidelity.

## Boxing target driver — 19:09 ET
### Exact observed failure and expected behavior
The complete unseeked Boxing song now calibrates and ends naturally, but score0/hits0 with193 judged misses. Positive real judgements are required by the existing runner; do not inject score or drop that check.
### Execution path and root cause
The webcam driver selects only `authoredBeat.type === 'note'` with `hand`/`placement` (Flow). Boxing instead uses `straight_left`, `hook_right`, `uppercut_left`, etc., with spatial target cells. Thus its target arrays stay empty and both wrists rest outside the lane throughout the song. Existing project `e2e-vr-visual-test.mjs:454–468` already handles the actual Boxing type/hand/cell and height mapping.
### Alternatives and previous fixes
Missing knees was a separate confirmed fixture fault; supplying knees fixed actual calibration and yielded a complete176s run. Wrong Boxing motion speed/height may remain after target selection is corrected, but cannot explain the current empty arrays. No scoring/product fix has been attempted.
### Unknowns and minimal reproduction
Selecting Boxing with the current Flow-only target filter reliably produces no driven attacks. The actual positive-hit behavior after correcting the filter remains to be measured.
### Proposed verification and recommended fix
Reuse the existing project Boxing event recognition and height mapping in this numeric webcam driver. Assert recognized targets and observe real positive judgements early, then retain the complete natural-song/record/replay checks. Do not change the judge, clock or product calibration.
### Debugging record
Problem: controlled Boxing run scores no hits.
Observed symptom: natural completed176s;193 judgements;0 hits/score.
Root cause: Flow-only fixture ignores every Boxing attack type.
Evidence: actual r2 result; runner note filter; existing project Boxing target driver.
Failed approaches: knee fixture correction fixed calibration, not this independent issue.
Corrective action: reuse existing actual Boxing type/hand/cell/height mapping.
Verification test: positive real Boxing hits, then full normal capture/replay.
Related files/components: webcam pose feed; e2e-vr-visual-test target mapping.
Remaining uncertainty at that checkpoint: positive scoring and visible held-glove replay after correction.

## Resume observation race — 19:25 ET
- Exact failure: r3 completes positive Boxing judgements, retains/restarts the real best, displays gloves and freezes pause correctly; `resume follows real advancing music` fails because its returned snapshot is hidden at4704ms, although the preceding visibility wait succeeded.
- Expected behavior: accept a same-observation advancing-clock, visible, mode-correct frame. Missing measured samples must still hide truthfully.
- Execution path: waitForFunction observes visible → separate CDP snapshot runs later → source's real stale-pose fade expires between calls. Trace shows visible opacity.052 at4682ms followed by null at4704ms. Live CV inference takes~500ms and recorded measured gaps are real in this emulation.
- Root cause: non-atomic runner observation, not a demonstrated pause/resume product error. Clock is advancing, camera/CV remain live and mode/key are correct. Rendering the next missing sample is intended.
- Alternatives: corrupted capture is contradicted by byte equality and valid matching replay/pause; a source regression is contradicted by actual trace transitioning correctly. How often emulated source gaps occur is not claimed to represent physical vision performance.
- Previous fixes: waiting for visibility removed the arbitrary first-frame assumption but still left a second-call race. Knee and attack fixes now pass real calibration and positive whole-song scoring.
- Unknown/minimal reproduction: a visibility wait followed by a separate snapshot near fade end races under heavy CV. No claim of continuously visible replay through missing poses.
- Proposed verification: poll actual complete snapshots up to the existing15s bound, return one satisfying the existing full assertion atomically, and keep every original clock/mode/source condition. No staleness or scoring threshold changes.
- Recommended fix: use that snapshot polling in the runner and friend replay helper. Retain failed reports; confirm actual paused screenshot for stable visual evidence.

Problem: resume runner visibility TOCTOU.
Observed symptom: wait sees visible, following snapshot sees correctly hidden stale pose.
Root cause: separate browser observations across a frame transition.
Evidence: r3 trace4682→4704ms, positive whole-song/byte/restart/pause checks.
Failed approaches: visibility wait alone still raced.
Corrective action: bounded atomic snapshot polling, not product rendering changes.
Verification test: actual built camera/VR PB and friend replay.
Related files/components: runner resume assertion; friend helper snapshot assertion.
Remaining uncertainty: final full runner/API/fidelity results.



