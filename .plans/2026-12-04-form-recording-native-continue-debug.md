# Native camera Continue can finish while the driver waits for its old target

Owner: Task Lead session-aea0dbac-1652-439d-97e6-f016fdc9eb49. Bead: aerobeat-web-assembly-f0hw.12. App82f98247, driverd2eb7394, actual API82decef. Diagnosis precedes code edits.

## Exact observed failure

Real paired run `local-20261204-074951` failed54/56 in80seconds. Exact first failure: `native part camera-continue is ready :: {"route":"home","moving":false,"part":null}`. The front camera's later scheduled-start assertion also failed because setup aborted before the player ran. Correct localhost origin and exact remote camera-file guards passed. This run did not reach decoding, saved Feedback or the repaired registration summary.

## Expected behavior

Reach genuine Home with live content using normal native Continue, whether the real body input or the test's native mouse completes it. Do not wait for a removed Setup target after Home has actually arrived. Keep the final Home/content/same-world assertions, all consent/CV/page-error checks and all recording checks.

## Execution path

1. Side camera boots at Setup, chooses native Webcam and explicitly allows its real fake-device video source.
2. Existing production camera and CV become ready. The `webcam-framing` native probe shows route `setup-webcam`, idle gameplay, four real poses and a fully revealed/live/enabled `camera-continue` target.
3. Driver1922 checks whether route is Home. If not, it awaits `select('camera-continue')`.
4. `select`1749 independently awaits `target`. That helper1712 polls only target readiness and never the already-completed destination.
5. Home arrives during that asynchronous gap. Its old target disappears. The readiness timeout then fails despite actual route Home. The failure probe shows guest/menu/idle, real video readyState4 and25poses; Home's Daily target is live.
6. Paired setup rejects before player start. Front's pending follow-start assertion consequently fails during cleanup.

## Most likely root cause

A test check-then-wait race. The existing precheck recognizes native completion only before entering `select`, not while the target wait runs or while coordinates are read. Code and real before/after probes establish the race. There was no trusted Continue mouse event in the stored camera events. Live body input is the likely source of native completion, but its Setup selection was deliberately omitted from the existing recording-only hands buffer, so that input source is not independently proven.

## Alternative hypotheses

1. Target never ready: contradicted by the actual framing probe's live/enabled/full-reveal target.
2. Camera or game failure: contradicted by readyState4, poses4→25 and idle gameplay on the failure probe. No capture was started.
3. Context reuse or fabricated Home: fresh independent contexts and initial guest/Setup checks passed; no test state setter in this path. No evidence supports this alternative.
4. Earlier upload backlog or summary bug: neither boundary was reached in this run. Do not infer regression or success there.

## Why previous fixes failed

Driver1922 already skips Continue if Home is reached before its one check. That cannot cover a transition during a later awaited target lookup. The origin, camera-file and heterogeneous-event repairs address separate observed failures and do not change this timing.

## Unknowns

The exact native input that completed Continue was not retained; source inspection supports normal Continue handling, but do not claim a captured CV selection. The next full affected native run must exercise this corrected readiness and all later recording assertions. Current data does not prove private saving or decoding.

## Minimal reproduction

Actual native state sequence: framing/target live → caller sees not-Home → asynchronous lookup begins → native Continue reaches Home/removes target → target-only wait expires. A run where completion happens before the caller's check, or after the target lookup finishes, can pass. It is a race, not a guaranteed failure on every run.

## Proposed verification

Inspect the captured native probes against the existing target wait (done: target live before, absent/Home afterward). After repair, perform syntax/import/diff checks and one fresh correctly configured real paired journey. If native completion wins, the target lookup must return without a stale click and the existing Home/live-content/same-world checks must still pass. If no real Home and no live target exists, readiness must still fail. Do not suppress CV, alter state, inject readiness or weaken later assertions.

## Recommended fix

In the existing native target helper, recognize actual Home ONLY for `camera-continue`, both while waiting and when reading coordinates. Return no target when that real destination is already reached; `select` then has nothing left to click. Name the check honestly as target-ready OR Home-completed. Other semantic targets retain their current rules. This closes the observed asynchronous gap without a new framework or production change. A standalone one-line predicate test would not exercise this race; the genuine existing journey is the affected-boundary regression.

## Source verification after repair

At03:01ET script syntax, JSDoc/import policy and diff checks passed. A unit-driver replay executed the ACTUAL target callback source against the captured framing→Home sequence: it returned no stale target. Removing only the new in-wait Home recognition reproduced RED readiness. Missing Continue without real Home still failed, as did an unrelated missing target even on Home. This is unit-driver evidence, not browser acceptance. Existing final Home/content/same-world and all recording assertions remain unchanged; the fresh native run is still required.

## Cleanup and next authorization

No retry occurred. Helper cleaned exact owned native resources02:53:51; Parent independently verified exact PIDs2163022/2163045, entire service cgroup, root/profile, tunnel2204352 and remote45449/5173 plus local46449/45386 absent02:56:03. Exact native claim449dd37f2f1c41f68c2c263a71c1c3b1 released02:56:15.720, jobs141/142 collected, reminder11 deleted, lifecycleqv9zk closed for cleanup only, Center received completion. Next window needs a new Center GO; per Coordinator's new rule, send `[claim-request] <window>` to Coordinator43415, who owns the next claim/release. Task Lead reports early `[spark-X done]` after independent cleanup. No old GO/claim/endpoint reuse.

## Debugging record

```text
Problem: Native camera Setup completion races test target readiness.
Observed symptom: camera-continue absent while actual route already Home;54/56 failed.
Root cause: Precheck is outside asynchronous target wait/coordinate lookup.
Evidence: Actual framing/live target and later Home/idle/realCV probes; driver1712/1749/1922.
Failed approaches: One before-select Home check alone does not close the gap.
Corrective action: Observe actual Home during existing Continue target resolution; no stale click.
Verification test: Fresh native paired journey, all original content/consent/CV/media/error assertions.
Related files/components: Existing E2E native target/select helpers; native camera Continue.
Remaining uncertainty: Exact native selection input; full later save/decode/private/installed flow.
```
