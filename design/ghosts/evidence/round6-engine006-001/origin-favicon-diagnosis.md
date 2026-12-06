# Actual006 first-run diagnosis — loopback origin only

## Exact observed failure

The unchanged real-browser driver saved 24 Mesh and 12 style captures, then failed its strict empty-console-errors assertion: `Failed to load resource: the server responded with a status of 404 (File not found)`. Original `result.json` remains failed and unmodified; contexts are closed. No silhouette score has run.

## Expected behavior and execution path

The isolated origin should serve the seven supplied evaluation files without browser errors. Chrome also automatically requests the origin-root `/favicon.ico`, although the evaluation HTML does not request a site icon. The parent created a fresh Python SimpleHTTPRequestHandler root containing only the `review` bundle link. Python consequently returned an error document for that optional root request, and the existing browser collector correctly recorded a console error.

## Root cause and evidence

Parent job bash-1702 access output identifies the ONLY failed request at 02:21:39 ET: `GET /favicon.ico HTTP/1.1` →404. HTML, JS, CSS, both actual006 GLBs and both original concept PNGs returned200. All requested Mesh/style captures were saved. This is an observed local test-origin omission, not a demonstrated mesh, renderer, reference or shipping-bundle failure.

## Alternative hypotheses

1. Missing GLB, shader bundle or reference: contradicted by their200 responses and all36 saved actual captures.
2. A second unrelated missing asset: not present in the complete access output from this run; recheck the unchanged driver after the origin correction.
3. Body soundness: remains a separate mandatory visual decision, never established by this network diagnosis.

## Previous fixes and unknowns

No fix or retry has yet been attempted. The remaining unknown is whether a fresh browser context is error-free once the optional icon request receives a valid empty response. The corrected origin must not change any of the seven supplied bundle bytes or weaken the collector.

## Minimal reproduction and verification

Load the actual006 review from this fresh loopback root. Chrome's automatic root-icon request returns404. Supply a normal HTTP204 No Content for that optional root request, leaving all other routing unchanged. Run the EXISTING driver ONCE in a new evidence directory, preserving this first failure and its images. Require all original assertions,24Mesh/12styles, zero errors and closed contexts. Inspect the actual final captures before any score.

## Recommended correction

Replace only the parent-owned temporary loopback server with SimpleHTTPRequestHandler plus an explicit `/favicon.ico` →204 handler. Do not modify product HTML, assets, candidate quaternions, helper assertions, masks, camera or publication. This addresses the absent origin response instead of ignoring a console error. It is not another art candidate or score iteration.

## Debugging record

Problem: actual006 QA network assertion fails.
Observed symptom: one console404 after all36 captures.
Root cause: fresh loopback fixture lacks an optional origin-root icon response.
Evidence: exact GET/favicon.ico404; all seven product resources200 in job1702.
Failed approaches: none; original first run retained.
Corrective action: temporary origin-root204 response only.
Verification test: one unchanged-driver rerun, fresh evidence, zero errors, mandatory visual inspection.
Related files/components: parent temporary Python server; check-ghosts-r6-browser.mjs unchanged.
Remaining uncertainty: fresh-context result and final actual-image disposition, pending.
