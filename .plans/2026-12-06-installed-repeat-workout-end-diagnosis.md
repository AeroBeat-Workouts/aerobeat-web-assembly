# Repeat workout: End did not reach Feedback

Current outcome, December6 09:32 ET: **the approved four-workout private-library case passed, but the earlier intermittent failure remains unexplained.** C4 accepted landing and explicitly kept follow-up `aerobeat-web-assembly-f0hw.24.13` open. No product repair was selected. Actual `qa0915-slots` finished09:28:07.535 with11 checks/four native workouts/zero page errors; all owned End POSTs returned200. Before each End, the current view was recording, camera armed, menu stationary and target enabled/inside. The first three immediate after reads showed uploading/Feedback/nativeStop1; the fourth after read was unavailable, not fabricated. Its actual trusted stop/save/private playback passed independently. One successful pass with passive reads may perturb timing; it does not retroactively explain or fix the earlier failures.

All24 owned jobs succeeded and both genuine test accounts were erased, original tokens401/no rebootstrap/rowsaliasesmediaabsent/global history preserved. Raw case/FIRSTfinal/cleanup were0/0/0; unmodified FIRSTfinal106threads10PIDs and all-native absence passed. Parent independently proved all four recorded Pico critical PIDs/unit/fullgroup/ports absent after unit exit09:29:59.650. Evidence: `.tmp/qa0915-slots-results/results.json` and associated screenshots/proofs. The private-library tracker row now passes; historical failures below remain unchanged. No extra case or public client activation is authorized by this outcome. Resume this follow-up only under a new bounded assignment, starting with the retained evidence rather than a blind reset or wait increase.

Historical diagnosis checkpoint: December 6, 01:00 ET. **The repeat-workout failure is real; its cause is not established.** At that checkpoint, C4 allowed read-only diagnosis only and no more cases tonight. Parent and child7ac inspected retained evidence and owning source. The failed actual case used runner `2dd3bd9c691b0c298951c745f40746182324acac`; client83 and the live API are unchanged. The subsequent source-only observation approval and results are below. Driver line references in this diagnosis pin the failed2dd3 revision, not the later observer preparation. Parent owns repeat-End bug `aerobeat-web-assembly-f0hw.24.13`. Narrow terminal-observer correction24.11 is closed with15 source checks and the actual first provider/playback pass; the overall library row remains failed.

## Approved next observation — December6 01:14 ET

C4 subsequently approved passive observation at the REC boundary in the existing page and a real failure screenshot. Prepare and source-test this tonight, but run NO case tonight. C4 clarified at01:48 ET: ONE Spark-B case may start December6 between09:00 and12:00 ET, standing claim14933e47, same bounds/new owned pair/complete cleanup. Lead targets09:15 ET and resumes08:30 for local preparation; no launch before09:00. This approval is for observation, not a speculative product fix. Parent owns focused tests and integration; child7ac owns only the installed driver. Preserve click behavior, timeouts, assertions, privacy and cleanup. Snapshot/read/screenshot failure must never replace the original End failure or prevent cleanup. Do not wrap product callbacks or add app hooks. The top checkpoint describes the prior read-only decision; this paragraph is the current bounded source authority.

## Source preparation result — December6 01:40 ET

Child7ac added only passive driver observation. Parent reviewed the full diff, included the recorder's three additional known failure codes, and added six focused checks to the existing15. Parent ran `node --check scripts/e2e-workout-recording-installed.mjs`, `node --test test/workout-recording-installed-driver.test.js` and `git diff --check`: **21/21 SOURCE-ONLY PASS**. The first test attempt had a VM-harness newline error; that harness was corrected before the final complete pass. Product source under `src/` is unchanged. No installed entry point, browser/context/page, cloud call, account, paid model job or actual case ran. No real failure screenshot was produced.

The existing proof receives at most four `recBoundaries` entries: fixed before/after/failure UI snapshots and real owned End metadata. The after snapshot runs immediately after the unchanged click, before the existing Feedback wait. A best-effort read uses at most500ms of remaining work time; a failure screenshot uses at most3s of remaining work time and cannot replace the original error. Request and response listeners remain through the save, then detach before cleanup. `viewState` is explicitly projected UI state, not raw controller state; inaccessible `target.live` is not claimed. Null End response means not observed in that closed window, not proof of no eventual response. No new trace framework, product callback wrapper, readiness gate, retry or timeout extension was added. The tests execute actual driver fragments with source fixtures; they do not establish an installed cause or repair. **Cause and installed acceptance remain unchanged.**

## Exact observed failure

Actual run `recording-form-1796535159453-0afde7230fe5`, in `.tmp/qa0020-slots-results/results.json`, retained:

```json
{"stage":"native-workout-2","status":"failed","errorType":"TimeoutError","step":"native-end"}
```

The first workout passed silent save, finalizer success, real private playback and foreign404:1,557,404 bytes, three native chunks,640×360, decoded currentTime0.617791. Parent viewed the actual Feedback screenshot. It shows one slot and video while analysis is processing, not completed analysis or three-slot acceptance.

A distinct second session was created and its native-start/recording gate passed. No second completed-workout proof, saving screenshot or finalize job exists. There were zero page errors. The retained failure does not contain the click result, current controller error/state, action entry, End request, recorder stop count or raw timeout label. Do not infer these facts from later cleanup.

## Expected behavior

A second recording in the same app must be independently endable. Explicit global End should show Feedback without waiting for analysis, upload drain or provider completion, then finish its own video. The required three slots, durable fourth replacement and native Delete remain unverified.

## Execution path

- Driver `scripts/e2e-workout-recording-installed.mjs:445–481` enables a fresh camera, starts the playlist, observes a distinct session/native recorder start and recording state, then holds four seconds in slots-only mode.
- `endNative:425–444` finds the REC hands target, checks disabled/entity/bounds, clicks its projected point and waits for `workout-feedback`. `route:369` uses the existing30-second polling helper; `until:90–97` gives exhausted waits the name `TimeoutError`. The exact wait label was intentionally not retained.
- `src/integration/workout-recording-indicator.js:7–9` invokes End only while its current snapshot is recording/paused.
- `src/menu/kit/index.js:33–39` also guards live/show/want/hidden/disabled/removing state. `src/menu/runtime.js:1201–1203` guards the target's live/blocked state; extras become live only when the menu is not moving (`723–726`). The driver REC click does not check those readiness conditions, unlike its generic `select:370–385`.
- `src/integration/workout-recording.js:107–109,280–282,331–340` binds the CURRENT controller, requests Feedback, and calls its End. The combined End branch bypasses the generic busy-task guard.
- A healthy controller calls `endLocally` synchronously before awaiting API/drain (`src/workout-recording-controller.js:403–436`). Its saving callback quits gameplay and requests Feedback (`workout-recording.js:144–150`). `app.js:860–879` clears the run and explicitly selects Feedback for a recorded run. Ordinary late finalization alone should therefore not explain this route timeout.

## Most likely root cause

**Unknown. The evidence narrows the problem to current End activation/state/navigation, not provider-terminal observation.** A missed native activation and a product-side failure before/during End remain co-leading hypotheses. Neither is established by a source gap alone.

A stale first-workout End promise/session is not supported. `capture:131–157` replaces terminal controllers and clears feedback/playback state. All session IDs, terminal flags, recorder, end/stop/start promises and End acknowledgment are constructor-local (`controller:79–101`). Fresh SID2 and the second recording gate support successful replacement. No reset patch is justified.

## Alternative hypotheses

1. **Native click not accepted.** The REC helper omits actual target/menu readiness checks; geometry alone is not activation. This is a confirmed observer weakness, but the failed click's live/moving/blocked state was not recorded.
2. **Current controller failed before End.** Heartbeat, encoder or upload failure can occur after the recording gate. The failed-controller End branch (`403–420`) does not emit saving/finalize and can await bounded API End before the feature's final quit. No retained current error selects this branch.
3. **Host navigation callback failed.** Controller emit swallows subscriber exceptions. This can hide a synchronous saving/quit/navigation failure without a page error. No such exception is established.
4. **A post-End finalizer/analysis delay alone.** Weaker: healthy End routes through synchronous saving before these operations. The new terminal wait is later than this failure.

Hidden menu alone is not a sufficient explanation: extras live uses moving, not hidden. A generic game DOM overlay is also weaker because `integration.html:19` sets the hosted game to `pointer-events:none`.

## Why previous fixes did not answer this failure

The pending-provider-ID correction and actual-terminal wait protect later provider observation. Both occur after `endNative` and the first saving snapshot. They cannot explain or fix a second End that never proves Feedback. Their15 focused source checks remain useful source evidence. This run passed the first actual finalizer/playback path, but not the repeat-workout flow.

The original qa2215 second-workout generic Error still has no exact cause. qa2310 failed its FIRST provider assertion, not its second End. There are two observed second-workout failures and one intervening first-save failure; do not rewrite all three as an identical runtime defect.

## Unknowns

- Did the current REC action execute? Need its existing target readiness and action/End-entry observation.
- Was SID2 still recording, or already failed? Need a safe state/error-code snapshot and passive native stop count at the click.
- Did saving/End occur without navigation? Need current route/run state and an allowlisted End-request observation; no URLs, tokens or raw error objects.
- Why did the original full case fail? Its missing exact operation cannot be recovered from this newer run.

## Minimal reproduction

Observed sequence: genuine adult-Pro owner → first native record/End/private playback → pause playback → Back → open recording → enable/start a second native recording → four-second hold → REC End. It failed once under these exact conditions. Reliability and the required timing/state are unknown. The first recording succeeded. No reproduction, experiment or additional case was run during this diagnosis.

## Proposed verification

Only if C4 later approves a run, observe the CURRENT End boundary in the existing single page: target readiness/menu moving, current recording ID/state/allowlisted error, passive recorder stop, whether saving appears, and whether the real End request occurs. Capture a real failure screenshot before teardown. Keep credentials, signed URLs, headers, bodies and raw error objects out of artifacts.

Action absent selects the input path. Failed state before action selects the existing capture-failure path. Healthy saving/End but no route selects host navigation. End acknowledgment/native stop but no finalize selects the downstream chain. This is a bounded discriminator, not a new test architecture or another analysis benchmark. **No more cases tonight; C4 decides the next run.**

## Recommended fix

No unconditional code change is justified from retained evidence. The smallest conditional fixes are: use existing real readiness rules before the REC click if activation was blocked; or correct only the proven current failure/navigation branch if the action ran. Do not reset constructor-local promises, replace the controller, increase timeouts, retry clicks blindly or change provider/backend behavior. The missing boundary observation must select the fix first.

## Closure and continuation

Raw wrapper `case=1 first_final_proof=0 cleanup_or_absence_failed=0`. Four owned jobs SUCCEEDED: finalize `1b3b66c6-75e6-4106-9b9e-48e62e1ac9c7`, analyze `14378f71-216b-45d4-af76-d84540fc6867`, cleanup `a743ad8b-bc2b-4d1d-9f02-1a159e7423a6` and `f972a0e5-3b74-47eb-a302-618bb67c1d40`. Two real DELETEme/original-token401/no-rebootstrap checks passed; owned rows/aliases/media are absent, global history preserved. Future self-deleting backstop `ab-rec-clean-6ec05d5c5a76c3849f110b1d12b394850165adf3`, due1796621597000, is intentionally retained.

FIRST final UNMODIFIED passed00:41:59.138 ET:106threads/10PIDs. All10 native PIDs, exact units/full group/root/profile/45794+5173 are absent. Parent's independent own-Pico AFTEREXIT proof passed00:45:47.916 ET: unit/MainPID0/full group/all five recorded critical PIDs/46794+45694 absent. Proof: `.tmp/qa0020-slots-Parent-Pico-AFTEREXIT.json`. Passive watcher1620 and all other relevant jobs were collected. C4 owns the standing hardware claim. Original objective remains OPEN; this is a checkpoint, not landing.

## Debugging record

```text
Problem: repeat native workout cannot yet be proved endable/finalizable.
Observed symptom: qa0020 native-workout-2/native-end TimeoutError; first playback passed.
Root cause: UNKNOWN; End activation/current-state/navigation boundary is unresolved.
Evidence: fresh SID/native-start gate; no second finalize; healthy End routes before drain; raw click omits readiness; no stale constructor promise found.
Failed approaches: later provider-observation corrections do not cover this earlier boundary.
Corrective action: no code change or further case; preserve evidence and C4 stop.
Verification test: later approved safe current End-entry/state/target/stop/End-request observation.
Related files/components: installed driver, indicator, menu hands/runtime/kit, feature/controller, app backToMenu.
Remaining uncertainty: missed activation versus current capture failure versus swallowed host callback.
```
