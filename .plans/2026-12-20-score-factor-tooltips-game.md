# Game score tooltip host lane

Status: Game source implementation, focused tests and review complete; ready for parent integration. Parent owns real-build and final acceptance.
Bead: aerobeat-web-ui-wv8t (parent-owned; do not close here).
Approved parent plan: /media/derrick/gambit-sdxc/aerobeat-06f3/score-tooltips-ui/.plans/2026-12-20-score-factor-tooltips.md.
Owner: Game coder session 8e5c4c67-72af-4869-b037-531d2851298d; report to parent06f3.
Baseline: 4a67a8f6. Push target: review/06f3-score-tooltips-game.

## Decision and next check

Keep the scorer's additive percentage-point policy unchanged. Export its existing values and helper for the Preview adapter. Add optional modifier `scoreLine` strings and song `modeScoreLines` keyed by actual mode IDs. Next check: focused scorer and host adapter tests on assigned Spark-C CPU lane.

A mode line comes only from the exact completed existing Preview preparation and matching memory package. It is a starting estimate, not an adaptive final-span prediction. It never starts another chart request. Missing/stale metadata, other songs and unknown singleton-knee totals omit the line. The SDK decides which song is locally selected before showing a mode line.

## Tasks

1. Complete: reconcile missing worktree, create authorized detached tree at baseline.
2. Complete: extract shared scorer percentages/helper; wire existing host metadata and SDK fields; document athlete-visible behavior in README.
3. Complete: focused source tests on Spark-C under `flock -w 180 /tmp/aerobeat-sparkc-browser.lock` with claim a783a362f8754f7c91a8687fc321441a, CPU only. Core suite 38/38; expanded 90/92 with both failures reproduced on untouched baseline.
4. Complete: fresh source review, commit and push at `63be023e8d4be248e08a02a68274f76bd5b64a89`; remote review ref verified and worktree clean. Parent received exact results and QA gaps.
5. Approved follow-up: expose the actual score-board selected song as root `selectedSongId` (null for playlist), independent of the song editor. App passes `song ? board?.id : null`; model preserves it. Existing per-song mode mapping remains unchanged and cannot supply another song's factor. Model regression covers null/default, prepared selected song and another selected song. Spark-C `node --test test/integration-score-tooltips.test.js test/integration-preview-screen-model.test.js`: 20/20 pass, exit 0, same shared lock. Next: push this bounded follow-up for parent's actual paired build.
6. Parent-owned: real paired build, desktop/IWER artifacts, fresh actual-artifact review, Latest checks and final Bead closure.

## Workers

- Coder 9969c5a3-9ea5-4b0e-8a07-802c5bd47a23: scorer extraction and exhaustive prior-output tests only. Launch verified running; returned completed source edits, no test/pass or commit claims.
- Fresh reviewer 117ffdbe-5224-4a63-9095-759a099b825c: completed read-only review of the actual Game diff, surrounding preparation lifecycle and scorer tests. No actionable in-scope defect or concrete avoidable complexity found. `git diff --check` passed. No runtime or visual acceptance claimed; actual UI artifact review remains parent-owned.

## Validation record

Pico executes no tests or builds. Source files copied to Spark-C scratch `/home/derrick/aerobeat-06f3-score-tooltips/game-tests`; existing dependency directory `/tmp/ab467-ar.OCDLC10I/node_modules` borrowed read-only via symlink. This is source-test evidence, not a new pinned product build.

Initial runner attempts failed before tests: bare `node` absent from remote PATH; `/tmp/ab467-ar.OCDLC10I/node` is not a Node installation directory. Existing `/home/derrick/aerobeat-menu-int/node/bin/node` is the selected executable for the actual test run.

Focused command: `/home/derrick/aerobeat-menu-int/node/bin/node --test test/song-score.test.js test/hosted-song-score.test.js test/integration-score-tooltips.test.js test/integration-preview-screen-model.test.js test/integration-preview-acquisition.test.js`.

No screenshot required for this nonvisual host lane. Actual tooltip pixels/interaction and installed acceptance remain explicit parent gaps, not passes.

### Test failure diagnosis

Observed first run: 92 tests, 64 passed and 28 failed. Twenty-six failures report missing `design/integration-research/b2b-shadowboxr.json` because initial scratch staging copied only source, tests and package metadata. The other two failures are the cached/inflight ordinary Flow-to-Boxing owner-identity assertions at acquisition test lines 287/289. Expected behavior in those old assertions is shared ordinary acquisition; current baseline `selectedApiRecipe` explicitly requires a selected Boxing package, so the app correctly replaces the owner. That production logic is unchanged by this lane. No speculative code fix was applied.

Verification completed: exact fixture staging removes all 26 missing-file failures. Expanded current suite: 90/92 pass, exit 1. Untouched baseline `4a67a8f6` acquisition suite in `/home/derrick/aerobeat-06f3-score-tooltips/baseline-exact`: 52/54 pass, exit 1, with precisely the same two failures at lines 287/289. This confirms a baseline test mismatch, not a tooltip observer regression. Core suite without acquisition: 38/38 pass, exit 0; it includes exhaustive 648 old scorer-expression comparisons. Earlier runner-path fixes affected only invocation. Two oversized fixture-copy attempts were cancelled and their partial staging removed; the exact JSON fixture remains available.

Execution path: the test switches choices Flow → Boxing, then `syncPreviewPreparation` compares `selectedApiRecipe` snapshots. Baseline selector returns undefined for ordinary Flow but the full recipe for Boxing. Matching therefore fails and preparation/Workout correctly owns a new snapshot. Stale test assertions require the original Flow owner. Alternative hypothesis (new observer changes matching) is contradicted by identical untouched-baseline failures; missing fixtures were a separate confirmed staging issue. Minimal reproduction is the unmodified baseline acquisition command above. Recommended follow-up: align those two legacy test expectations with the selected Boxing package contract in a separate parent-owned maintenance slice; do not revert production behavior here. Remaining uncertainty is real paired-build tooltip display/interaction, which only parent QA can resolve.

Debugging record: Problem: focused suite failures. Symptom: ENOENT and two owner-reference assertions. Root cause: incomplete scratch fixtures plus stale baseline tests. Evidence: fixture rerun and untouched-baseline reproduction. Failed approaches: invalid Node paths; oversized fixture transfer cancelled. Corrective action: exact fixture staging, no unrelated production fix. Verification: 38/38 core, 90/92 expanded, 52/54 untouched acquisition. Components: acquisition tests, baseline run recipe selector, test scratch. Remaining uncertainty: actual built UI and installed acceptance.
