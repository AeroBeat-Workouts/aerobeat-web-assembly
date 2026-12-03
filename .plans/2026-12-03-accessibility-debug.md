# Chosen-hand regression diagnostics

## Exact observed failure
`npm test` in `.accessibility-gameplay` passes checks and first ten validation scripts, then `validate-boxing-collider-scoring.js:750` expects `/exactly one left and one right wrist pose|current measured evidence/u` but receives `Equipment poses must match the selected run's measured hand roles`.

## Expected behavior
Default two-hand runs must retain their strict two-pose boundary and established error text. Chosen-hand runs accept exactly their selected measured wrist.

## Execution path
Boxing malformed-pose negative → coordinator.advance → validateEquipmentPoseFrame → new requiredRoles length guard → correct equipment_poses_invalid code, changed human text → assert.throws regex mismatch.

## Most likely root cause
The implementation changed the default error wording while adding the optional role count. The observed exception and regex prove an error-text compatibility regression, not incorrectly accepted malformed equipment.

## Alternative hypotheses
Incorrect one-hand admission is less likely: both new genuine one-hand hit tests passed. A later failure remains unknown until this assertion is corrected.

## Why previous fixes failed
No previous corrective attempts. This is the first full source suite following the initial role-boundary change.

## Unknowns
Later suite results are not available because Node stopped at this failure. Rerun npm test after preserving default error text.

## Minimal reproduction
Run node scripts/validate-boxing-collider-scoring.js with the initial chosen-hand boundary implementation.

## Proposed verification
Keep the existing negative assertion unchanged. Preserve the old message for two-hand requiredRoles; rerun the Boxing script and the complete suite. New chosen-hand tests remain independent.

## Recommended fix
Use conditional error wording: existing text for the default two-role case, selected-hand text for one-role cases. Do not weaken the validator or test.

## Debugging record
Problem: default error compatibility.
Observed symptom: throws regex mismatch at Boxing validator750.
Root cause: unconditional new error text.
Evidence: original expectation and actual exception above.
Failed approaches: none.
Corrective action: preserve old two-hand error text.
Verification test: npm test, including existing negative assertions.
Related files/components: session-coordinator.js / validate-boxing-collider-scoring.js.
Remaining uncertainty: later suite results pending.
