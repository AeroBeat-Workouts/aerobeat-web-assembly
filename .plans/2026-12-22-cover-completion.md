# Consistent cover completion — cs2px

Decision: inventory reported. Coordinator approved shared Recent for signed athletes and existing Guest history. Match songs including playlist tracks by provider and stable ID; playlists by full run of exact ID only. No score, mode or difficulty filter. Hold authored multi-track persistence under xhykt #2196. Home 37df36de merged. Use a9180270c01c0516dd30c807e3e2590a5088c5df with UI efdc0303, sent to integration and bb75. It supersedes the read-only fix 7a96aac5. December 24: bb75 authorized verification against Latest. Git ancestry confirms d99a70f9 includes a9180270. Publisher 81cf confirmed UI d1f82012 and Guest Home to Preview, but not completion checks. No duplicate publish. Local flat, IWER and Guest checks passed. Next: 81cf to coordinate installed checks before Derrick’s acceptance. Guest worker b9d619a9-26ae-4569-95b2-ca9f91bbc94c prepared the offline journey. Local integration-B6Abnu1L.js differs from published integration-D_4I_STN.js. All 26 history, hosted song and playlist score tests passed. No publish. Owner pico/session-992441ca-a9bb-4f92-a9b7-2649d179e59b. Goal cap: Maximum safe integer.

Derrick, December 22, 2:09 PM ET: "I noticed that some listing of a playlist/song don't adhere to filling the checkmark that shows the playlist was completed previously, even though they show the circle on the album cover. This needs a check across everywhere playlist/song album covers appear to make sure they all work"

1. Complete: inventory, diagnosis and rule. December 22 at 2:19 PM ET, Coordinator asked: “a song counts once you finish it in any mode, difficulty or score, on its own or in a playlist. A playlist counts only when you finish it all in one run. Is that right?” Derrick: “yes that is correct”. Sent to Preview. Server trace complete: installed AWS 38b27a8 reads all pages without a retention limit in the adapter, with eventual consistency.
2. Complete: shared history, retry, workout refresh and README pushed. Both model workers returned and their changes were integrated. Preview panel and scoreboard remain with fmzs2.
3. Complete: offline Spark D flat and emulated Quest (IWER) checks after throttling, IWER workout returns and fresh independent reviews. Production API blocked.
4. In progress: sent 81cf separate installed QA requests for #2189 and #2205. Check Latest with loaded artwork, compare Search and Library, then verify Home and reopened Preview after full and skipped runs in separate fresh sessions. Keep open until Derrick accepts. No release or headset work.

Acceptance tracker in the owner session above: cs2px-songs, cs2px-playlists, cs2px-library, cs2px-refresh and cs2px-guest (local d99a70f9 / d1f82012); cs2px-latest (installed, pending).

## December 24 listing checks

Independent review of 26 frames, request logs and calls.json in .review/cs2px-9924/{flat-covers24,iwer-covers24} confirmed the second Recent request recovered from a simulated 429. Search, provider, Preview rows and Saved checked Dancing Queen, not Shut Up and Dance. Home, playlist Search, Daily, Popular and For You checked December Kickoff, not Second Daily. Recent checked both completed records; Bookmarks checked only December Kickoff. Placeholder art, an empty Authored tab and a blank XR last.png do not establish artwork layering, authored entries or a Preview header badge. Only named valid captures count. Preview panel and scoreboard remain separate.

## December 24 local return checks

Reviewer 64468aa0-f4b2-4afe-b36f-2a4f116a0752 confirmed 18 frames and six logs in .review/cs2px-9924. Guest flat-full24, flat-partial24, iwer-full24b and iwer-partial24 passed without account history. The original iwer-full24 blank Home capture is excluded. Synthetic flat-partial-signed24 and iwer-full-signed24 had delayed writes and one stale read. The next read returned only 13760 after a skip or both tracks and the exact playlist after a full run. Reopened song checks, hero and selected thumbnail matched. Adjacent stayed empty. Tracker: cs2px-guest and cs2px-refresh. No live account, artwork layering or scoreboard claims.

## Workout returns — December 22, 5:16 PM ET

The fixed-chart regression failed before the change (zero posts instead of one). With a9180270 all 13 hosted song tests passed. Spark D built integration-C6lxM1LG.js. See workspace `.review/cs2px-9924/` for fixed-before.log, fixed-build.log, iwer-partial2 and iwer-full2 captures and logs.

Fresh reviewer 98ebf889-83ce-41e2-ad06-48ba3c12a0dd checked all eight frames and both logs. Each finished zero-point song posted once without a song leaderboard. After a 2.2-second write delay and one stale read, skipping the unavailable second song checked only Dancing Queen in reopened Preview. Home stayed unchecked. Finishing both checked both tracks, the Home hero and its selected thumbnail, not the adjacent playlist. The synthetic service excludes partial playlists. This does not verify live persistence.

Separate Results follow-up 21tnz: after skipping the final song, Results still says PLAYLIST COMPLETE for one song in 0:08. This can mislead athletes even though history is correct. Sent to Results owner for triage, not a cover change.

## Workout diagnosis — December 22, 5:03 PM ET

Problem: a completed track must count even when it cannot rank. Observed symptom: iwer-full1 finished two synthetic eight-second tracks with zero points. Only the playlist posted. iwer-partial1 finished the first, skipped the unavailable second and posted only a partial playlist. Root cause: finishAdaptiveSong requires a rankable award or standalone playlist to submit a fixed chart. The multi-track board has neither. Evidence: partial log line 44 shows completed, signed API present, board 13760, rankable false, no adaptive run and no pending post. This rules out missing auth or a slow Recent response as the cause. Failed approach: waiting for writes alone cannot recover an absent submission. Verification test: exercise unrankable fixed completion twice through hosted retirement and require one identified song, no leaderboard. Repeat full and partial offline runs. Corrective action: send private completion for a fixed track with a board and include its song key. Keep ranking conditional. Related files: src/index.js and test/hosted-song-score.test.js. Remaining uncertainty: installed results; no live writes authorized.

## Home integration — December 22, 4:40 PM ET

Normal merge db75bf8c keeps Home’s three-read queue. One high-priority Recent call replaces the ten personal reads. Library actions retain immediate reads. Spark D built integration-BjoJALlf.js. Coder dedbd457-2424-4357-9a87-2bfbc3b6da34 verified running: adapt the queue test fixture that still calls the removed Home loop. Worker returned. Parent ran Spark D tests with the updated fixture: 279/288 passed. All 12 queue tests passed; two Home and seven host failures also failed on the original baseline. Both browser-slot runs flat8 and iwer3 finished. Flat Search shows December Kickoff checked and Second Daily empty. Fresh QA 573d2d20-84e4-4e58-81ed-8e5d7ce961d7 verified running, then returned with no mismatches across 20 frames. Home, Preview song rows, Search songs and playlists, Recent, Bookmarks, Daily, Popular and For You matched synthetic history after the initial 429. Your Workouts was empty. Flat made two Recent calls and emulated VR made three, including retries and refresh. No claim of installed behavior. Sent pushed pin 7a96aac5 to integration and Preview. Next: exercise full and partial workout returns with delayed activity writes.

## Resume — December 22, 4:04 PM ET

The context failure cleared and the goal resumed. Spark D flat7 and iwer2 finished. Both show Dancing Queen checked and Shut Up and Dance empty in Preview and Search following an initial throttled read. Emulated Home also distinguishes the two playlists. The first emulated capture (iwer1) had blank frames; iwer2 waits for rendering. Evidence is under workspace `.review/cs2px-9924/`. These are offline checks with synthetic history, not an installed result.

At 4:05 PM ET, verified all ten flat7 and iwer2 Library frames. Recent checked both completed items. The saved playlist stayed checked in Bookmarks. Daily, Popular and For You showed December Kickoff checked and Second Daily empty. No authored rows were seeded.

After the Pico restart window, confirm the Spark D assignment, then run `bash .review/cs2px-9924/run-covers.sh flat8` and repeat with `iwer3` from the workspace. The driver now selects the Search source tab. Check that the results actually contain playlists. Verify full and partial workout returns separately before fresh review.

## Source diagnosis — December 22, 2:15 PM ET

Observed: some circles stay empty for previous completions. Expected: the same athlete and item give the same result wherever a circle already exists. Flat and VR use the same menu components. Below is source behavior, not run evidence. G = Game src/integration; U = UI src/screens/menu. Grid = U library.js:36 → search.js:157 → search-grid.js:29–36,80. Grid always draws a circle, treating missing history as false. A dash means no cover of that kind.

| Surface | Component / circle | Song fill | Playlist fill | History path and cause (G unless noted) |
|---|---|---|---|---|
| Home hero and roulette | U home.js:185–194,313,343 only for boolean | — | Yes on personal score or guest score | app.js:1406–29,3204–09; waits for write, mine or last; failed calls hide circle until next visit |
| Daily archive | Grid yes | — | Only if feed includes completed | library-v2.js:14–30,106–18; no personal lookup |
| Popular | Grid yes | — | Same | library-v2.js:8,29–30,183–90 hydrates art, not history |
| For You | Grid yes | — | Same | library-v2.js:22–26 private mix, generated excluded from Home invalidation |
| Recent | Grid yes | Last standalone only | Not reliably | library-v2.js:35–81 reconstructs playable objects without carrying completion, despite completed events |
| Search songs | Grid yes | Session standalone or direct flag only | — | search-v2.js:76, app.js:1518–19,3185–94; readiness is not history, playlist tracks not added |
| Search playlists | Grid yes | — | No | search-playlists.js:7–27, search-v2.js:76 tests wrapper against song set instead of playlist ID |
| Bookmarks | Grid yes | No durable lookup | No durable lookup | app.js:1470–1502,2006–10, library-v2.js:116; display metadata only, versioned song wrapper not workout ID |
| Your Workouts / My Music | Grid yes for authored playlists | — | No history attached | my-music.js:100–121; api-content.js:897–902 omits multi-song non-API playlist event. Separate persistence gap |
| Create, upload and edit | U authoring.js:61–114 no | — | — | create-v2.js:17–26 draft note and text, no completed item |
| Preview and shared links | U preview-content.js:84–90,137–39,179–92,271 song circles only | Selected personal best or session standalone | No playlist cover circle | preview-screen-model.js:45–52, app.js:1543–55,1635–42; changing board loses other checks. Shared link preview-share.js:75–83 uses same Preview. Separate left panel U preview.js:464–75 belongs to Preview Lead |
| Up Next and between songs | U between.js:175 no | — | — | Circular crop only; current-run progress is not history |
| Playing and Pause | U playing.js:108–151, pause.js:146 no | — | — | Current artwork or video, next is text |
| Playlist Complete and summary | U results.js:17–26, results-playlist.js:298–315 no | — | — | Song art only on playlist results; grade ring not history |
| Profile, Stats, account | U profile-card.js:4, account.js:111 no | — | — | Avatar only; no song or playlist art found |

Problem: the earlier h6y4p repair connected only Home to personal scores. Grid receives no history for most items; Preview uses one active board. No mode or difficulty test in these adapters. Home starts up to ten concurrent requests (app.js:1413). The Home Lead reported five throttled calls at 1:38 PM ET. This can hide Home checks but cannot explain the missing Grid data on a successful load. Which requests failed in Derrick’s session is unknown.

Verification before changing behavior: give one playlist and its track completed history and another pair none. Compare Home, Daily, Search and Preview; change the active board. Repeat with a throttled first read, a delayed workout post and an account switch. A successful history response with an empty Grid distinguishes the missing data path from throttling.

Corrective action proposed: use one account-scoped GET /v1/library/recent (service 1fa09f3 handler.js:1139–59) for completed nonpartial song and playlist plays. Match songs by provider and stable ID, playlists by exact playlist ID. Do not infer a playlist from a song. Ignore mode, difficulty and score. Guest uses device history. Refresh after writes, reject stale responses and retry failures. Keep existing icon placement. Resolve private authored playlist persistence separately if no event exists.

Research children ed351063-e937-4f31-bf60-3fbdcc5109a2, c2052811-9721-4830-9d9f-80f189110662 and 9a40194e-3a6e-497b-baf2-632b18036969 returned listing, non-listing and server evidence. Both implementation children returned. Integrated their models and corrected the Library tests to check actual canvas strokes, not the original playlist object.

December 22, 2:57 PM ET: shared history integrated and README updated. Spark D isolated build integration-CMqFhfww.js succeeded. Source tests (integration home-v2, completion-history, settings-v2, search-v2, preview-screen-model, playlist-scores, navigation-recovery and search-playlists) passed 125/127 including all four new history checks. Both remaining failures reproduce on unmodified 06b64673 with the same pinned UI: Home expects abbreviated calories and a cameraRotation fixture. Local results: .review/cs2px-9924/tests3.log and baseline.log in the workspace. Next: offline Game browser checks, then independent review. No installed result yet.

December 22, 3:15 PM ET: the first browser run stopped at startup because the input chooser called showRound5 before historyRoutes was initialized. Moved history initialization ahead of the chooser in 5128ecff. The rebuilt game opened Home and Preview with a synthetic paid profile, one throttled Recent read and one successful retry. The first screenshots caught transitions, so they are not acceptance evidence. Recapture queued with settled frame checks. The host test fixture omitted the early initialization block; 87d55415 now runs it and checks account resets. Spark D host tests 141/148; all seven remaining failures reproduced on 06b64673 (host-after.log and host-baseline.log). The other focused suites remain 125/127 (tests4.log).

December 22, 3:44 PM ET: offline flat Game with blocked external artwork showed a gold check on December Kickoff and an empty ring on Second Daily (Home, Daily, Popular, For You). Preview checked Dancing Queen but not Shut Up and Dance. Recent checked the completed song and playlist, and saving the playlist showed a checked Bookmark. See workspace .review/cs2px-9924/flat5 and flat6. Search could not fetch external metadata; added an offline provider response to the driver. No authored rows in that fixture. These runs preceded 45f3c568: Preview identified missing AeroBeat provider support, confirmed against service 665d588. The test returned not-completed for aerobeat:morning before the fix because completionKey returned null even with a matching Recent event. Added the provider branch and verified 5/5 history tests including isolation from BeatSaver. Rebuilt; IWER and flat rerun queued behind the shared Spark D browser lock. No installed verification.
