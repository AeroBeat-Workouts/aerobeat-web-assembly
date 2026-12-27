# Full-grid build transfer diagnosis

## Exact observed failure
The assigned Chip build exited 1 before checkout or Vite. Git fetch reported `Repository lacks these prerequisite commits`, including ed3b10bfac97dbec5464d9b2e86fedc0c30113d7 and four other commits. No actual build or gameplay pass resulted.

## Expected behavior
The isolated scratch must receive the full source history needed to check out the chosen Assembly commit, without replacing supplier remotes or other owners' work.

## Execution path
Parent created an incremental Assembly bundle using e2f6e3b..HEAD. The scratch had the prior e2f6e3b source. After the slot lock and load admission, build-full-grid.sh fetched that bundle. Git rejected its advertised prerequisites before checkout.

## Most likely root cause
The integrated parent includes merge-side ancestry not present in the old scratch. Excluding the old base from an incremental bundle does not imply that every remaining prerequisite is available remotely. Git explicitly names the absent prerequisite objects. This is a source transfer failure, not a compiler or product defect.

## Alternative hypotheses
A wrong scratch repository is less likely: the same owned root and prior HEAD were verified. Corrupt transfer is less likely: Git recognized the bundle and reported specific prerequisites rather than a damaged pack. Supplier availability has not yet been tested by this attempt; fetch failed first.

## Why previous fixes failed
The initial incremental transfer assumed the scratch had sufficient integrated ancestry. There was no earlier retry of this failure.

## Unknowns
Whether later supplier preparation and Vite build pass remains unknown. The next build will test those stages after successful fetch.

## Minimal reproduction
Fetch this incremental e2f6e3b..HEAD bundle into the existing old scratch. Git rejects missing prerequisite commits. A complete HEAD bundle should have no prerequisite dependency.

## Proposed verification
Inspect the complete bundle's prerequisites, fetch it into the same scratch, and confirm checkout reaches the intended commit before running the unchanged build stages.

## Recommended fix
Transfer a complete HEAD bundle for this one owned Assembly scratch. Keep the existing supplier stores, lock, load threshold and actual build command unchanged. This adds transfer bytes but avoids another ancestry reconstruction tool.

## Debugging record
Problem: isolated full-grid build cannot receive source.
Observed symptom: Git bundle fetch missing prerequisites, exit 1.
Root cause: incremental range assumes merge-side history the scratch lacks.
Evidence: five concrete absent prerequisite commits reported by Git.
Failed approaches: one incremental bundle fetch.
Corrective action: complete HEAD bundle, same isolated root.
Verification test: bundle verify, successful fetch/checkout, then real Vite build.
Related files/components: build-full-grid.sh and temporary Git bundles.
Remaining uncertainty: actual build and gameplay checks are still outstanding.

## Second build attempt: supplier object missing
At 5:32 PM ET the complete Assembly bundle fetched successfully and checkout reached c886a9af0. This resolves the first transfer failure. The build checked out the first four supplier pins, including content07cea01, then Git rejected the audio pin with `fatal: reference is not a tree: 3e9478e70a65e00697a087f08caaa13da2ffc5da`. The checkout subprocess exited128 and build job bash-443 exited1 before Vite.

Observed cause: the owned scratch supplier object store does not contain that exact commit. This is not evidence of a compiler or gameplay defect. Availability of the remaining supplier pins is still unknown. Do not change release pins or fake clean provenance to bypass this failure.

Next executable check after hardware release: inspect all exact pinned supplier commits in the owned scratch, transfer the missing commits from genuine local Git histories, then rerun the same real build. First verify local source availability while Chip is held; do not retry the build blindly.

At 6:02 PM ET the explicitly released slot1 inspection completed: exactly three of14 supplier pins are absent (audio3e9478e, gameplay2b50f1c, UI2fccf3c); the other11 have exact matching trees. All14 are available with exact matching trees locally. Prepared and verified complete, exact-branch bundles for the three missing histories (116KiB,1.1MiB,68MiB). The existing build script now fetches those three bundles before its unchanged exact-pin checkout and build stages. Next: transfer those bundles and the script, then run the genuine build under the existing lock/load admission and four actual game checks. This is scratch repair, not a change to product pins.

At 5:36 PM ET bb75 renewed the exclusive Chip quiet window for three installs. Parent stopped the Seated runner and its complete exact remote process tree, including queued waits, and verified all owned PIDs absent at 5:37 PM ET. Full-grid build had already exited. No Chip work until explicit release.
