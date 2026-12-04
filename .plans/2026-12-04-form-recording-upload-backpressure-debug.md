# Recording stops before the player ends

## Exact observed failure

The actual Spark-B paired run `local-20261204-060900` tested product ec556023, driver ea85bc80 and API82decef. It failed145/147 checks: both camera pages failed `follows player end and drains native final fragment`. The player reached playing, paused with native B, ended with native B and opened same-world Feedback. The actual End API returned200. Neither camera called finalize. The front failure screenshot says “Recording unavailable. Your workout can continue.”

Front native telemetry records one silent video encoder start/stop,41 fragments and5,739,520 bytes. Capture started at1796364759592.7 and stopped at1796364802794.2. The server accepted PUT indices0–31. Its last successful PUT completed at1796364802122. The player End was1796364811235: capture had already stopped8.441 seconds earlier. Real CV continued; the camera was not physically lost.

## Expected behavior

A normal paired upload must keep up with capture, stop on actual playlist end, drain the native final fragment and finalize once. Monthly analysis refusal must not affect video saving. Preserve the existing8MiB/8-pending-fragment bounds and serialized, ordered upload; do not raise/remove them to make a test pass.

## Execution path

`createWorkoutVideoRecorder` requests a1000ms native MediaRecorder timeslice. Every nonempty dataavailable event enters `acceptChunk`. That increments pending bytes/fragments and appends a transport operation to one promise chain. The controller transport first declares the chunk with authenticated POST, then awaits its private PUT. Only completion of both lets the next chunk start. `acceptChunk` immediately fails with `upload_backpressure` if accepting a new fragment would exceed8 pending fragments or8MiB. Failure stops the native encoder, aborts queued transport and reports failure to the host. The host releases its recording clone and displays Recording unavailable; the borrowed CV camera keeps running.

## Most likely root cause

The observed normal serial transport is slower than the one-second fragment cadence. For example, front declaration/PUT pairs took about1.1–1.5 seconds. After about43 seconds,41 native fragments versus32 server-successful PUTs match the8-pending bound, including the final native fragment emitted by failure stop and an in-flight response not yet acknowledged in the browser. No failing chunk HTTP result is recorded before the stop. This is strong evidence of normal-latency queue overflow, not a remote-End transition error.

The exact controller error code was not captured by the previous native probe, so this cause is not claimed independently observed. The next native probe must retain the existing internal controller error code to distinguish this from heartbeat/encoder errors if the rerun fails.

## Alternative hypotheses

1. **Artificial upload hold caused overflow:** disproved by order. The paired-playing PNG finished at01:13:28.100257; `holdUploads()` is the very next operation. Native capture had stopped at01:13:22.7942,5.306 seconds BEFORE that hold. The feedback-draining PNG finished01:13:39.304153 and then released it. Do not move/remove this assertion as the proposed fix.
2. **Remote End or monthly analysis refusal stopped capture:** End was8.441 seconds after capture stopped, and no finalize/analysis-admission call occurred. These cannot explain the earlier native stop.
3. **Heartbeat failure:** possible because the existing fixture omits heartbeat events. It does not explain the exact growing fragment backlog as well. Capture the fixed internal error code in the existing native failure probe; do not expose raw transport errors or credentials.
4. **Camera/encoder failure:** possible but less supported. The borrowed camera remained readyState4 with moving CV poses, and there were no page errors. Native recording still produced a final stop fragment.

## Why previous fixes did not address this

The Allow-selection fix recognized an actual permission relay event. The guest-mode ordering fix prevented real CV from activating the default combined player before quiet mode was selected. Both fixes passed their previously failing boundaries in this run. Neither changed fragment cadence or upload throughput. The initial hypothesis that the test held uploads too early was rejected using actual PNG completion/native-stop timestamps, before any driver hold edit.

## Unknowns

The precise internal failure code and upload client-ack times are absent from this failed artifact. The nominal timeslice and observed server timings do not guarantee a sustained rate on every network. A source regression can exercise the actual production queue under controlled serial latency but is not native/installed acceptance. A fresh real paired run remains required, including visible Ready/REC stop labels after60891d00.

## Minimal reproduction and proposed verification

Use the existing recorder test fixture and production queue. Have each serial upload take1300 virtual milliseconds and emit native fragments at the actual requested timeslice for60 virtual seconds. Before the product change, the1000ms default should fail with upload_backpressure; an explicit2000ms override should remain recording and drain/finalize on End. This distinguishes ordinary sustained cadence from an End-transition or artificial-hold failure. Keep existing byte/fragment overflow tests passing.

After changing only the default cadence, repeat the default test, all affected recorder/controller/feature/native-menu tests, JSDoc/import checks and integration build. In a newly authorized Spark window, run the unchanged native paired quiet-camera/budget scenario with the existing held-tail assertion. Check the existing native failure probe's state/errorCode if it fails; do not blindly increase cadence or bounds again.

## Recommended smallest fix

Request2000ms chunks rather than1000ms. This halves nominal declaration/PUT request frequency while retaining the same8MiB/8-pending bounds,2.5Mbps hint, silent stream, clocks, immediate native stop and ordered final drain. Two-second nominal chunks remain well below the returned8MiB cap at the requested bitrate; actual bytes still govern. Expose only the controller's existing fixed error code in the internal feature view and existing test probe so a repeated actual failure is diagnosable. No new user-visible UI or backend contract.

## Applied source check

Before changing production defaults, the new regression failed at `default cadence must keep up for a minute`: actual state failed. The explicit1000ms case had already confirmed upload_backpressure, and the explicit2000ms case drained/finalized once. After changing the default to2000ms, all200 affected workout/native-menu checks passed. Existing byte/fragment overflow tests still pass. JSDoc/import/script-syntax/diff checks and the1445-module Vite build passed; parent job99 collected/exit0. The internal view now retains only the existing fixed controller errorCode, and the existing native probe captures it with state/mode/armed. The held-upload test was NOT changed. Actual post-fix paired/UI acceptance remains pending a new authorized window.

## Debugging record

Problem: Paired videos never finalized.
Observed symptom: Both end/drain checks failed; front native stop preceded player End by8.441s and artificial hold by5.306s.
Root cause: Strongly supported one-second producer cadence overrunning slower serial declaration+PUT; exact failed controller code not previously captured.
Evidence: Actual41 fragments/32 PUTs,1.1–1.5s serial cycles,8-pending source bound, PNG/native timestamps and API End200/noFinalize.
Failed approaches: Earlier permission/mode fixes solved different real boundaries; artificial-hold hypothesis was disproved before editing.
Corrective action: Verify controlled queue counterfactual, then default2s chunks without relaxing bounds; retain existing internal error code in native probe.
Verification test: Existing production recorder under1300ms serial upload for60 virtual seconds; actual paired rerun with unchanged held-tail assertion in a fresh Center window.
Related files/components: workout-video-recorder, workout-recording-controller upload, integration feature view, e2e-integration native probe.
Remaining uncertainty: Actual failure code and post-fix native result; no installed analysis/private-library proof yet.
