# Calibration build supplier failure

## Exact observed failure
Chip build bash-565 checked out Assembly 4c12fef55, then failed before compilation: `fatal: reference is not a tree: 86808b69dbc17f66ca71d9b740d0809f44c0ea48` in the release supplier checkout loop.

## Expected behavior and execution path
The assigned scratch build imports releaseDependencyPins, checks out each exact supplier commit, stages snapshots, installs dependencies and runs Vite. All pinned Git objects must exist before that loop can complete.

## Root cause and alternatives
Read-only cat-file inspection confirms the scratch Content86808 and Renderer aaac425 objects are missing. Every other pinned supplier, including UI c69721ad, exists. The prior scratch build predates the installed Latest restack. This is not evidence of a calibration product defect or corrupt supplier code. UI bundle transfer succeeded and is not the cause.

## Earlier fixes and unknowns
No fix has been attempted for these two missing objects. Compilation and native calibration behavior remain unknown because the checkout loop stops first. Earlier whole Assembly/UI transfers do not include separate supplier repositories.

## Minimal reproduction and proposed verification
Run the existing supplier checkout loop on the scratch with current pins. Verify `git cat-file -e <pin>^{commit}` for every supplier before rerunning the unchanged build. Successful checkout then compilation distinguishes missing objects from product code errors.

## Recommended fix
Transfer genuine Content and Renderer Git bundles containing the exact installed supplier commits. Fetch into the existing owned scratch repositories without adding remotes or changing pins. Rerun the existing build and native calibration journeys.

## Debugging record
Problem: calibration build cannot reach compiler.
Observed symptom: exact Content commit is not a tree.
Root cause: scratch lacks new Latest Content and Renderer objects.
Evidence: supplier cat-file inventory, bash-565 checkout stack.
Failed approaches: none for this failure; Assembly/UI bundles cannot supply sibling objects.
Corrective action: fetch genuine exact supplier bundles.
Verification test: all supplier cat-file checks; unchanged build; native webcam/stereo journeys.
Related files/components: scripts/release-fingerprint.js; assigned scratch build-calibration.sh.
Remaining uncertainty: actual native calibration behavior until journeys finish.

## Resolution at 7:55 PM ET
The initial Content feature HEAD bundle did not contain the publisher's equivalent restacked commit. Read-only `for-each-ref --contains` identified the real installed ancestry: Content origin/review/umq-after-hands and Renderer origin/fix/p1ril-camera-tween. Fetched those genuine refs and explicitly verified both exact objects. Unchanged build bash-577 then passed supplier staging, dependency installation and Vite. Entry integration-D8q5ubu3.js SHA256 a2750436510ec4308320c4358787c2f5dc1b72c1a0625aadcb73fcb9de77a29a. All four native journeys started in bash-578; no journey pass claimed yet. Earlier queued bash-569 exited at its absent-build precondition and never launched a browser.
