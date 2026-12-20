# Library filters

Approved Dec 20 via bb75. Implementation and Guest review complete by pico/session-c5fe8402-4064-4112-8ebd-ea22b18862a6. Signed verification remains open. Goal cap: Maximum safe integer.

At 1:27 PM ET bb75 assigned qj2ep and ht3d8 follow-up to pico/session-a6479cff-da53-4f1a-9b6c-ea32ca4227c1. Wait for Derrick to authorize the next signed window. Keep both personal rows pending. Report sanitized results to bb75 and Backend3. No new permissions granted.

Decision: ship Daily and Your Workouts first. Backend3 owns the newly approved private history endpoint. 81cf replaces 467 for Latest. No account writes. Use Guest and browser-only synthetic responses on assigned Spark-C. No signed browser access.

## Dec 20 checkpoint
- Backend3 confirmed prior plays but no authored playlists in the aggregate check. The existing music response separates owned playlists from shares. Picks and ratings are not play history. Agreed GET /v1/library/recent: completed nonpartial events, newest first, typed song keys and playlist IDs. Backend3 deploys after validation.
- Assembly library/filters: 92f91198 and fd5188c3 include the Home API date without changing the fallback. 8872271b replaces downloaded songs with the current athlete’s playlists. Spark-C build passed with UI e3f410e3, theme 0fc444d8, bundle integration-BDb6u2np.js. Old navigation fixture failed 13/14 on both Daily alone and combined, with missing app dependencies and obsolete import expectation.
- f474832d repaired the stale test setup. Daily and Your Workouts passed 16/16 checks and both desktop journeys. Sent c3c18990..f474832d to 81cf for Latest.
- c375af13 connects Recent to signed play history, resolves playable items and ignores late results on sign-out. Independent desktop review found that a shared song reference could replace a known title with a number. d0c6cc27 prefers catalog titles and reuses ready upload maps. Rebuilt on Spark-C with the same UI and theme: integration-Cozeb6Rx.js, 18/18 navigation tests including that collision.
- Desktop Guest and synthetic Pro both saw Hero Showdown then Desert Planet Epic. Guest saw empty personal lists and requested no history. Synthetic Pro saw only the three owned playlists and a played song before a playlist, without repeats. No writes. Evidence under .review/library-c5/results in the AeroBeat workspace, logs title-build.log and title-browser.log in its parent. Not signed installed proof.
- Latest Game d09c2d0e, UI 5735712, integration-DzfwLzxw.js passed Spark-C Guest at 12:53 PM ET. Mouse setup → Library → Daily showed Hero Showdown then Desert Planet Epic. Your Workouts showed no results. No writes. Reported to 81cf. Evidence: .review/library-c5/latest/desktop-guest-{daily,authored}.png and matching JSON, latest-game.log.
- Demo also filtered out today in design/menu-layouts/src/daily.js. Sent library/demo-daily bb5ec9bc..b1d29f94 (22851551 fix and regression test) to 81cf. Spark-C UI e3f410e3 index-C9dTNfLa.js passed 7/7. Guest mouse setup → Library → Daily showed Hero Showdown then Desert Planet Epic, no writes or page errors. Local proof .review/library-c5/demo-local/daily.png and daily.json, demo-build3.log and demo-browser3.log. Latest Demo b1d29f94 UI 4fca350 index-DN_A6_5q.js passed the same Guest journey at 1:02 PM ET. Both leading covers visible. Evidence .review/library-c5/demo-latest/daily.png and daily.json, demo-latest.log. No writes or page errors.
- Fresh reviewer d48d3e18 inspected Game code, eight screenshots, JSON and logs. No filter blocker. Guest Home still loading at capture; artwork blocked in test. Not signed or installed evidence.
- Backend3 confirmed live 780e3941, Guest 401 and health 5/5. Sent f474832d..d0c6cc27 to 81cf at 12:54 PM ET. Latest Game 743bd8ed UI 194abaa integration-Dy59two0.js passed Guest mouse checks at 1:13 PM ET. Recent and Your Workouts empty; no history request, writes or page errors. Daily still correct, all eight fully visible covers loaded. Evidence .review/library-c5/latest-recent/desktop-guest-{recent,daily,authored}.png with matching JSON and latest-recent.log. Per bb75, a647 owns signed verification. Keep personal rows pending and relay the result to Backend3.

- Daily complete. Fresh reviewer a6bf812c checked both installed screenshots, JSON, logs, drivers and source. No filter defect. Demo’s temporary driver checks presence; the screenshot confirms order and the repository test checks order and future exclusion. No further product change needed.

- Fresh reviewer 8a3e3f2b confirmed the 743bd8ed Guest flow, visible covers, no recorded history reads and both empty personal lists. The optional skip in the temporary driver was off. Local synthetic results do not prove signed behavior on Latest. Removed the owned 3.4 GiB Spark-C scratch after copying evidence. At 1:27 PM ET a647 confirmed the prior signed check predated 743bd8ed, never opened Library and has no time remaining. One playlist was created, not a verified total. Notified Backend3 and requested the next authorized window or follow-up owner from bb75. Check Recent against completed song and playlist plays in order, and Your Workouts against the current authored list, not an assumed count.

## Goal and tasks
1. Diagnose assembly aerobeat-web-assembly-qj2ep (Recent), aerobeat-web-assembly-ht3d8 (Your Workouts), aerobeat-web-assembly-xmhw3 (Daily). Reports verbatim in Beads.
2. Fix only the affected data paths. Check newest played songs and playlists, only authored playlists across visibility settings, and today first without losing prior days or changing Home. Preserve existing safeguards and layout.
3. Run focused tests and real Library journeys on the assigned Spark. Compare screenshots with the approved baseline where applicable. Hand client commits to 81cf. Verify Game and Demo on Latest. Session tracker keys recent, authored, daily and demo-daily; four installed rows.
4. Get independent artifact review, check README and docs for affected guidance, record results, close verified issues and push.

## Diagnosis — Game c3c18990, UI 74202977, Demo bb5ec9bc
- Exact failures: see verbatim Beads above. Reproduce by opening Library after play and downloading songs, then switch Recent → Your Workouts → Daily. Expect played items, authored lists only and today first respectively.
- Path and causes: app.js libraryView lines 1680–1697 maps local song downloads to Your Workouts and supplies a literal empty Recent. library-v2.js model consumes these unchanged. Its remote feed line 27 drops today's date with strict `<` against Home’s date.
- Alternatives: public GET /v1/playlists and /v1/playlists/daily both returned daily-2026-12-20 Hero Showdown, four songs, at 11:30 AM ET. Thus neither server lag nor time zone explains today's exclusion. Even correct personal data cannot reach either hardwired feed. No previous repair attempted. Signed history endpoint and fixture coverage remain unknown; Backend3 checking.
- Verify before fixing: compare both feeds above, test equality plus future exclusion and previous day; use distinct play, download and author lists. Fix Library only with inclusive date, signed history and own music playlists; preserve Home, bookmarks and Guest isolation.
- Research child 78fb2c18-c8e2-4d45-a437-96b5c9348865 verified running: trace Daily client/server omission read-only.

Problem: Library filters. Observed symptom: empty, wrong or late results. Root cause: placeholder feeds and exclusive cutoff. Evidence: source and public responses above. Failed approaches: none. Corrective action: use proper feeds and inclusive date. Verification test: three real filter journeys. Related files: app.js, library-v2.js. Remaining uncertainty: signed API coverage.

## References
Assembly verification standard Nov 30 and release process Dec 1. Latest Game integration and Latest UI. No new design or release authority.
