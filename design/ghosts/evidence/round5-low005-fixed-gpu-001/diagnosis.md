# First imported-mesh capture: auxiliary favicon failure

## Exact observed failure
`capture-ghosts-fit.mjs` exited1 at the empty-error assertion: `Failed to load resource: the server responded with a status of 404 (File not found)`. The actual Flow render and unchanged-mask score exist: IoU0.6513930841, FAIL against0.90. Boxing was not reached. Do not call this pair complete.

## Expected behavior
Both original1024² references and the actual production skin must capture with no resource errors. Camera, masks, geometry and scoring are not changed to fix an auxiliary request.

## Execution path
The CLI captures the engine page, navigates the same page to the original reference PNG (line41), then asserts collected errors at line48. The raw-image document requests `/favicon.ico`. The isolated QA server contains only fit/review symlinks, so that request returns404.

## Root cause and evidence
The server log shows200 for fit HTML, JS and reference PNG, and the sole404 is `/favicon.ico`. Source fit HTML already contains a data favicon, so changing it would not fix the later standalone-image document.

## Alternatives
A missing engine asset is contradicted by the server log and successful actual mesh render. A shader failure is not observed. The poor silhouette score is separate and remains a real failure.

## Previous fixes
None attempted. The initial missing-fit-HTML-favicon hypothesis was rejected by reading the existing HTML.

## Unknowns
Whether an additional failure appears in Boxing is unknown until a complete repeat.

## Minimal reproduction and verification
Open the isolated engine page and then its reference PNG; inspect the server log. Provide a real empty favicon at this owned QA server root, repeat into a NEW evidence directory, and require both cases/no errors. No network interception or ignored errors.

## Recommended fix
Add only the missing auxiliary asset to the temporary isolated server. Do not alter model, camera, masks or metrics.

## Debugging record
Problem: incomplete first imported-mesh pair.
Observed symptom: auxiliary404 abort after Flow.
Root cause: raw-image document requests absent global favicon.
Evidence: server log; CLI lines41/48; existing HTML data icon.
Failed approaches: none.
Corrective action: actual temporary server-root empty favicon.
Verification test: complete new high/low capture with both modes and zero errors.
Related files/components: capture-ghosts-fit.mjs, owned temporary HTTP root.
Remaining uncertainty: first Flow anatomy FAIL0.6514; Boxing/new007 not yet measured.
