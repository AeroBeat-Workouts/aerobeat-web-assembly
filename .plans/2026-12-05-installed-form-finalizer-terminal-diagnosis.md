# Private-library driver: durable video is not provider completion

Source correction complete December6 00:01 ET, after this complete diagnosis was committed/pushedc82b81f9. Parent used the existing deadline-bounded terminal wait and retained success/ownership checks. All15focused source checks, syntax and diff checks pass; the two added tests execute the actual gate through RUNNING→SUCCEEDED and RUNNING→FAILED. The later qa0020 case passed its first actual provider/playback path but timed out at the second native End. See `.plans/2026-12-06-installed-repeat-workout-end-diagnosis.md`. The15 source checks do not establish the original assertion value or installed private-library acceptance. C4's one-case approval was consumed; its December6 decision is read-only diagnosis and no more cases tonight.

## Exact observed failure

The approved slots-only case failed before the first private-playback check. Actual run: `recording-form-1796531897058-3d0d3cb3af43`, runner `9e6f0fa364155ee9d33833fcf8e28535f466fb51`, unchanged client83 and live API1wSV/revision30840e79. The retained failure is exactly:

```json
{"stage":"native-workout-1","status":"failed","errorType":"AssertionError","step":"finalize-provider"}
```

`results.json` contains no completed workout proof. Only the armed and first Feedback-saving screenshots exist. The three owned provider jobs eventually SUCCEEDED. Their later success is not evidence that the failed browser check passed. The exact assertion value at the throw was discarded by the safe error formatter.

## Expected behavior

The driver must wait for actual finalizer completion before asserting provider success. It must still require durable media and SUCCEEDED, reject FAILED, preserve all ownership checks, and stay within the existing deadlines. A saved video and a running provider are compatible intermediate states. Analysis success remains outside this narrow private-library acceptance, but all owned analysis jobs and reservations must settle before deletion.

## Execution path

1. Native REC End dispatches the real finalize request; the driver records the saving screenshot.
2. `save()` polls until `session.committed && camera.finalized && camera.videoKey` in slots-only mode.
3. It reads owned state and the analysis ledger, then enters fixed step `finalize-provider`.
4. It calls `describe(camera.cloudFinalization.id, expectedOwnedParameters)` once. `describe()` asserts existence and ownership/parameter equality.
5. `save()` immediately asserts `fj.status === 'SUCCEEDED'`, with no terminal-state wait.
6. The catch retains only the safe failure above; finally reconciles and deletes the owned accounts/media. Those later reads overwrite the jobs map with terminal statuses.

The actual backend source explains the ordering. `.recordings-production-service/src/domain/workout-recordings.js:387–393` publishes `finishDevice` in a state transaction before `clean()` and return; `commitIfComplete` at64–70 publishes the slot and committed flag. The processor then performs `cleanupSchedule` at `.recordings-production-service/src/domain/workout-recording-processor.js:31–33`. The worker subsequently closes its runtime and returns zero at `.recordings-production-vendor/src/recording-worker.js:98–109`. Batch terminal-state publication is later still. Durable state therefore cannot prove Batch is already SUCCEEDED.

## Most likely root cause

The narrowed driver mistakes durable application state for terminal provider state. This is a confirmed source-ordering defect and the leading explanation of this failure. The default full mode usually masks it because it waits for later analysis settlement first. Exact runtime attribution remains qualified because the failing value was not retained.

Own finalizer `ffc6ec51-d2c4-4968-b68f-eaa7330d7ddc` later reported SUCCEEDED; created1796531952571, started1796531982594, stopped1796532007067. Analysis `206a7d8d-627d-4fb7-be60-d37460a1332a` was created1796532008224 and stopped1796532068772. These are actual selected Batch fields, not an assertion-time trace.

## Alternative hypotheses

1. **Provider status was nonterminal:** high likelihood; directly allowed by source ordering and consistent with later successful completion.
2. **The ownership/existence assertion inside describe failed:** lower likelihood; the fixed step covers that call too. Later reconciliation successfully described the same immutable owned parameters. A transient empty DescribeJobs result cannot be excluded from retained evidence.
3. **An assertion inside the SDK:** low likelihood; no supporting evidence, but the formatter retained no stack.
4. **Playback, short-clip exhaustion, calibration, pending-ID handling or product failure:** not established by this case. Playback was never reached; both pending-submission flags are false. Do not change those paths speculatively.

## Why previous fixes failed

The pending-ID correction addresses a different confirmed observer assumption and preserves cleanup holds. This case did not observe that intermediate window. The new slots-only branch correctly stopped requiring analysis success, but consequently exposed an existing immediate finalizer-success assertion previously reached much later. Thirteen source checks passed; none exercised the transition from durable media with RUNNING finalizer to later terminal success. Source checks were never installed acceptance.

## Unknowns

The precise Batch status and exact assertion site at the throw are unknown; a new trace cannot recreate them after the fact. Whether the remaining native playback/three-slot/fourth-replacement/delete flow passes is still unknown. A focused source reproduction can establish the race, but only the separately approved next browser case can establish the remaining product row.

## Minimal reproduction

Run the actual finalizer-gate source with durable media already available and a valid owned finalizer whose statuses are RUNNING then SUCCEEDED. The current immediate assertion fails on RUNNING even though the second read would succeed. A FAILED terminal result must continue to fail. The issue is absent when the first provider read is already SUCCEEDED, as commonly occurs after the full mode's analysis wait.

## Proposed verification

Add a source-only regression executing the actual gate fragment, not a parallel implementation. Drive RUNNING then SUCCEEDED and require both observations before acceptance. Drive RUNNING then FAILED and require rejection. Keep ownership arguments and the existing deadline-bounded polling. Re-run all focused driver tests, syntax and diff checks. Do not weaken the success assertion or introduce a fixed sleep.

## Recommended fix

Use the existing `until()` and `terminal()` helpers to await an actual terminal finalizer, then retain the SUCCEEDED assertion. This is a small driver-only correction. No app/API/worker change, timeout extension, analysis benchmark, budget reset, fallback media or new proof framework is needed.

C4 approved this correction plus regression and ONE further fresh remaining-slots case at December5 23:53 ET, with the same bounds, a new owned pair and cleanup. **If that case fails on another driver-timing issue, stop and report the pattern before any further fix.** No additional case is authorized beyond that one.

## Actual cleanup and debugging record

Raw wrapper result: `case=1 first_final_proof=0 cleanup_or_absence_failed=0`. FIRST final UNMODIFIED proof passed at23:45:40.040 ET,106threads/10PIDs. All10 recorded native PIDs, both units, full group, root/profile and ports45792/5173 are absent. Parent's independent own-Pico AFTEREXIT proof at23:49:25.280 ET passed: unit not-found/MainPID0/full group absent, all five recorded critical PIDs4128819/4128826/4128827/4128851/4128876 absent, ports46792/45692 absent. The initial combined inspection command returned1 only after successfully writing this proof because it used a wrong final-proof basename; the actual FIRST-final proof was subsequently located and validated, not recreated.

Both owned accounts were deleted through the real API; old JWTs return401, no rebootstrap, owned aliases/rows/media gone, three owned jobs SUCCEEDED and global charges/history preserved. The future self-deleting backstop `ab-rec-clean-0f90cd9044f5dc104e9770da4046ab72a338d608`, due1796618340000, is intentionally retained. Managed jobs1556 and1562 are collected. C4 still owns claim14933. No new case has started.

```text
Problem: Remaining native private-library row still unproved.
Observed symptom: First slots-only workout AssertionError at finalize-provider.
Root cause: Confirmed source assumption that durable media means terminal provider; leading, not proven exact runtime attribution.
Evidence: Actual safe failure, worker publication/return ordering, later owned-job success and full cleanup.
Failed approaches: Pending-ID fix did not cover this separate finalizer-status transition; 13 checks omitted it.
Corrective action: Await actual terminal finalizer, retain success/ownership/deadline gates.
Verification test: Execute actual gate with RUNNING→SUCCEEDED and RUNNING→FAILED; then ONE approved native case.
Related files/components: installed driver, focused driver test, recording processor/domain/worker (read-only).
Remaining uncertainty: Exact original assertion value; remaining native playback/slots/replacement/delete acceptance.
```
