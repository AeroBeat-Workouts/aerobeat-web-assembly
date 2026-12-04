# Front-loss test wait: diagnosis and repair

Status: COMPLETE. The actual-loop regression reproduced the same ReferenceError before repair; the minimal existing-J.sleep repair and246 recording checks pass. Genuine220604 then passed172/172 in896seconds, including the real600000ms grace, explicit missing Front, privately playable silent Side and exact native/Pico cleanup. Original feature delivery remains open for combined and installed checks. Parent owns f0hw.24.7.2. The original objective remains open.

## Exact observed failure

Actual built run `local-20261204-213717` failed169/170 checks after296seconds: `ReferenceError: sleep is not defined` at `scripts/e2e-integration.mjs:3009`, inside `pairedWorkoutRecording`. Its log is `.tmp/qa1635-front-loss-private.log:173–175`.

The real Front permission revocation, trusted track-ended event, native encoder stop, device_lost, continued Side bytes, continued gameplay and player-owned End passed. The API reported its600000ms lifetime. The runner then threw before waiting. This is not missing-view or ten-minute acceptance.

## Expected behavior

Wait the actual API lifetime without advancing clocks or shortening it. Poll every2000ms until the producer explicitly reports Front missing. Then check private Side playback, silent decoding and truthful Feedback.

## Execution path

Three real browser contexts use app83 and local API82. Player starts the playlist. Only Front loses camera permission; Side and gameplay continue. Player ends. Side uploads and finalizes; Front has no accepted manifest. GET returns Front uploading and limits.finalizationGraceMs600000. The paired function enters its wait loop and calls an unbound identifier.

## Most likely root cause

The new interruption branch copied a bare `sleep` call into `pairedWorkoutRecording(J)`. That function never defines or imports `sleep`. `openJourney` already supplies `J.sleep`, backed by `page.waitForTimeout`. Other journey functions destructure that helper locally, but sibling function scope does not transfer bindings. Source grep and the exact native stack agree.

## Alternative hypotheses

1. Browser timeout or API failure: contradicted by ReferenceError before any wait or next GET.
2. Product camera-loss bug: contradicted by the passed native permission/encoder/Side/game checks; later finalization remains unknown.
3. API lifetime mismatch: contradicted by the passed exact600000ms check.

## Why previous fixes failed

No fix for this error has been attempted. The prior interruption source tests checked lifetime and missing-state assertions as text but did not execute this loop. The recent combined-backend fix concerned a different path and did not exercise interruption.

## Unknowns

The real ten-minute transition, final Side decode and resulting Feedback remain unverified. One fresh contained Front-loss run after the repair resolves these; no product change is justified now.

## Minimal reproduction and proposed verification

Execute the actual loop source in an async function with its real available `J` parameter, uploading feedback and an existing `J.sleep` stub. Do not provide a free `sleep` variable. Before repair it must reproduce ReferenceError. After repair it must call J.sleep with2000, fetch the next producer state, and stop only on an explicit non-uploading state or the existing deadline. This is source-only regression proof, not the native ten-minute check.

## Recommended fix

Change only `await sleep(2000)` to `await J.sleep(2000)`. Reuse the existing journey helper; add no timer abstraction, import or dependency. Keep600000ms lifetime,2000ms poll and15000ms margin unchanged. Run the focused regression, relevant recording suites and the genuine fresh Front-loss case.

## Closure and next run

The failed case retained rawcase1/FIRSTfinal0/cleanup0. FIRST final UNMODIFIED proof at16:42:14.593 verified121threads/12processes with8–15/800%/8GiB before cleanup. Exact native union absence passed. Parent independently verified AFTER exit at16:49:32: own Pico unit not-found/MainPID0, whole cgroup and all four recorded PIDs absent, both ports absent. Private pre/post archives remain retained. No native case remains. Child prepares fresh qa1700-front-loss identities; Parent owns review/binding/run. The already prepared real-moving combined input remains private and untouched for the following case.

## Debugging record

Problem: interruption acceptance cannot reach real grace.
Observed symptom: ReferenceError at the first polling wait.
Root cause: bare sleep is outside its defining function scope.
Evidence: actual169/170 native result, paired function scope, existing J.sleep helper.
Failed approaches: none for this error; earlier text-only checks missed execution.
Corrective action: use J.sleep; no product or timing change.
Verification test: execute actual loop with J only, then fresh native full-grace case.
Related files/components: e2e-integration.mjs; integration-round5-account-capture-driver.test.js; API82.
Remaining uncertainty: full-grace and final private Side flow until genuine rerun.
