# Chosen-hand regression diagnostics

## Exact observed failure
`npm test` in `.accessibility-gameplay` passes checks and first ten validation scripts, then `validate-boxing-collider-scoring.js:750` expects `/exactly one left and one right wrist pose|current measured evidence/u` but receives `Equipment poses must match the selected run's measured hand roles`.

## Expected behavior
Default two-hand runs must retain their strict two-pose boundary and established error text. Chosen-hand runs accept exactly their selected measured wrist.

## Execution path
Boxing malformed-pose negative → coordinator.advance → validateEquipmentPoseFrame → new requiredRoles length guard → correct equipment_poses_invalid code, changed human text → assert.throws regex mismatch.

## Most likely root cause
The implementation changed the default error wording while adding the optional role count. The observed exception and regex prove an error-text compatibility regression, not incorrectly accepted malformed equipment.

## Alternative hypotheses
Incorrect one-hand admission is less likely: both new genuine one-hand hit tests passed. A later failure remains unknown until this assertion is corrected.

## Why previous fixes failed
No previous corrective attempts. This is the first full source suite following the initial role-boundary change.

## Unknowns
Later suite results are not available because Node stopped at this failure. Rerun npm test after preserving default error text.

## Minimal reproduction
Run node scripts/validate-boxing-collider-scoring.js with the initial chosen-hand boundary implementation.

## Proposed verification
Keep the existing negative assertion unchanged. Preserve the old message for two-hand requiredRoles; rerun the Boxing script and the complete suite. New chosen-hand tests remain independent.

## Recommended fix
Use conditional error wording: existing text for the default two-role case, selected-hand text for one-role cases. Do not weaken the validator or test.

## Debugging record
Problem: default error compatibility.
Observed symptom: throws regex mismatch at Boxing validator750.
Root cause: unconditional new error text.
Evidence: original expectation and actual exception above.
Failed approaches: none.
Corrective action: preserve old two-hand error text.
Verification test: npm test, including existing negative assertions.
Related files/components: session-coordinator.js / validate-boxing-collider-scoring.js.
Remaining uncertainty: resolved; complete gameplay npm test passed.

# Actual built startup: wrong renderer baseline (16:33 ET)

## Exact observed failure
First remote built VR case times out waiting for graph after60s. Independent unmodified-CV page probe finds `lifecycle:error`, `graph:false`, `lastError:{code:assembly_error,message:e.setGameplayTheme is not a function}`. Actual screenshot shows debug setup only, not initialized world. No accessibility action/import occurred.

## Expected behavior and execution path
Page loads `<aero-game>` → connectedCallback → serviceGraphFactory → applyThemeKitGameplay(renderer, settings) → renderer.setGameplayTheme. Constructor catch records error and tears down graph, so the runner cannot proceed. The accepted assembly baseline requires the theme gameplay API.

## Root cause and evidence
The isolated stack reused canonical rendererc0a94f3, which predates setGameplayTheme. Canonical source contains no such method. Existing cf2d67b adds it; accepted VR-height-fix445e1d includes it. Integration owner explicitly confirmed intended0.1.3 renderer EXACT445e1d18801c522f1ce1a6e6ffc12d54ec23d0ba, which their Vite config git-archives rather than consuming canonical node_modules. Existing .vr-height-fix renderer worktree is exact/clean and README28 documents the required API. This is a source tuple mismatch, not a missing accessibility-method stub.

## Alternative hypotheses and previous attempts
WebGL startup, IWER injection or modified audio/input could cause later failures, but cannot explain this concrete missing renderer method. A second page without IWER reproduces the same error. No speculative code fix was attempted. Build success alone did not expose ABI mismatch; real startup did. One diagnostic metadata command ended1 because a relative readlink path was wrong; exact renderer HEAD/clean status/ancestor checks before it succeeded. Use absolute paths for correction.

## Unknowns and minimal reproduction
Unknown whether later runtime boundaries pass after correct baseline. Smallest reproduction: load frozen signed game and read g.lastError/g.lifecycle; no camera/content/start needed. The initial new-modifier implementation has not yet been reached.

## Proposed verification and recommended fix
Point only own stack sibling and own runtime node_modules renderer links at exact clean accepted445e1d. Keep build/provenance guards intact, rebuild signed snapshot, restart own frozen server, repeat actual page startup and then the same VR journey. Never patch/stub theme API or alter foreign sources.

## Debugging record
Problem: built graph startup.
Observed symptom: e.setGameplayTheme is not a function.
Root cause: renderer canonicalc0a94f3 used instead of intended445e1d tuple.
Evidence: real lastError, source API absence, exact integration-owner pin.
Failed approaches: initial build used canonical nonchanged dependency; no code fixes.
Corrective action: restore intended accepted renderer dependency only.
Verification test: actual built startup then same chosen-hand IWER journey.
Related files/components: stack renderer links, friend build source manifest, assembly theme-kit startup.
Remaining uncertainty: renderer tuple correction passed actual startup and import/compose/calibration/audio boundaries below.

# Actual chosen-hand scoring: assembly still demanded two poses (16:41 ET)

## Exact observed failure
Corrected build reaches real IWER Play with selected left only, seated shoulder.934m and head1.2m, native node/clock rate.75. Actual chosen-hand hit phase gets no judgement/score; session clock advances while gameplay timeline stays0. lastError is equipment_poses_invalid: Active collider evaluation requires exact equipment poses. xrEquipment contains only real left_wrist.

## Expected behavior and execution path
xrPlayFrame admits selected real controller → resolveEquipmentPoses returns one selected pose → renderer loop should forward it → gameplay requires that selected role. Instead index.js2377–2379 retains/forwards poses only when length===2, and omits equipmentPoses when the count is1. Gameplay correctly rejects missing active evidence. This explains both the exact error and frozen judge timeline without audio failure.

## Root cause, alternatives and previous attempts
A leftover assembly transport count gate was not generalized with the gameplay role boundary. Source tests exercised the service directly and therefore missed this actual assembly loop. Wrong controller role or synthetic evidence is contradicted by real frame containing left_wrist and inactive disconnected. Renderer mismatch was separately fixed; no fix for this newly reached scoring gate has yet been attempted.

## Unknowns and minimal reproduction
Unknown whether real selected-hand swing scores after forwarding. Minimal reproduction is current remote VR/Flow/left case; public API/import/calibration/rate assertions already pass. One404 resource is separately recorded, not yet identified.

## Proposed verification and recommended fix
Replace only loop's length2 fresh/held pose checks with required measured roles derived from the ACTIVE gameplay variant (one chosen role, or both default roles). Check roles as well as count so stale opposite-hand pose cannot pass fallback. Keep gameplay strict validation, current evidence, pause safety and existing default two-hand behavior. Add focused regression to existing workout helper test/assembly check, rebuild frozen source and rerun exact real journey.

## Debugging record
Problem: chosen-hand actual scoring stalls.
Observed symptom: equipment_poses_invalid, timeline0 while music advances.
Root cause: assembly renderer loop drops non-two-pose frame.
Evidence: index2377–2379, real lastState and selected left frame.
Failed approaches: none for this gate; service-only tests did not cover assembly forwarding.
Corrective action: role-aware fresh/held forwarding, unchanged strict judge.
Verification test: actual same IWER target hit and XR score increase, selected-hand safety after loss.
Related files/components: assembly index render loop / runtime modifier helper.
Verification: assemblyc02e9a6 pushed,32 focused tests passed including exact active-role helper negatives. Actual corrected frozen build e6b6346167b834af44618ff9 passed software Quest2/IWER Flow-left and Boxing-right: selected genuine controller hit authored target, positive XR partition, inactive disconnected, selected-loss audio/safety freeze, pause/locks/reset. Both cases have zero page/console errors. The404 was the runner's own optional fetch of nonexistent version.json; removed that request without suppressing errors, actual module URL still recorded. Runner83e03b74 pushed captures raw untouched-camera frame/calibration/equipment roles. Static camera Flow-left calibrates/plays but model infers masked right wrist; webcam hit/loss not proven. Full final REF-04/pitch/UI/public checks remain pending, not a count-gate uncertainty.

# Final-build pitch runner precondition (17:40 ET)
## Exact observed failure
Final Flow/right build858708d2 passed genuine hit/XRscore, native1.25 pitch flag/clock ratios, pause/selected loss/locks/reset. Only new probe failed: `Pitch probe requires an actually stopped gameplay session`; before.session is calibrating while before.audio.state is stopped, position0, lease released. Evidence final-vr-flow-right-1738/results.json812–925; zero browser errors.
## Expected behavior
The isolated service probe must begin and end with a genuinely stopped gameplay session, original source/lease restored. Do not weaken that precondition.
## Execution path
Runner g.stop → setWorkoutModifiers(defaults) → configureGameplayFromContent(false) → fresh configuration puts session into calibrating → runner immediately invokes pitchProbe, which correctly refuses before changing audio.
## Root cause
The runner assumes Stop remains the session state after content/default reconfiguration. Actual snapshot proves it does not. This is a test setup ordering defect, not pitch playback failure.
## Alternatives
Native audio/source failure contradicted by first actual song rate/clock pass; WAV pitch remains unknown because guard prevented execution. Stop failure unlikely: audio stopped/released and default reset succeeded; configuration is the intervening action.
## Previous fixes
None for this new probe; source-only syntax checks could not expose actual lifecycle state.
## Unknowns
Whether actual440Hz native samples preserve pitch and source/lease restore succeeds after reaching proper stopped state. Same real rerun resolves both.
## Minimal reproduction
Run legal selected-hand journey, Stop, default full-record setter, then isolated probe. Snapshot shows calibrating/stopped-audio split.
## Proposed verification
After reset, explicitly await public g.stop again and inspect unchanged strict stopped-session probe assertions. Repeat genuine Flow/right; do not replace or inject session state.
## Recommended fix
One extra public Stop between reset screenshot and isolated probe. Product source unchanged; normal lifecycle establishes the required state.
## Debugging record
Problem: isolated pitch probe setup. Observed symptom: session calibrating after default content reconfiguration. Root cause: missing second public Stop. Evidence: real before snapshot and runner547–554. Failed approaches:none. Corrective action: await g.stop after reset. Verification: actual same journey plus strict native440Hz assertions. Components: e2e runner only. Remaining uncertainty: actual WAV frequency/restore awaiting rerun.

## Corrected diagnosis17:45
Second public Stop actually succeeds but gameplay state is **completed**, not stopped. Both final Flow cases preserve audio stopped/released/position0 and have zero errors; probe still refuses its own invalid enum assumption. Source gameplay/session-coordinator.js846–855 explicitly sets state="completed" in stop(). The original expectation of a literal stopped gameplay state was wrong. No product bug or audio failure has been reached. Minimal correction: require a terminal stopped/completed session before probe and preserve the exact before state afterward; keep audio stopped/position0, original source, package/variant/rate/lease assertions unchanged. Existing second public Stop remains to leave calibration via real lifecycle. Verify by actual native440Hz probe, not fake state injection. No prior speculative source fix attempted. Verification: actual final-vr-pitch-1747 overall PASS after using real public Stop and accepting its documented completed state. Both native440Hz samples measured439.453Hz at0.75×/1.25×; media/public clock ratios0.7350/1.2451 and original audio/lease restored. Zero browser errors. This probe failure is resolved; physical Quest quality/performance remains unmeasured.

# Camera observer starts too late,18:29
Observed final-camera-observed-1821: genuine selected-left great hit/score100 is now fresh (239.9ms evidence age,0ms committed age). Both observers have no errors. Actual pixel cut anchor atvideo60.332973 follows4.999957s stable image with66.7ms uncertainty. But the only hit was atvideo50.73315 BEFORE the first observed anchor; the test attaches after1.5s music-clock sampling and misses calibration's held-image interval. Overall correctly fails cut-exclusion, not gameplay. No observed product defect. Expected: observe real pixels during calibration, before the first motion cut. Minimal correction: start the same read-only observer once actual video/CV is running during calibration, allow calibration until it has seen playing, await its existing result later. Use45s total bound to include calibration. Do not infer past phase or relax the fresh/cut checks. Verification: same real camera run must capture the actual early stable-to-motion transition and a fresh hit within its existing .75–4.5s window. All three actual hazard choices preserved targets/identity, but original Easy has zero hazards; removal remains unproven. Verification: final-camera-matrix-1830 starts pixel observation during real calibration and captures qualifying fresh/cut-excluded authored hits in Flow-left and Boxing-left/right. No pose, clock or judgement was injected. Flow-right still lacks a qualifying phase-window hit. This late-observer defect is resolved for the demonstrated cases, not a claim that all four camera journeys pass.

# Actual selected-camera tracking loss,18:55
Observed matrix1830: after real native track mute, all five required selected-mode anchors are absent for15.895s, above the750ms threshold. Input reports tracking_lost/anchorsFrozen but gameplayPaused=false/freshCalibrationRequired=false. Game/audio remain playing. Three actual safety checks fail. Worker inspected owning input: existing triggerTrackingPause deliberately routes calibrated retained evidence into legacy F4 anchor freeze. Gameplay correctly trusts those input flags; there is no evidence requiring a general manual-resume rewrite.

Expected: losing the chosen wrist beyond existing hysteresis must pause and require fresh calibration, including total camera loss. Preserve the default two-hand F4 policy and noncritical elbow/torso-only freeze. Minimal owning-input correction uses the existing pause/invalidate path for selected-wrist loss or stale complete input, with left/right wrist-only, empty measured landmarks and no-frame regressions. Worker first reproduced complete-loss failure, then pushed c71dc2c. Final449c60e1a0cbb6035b1c4f6a0b652ed84e918efa also corrects chosen-wrist-only loss for both hands; its new expectation failed before the tiny predicate fix. Full input suite and focused review pass. Parent verified the clean pushed hash and actual signed build ad50c61a295627aab078d3ff, plus34/34 affected assembly tests. Corrected signedad50 actual camera matrix1931 is now overall PASS in all4 mode/hand cases, including fresh/cut-excluded hits, native full-camera loss pause/fresh calibration/audio freeze and native pitch/pause/seek checks. This resolves the observed old-build failure. Isolated selected-wrist-only disappearance remains source-regression coverage, not a physical-fixture claim.

## 19:49: original hazard check reordered simultaneous targets, not lost targets
- **Observed:** original1f6d5 ExpertPlus VR Flow fails the harness's order-sensitive retained-authored-array comparison. Both Boxing cases pass actual hazard removal and full gameplay. No product edit was attempted.
- **Expected:** No Obstacles removes only walls and retains every other target, multiplicity and timing; ordering of simultaneous independent demands is not a requirement.
- **Execution path:** normal real app import → Flow variant → full-record No Obstacles setter → content compose filters87 walls → timelineFor sorts equal timestamps lexically by generated event IDs → test compares arrays by position.
- **Root cause/evidence:** actual browser reproducer job98, exit0:1575→1488 events, expected1488; orderedEqual=false, complete serialized authored multisetEqual=true. First mismatch at index84 is two retained left/right notes at the same beat48/time20797.227ms. Filtering reindexes synthetic event IDs, changing lexical tie order. Content lines244/256 only filter/clone for this choice; content-runtime655 supplies the tie sort.
- **Alternatives:** target loss, timing mutation and mode fallback were plausible before inspection; equal full-record multisets plus actual mode/ruleset/ID checks contradict them. Duplicate loss would change multiset length and still fails the corrected comparison.
- **Prior attempts:** no earlier product fix for this issue; zero-hazard Easy fixtures never exposed equal-time reindexing. Do not change product behavior to satisfy a noncontractual array order.
- **Minimal reproduction:** normal original1f6d5 ExpertPlus import, choose Flow, enable No Obstacles. No Bombs can reorder equal-time demands for the same reason.
- **Verified fix:** runner59583827288300210514724663e23376f492c144 compares sorted full serialized authored records, preserving duplicate counts and all fields, while retaining every filter/identity/local-only check. No new framework, authored fixture or product change. Actual final-hazards-flow-stall-1951 is overallPASS/exit0 on BOTH VR and webcam: No Obstacles removes87 walls, No Bombs removes202bombs, combined keeps1286notes; all retained full authored records/timing/duplicates preserved. Both cases also pass actual native pitch/pause/seek/resume and real500ms main-thread stalls at both rates.
- **Debug record:** Problem=Flow hazard harness false failure; symptom=correct1488 targets compare unequal by order; root=equal-time generated-ID reindex; evidence=job98 and timelineFor655; failed approaches=none; action=multiset comparison only; verification=actual original-map VR/webcam PASS2; components=content timeline and existing E2E; uncertainty=resolved at this local-built boundary. No installed acceptance or weaker gate. This QA correction belongs to modifier task4go3; separate camera safety bugxiaw7 is closed after actual four-camera regression passes.

## 22:31: Boxing-webcam test times out before camera startup commits
- **Observed failure:** `page.waitForFunction: Timeout 45000ms exceeded`, runner591. Actual `final-boxing-camera-hazards-2145/results.json` has session/input timestamp0, session configured `calibrating`, input invalidated for `media_source_changed`, no anchors or measured evidence, and no console errors. The inspected screenshot still shows the menu, Almost Ready and no FPS. Whole run exit1. Its independent hazard assertions already pass:449→424 removes25 avoidance targets while retaining every other complete authored record/timing/duplicate; No Bombs is inert in Boxing.
- **Expected:** a playing-phase timeout should observe actual camera startup and calibration, not assume that the configured session state proves Start committed. Normal real-camera Start must finish native worker initialization before input can calibrate.
- **Execution path:** real package import and modifier assertions → real Start button → assembly `index.js`745 configures gameplay →761 attaches camera and resets calibration →762 plays video →765–767 awaits CV initialization → only then777 commits transport intent,783 calls gameplay requestStart with a real timestamp, and792 starts the display loop. Production CV45–56 stays `loading` while awaiting adapter.load and starts estimation only afterward. The almost-ready indicator4688–4724 applies only to foreground CV loading after verified model transfer.
- **Proven harness issue:** runner578 accepts configured `calibrating` before those awaits finish. Its existing explicit CV/video readiness wait583 runs only when CAMERA_MOTION=1; this targeted hazard case uses0. Therefore its45s playing wait can include worker initialization. All four1931 genuine-camera cases enabled that readiness branch. This is not evidence of45s of rejected measured poses.
- **Underlying root unknown:** the native worker may have been slow or stuck after model transfer. The evidence does not distinguish them. Difficulty, arm geometry or a missing inactive wrist cannot explain measured pose rejection when no frame reached input. A later inference/consumption failure is less consistent with the loading indicator and zero timestamps but remains unproven without counters.
- **Previous fixes:** none for this startup observation. The full-record multiset correction and earlier camera-loss safety fix address different, actually verified defects. Do not reopen the closed camera-loss bug on this evidence.
- **Minimal observed sequence:** original1f6d5 ExpertPlus → flat Boxing-left → Seated/.75× → real Start, CAMERA_MOTION=0 → timeout before committed startup. Repeatability is unknown; do not call this a reproduced product hang.
- **Proposed verification:** during the next authorized actual camera check, capture the existing `graph.cv.getStatus()` at the same failure boundary. `loading/0 submitted/0 poses` identifies pre-inference startup; running with positive poses but input timestamp0 narrows downstream consumption; an error identifies initialization failure. The current report collects CV status only after playing603 and therefore misses this evidence on early failure.
- **Recommended action:** preserve independent positive hazard proof and the overall FAIL result. Focused follow-up aerobeat-web-assembly-leux5 is filed and owned by this Lead; do not blindly increase45s, change product code, fabricate poses or add a new general gate. All hardware was cleaned and released21:57; another browser attempt needs fresh admission.
- **Debug record:** Problem=early camera-start timeout classification; symptom=playing wait expires before any input frame; root=proven configured-state shortcut, underlying native init cause unknown; evidence=actual2145 failure plus assembly745–792/CV45–56/runner578–591; failed approaches=none; action=source-only diagnosis and focused follow-up; next test=existing CV-status observation on next actual candidate; uncertainty=slow initialization versus hang. No product or runner edits made.
