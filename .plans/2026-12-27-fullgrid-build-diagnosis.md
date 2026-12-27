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
