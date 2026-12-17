# Quest 3 playtest feedback — Dec 14 2026

Source: Derrick, VR playtest of Latest on Quest 3, about 1:00 PM ET.
Recorded 2:46 PM ET by the Pico Coordinator (session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1).
Memory: search "Quest 3 VR playtest Dec 14".

## Status

**Held:** routing waits until Chip's DSH P0 fix (dshoa-5qc1j, the history-rescan overload) lands on Pico.
After that, send each item to its owner Lead.
Each item gets a Bead in the owning repo when routed.

Done rule (Derrick, 10:16 AM ET): an item is done only when an athlete can use it on Latest, both on latest-ui and in the Latest game.
Internal checks alone mean "in progress".

## What was tested

- Mode Mix, 360.
- Today's Playlist of the Day on Auto.
- Yesterday's Playlist of the Day on Expert.

## Items

| # | Problem | Wanted behavior | Owner | Status |
|---|---|---|---|---|
| 1 | Lag spikes freeze Quest 3 early in Playlist of the Day gameplay. Likely a stage of next-song prep. | No freezes. Reproduce on Quest 2 first, then fix. Related: Mixed first-switch fix ff6eaf0d. | 467 + c19 | pending |
| 2 | Quest controller buttons can pause or quit during gameplay (dev leftover). | Remove controller button pause/quit during gameplay. | c19 | pending |
| 3 | Final song of yesterday's Playlist of the Day failed to load on Quest 3. | Loads. Evidence: Derrick's latest screenshot from today (on Cookie). | 467 + e5a4 | pending |
| 4 | Auto difficulty never advances beyond Easy. | Auto progresses as designed. | c19 | pending |
| 5 | Lane-change sign is too high. | Sign sits on the playfield at about the athlete's height. | c19 | pending |
| 6 | Boxing stance-change sign never appears (reported last playtest too). | Sign appears before every stance change. | c19 | pending |
| 7 | During a playfield switch, upcoming notes appear on the old lane, then teleport. | Notes reaching the athlete after the switch appear only on the new lane. | c19 | pending |
| 8 | Playfield switch teleports, which disorients. | The new playfield extends quickly out from the athlete platform to its clock-face position. The old one retracts back into the platform (the reverse animation). | c19 | pending |
| 9 | In 360, switching may only go one way around the circle. | Switches go both directions. Verify. | c19 | pending |
| 10 | Controller raycasts are visible during gameplay. | Rays fade in only when pointing at an interactable. During gameplay the ray starts at the saber tip or glove. Menus keep the normal VR pose. | c19 + 92 | pending |
| 11 | VR Search broken: the keyboard appears, but typed text doesn't search, and most filters don't work. | Search and filters work in VR. | 467 + 92 | pending |
| 12 | Home doesn't show the big Playlist of the Day cover and roulette of large covers. | Approved Home (UI main 3975a470) live in the Latest game. | 467 (in progress) | in progress |
| 13 | In VR, selecting an item in a roulette is nearly impossible because drag is too sensitive. | Grip buttons only grab and toss. The index trigger only activates the hovered element. | 92 + 467 | pending |
| 14 | Great/Miss feedback shows only on the right side and in the water. | Side feedback per the approved Split HUD (real renderer words, both sides, not in the water). | c19 + 92 | pending |
| 15 | Between-song panels never fill in workout-so-far stats. | Panels show the stats from the approved mockups. | 92 + 467 | pending |

## Webcam test of Latest, about 3:20 PM ET

Item 3 screenshot: it's on the Quest 3 itself (connected to Cookie by adb/USB). Pull it from there.

| # | Problem | Wanted behavior | Owner | Status |
|---|---|---|---|---|
| 16 | Home roulette doesn't start on the latest Playlist of the Day. | On open, the newest daily is centered; older ones sit to its right. | 92 + 467 | sent 3:25 PM |
| 17 | No playlist starts. The 3‑2‑1 countdown shows in the common UI and audio plays, but gameplay never starts and the loading panel never hides. Likely the Playing `model.playfield` error c19 found. | Gameplay starts after the countdown. | 467 + 92 (urgent) | sent 3:25 PM |
| 18 | The old prototype 3‑2‑1 overlay still shows in webcam. | Remove it completely; use the common UI only. | 467 | sent 3:25 PM |
| 19 | Wrist + Confirm: left-hand Confirm in the bottom-left corner is hard to reach (the arm arcs short of the edge). Tracking may be jumpy because Pico is overloaded. | Confirm targets reachable along the natural arm arc. Answer: is reach measured per shoulder or from the whole T-pose? | 92 + 467 | question sent |
| 20 | Calibrate with webcam auto-completes and drops to the main menu. Top-nav Recalibrate doesn't force a new calibration (repeat feedback). | Calibrate and Recalibrate always run the full ceremony. | 467 | sent 3:25 PM |
| 21 | Preshell and calibration text ignore the text-size rules (repeat feedback). | Follow the text-size requirements. | 92 + 467 | sent 3:25 PM |

## Quest 2 playtest, Dec 16 evening

Source: Derrick's Quest 2 playtest of Latest, Dec 16 evening, relayed by the Coordinator at 9:40 PM ET.
Recorded 9:50 PM ET by tracker steward Lead 839 (session-839aed8b).
Every item has a Bead and a GitHub issue on the AeroBeat board. The Bead is the source of truth; the issue mirrors it.
"RC blocker" means the item must be fixed before the next release candidate ships.

| # | What Derrick saw / wants | Bead | GitHub issue | Owner |
|---|---|---|---|---|
| 1 | Pre-shell title is too small, and the old subtext still shows. | aerobeat-web-ui-45yt | aerobeat-web-ui#201 | UI92 |
| 2 | Menu ray disappears when pointing at empty space. | aerobeat-web-renderer-efh.9 | aerobeat-web-renderer#24 | c19 |
| 3 | Search: typing a query does nothing, filters don't work, no playlists show. Replace page buttons with infinite scroll. | aerobeat-web-ui-ulk7 (submit, Search-page filters, infinite scroll); aerobeat-web-assembly-0ruxr.44.1 (real playlists). Library shared filters stay in aerobeat-web-assembly-0ruxr.41.35 (assembly#1554). | ui#202; assembly#1553 | UI92 + 467 |
| 4 | Library > Daily must include today's playlist. | aerobeat-web-ui-92ap | aerobeat-web-ui#203 | UI92 |
| 5 | Settings shows UI that was never approved, and a Back button sits in the nav. | aerobeat-web-ui-drbp | aerobeat-web-ui#204 | UI92 |
| 6 | My Goal stats are blank. The Level and Points formula is still undecided. | aerobeat-web-assembly-0ruxr.44.2 + aerobeat-web-ui-iowh (stats); aerobeat-web-assembly-ifioq (formula decision) | assembly#1555, ui#205; assembly#1556 | 467 + e5a4; Derrick decides formula |
| 7 | Home Friends empty state and panel are not the approved design. | aerobeat-web-ui-l987 | aerobeat-web-ui#206 | UI92 |
| 8 | Preview v3 is approved for build. | aerobeat-web-ui-hqvv | aerobeat-web-ui#207 | UI92 |
| 9 | Playlist Shuffle, Bookmark, Share and Report do nothing. | aerobeat-web-ui-vh5w (Shuffle), aerobeat-web-ui-9xx0 (Bookmark), aerobeat-web-ui-hqvv.1 (Share/Report) | ui#209, ui#210, ui#208 | UI92 |
| 10 | Up-next text and its progress bar never fill. Discussion pending. | aerobeat-web-assembly-0ruxr.44.4 | assembly#1557 | 467 (discussion with Derrick) |
| 11 | Calibration silently gates the next song, then times out to "Couldn't load". RC blocker. | aerobeat-web-assembly-eq7yd | assembly#1558 | c19 |
| 12 | Video plays about 2 s behind the music. | aerobeat-web-assembly-0ruxr.44.3 | assembly#1559 | 467 |
| 13 | Debug panel shows for admin accounts. RC blocker. | aerobeat-web-assembly-cbzfi | assembly#1560 | c19 |
| 14 | 360 lane sign is too large and clips into the water; lane retract timing is wrong. | aerobeat-web-renderer-efh.13 (sign), aerobeat-web-renderer-efh.14 (retract) | renderer#25, renderer#26 | c19 |
| 15 | Home and VR entry lag. Hypothesis: texture format. | aerobeat-web-assembly-srvsb | assembly#1561 | c19 |
| 16 | Saber ray comes from the wrong direction. Preview awaits Derrick's markup. | aerobeat-web-renderer-31s | renderer#27 | c19 |
| 17 | Pause menu doesn't turn with the lanes. | aerobeat-web-assembly-zo40m | assembly#1562 | c19 |
| 18 | Auto difficulty stays on Easy in Mixed/360. RC blocker. | aerobeat-web-assembly-i525s; aerobeat-web-gameplay-m48, aerobeat-web-gameplay-hbo | assembly#1563; gameplay#16, gameplay#17 | c19 |
| 19 | Level progress indicator (mockup). | aerobeat-web-ui-xqm.37.43 | aerobeat-web-ui#211 | UI92 |
| 20 | Pause title is unreadable. | aerobeat-web-ui-xqm.37.42 | aerobeat-web-ui#212 | UI92 |
| 21 | Move hit feedback lower. | aerobeat-web-renderer-6y3 | aerobeat-web-renderer#28 | c19 |
| 22 | Prototype a center video screen. | aerobeat-web-renderer-we2 | aerobeat-web-renderer#29 | c19 |
| 23 | Video costs GPU; add a Video on/off modifier. | aerobeat-web-assembly-0ruxr.44.5 (game), aerobeat-web-ui-xqm.37.44 (shared toggle) | assembly#1564, ui#213 | 467 + UI92 |
| 24 | No mode switch in a song's final seconds. | aerobeat-web-gameplay-dtz | aerobeat-web-gameplay#18 | c19 |

New Beads filed by the steward tonight: 45yt, 92ap, drbp, l987 (UI); ifioq, srvsb (assembly); 31s, 6y3, we2 (renderer); dtz (gameplay). All others were filed by the owner Leads.

## Resume point

1. Wait for Chip to confirm the P0 fix and R5.1 on Pico.
2. Route items 1–15 to the owners above, with this plan path and the done rule.
3. Quest 2 repro for item 1 needs a Quest claim (quest2-chip) and a test window from me.
