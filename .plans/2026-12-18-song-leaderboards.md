# One leaderboard per song — design review

Dec 18, 2026 · aerobeat-web-assembly-feia6 · review/55fdl-score4 · owner session-a6479cff-da53-4f1a-9b6c-ea32ca4227c1 for session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1. Design only. No build, deployment, account, playback or changes to approved screens. Derrick confirmed at 10:20 AM ET: chart edits preserve scores, ranks and checkmarks. Show the achievement time on hover only. Both quotes recorded verbatim in feia6. Latest source 25c0a28f (app.js:2185–89, index.js:1194–1202) starts each song fresh. Gameplay requestStart clears score partitions, including combo, and song-fever.js starts a new interval list. Fever R3 (web-ui .plans/2026-12-17-fever-gameplay.md:19,25) shares a streak only across Mix cuts within one song. Answered bb75; no carry-over adjustment. The installed playlist work in 55fdl stays separate.

1. In progress: measure matched notes (1ad20fe2-0d19-4317-8618-28387872e1bb) and verify Beat Saber equivalents (26568c24-ac69-415c-9aec-81ebc1d186bc). Both confirmed running. Respect the December 12 server variant decisions.
2. In progress: Lead documents best vs latest, score math and fever isolation, and marks up real preview captures with sample data. Do not update the product README for a proposal.
3. Pending: check calculations and mockups, fresh review, deliver to cookie:/home/derrick/aerobeat-review/song-leaderboards/ and verify receipt. Record results here and in the Bead. Push only owned documents.

Tracker in owner session: song-rules, song-counts, song-modifiers, song-preview. Source-only design review, not installed game evidence. No new approved golden. Resume with scoring and Preview annotation while measurements run.
