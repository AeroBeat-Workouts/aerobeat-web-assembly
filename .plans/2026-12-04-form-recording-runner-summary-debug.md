# Paired recording: runner summary and local origin diagnosis

Checkpoint: Dec4,2026,02:20ET. Product/build/driver82f98247, API82decef. This report precedes the follow-up code edit. The feature remains incomplete; this is not installed acceptance.

## Exact observed failure

Actual Spark-B run `local-20261204-070648` passed153/157 in304s. Both real silent camera encoders followed player End, drained their final fragments and received exactly one accepted manifest each. The four failures were:

- Player and both camera `no page errors` assertions reported: `Access to fetch at 'https://api.aerobeat-workouts.com/v1/playlists/daily' from origin 'http://127.0.0.1:5173' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present`.
- The final paired summary threw `TypeError: Cannot read properties of undefined (reading 'endsWith')` at `scripts/e2e-integration.mjs:2488:57`, inside `events.filter(event => event.path.endsWith('/devices') ...)`.

An earlier invocation `local-20261204-070029` failed1/2 before the app loaded. Parent had omitted the existing `AEROBEAT_E2E_BROWSER_CAMERA_Y4M` setting, so the exact native command-line fixture check correctly rejected a local/remote path mismatch. Center explicitly allowed ONE corrected invocation. No guard was changed and no further retry was made.

## Expected behavior

The genuine browser must use the approved recorded fixture and registered localhost origin. Every unexpected page error remains a failure. The paired summary must inspect successful device-registration API events without treating media PUT or analysis-admission records as HTTP route records. It must still require two camera devices, the separate player, one player Start/End and two manifests.

## Execution path

1. Parent starts the exact frozen build on Pico45384 and reverse-forwards Spark5173. The browser-facing origin is supplied through `AEROBEAT_E2E_BROWSER_ORIGIN`.
2. Real Home initialization requests the live daily playlist. Parent incorrectly supplied127.0.0.1 instead of the documented registered localhost origin. The browser reports CORS failures, even though the game can use its ordinary catalog fallback.
3. The actual recording handler writes API events with `type: api` and `path`. Media uploads add `type: put` records without `path`; finalization also adds analysis-admission events.
4. After both cameras complete their native drain, the summary queries the heterogeneous collection as if every event had an HTTP path. The first non-API event throws before the remaining summary assertions can execute.

## Most likely root cause, now confirmed

These are two independent harness problems, not evidence that the upload-cadence fix failed.

- Wrong invocation origin: README lines28/38 already require `http://localhost:5173`. Actual anonymous HTTP checks after cleanup returned daily200 with `Access-Control-Allow-Origin: http://localhost:5173` for localhost, and daily200 with NO allow-origin header for127.0.0.1. This directly matches the browser failure.
- Wrong event assumption: replay of the exact captured JSON reproduces the same TypeError without a browser. The collection contains71 API,55 PUT,1 Start,1 End,2 analysis-admission and2 finalize events. Restricting registration selection to API records yields exactly camera/front, camera/side and player/player. Native data independently shows player-only Start200, End200/early_end and both finalize200.

## Alternative hypotheses

1. Production CORS regression: contradicted by the documented allowlist and successful localhost header check. Do not widen server CORS for this test mistake.
2. Missing device registration: contradicted by the three actual successful API registration records. Filtering only PUT would not be enough because analysis-admission records also lack paths.
3. Recurring recording backpressure: contradicted in this run by both completed native drains and accepted manifests. Keep the2s production fix and existing queue bounds unchanged.

## Why previous fixes failed

The2s producer cadence addressed the earlier real encoder backlog and now passed its affected native boundary. The Stop-depth repair is visibly correct in all four actual Front/Side Ready/REC captures. Neither was meant to repair the summary's event schema or Parent's origin setting. The initial remote-fixture mismatch was an invocation omission, not a product fix attempt; its corrected invocation retained the exact comparison.

## Unknowns

The remaining footer checks and correctly configured zero-error browser journey have not passed. Natural completion, interruption, physical scored-hit/pause mapping, full decode and installed private playback/slots/analysis remain unproven. Replay can protect event selection, but cannot replace a fresh real browser run. AWS PassRole remains a human dependency; no cloud retry is authorized.

## Minimal reproduction

For the summary, include one successful API `/devices` record and one ordinary PUT record without `path`, then run the existing filter. It throws. For CORS, request the daily route with127.0.0.1 versus localhost Origin headers; only the documented localhost origin receives the allow-origin header.

## Proposed verification

Add a small pure registration selector in the existing E2E helper and a focused mixed-event regression. Verify it retains both camera registrations and the player while excluding storage/admission/failed/non-device records. Replay the native event file through it. Retain all original count, kind, account, media and page-error assertions. Run existing helper/source checks and script syntax. Then request a fresh bounded Center slot with localhost origin and the exact remote fixture path; no old claim or endpoint reuse.

## Recommended fix

Select successful API device-registration records before applying camera/player predicates. Use the existing helper module so the behavior is directly testable, not a new harness/framework. No production source, permission, CORS, upload limit, consent or page-error filter changes. Document the existing remote fixture variable alongside the existing localhost instruction.

## Resource result

Helper cleanup02:12:27; Parent independent02:14:02 verified exact browser2111988/launcher2111968/tunnel2165142+2165147, unit/cgroup/root/profile and all four ports absent. Claimb67d9db480ed465c9f7e089af68a5c0f released02:14:16.016ET. Jobs109/112/121 collected; lifecycleymd40 closed. No live browser, tunnel, claim or remote leftovers. Evidence remains private local scratch under HOST `.tmp/integration-e2e/local-20261204-070648`; no private endpoint or credentials belong in this report.

## Verification after the small source repair

At02:28ET the existing helper suite passed4/4, including the mixed actual-event shape and the old unsafe filter's TypeError counterexample. The real captured collection replay passed camera/player kind-role selection, two distinct camera IDs, one player Start/End, two accepted manifests and55 credential-free PUTs. JSDoc/import/script-syntax/diff checks passed. At02:33ET both normal and synthetic-monthly-paused actual-handler HTTP readiness checks passed. No browser was started for these checks. The new predicate does not change production code or any existing assertion. A fresh full real journey is still required.

## Debugging record

```text
Problem: paired native capture completes but the full runner is not green.
Observed symptom: three CORS assertions and undefined.path.endsWith summary crash.
Root cause: wrong127 origin invocation; heterogeneous events queried as all-HTTP.
Evidence: actual153/157, captured-event replay, explicit localhost/127 HTTP headers.
Failed approaches: no attempted summary fix; fixture-path omission failed closed once.
Corrective action: documented localhost invocation and API-only registration selector.
Verification test: mixed-event regression/native replay, then fresh real affected build.
Related files/components: e2e-integration.mjs, existing HTTP fixture helper/test, README.
Remaining uncertainty: fresh full journey, natural/failure/hit mapping and installed proof.
```
