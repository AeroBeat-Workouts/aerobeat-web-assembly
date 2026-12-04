# Natural footer expects an End field the approved wire contract does not send

Owner: session-aea0dbac-1652-439d-97e6-f016fdc9eb49. Found during final source review before the first natural run. Product8eec3feb remains unchanged.

## Exact observed failure

The natural footer requires `ending[0].ending.partial === false`. The event copies `data?.partial` from the raw End request. The actual controller and its passing authenticated-JSON tests send reason, elapsed time and optional scored hits, but NO partial property. Evaluating the existing predicate on that actual valid shape returns false. This is a deterministic source contradiction, not an observed natural product failure.

## Expected behavior

Accept exactly one successful End with approved reason complete. Both complete manifests must independently retain partial=false, as the existing strict manifest checks already require. Do not invent a wire field or weaken media completeness.

## Execution path

Controller endPlaylist constructs the approved request without partial. The actual API handles that request. The driver logs its raw reason and an undefined partial property, then the natural footer incorrectly demands false for that absent property after full playback.

## Most likely root cause

A client method option was confused with the approved End JSON shape. Controller feature tests assert the exact request and exclude partial. The actual trace logger and natural predicate confirm the mismatch.

## Alternative hypotheses

The API adds partial to the request: impossible; logging reads the original parsed request. A camera manifest supplies it: that is a separate request and is already checked strictly. A failed natural run caused absence: no natural run has started.

## Why previous fixes failed

No repair was attempted for this newly observed contradiction. The outer-timeout repair addresses a separate earlier blocker and cannot create a missing DTO field.

## Unknowns

Actual full playback and media outcomes still require the approved real natural case. No new product behavior or native failure is inferred.

## Minimal reproduction

Use the exact approved complete End shape without partial. The old natural predicate rejects it even when the API status is200 and reason is complete.

## Proposed verification

Evaluate the actual old predicate against the real shape to show false, then the repaired exact predicate to show true; wrong reason/status/count must still fail. Keep both actual manifest partial=false/reason=complete assertions intact. Run syntax, existing affected tests and actual native natural completion.

## Recommended fix

Remove only the obsolete partial field from the raw End trace and the unsupported partial comparison from the End predicate. Rename that check accurately. Leave the actual product/API DTO and every strict native completeness/media check unchanged. Product8eec3feb does not need rebuilding for this driver-only correction.

## Debugging record

```text
Problem: Natural End predicate requires an absent request field.
Observed symptom: Valid approved complete End shape deterministically fails partial===false.
Root cause: Method option confused with actual wire DTO.
Evidence: Controller authenticated-JSON test, driver raw logger and footer predicate.
Failed approaches: None; outer timer is a different issue.
Corrective action: Check approved complete reason; retain independent nonpartial manifest assertions.
Verification test: Exact predicate cases, source checks, genuine natural run.
Related files/components: scripts/e2e-integration.mjs raw End trace and natural footer.
Remaining uncertainty: Actual natural completion and complete native videos remain unrun.
```
