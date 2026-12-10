# Charts / provider package (Derrick-approved Dec 8 11:40, via C4)

Mock-up batch for home-v2, to start AFTER the current republish (critic round 1 fixes + 08:17/09:11/10:53 items).
Owner: Task Lead session-81394790-6fbe-47f5-96ee-ccb07274e792. Kit items go to Lead 92 (session-92c70166).

## Scope
1. Difficulty selection is FREE (remove the Pro lock).
2. Preview: remove the Auto subtext "Automatic - follows your score"; centre the difficulty circles in their row, clear of long names.
3. Playlist Preview "Charts" row: Auto (default) / AeroBeat / BeatSaver.
   - Auto: per song, at the EXACT chosen difficulty, use a human (provider) chart if it supports that difficulty + mode + modifiers; otherwise AeroBeat fills the gap.
   - Boxing locks Charts to AeroBeat, tooltip "Boxing uses AeroBeat charts".
4. Each song row shows a source badge: provider logo + mapper credit, or AeroBeat.
5. Every song row is clickable (hover "Click to change") and opens a per-song editor:
   - Play song / Skip song (Play default; Skip default when unavailable, with the reason shown).
   - The shared difficulty selector for this song.
   - Charts for this song.
   - "Use playlist settings".
   - Per-song changes persist per athlete per playlist; FREE.
   - List: skipped songs greyed, overridden songs get a small marker, "N songs unavailable / skipped" count at the top.
6. Home playlists from any provider; the same ranking heuristics, provider-agnostic.
7. Create (revised by Derrick 11:50): song selection ONLY, no difficulty or charts editing (the athlete chooses difficulty in Preview).
   - Song search covers AeroBeat uploads + the BeatSaver catalog, with the same Provider filter as Search, and a source badge on every result.
   - A playlist can freely mix songs from any provider.
   - Song rows in Create can be reordered and removed; they do NOT use the Play/Skip/difficulty editor (that editor is Preview-only).

## Validation
- e2e checks for each rule; the check-backed critic loop (2–3 fresh critics on flat 1280/390 + VR screenshots until no significant defects) before republish.
- Browser runs only on Spark D via `.review/home-v2-round3-20261204/spark-run.sh`; never on pico.

## Status
- [ ] Waiting for the current batch republish.

## Also queued (C4 15:36): "Show Surroundings" AR toggle
- Top-nav utility using Lead 92's new kit glyph (Derrick's icon); Pro-locked; visible only when `immersive-ar` is supported.
- Mock: toggles an AR state — menus hide the theme and show a passthrough placeholder; gameplay shows a faded circular theme island.
- The real renderer API is C19's; Integration wires it in-game later. Mock only.
- Also in the in-game Pause menu when in VR (Derrick 15:36): same rules (Pro-locked, only when `immersive-ar` is supported).

## Also queued (Lead 92, 19:33): adopt the shared Home screen
- After the current batch republishes: adopt `@aerobeat/web-ui/screens` `createHomeScreen({kit,menu},{model,actions})` (kit aa471a37+; contract `aerobeat-web-ui/src/screens/menu/contracts.js`).
- Add the public screens import to the normal build; translate fixtures/state into the model and named callbacks; keep or remove the handle on route changes; delete the migrated local Home drawing. Bars stay host-owned.
- Report to Lead 92 any Home-body change landed after its working-tree extraction (Settings-list bottom chevrons). Parity is checked against the post-critic-round-2 gallery.
- Also adopt `createLibraryScreen` (kit 443888b1, Lead 92 22:26) the same way as Home, in the same shared-screen intake.

## Ownership change (C4 22:30 via Lead 92)
- Lead 92's kit builds the Search and Preview screens, including the Charts row, source badges and per-song editor (items 2–5).
- This mockup supplies only the adapter and fixtures: resolved source, availability, overrides and persistence callbacks.
- No second local Preview layout. Search moves to the shared screen once it is published.
- Shared Search + Preview screens published (kit cd7ba3c6, 22:52): adopt all four shared screens (Home, Library, Search, Preview) in one intake after the current republish; delete migrated local drawing; report producer gaps to Lead 92.
- Shared Settings list published (kit 6d2f7f8a, 23:01; includes cd7ba3c6, bottom chevrons): adopt in the same intake. The local Settings-list chevron change becomes moot once it is adopted.
- Shared Account + Account Privacy published (kit dcd97e0a, 23:15; includes 6d2f7f8a): adopt in the same intake. Friends is in progress at Lead 92.
- Shared Friends published (kit fcc45298, 23:34; includes all prior screens): adopt in the same intake. Audio/Achievements next at Lead 92.
- Shared Audio + Achievements published (kit 0ae8bb75, 23:44; includes fcc45298): adopt in the same intake. Theme grid/swap note next at Lead 92.
- Shared Theme + Swap note published (kit bace9969, 00:11; includes 0ae8bb75): adopt in the same intake.
- Shared Weekly Goal published (kit 0a0d6ae4, 00:30): adopt in the same intake. Country is next at Lead 92.
- Shared Country published (kit 3ae58c23, 00:51; includes all prior screens): adopt in the same intake. This is the latest kit pin for the intake.
- Shared Birthday picker + Birthday hello published (kit 0da03b4d, 01:31; includes all prior screens): adopt in the same intake. This is now the latest intake pin.
- Shared Pause + Results published (kit 6316be64, 05:40): adopt in src/gameplay.js (pause/results routes) after the current adoption batch lands. Host keeps audio units, run phase, recalibration, exit confirmation and navigation.

## Resume point (checkpoint 06:45 Dec 9, before the 07:00 DSH restart)
- Live: interim build 46b1c976 (runtime 72dd82e2, Spark e2e 7600/0), published 02:31.
- Uncommitted in the working tree: shared-screen adoption by three workers.
  - cade9560: Home/Library/Search/Preview on kit 4868d916 (Spark C until 08:00).
  - 8ae9600f: Settings/Account/Privacy/Friends/Audio/Achievements/Theme/Weekly/Country/Birthday/Handle/Avatar/Safety/Data (Spark D).
  - 94bafef1: Pause/Results, then Playing/Between (kit d0ba518b).
  - Also uncommitted: the HUD note-fade, Multiplayer width and Create Rename fixes, the shots renumbering (Charts 271–272, Home 273–277) and the gallery (129/230).
- Next: when the workers report, build, run the full e2e on Spark, commit, run critic round 3 (2–3 fresh critics on flat/phone/VR), then the clean republish via bsgen and reports to C4 and Lead 92.
- If the workers are lost in the restart, re-dispatch from their briefs. The source edits survive in the working tree.
- Shared Calibration + Workout confirmation published (kit de2e5f7d, 06:58; includes Playing/Between): adopt after Pause/Results/Playing/Between. Host keeps tracking, grips, timers, routes, chrome, services and the "Calibrated!" status line.
- Shared Device Privacy (capture/region; not Account Privacy) + Age Notice published (kit 3cd860f7, 08:41): adopt in a later intake. Lead 92 is still remediating the Home/Search/Preview findings (h1k/9xo/2m3/079/rus/72h/imk).
- Reactive theme (C4 11:10): a Settings toggle row "Reactive theme", default ON (themes move and glow with the music; C19 builds the signal). Settings is the shared createSettingsScreen: add it as an entry or toggle there, or ask Lead 92 if the Settings model lacks toggles.
- Preshell webcam tracking-loading flow (Derrick 11:13): start MediaPipe on choosing Camera; after permission show the live feed with "Step back so your whole body is in frame"; a progress ring with "Getting body tracking ready…"; then straight into calibration; on failure an error + Retry. Flat, webcam and mobile. Asked Lead 92 whether it is a shared Calibration "tracking loading" state.
- Shared Parent Approved, Child Options and Parent Dashboard published (kit 879aa885, 13:38): adopt the under-13 screens in screens-under13.js after this republish.
- Camera Menu Controls (Derrick 14:21): a Settings entry with Two-Hand Hold (default) / Point & Swipe / One-Hand Hold, each with a description. Integration defines the contract and Lead 92 builds the shared screen; the mock adds the entry and adapter after the pin.
- Shared Family, Setup (input/camera permission/framing/VR) and Music Rights published (kit 0fd4a9f5, 15:11): adopt in the next intake. Camera Menu Controls is in the next Lead 92 pin.

## Resume point (checkpoint 16:35 Dec 9, before the 16:45 DSH restart)
- Committed 61b9ee08: shared screens + Shuffle, Mirror/Speed/Knee, the 13:34 locks, One-handed L/R, Reactive theme, the camera tracking step, the WebGL fallback.
- Running remotely on Spark D: the full e2e (unit r3e2e-…, out → .review/home-v2-round3-20261204/e2e-61b9), then gallery shots (r3shots → critic-r2 style, out → .review/home-v2-round3-20261204/critic-r3). If the local wrapper died in the restart, rsync dgx-spark-d:~/aerobeat-layouts-sparkrun-r3*/out/ back and clean up.
- Worker 9911c883: Camera Menu Controls adoption on kit bee50533 (uncommitted).
- Latest kit is bee50533 (tracking flat arcs, One-handed detail wrap). The next consumer build uses it.
- Next: critic round 3 on the critic-r3 shots, fixes, the clean republish via bsgen, and reports to C4, Lead 92 (VR header/bookmark per-text records) and Integration (Camera Menu Controls + tracking references).
- Derrick 18:49 Preview UI (via Lead 92 pin): modifier subtext removed except One-handed; One-handed 3-state Off/Left/Right with per-state hovers; new hover copy for lanes/Obstacles/Knee; Speed cycles 1x→1.25x→0.75x; Workout panel retitled "Settings" with no "Sweep through the notes…" line. Adopt it and include it in the clean republish; the host adapter may need the hover copy and the per-state data.
- Shared Create (new/current builder) and Recordings (saved slots, playback, delete) published (kit f2e26b1b, 19:19): adopt in the next intake; Upload/DMCA/picker stay host-owned.
- Lead 92 Preview 18:49 design (pin pending): the adapter binds kind, hand + setOneHanded and rate + setPlaybackRate (worker db4f560f). After adoption, the Preview gallery anchors (153/154/175–178/215/216/258/261/265/271/272/278–281) are stale and need re-capturing for the reference refresh.

## Accepted design choices (C4, Dec 9)
- Home hover card may cover neighbouring row headings while it stays inside its panel and never covers the hovered tile (21:33; C4 raises it with Derrick at the next review).
- Tablet Search shows 2 result rows; Lead 92 found the panel is at full whole-row capacity (21:56; C4 flags it to Derrick).

## Clean republish LIVE (Dec 10, 02:26)
- Commit f129bf4d, kit 19da28f1, served JS index-BFzAiBXB.js (SHA 47315fc4…), gallery 144/251. Full e2e 9296/3 on kit 566acc18 (same tree); Between VR fit verified in captures.
- Open: VR Preview header/bookmark 3.6 px ink adjacency (Lead 92); accepted for now: hover overlay, tablet Search 2 rows; unproven: no flash on inert webcam lane rows.
- Next queued: adopt shared Create/Recordings (f2e26b1b+), Device Privacy/Age Notice, U13 parent/child screens, Family/Setup/Music Rights; Show Surroundings AR toggle.
- Next QA batch (C4 02:31): (1) a VR Between READY-state capture on kit 19da28f1 through the normal fixture → send to Lead 92; (2) a frame-by-frame no-flash sample on a greyed webcam lane press → send the result to Lead 92.

## Lane-fix republish LIVE (Dec 10, 05:10)
- Commit 6c02f521, kit d06489f4, served JS index-C4bEzVYX.js (SHA 123616c2…), gallery 145/253 (adds 291 Between READY). Spark e2e r10 9296/3 (VR header/bookmark ink adjacency only); focused lane probe 13/13 for Pro/guest/free.
- Open with Lead 92: VR header/bookmark adjacency (9xo); READY hint/stats VR readability (25.6).
- Next intake unchanged (see above).
- Brand fonts (kit 60c75fb4, 09:15): import loadBrandFonts from @aerobeat/web-ui/brand and AWAIT it once at startup in main.js, before the first screen or text measurement. Mode labels become Exo2 italic 600 and named subtitles Barlow 300. Then check load, font roles, body retention and fit; the old font goldens are stale. Do it after the current intake workers.

## Resume point (09:23 Dec 10, before the 09:35 DSH restart)
- Live: 6c02f521 (kit d06489f4). HEAD 51cfb8a0 + uncommitted intake work in the tree (keep it).
- Workers running (resume with send_message if interrupted): c3a49a3b (shared Create/Recordings/DevicePrivacy/AgeNotice), c9f4a897 (shared U13 parent/child, Family, Setup; Music rights N/A in the mock). Kit 2dac0fb+.
- Then: brand fonts (60c75fb4), full e2e on Spark D, commit, critic pass, kit gaps → Lead 92, report to C4. AR "Show Surroundings" toggle after.
