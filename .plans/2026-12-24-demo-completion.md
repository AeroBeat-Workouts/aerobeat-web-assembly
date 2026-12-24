# Demo completion refresh — 4dofi #2298

Owner: pico/session-992441ca-a9bb-4f92-a9b7-2649d179e59b. Local proof complete. No publication authorized. Owner tracker: 4dofi-results and 4dofi-covers.

1. Inspected menu-layouts 79957cc5 against the Game completion rules.
2. Fixed successful workouts (b6a1ed01) and Home history (41741033). Source review found Home used carousel position instead of the playlist flag, reversing For You and Cloud Steps. Home now agrees with Personal Playlist. Guest and friend activity are unchanged.
3. Built and tested with shared UI d1f82012 on Chip using mouse and emulated VR.
4. Independent reviewers checked 14 screenshots. Results and limits below.
5. Hand off topic/4dofi to the Coordinator for a separate publication decision.

## Diagnosis

Problem: Latest UI uses efdc0303, not the Game's d1f82012.
Observed symptom: completed-results.js returns a workout without complete. This is a source mismatch, not yet a browser reproduction.
Root cause: gameplay.js passes completedResults through unchanged. The refreshed shared Results title requires complete === true, so simply rebuilding would label a full simulated run partial.
Evidence: completed-results.js:5–24 and gameplay.js:711–716. Quit, skip and rewind return null instead, so changing their flags cannot fix the success case.
Failed approaches: none in Demo. The Game fix never updated this separate adapter.
Corrective action: set the flag only on successful workouts. Keep the partial branch intact.
Verification test: assert the full flag and null partial cases, then check the displayed title after normal completion and early exit.
Related files/components: design/menu-layouts/src and tools/completed-results.test.mjs; shared results-playlist.js.
## Local proof on Chip

Assembly 41741033, UI d1f82012, renderer d2cf1c5 and contracts 950b7b3 built index-BSXpxku6.js in isolated scratch. Both completed-results tests passed. The desktop driver used the standalone Demo picker and real mouse targets. The existing clock multiplier advanced all 12 Cloud Steps songs and 11 transitions without skipping. Results showed PLAYLIST COMPLETE. Pause → Exit workout → confirm during Lagoon Drive showed a partial run, not completion.

Independent reviewer 26b07e3e inspected all seven desktop captures in Pico’s project .review/4dofi-9924. Signed Cloud Steps was checked on Home and Personal Playlist. Guest Home was empty. Signed For You was empty on Home and Personal Playlist. No actionable mismatch. The full frame shows the title during score reveal, not final totals. Evidence: flat-{cloud,cloud-board,guest,unplayed,unplayed-board,full,partial}.png. No independent song history or persistence is claimed.

Emulated Quest 3 controller triggers reached Home and reproduced the same cover and Personal Playlist states. Completing all 12 songs showed PLAYLIST COMPLETE. Exiting between songs after 1/12 showed a partial run despite previous completion. Independent review found no in-scope mismatch in xr-{cloud,signed-board,guest3,empty3,board3,full,partial2}.png. Calibration hover and VR Pause were not verified. The small partial explanation and synthetic score totals were outside this check.

Both local checks passed. No physical headset, installed Demo or publication was involved. Next: Coordinator decides whether to integrate topic/4dofi with UI d1f82012 for a separately authorized refresh.
