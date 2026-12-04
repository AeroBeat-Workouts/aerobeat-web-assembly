# Local launcher syntax diagnosis

## Exact observed failure
`bash -n scripts/launch-ghosts-spark-review.sh` returned2: `unexpected EOF while looking for matching \`'`. No staging, commit, rebuild, push or remote action in that guarded command ran.

## Expected behavior and execution path
The launcher must parse before checking a live Coordinator claim and window. The local checkpoint command runs `bash -n` before Git/build; Bash parses the parameter-error word in `${AEROBEAT_SPARK_CLAIM_ID:?...}` and stops on the literal apostrophe in `Coordinator's`.

## Root cause and alternatives
Confirmed root cause: Bash quote parsing inside the parameter expansion error word. A one-line minimal reproduction with that apostrophe fails; changing only the error wording to `Coordinator live ID required` passes `bash -n`. A later remote command quote or remote host issue is contradicted by this one-line local reproduction and the fact that no SSH ran.

## Previous fixes, unknowns and verification
No previous fix was attempted. Remote behavior remains untested until the assigned10:00 window. Verify the corrected full file with `bash -n`, then retain all existing live-claim/window checks before the real run.

## Recommended fix
Remove the apostrophe from the diagnostic wording only. No execution or authorization logic changes.

## Debugging record
Problem: local shell launcher did not parse.
Observed symptom: unexpected EOF looking for apostrophe, exit2.
Root cause: literal apostrophe in parameter-expansion error word.
Evidence: exact one-line failing/passing Bash syntax pair.
Failed approaches: none.
Corrective action: plain error wording without apostrophe.
Verification test: paired minimal reproduction and full `bash -n`.
Related files/components: scripts/launch-ghosts-spark-review.sh.
Remaining uncertainty: actual assigned remote launch has not yet run.
