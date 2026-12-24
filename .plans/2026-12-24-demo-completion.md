# Demo completion refresh — 4dofi #2298

Owner: pico/session-992441ca-a9bb-4f92-a9b7-2649d179e59b. Coordinator bb75 assigned local proof only. Goal cap: Maximum safe integer. No publication. Wait for Daily and BeatSaver on Chip before testing.

1. Inspected menu-layouts 79957cc5 and the shared UI contract. Compare with Game completion decisions in 2026-12-22-cover-completion and 2026-12-22-partial-results.
2. Use shared UI d1f82012. Preserve existing demo fixtures and partial route. Adapt the successful workout and check cover consistency. No new UI, service, persistence or design change.
3. Run focused tests and exercise the real local demo in flat and emulated VR on Chip. Owner tracker: 4dofi-results and 4dofi-covers. Capture successful and incomplete outcomes and checked/empty fixture states.
4. Fresh review, document results and any limitations, push topic/4dofi, hand off to bb75. Keep publication separate.

Source QA 66716e77-46be-4e6b-be02-c6d7040638fe verified running, then completed. Found a second mismatch: signed Home history uses even positions, unlike Preview which uses the playlist's completed flag. Thus For You (index 6, no flag) shows checked and Cloud Steps (index 8, true) empty. The UI pin alone cannot fix this input. Use the same explicit flag as Today; preserve friend activity and Guest behavior. Check signed Cloud Steps and For You against the Preview personal playlist board and repeat Home as Guest. No independent song history is supplied by these fixtures. Results source checkpoint b6a1ed01 pushed; runtime verification pending.

## Diagnosis

Problem: Latest UI uses efdc0303, not the Game's d1f82012.
Observed symptom: completed-results.js returns a workout without complete. This is a source mismatch, not yet a browser reproduction.
Root cause: gameplay.js passes completedResults through unchanged. The refreshed shared Results title requires complete === true, so simply rebuilding would label a full simulated run partial.
Evidence: completed-results.js:5–24 and gameplay.js:711–716. Quit, skip and rewind return null instead, so changing their flags cannot fix the success case.
Failed approaches: none in Demo. The Game fix never updated this separate adapter.
Corrective action: set the flag only on successful workouts. Keep the partial branch intact.
Verification test: assert the full flag and null partial cases, then check the displayed title after normal completion and early exit.
Related files/components: design/menu-layouts/src and tools/completed-results.test.mjs; shared results-playlist.js.
Remaining uncertainty: supported cover fixtures and partial route rendering after the shared UI refresh.
