# Native HTTP forwarding failure terminates the recording driver

## Exact Observed Failure

The single actual Spark-B natural attempt used product8eec3feb, driverb7048b45 and API82decef. After the native Play trigger completed, job196 exited1 with `route.fetch: socket hang up` at scripts/e2e-integration.mjs:1597, forwarding Side's heartbeat. Node reported an uncaught promise rejection. No normal metrics, actor-finally reports, native playing, completion or media decode was obtained. Actual091402 storage contains one accepted Start, the real four-song queue and scheduled state; device chunk collections are empty. These are observed results, not proof that the socket error was the first product fault.

## Expected Behavior

A test-owned forwarding failure must reach the browser as a failed network request, not terminate Node outside the journey's error/finally handling. Preserve the actual failure in the existing event collection. Do not fabricate an HTTP success or retry the operation in the bridge. The real client and existing functional assertions decide whether the workout continues or fails.

## Execution Path

The browser requests the authenticated API. Playwright's page.route callback calls forwardActual, which calls route.fetch against the actual loopback backend through the approved tunnel. The asynchronous callback has no rejection handler. A rejected fetch escapes the route callback and terminates the Node driver before normal evidence and teardown finish. The normal top-level try/finally cannot catch a separate callback's rejected promise.

## Most Likely Root Cause

The demonstrated driver crash is caused by the unhandled route.fetch rejection. Source1593–1600 has no catch or failed-route response; the actual stack and missing normal footer support that causal chain. The underlying TCP reset's cause is UNKNOWN. Fixing the callback does not claim to fix a product Start or networking problem.

## Alternative Hypotheses

A failed player predicate may have initiated context teardown and exposed a secondary forwarding rejection. The lack of normal actor-finally artifacts and failure step means this is not established. A transient connection reset may instead have happened first. Native resource exhaustion or escape is contradicted by actual live launcher/browser and unchanged bounded cgroups/limits before cleanup, though no memory-event diagnosis was captured. The outer8-minute timeout cannot explain this attempt: natural now has65minutes and this attempt ended earlier. Camera Start's existing420-second wait had not expired.

## Why Previous Fixes Failed

There was no earlier forwarding repair. Continue lookup, event filtering, bus containment, the natural outer timer and absent End DTO field are independent defects. None handles this asynchronous rejection. Do not undo their successful bounded checks or infer that natural completion passed.

## Unknowns

Why did the HTTP socket close? Did the player reach calibration or encounter a product error first? The next actual run must retain normal probe, fixture and metrics files and the failed forwarding event. Do not infer an answer from the last exception alone.

## Minimal Reproduction

Invoke the exact existing forwarding callback with route.fetch rejecting the observed socket-hang-up error. Its returned promise rejects without aborting the intercepted browser request. A Playwright callback rejection is outside the journey's awaited actor flow. This source reproduction proves the callback handling defect, not a native transport explanation.

## Proposed Verification

Use the existing fixture support and tests to check the exact forwarding implementation: success preserves URL, headers, response and CORS; rejected fetch records method/participant/safe path plus only the first error line, aborts the request and does not retry; an already-closed route also settles without another unhandled rejection. Preserve every functional assertion and do not generate a successful response for failure. Run the source suites and actual normal/paused backend startup. Then execute the smallest next affected native flow after the local Stop fix and a new authorized window.

## Recommended Fix

Move the existing small forwarder into the existing HTTP-fixture support module so its actual body can be tested directly. Add a catch that records the failed forward in the existing backend event array and aborts the native request. Do not add a retry, proxy, new endpoint, response override, proof framework or new acceptance gate. Keep the normal successful forwarding path unchanged. Test-only adapter error handling is the bounded correction; upstream socket and product behavior remain unproved until the actual run.

## Debugging Record

```text
Problem: Test-owned asynchronous API forwarder can terminate the whole driver.
Observed symptom: Actual job196 exit1, route.fetch socket hang up on Side heartbeat, no normal footer.
Root cause: Unhandled forwarder promise rejection; underlying reset unknown.
Evidence: Actual091402 partial store, collected job196 stack, exact callback source.
Failed approaches: None for this defect; previous repairs address different failures.
Corrective action: Record and abort failed request, with no bridge retry/fake success.
Verification test: Actual helper rejection/success/closed-route source cases; real native flow next.
Related files/components: e2e-integration forwardActual; existing HTTP-fixture module/tests.
Remaining uncertainty: First native fault, calibration, capture, natural completion and full decode.
```

## Source repair and next native check

Committed0c5885af keeps the successful forwarding path unchanged and catches fetch/fulfill rejection in the existing helper. It records the failed request and aborts that actual route, including an already-closed-route result. It adds no bridge retry or fabricated response. Four new regressions pass, including an actual HTTP server destroying its socket; the first error line is retained without Playwright's appended private headers/capability call log. Parent's final combined208 affected source tests, syntax, JSDoc, public imports and whitespace checks passed after integrating the local-Stop product fix and both separate optional drivers. The actual1445-module build at a1884b2f passed. Actual API82 HTTP startup passed with local-Stop, real-hit/pause, natural and synthetic-budget-paused natural selectors, explicitly before any browser/camera/game preparation.

This fixes the demonstrated unhandled callback escape, not the unknown upstream reset or first native fault. No new browser result exists. The next authorized affected flow must produce normal result/finally artifacts and show whether calibration, native capture and saving work or expose the original earlier failure. Natural completion and full-media decoding remain unproved on this candidate.

## Actual resource closure

Parent full actual cgroup/resource/profile/argv/socket proof passed04:13:21 BEFORE any contexts/tunnel/test. Final native readback04:20:58 still showed both exact PIDs in the owned bounded service. Helper cleaned04:21:21; Parent independently confirmed ALL current PIDs, full service and browser-scope groups, units, root/profile, forwarding SSH and all four ports absent04:23:18. A first independent assertion incorrectly expected a service-only MainPID property on a scope; actual inspection showed the scope has no such property. The corrected check separately proved service MainPID0 and scope not-found/inactive/empty group, physical group and PID absence; no resource check was waived. C4 actually released claim394b684262684fceb93b68eb01211c64 at04:23:44.234526; Parent native registry readback04:26:23 showed Spark-B available/claims empty. Center completion7fbbbb18 sent04:27. Jobs195/196 collected, lifecycle4huwf closed, watchdog15 removed. No retries, extra cases or surviving authority. Private full launch/final logs remain ignored locally; no endpoint copied here.
