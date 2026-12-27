# Hazard feedback review page

Status: delivered separate installed hazard page, without changing Latest. Exact build5/product3deb published by owner81cf. Installed native desktop14/14 plus stereo IWER8/8 exit0; fresh independent reviewer3524ce7a GO, no actionable in-scope defects. Local-built22/22/deff GO retained separately.
Next action: close delivered Bead, archive this plan and push final record. No required check remains. Physical Quest/haptics/muffling/full XR hazard matrix/chosen-hand turn-final hits remain untested; not delivery blockers for this bounded review-page scope.
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733.
Bead: aerobeat-web-assembly-8t3we (assigned to owner).
Branch: review/06f3-hazard-feedback, base c480f087b.

## Current decision
Build the smallest standalone real-game page, following knee-tuning. Derrick requested desktop and VR testing without hunting songs. Use a short silent synthetic chart with early walls, bombs, Boxing squat/weave and hits. Offer Flow/Boxing and one-handed off/LEFT/RIGHT. Allow Boxing lane changes both directions. Do not publish without Coordinator arrangement.

## Tasks
1. Implement page, chart and Vite entry using existing game services, renderer and feedback.
2. Run existing relevant tests plus a real built desktop and IWER flow; capture screenshots. Physical Quest results remain untested.
3. Fresh independent review of built page and evidence. Fix concrete in-scope issues.
4. Document controls and limits in README, commit and push. Send Coordinator review URL and exact evidence.

## Source checkpoint
- Implemented the standalone entry, real service graph, native content loader, silent PCM clock, native one-handed modifiers and genuine XR startup. Desktop supplies body landmarks, not injected score outcomes.
- README documents controls, timings and limits. Registered six focused regressions in the unit command.
- Focused hazard/feedback/early-spawn/lane-final/knee suites: 45/45 passed. Latest focused hazard rerun: 6/6 passed. New modules and Vite config pass `node --check`; `git diff --check` and import gate pass.
- Full `npm run check` is not green. JSDoc gate reports existing files only after new-file fixes; component gate reports existing knee-tuning and integration-shared-ui controls; docs gate cannot open missing `docs/aerobeat-backup.md`. Source console gate passed and explicitly skipped browser checks.
- Authored-transition suite: 66 passed, 4 failed, 1 skipped. Failures involve existing host fixtures reading an undefined `station` in `playLibrarySong`; no baseline rerun establishes whether they predate this branch. Existing transition source was not changed.
- Supplier install succeeded. Its unrelated package-lock changes were discarded.
- No build or browser ran on Pico, per assignment. Desktop collision outcomes, renderer visuals, XR startup/calibration/controller actions and actual lane turns still require Spark B built QA. Fresh independent built-artifact review remains pending with the Coordinator. Physical Quest and audible muffling remain untested.

## Resume / built QA
1. Stage integration suppliers in an isolated Spark checkout, then run `npx vite build -c vite.hazard-feedback.config.js`. Serve `dist-hazard-feedback` and open `hazard-feedback.html` using the existing approved runner.
2. Desktop: start Flow with hand Off and deliberate contact; inspect real wall/bomb feedback at 5/7/10/12/17 s, then restart with Avoid. Switch Boxing and inspect squat/weaves at 5/10/15 s and normal hits. Verify repeated restart, Stop and LEFT/RIGHT.
3. IWER: use genuine Play in VR, calibrate tracked input, then Boxing Off. Observe left/right lane changes ending at 22.5/32.5 s. Repeat LEFT and RIGHT for native chosen-hand final hits. Exercise A restart, B mode, X hand and Y exit; confirm desktop contact cannot move tracked input.
4. Capture screenshots and functional results, update parent tracker rows, and run the fresh independent review. Report concrete source defects back to the implementation Lead; do not claim source tests as built acceptance.

## Native QA runner follow-up
- Coordinator requested a bounded Playwright runner, not browser execution on Pico. Added `scripts/qa-hazard-feedback.mjs`, following the free-comfort IWER setup/framebuffer capture but using this page's real controls and native read-only gameplay snapshots.
- Covers desktop Flow contact/avoid walls and bombs, Boxing squat and both weaves, LEFT/RIGHT, restart and Stop. IWER covers genuine native calibration/play, both Boxing lane cuts, and A/B/X/Y controls. No clock seek or injected outcome path exists. External requests are blocked; local generated silent WAV/chart remain available.
- README records command/environment. Syntax and whitespace checks are source-only; parent must run the built runner on Spark B and review screenshots. Fresh built-artifact review and acceptance remain owned by the Coordinator.

## First built-run diagnosis (repair in progress)

### Exact observed failure
The first real Spark run passes Flow contact and Avoid checkpoints, then reports bomb `hazard-flow:event:7`: actual `unevaluated_tracking`, expected `avoided`. Its native outcome commits at 12193.435 ms. The other two bombs are avoided. IWER times out at runner line 152 waiting for `xrPresentation`; the final snapshot is camera/calibrating with renderer frameCount 1. Its screenshot shows the ordinary menu, not stereo VR. The runner reports no page errors but does not capture native game errors.

### Expected behavior
Continuous simulated desktop landmarks must let the real judge establish avoided hazards. Play in VR must enter a native XR presentation and calibrate from tracked IWER input; desktop landmarks must never drive it.

### Execution path
Desktop: display loop reads hazard athlete → knee athlete's 30 ms cached pose → native input measured evidence → native bomb coverage accumulation → finalization at center + 180 ms. Repeated measured-frame identities finalize without extending coverage. XR: button queues authored selection and calls `playInVr` in the gesture → `enterVr` → native renderer start → native session preparation. `playInVr` catches failures into `getSnapshot().error`, then exits VR. The runner currently drops that field and the page unconditionally announces VR afterward.

### Most likely root cause
Desktop has a demonstrated sampling/deadline mismatch: the inherited 30 ms cache republishes old evidence while gameplay advances each display frame. A direct source reproduction at 7 ms display cadence reaches 12184 ms with a 12170 ms measured frame, so native `coversInterval` cannot cover through 12180 ms. Contact succeeds immediately and does not need complete interval coverage. Actual screenshot reports 145 fps, consistent with this path. The original run does not preserve per-frame measurements, so exact attribution of that run's missing segment remains unrecorded.
XR cause is not yet established. The native error and entry facts must be captured before changing startup behavior.

### Alternative hypotheses
Desktop: a real scheduling gap over 150 ms can also break coverage; no per-frame trace exists to prove or exclude it. Wrong safe placement would produce contact, not missing coverage. Lost tracking is possible but not demonstrated. XR: swallowed renderer/session error or early eligibility return are both possible; final snapshots cannot distinguish them. An IWER pose issue after entry cannot explain failure to retain a presentation by itself.

### Why previous fixes failed
No repair of these two observed failures has been attempted. The previous IWER bundle-path correction resolved a different setup error and does not establish successful native entry.

### Unknowns
Capture native `getSnapshot().error`, XR availability/playability and input evidence at bomb boundaries on the next real run. A bounded read-only runner trace can distinguish cache gaps from long display stalls. No build/browser is allowed on Pico; parent owns the next Spark slot.

### Minimal reproduction
Run the native runner against the first built page: Flow Off/Avoid through 18 s, then fresh IWER Boxing and genuine VR click. Source-only reproduction: sample the current hazard athlete every 7 ms across the 12 s bomb deadline; its inherited cache supplies a frame from before the back face when finalization runs.

### Proposed verification
Regression: hazard sampling produces a fresh measured frame on each display read, including a read less than 30 ms after the previous one; knee tuning retains its existing cadence. Real runner must still assert all five Flow outcomes are `avoided` (no weakened assertion), then complete native XR calibration/turns/controllers. Capture native failures and recent bomb evidence if it fails.

### Recommended fix
Make sampling cadence an optional simulator setting, keep knee default 30 ms, and opt this hazard page into per-display measured samples. This removes a synthetic cache gap without changing gameplay, clocks, collision policy or supplier pins. Add read-only native error/entry facts and bounded recent evidence to the runner; do not patch XR behavior until its cause is observed.

### Debugging record
Problem: desktop avoidance coverage and unobserved XR entry failure.
Observed symptom: second bomb unevaluated; XR presentation absent.
Root cause: demonstrated inherited synthetic sampling/deadline mismatch; XR unknown.
Evidence: first-run JSON/log/screenshots; native finalize/coverage source; source cadence reproduction.
Failed approaches: none for these failures.
Corrective action: fresh hazard samples; expose native XR errors before any startup change.
Verification test: focused freshness regression and parent-owned genuine desktop/IWER rerun.
Related files/components: hazard hands, knee simulator, native QA runner, unchanged native collision and XR entry.
Remaining uncertainty: first-run exact frame gap and native XR failure cause.

Research child `6b841eb6-8b8f-42b9-a17c-5c36657719a8` verified via `list_agents`, completed read-only XR causal diagnosis with no edits/browser/Spark use. It independently confirms the underlying entry failure is not established: selection is queued, `playInVr` requests entry synchronously, and native startup later waits for the selection tail. Do not change ordering or bypass eligibility speculatively. The proven separate defect is unconditional success reporting after a handled failure/no-op.

Repair checkpoint: hazard samples now refresh on every display read; knee tuning keeps its 30 ms default. The actual VR handler now rejects a resolved native failure/no-op rather than announcing success. The runner preserves native errors, entry eligibility/content facts, XR-change/error events, and a bounded read-only bomb-evidence trace. No outcome assertion, supplier pin, clock or judge was changed. Hazard and knee-tuning tests pass 12/12 (hazard 8/8); modified module/runner syntax and whitespace checks pass. These are source-only results. No new build/browser has run on Pico or Spark.

Next executable parent check: rebuild on the assigned serial Spark slot, then run the same native runner with a fresh output directory. `QA_MODE=iwer` can capture the missing entry diagnosis quickly; default `both` also rechecks unchanged required desktop outcomes. If XR still fails, return the nativeError/nativeEvents/entry fields plus `iwer-entry-snapshot.json`; implement only the demonstrated cause. Fresh independent built-artifact review remains parent-owned and pending. Do not mark either required acceptance row passed from these source checks.

## Second XR run diagnosis

### Exact observed failure
Run2 times out after 45 seconds. Native error is `authored_heading_plan_invalid: Expected a bounded non-empty string`. Native events show presentation true at 2594.5 ms, this error at 2725.9 ms, and presentation false at 2729.1 ms. Entry facts show downloadedPlayable and xrAvailable true, no pending selection, and matching ready Boxing content.

### Expected behavior and execution path
The real VR click must enter XR and configure the synthetic lane plan before calibration. It enters successfully, then `playInVr` → `startWhenPlayable` → `configureAuthoredTransitionGameplay` → native `configureAuthoredHeadingPlan` rejects the plan. Native cleanup then exits XR.

### Most likely root cause
The review song's synthetic transitions contain only id/times/state. Native gameplay requires sourceCandidateId, sourceCandidateKind and authoredBeat, plus id equal to `lane-turns:<kind>:<candidate>`. Its first missing sourceCandidateId reaches requireString and produces this exact error. The current source test stops at preparation/timeline creation and never exercises native plan admission.

### Alternative hypotheses
XR availability/admission failure is contradicted by the presentation-true event. Missing input ownership cannot explain this observed error before calibration. Gesture/selection ordering is contradicted by successful entry and the explicit native plan error. Unsafe cuts could be a later error; native admission regression must check the complete plan against actual selected events.

### Why previous fixes failed
The previous repair only made handled failures visible and instrumented the unknown cause. It deliberately did not change XR entry; it now reveals malformed synthetic metadata rather than an entry failure.

### Unknowns and minimal reproduction
A fresh Boxing VR click reproduces this before tracked calibration. Native admission with the actual generated content and plan is the smallest source reproduction. Browser calibration/controller behavior after admission remains unknown and requires the Coordinator's rebuilt IWER run.

### Proposed verification and recommended fix
First extend the focused test to configure the real gameplay coordinator with prepared content and admit the unchanged heading plan; expect the same error before repair. Add only the missing synthetic planner metadata and canonical transition ids in song.js. Repeat for Off/LEFT/RIGHT without changing native safety, entry, input ownership or supplier pins. Rebuild and run genuine XR through calibration, both cuts and controllers on the assigned parent test slot.

### Debugging record
Problem: XR immediately exits after successful presentation.
Observed symptom: authored_heading_plan_invalid, missing bounded string.
Root cause: synthetic lane transitions omit native planner metadata.
Evidence: run2 native error/events/entry; native session-coordinator lines 492–498; song.js annotations.
Failed approaches: diagnostic visibility fix was not a root-cause repair.
Corrective action: complete synthetic transition records, preserve native validator.
Verification test: native gameplay plan admission with real generated Off/LEFT/RIGHT content, then rebuilt IWER.
Related files/components: hazard song and focused test; unchanged native gameplay/XR.
Remaining uncertainty: post-admission built XR behavior.

Repair result: extended focused test into the actual native gameplay coordinator. Before repair all three Off/LEFT/RIGHT cases fail with the exact browser error and requireString stack at native session-coordinator line 493. Added only canonical ids, source candidate fields and authoredBeat to synthetic transitions. After repair hazard and knee suites pass 15/15 (hazard 11/11), including native event-span safety validation for all three hand choices. Syntax and whitespace checks pass. No native XR/input/admission/gameplay logic or supplier pins changed. No build/browser ran in this child. Next: Coordinator rebuilds this commit and runs `QA_MODE=iwer`, then fresh built review; its desktop-only sampler check remains independent.

## Desktop chosen-hand startup diagnosis
Exact observed failure: run3 passes all ten Flow/Boxing contact/avoid cases, then times out waiting for LEFT playing. Its final snapshot has no native error, correct one_handed_left modifier, paused_tracking at time zero and pauseReason tracking_lost_recalibration_required.
Expected behavior: changing hand must obtain a fresh measured calibration through the normal native path, then play.
Execution path: changed handler → restart → native setWorkoutModifiers → input.setActiveHand → invalidateCalibration(active_hand_changed). Native input intentionally retains calibrationId/bounds but sets tracking.freshCalibrationRequired. The review factory tests only calibrationId to choose playing landmarks instead of a T-pose. Thus it keeps generating resting hands forever against retained stale bounds; native recalibration never completes.
Most likely root cause: simulator treats retained calibration geometry as valid. Native body-grid source confirms invalidateCalibration preserves id/bounds and requires a full T-pose. No native modifier or tracking safety change is needed.
Alternatives: modifier composition rejection is contradicted by correct selected variant and no native error. Slow frame coverage cannot explain this static zero-time recalibration requirement after successful main cases. XR is not involved.
Previous fix: per-frame freshness resolved the main hazard coverage failure; it did not address invalidated calibration selection.
Unknowns: rebuilt chosen-hand startup and later XR calibration still need parent execution.
Minimal reproduction/verification: calibrate real native input using the actual hazard factory, switch active hand, then keep sampling. A regression must show a fresh native calibration id for both LEFT and RIGHT; it should fail with the current id-only bounds selection.
Recommended fix: supply no simulator bounds while native tracking.freshCalibrationRequired is true, so existing simulator emits T-pose landmarks until actual calibration succeeds. Keep all native hand semantics, safety and scoring intact.
Debugging record: Problem: chosen-hand restart stalls. Observed symptom: paused_tracking/recalibration_required at zero. Root cause: retained id mistaken for valid calibration. Evidence: proof3 snapshot and native invalidateCalibration. Failed approaches: no previous repair of this failure. Corrective action: respect freshCalibrationRequired in local simulator bounds selection. Verification: native input recalibration Off→LEFT→RIGHT, then full built suite. Related files: hazard main/focused tests. Remaining uncertainty: built startup.

Repair result: the real hazard service-graph factory is exercised with native body-grid input and measured simulator frames. Before repair initial both-hand calibration passes but LEFT remains freshCalibrationRequired=true. After the one-line bounds correction, Off→LEFT→RIGHT each measures a distinct calibration id without changing native state externally. Focused hazard+knee tests pass 16/16 (hazard 12/12); syntax and diff checks pass. Parent's next executable check is a single full desktop+IWER run of this updated artifact; no need to rerun main ten cases as a separate experiment. All rebuilt startup, XR and visual acceptance remains parent-owned.

## Sidebar contrast follow-up
Coordinator's visual review of actual proof1 desktop Flow wall screenshot found the three small introductory/instruction paragraphs too pale on the light sidebar. Implementation Lead read that screenshot and confirmed the mismatch. Local `#panel small` color now uses dark muted blue-gray `#3d5966` instead of `#a9c1cc`; layout and other controls are unchanged. This fixes only observed text contrast, not a redesign. Source whitespace check passes; rebuilt visual confirmation remains with the Coordinator. Do not transport source or rebuild while its serial desktop run3 is active.

## XR Y-exit assertion diagnosis
Exact failure: run4 passes native calibration, both lane cuts, A restart, B mode, X LEFT and X RIGHT, then runner expects session.state=stopped but observes completed. Snapshot has pauseReason=null, timeline 285.791 ms (not song end), audio playing=false/position=0, XR false, and Exited VR status.
Native execution contract: AeroGame.stop clears sessionStartRequested/action flags, stops audio/CV, then gameplay.stop. Native gameplay.stop explicitly sets state=completed and pauseReason=null; stopped is not its state. The runner's desktop Stop assertion has the same wrong expectation. This is a test defect, not a product stop failure.
Alternatives: natural completion is contradicted by subsecond timeline and audio rewound to zero after explicit Y. Blindly accepting all terminal states would hide a failure and is not proposed. Remaining unknown: exact lifecycle flags were not in run4 diagnostics; add read-only fields and assert them next run.
Recommended correction/verification: assert the exact completed/null-reason contract plus audio stopped at zero, no requested/active session action, stopped CV and expected page status; Y also requires XR false. Regression must protect this strict assertion against natural-completion-like clocks, active requests and paused states. Keep native stop behavior unchanged. Next parent full run also includes dedicated desktop recalibration fix 5e4702ac0.

Repair result: runner now checks exact native completed/null-reason state, zero stopped audio clock, cleared start/action flags and stopped CV for desktop Stop and XR Y; each action requires its specific UI status and Y requires XR false. Added read-only lifecycle snapshot fields and waits for Y handler settlement before recording. Focused regression uses actual native gameplay.stop and rejects paused sessions, non-null reasons, natural-end audio position, playing audio and active lifecycle flags. Hazard+knee 17/17 pass; runner syntax and diff checks pass. No product stop behavior or contract changed. Source-only; parent next rebuilds current source and uses current runner for the full desktop+IWER integrated check, then fresh built visual review.

## Integrated build5 result
- Source checkpoint 3deb8fce1, built in the isolated assigned Spark B checkout. Build exits 0 with existing PlayCanvas browser-externalization and chunk-size warnings. Full serial native runner exits 0.
- Desktop 14/14: Flow contact/avoid wall and bomb outcomes, Boxing contact/avoid squat and both weaves, actual native hits, LEFT/RIGHT fresh calibration/start, restart and exact Stop contract.
- Stereo IWER 8/8: native XR entry/calibration, both Boxing lane cuts, A restart, B mode, X LEFT/RIGHT, Y explicit Stop/exit with audio rewound and lifecycle cleared. No browser errors.
- Evidence: `/media/derrick/gambit-sdxc/aerobeat-06f3/hazard-proof5`; log `/tmp/06f3-hazard-browser5.log`. Runtime stamp `integration:8c3d034bfd436dfac96814ee38a050d7a35e02dbcf4cab61cb7519baacd3d747`. Parent opened corrected Flow sidebar/contact, Boxing RIGHT and stereo left-lane images: readable small instructions, visible physical-hand state and genuine stereo world.
- Fresh reviewer role QA, child `deffb4cb-bc53-401a-ad6c-d40d04f0bdbb`, verified running by list_agents. Read-only assignment: actual current JSON/screenshots and scope/runner, no new browser or product edits. Review report target is proof5/fresh-review.md.
- Limits: this is local-built emulation, not installed or physical Quest acceptance. Silent chart cannot prove audible muffling or actual haptics. Chosen-hand turn-final hit outcomes are not separately exercised by this runner; native Off/LEFT/RIGHT plan admission is source-covered. No full-song hit or performance claim.

## Fresh review and integration handoff
- Fresh reviewer deffb4cb independently inspected all 22 checkpoint payloads, the actual runner/log, README/plan and 13 real PNGs. Verdict: GO for bounded standalone local-built desktop and stereo IWER; no demonstrated in-scope change required. Full report: `/media/derrick/gambit-sdxc/aerobeat-06f3/hazard-proof5/fresh-review.md`.
- Sidebar instructions and controls are readable and unobstructed. Stereo lane images agree with native heading state. Exact Stop and Y exit lifecycle agrees with the runner.
- Preserve limits: XR left-weave snapshot is unevaluated_tracking, so deliberate contact/avoid proof is desktop, not a full XR hazard matrix. Selected-hand Boxing turn-final hits were not separately exercised. Physical Quest, haptics and audible muffling are untested. The reviewer did not rebuild to independently establish source-to-bundle identity.
- Both hazard tracker rows now pass at local-built level. All six Dec26 rows pass their declared source/local-built level; installed delivery remains pending. Historical acceptance rows are preserved and not relabeled current.
- Resume point: deliver source checkpoint 3deb8fce1 plus this branch's later documentation to bb75 for integration/publication arrangement. Await owner81cf's exact served comforts/Video URL for the already-authorized installed check. Do not independently publish.

## Installed review page
- Coordinator cleared owner81cf to serve this standalone page separately. Exact tested build5 was packaged, not rebuilt: Spark B `/home/derrick/aerobeat-scratch/lead06f3/hazard/hazard-build5-3deb8fce1.tar.gz`, SHA256 68bc97bf101ba2fe18cd38d7494d293f5c02c6ec9864673181ee974e56ed8a33. Full309-file list at proof5/deploy-sha256.txt, manifest SHA256 4812d8a5c6920675b98c0b4604197ebda563c08318aeb2422d53dc40634f007e. Publisher confirms309/309 plus served entry and both JavaScript hashes.
- Entry: `https://www.aerobeat-workouts.com/review/hazard-feedback-3deb8fce1/hazard-feedback.html`. Latest remains separate. Test-only commit cf9dbf59f adds LIVE_URL mode, restricted to read-only assets under that exact review directory plus local generated data/blob assets; 429/503 stops the browser. Product bundle unchanged. Source regression command reports13/13 with syntax/diff checks passing in local sparse worktree.
- After installed comforts finished and load measured6.23, full desktop/stereo IWER check started in assigned serial8G scope. Evidence target `/home/derrick/aerobeat-scratch/lead06f3/hazard/installed1`, parent log `/tmp/06f3-hazard-installed1.log`. Final run exits0: desktop14/14 and stereo IWER8/8, errors/blocked empty. Both actual JSONs record liveUrl above and buildDir:null, unchanged build5 runtime stamp8c3d034b. Parent copied all evidence to `/media/derrick/gambit-sdxc/aerobeat-06f3/hazard-installed1`, read log/payload identities and opened desktop sidebar and both actual stereo lane images. New independent reviewer3524ce7a was verified running, parsed all22 payloads and initial/entry states, read runner/source and opened12 actual PNGs. Report hazard-installed1/fresh-review.md GO; parent read report. Native contact-vs-avoid and hits proven desktop; lanes330→0 and A/B/X/Y native controls proven emulated XR. Exact Stop has completed/null reason/stopped zero audio/cleared request-action/CV off; Y additionally exits XR and reports Exited VR. Immediate exit game region is loading/dark, no settled return/re-entry claim. XR early controls reset at timeline0, no later-hit claim; full XR hazard/contact matrix and chosen-hand turn-final hits remain gaps, as do physical Quest/haptics/muffling. Owner81cf notified slot2 browser use complete and may release/reuse; no extra browser run planned.
- Reviewer optional maintenance idea: shorten successful snapshot payloads (58,055 desktop lines) and preserve full diagnostics on failure. Accepted without change for this delivery: detailed native tracing was required to diagnose observed tracking/calibration failures; reducing it trades away useful forensics and is not required for the product outcome. No demonstrated defect or required follow-up Bead. No new verification gate or product abstraction added.

## Evidence and boundaries
Acceptance tracker owner is the session above; row keys hazard.desktop and hazard.xr. No approved visual mockup; knee-tuning is an architecture reference, not a pixel golden. Spark B slot 2 under bb75 claim c25c719e is approved, one serial browser, isolated 8G scope, D-Bus unset, load below 14. Coordinate runner usage with parent. Silent chart only; no music fetched or reconstructed. No unrelated product or pricing changes.
