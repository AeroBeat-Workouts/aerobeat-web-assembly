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

At6:09PM ET4e22 released its quiet window. Parent retained bb75's existing slot1 assignment, not slot2, and told ca010869 that slot2 remains available. Repaired build plus four runs resumed as bash-477. Desktop diagnostic reproduction queued as bash-480. Inspected the real1600×1000 error PNG and desktop-results: Preview is reached; noObstacles/noBombs appear selected while earlySpawn remains off at the bottom. No browser page errors were recorded. Added failure-only control-state logging and a desktop-only mode to the existing runner; assertions/native interactions are unchanged. This will identify the failed scroll control before a behavior fix.

## Installed Seated desktop navigation failure, 6:05 PM ET
Exact failure: `desktop page.waitForFunction: Timeout 30000ms exceeded` at qa-remove-seated.mjs35, through expose61 and caller98. The desktop had already reached Preview and passed the choice/lock assertions; the failure occurred while exposing one of the three comfort toggles, not while entering Preview. Stereo completed and reported PASS for removal, legacy migration and saved comfort choices. Desktop remains incomplete; stereo alone is not overall installed acceptance.

Expected behavior: native scroll controls expose noObstacles, noBombs and earlySpawn, each can be selected, and saved values survive reload. Execution path: native setup→Home→Preview→choice and lock checks→expose video→screenshot→expose comfort toggle→press scroll control→timeout waiting for a clickable item.

Leading hypothesis: the desktop exposure helper chose a scroll control that could not satisfy its visibility/hit-target predicate in the current layout. Evidence: timeout is inside press called by expose, and stereo works. Root cause is not yet established. Alternatives: product scroll control defect, stale helper geometry assumptions, or transient menu animation. Which toggle and direction failed is unknown because the runner does not log that state. No attempted fix yet.

Minimal reproduction: run the existing desktop case against Latest77a2f6e4f at1600×1000 with seeded legacy Seated. Proposed verification: inspect desktop-error PNG and desktop-results JSON, then record the target toggle, chosen scroll control and its current live/hidden/disabled/locked/show/want and hit geometry before repeating the native action. This separates a helper mistake from a real unclickable product control. Do not bypass native interaction or weaken assertions. Recommended fix remains pending that observation; no speculative product edit.

At6:40PM ET retrieved the failure control-state artifact. It proves the helper was waiting on `preview-workout-down` while that control was disabled at the bottom of the list. At the same time earlySpawn was fully visible, enabled, unlocked and live: y673.7±42.3 inside viewport264..716, with a complete hit rectangle. Thus the timeout is a helper exposure error, not evidence that the product toggle is inaccessible. The helper treated temporary disabled/live readiness as a need to scroll, then waited forever on a scroll control that became disabled when the existing motion reached the bottom. Smallest correction: decide whether scrolling is needed from actual viewport containment; for a fully contained row, let the existing press readiness wait handle any remaining enable/animation delay. Keep every native click and assertion. Verify with the actual installed desktop comfort selection and reload.

Build evidence recovered at6:40PM ET: Vite completed successfully; integration-BMDWbJmN.js SHA f15408e3eedb1846382e7dc5f9837b4cea3275dbdc03256c4397e737dded46af. Actual flat LEFT passed all20 authored positions/directions, renderer orientation, native hits for all8 directions and all4 columns, plus no page errors. Flat RIGHT was interrupted by the exclusive hold during boot; do not count it as product failure or pass. Remaining flat RIGHT and stereo LEFT/RIGHT queued without rebuilding as bash-500 on the authorized slot1 behind5824.

Debugging record: Problem—desktop Seated proof cannot expose comfort toggle. Symptom—30s wait in press via expose. Root cause—unknown, likely scroll exposure mismatch. Evidence—exact stack above, stereo pass. Failed approaches—none. Corrective action—inspect actual artifact and control state. Verification—repeat native comfort selection and reload. Components—qa-remove-seated.mjs and Preview scroll controls. Uncertainty—failed toggle/control and current geometry.

At 6:05 PM ET bb75 requested a ten-minute Chip handoff for4e22, with4e22 to release it. Seated job bash-466 had exited1. Full-grid job bash-472 had only queued (empty build log); parent cancelled its exact remote tree and downstream four-run chain, verified all exact PIDs absent. The three transferred bundle hashes match locally. Do not restart until released.

At 5:36 PM ET bb75 renewed the exclusive Chip quiet window for three installs. Parent stopped the Seated runner and its complete exact remote process tree, including queued waits, and verified all owned PIDs absent at 5:37 PM ET. Full-grid build had already exited. No Chip work until explicit release.
