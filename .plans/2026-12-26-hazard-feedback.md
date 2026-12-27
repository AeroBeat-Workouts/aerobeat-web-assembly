# Hazard feedback review page

Status: first built run failed; scoped source repair and diagnostic runner ready for parent rerun. Not accepted or published.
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

## Evidence and boundaries
Acceptance tracker owner is the session above; row keys hazard.desktop and hazard.xr. No approved visual mockup; knee-tuning is an architecture reference, not a pixel golden. Spark B slot 2 under bb75 claim c25c719e is approved, one serial browser, isolated 8G scope, D-Bus unset, load below 14. Coordinate runner usage with parent. Silent chart only; no music fetched or reconstructed. No unrelated product or pricing changes.
