# AeroBeat menu design (screens, contents, interactions)

Status: agreed with Derrick on 2026-12-01. These are the rules every menu, theme and integration Lead builds to. Owner: Pico (AeroBeat Coordinator).

## Delivered slice — Derrick review round 5 (2026-12-02 16:18 ET)

Derrick explicitly approved replacing all bottom-corner Back/Play/Next/Home/Play again bubbles with the theme's ordinary glass pill/panel controls: white contrast backing, icon and label, roughly the same prominent corner placement. Existing x/y and widths320/340 stay; height120. There must be no corner-bubble geometry. All round4 behavior stays.

- Ownership: kit worker0750a0bc owns kit.js; caller worker48eb517b owns four screen/gameplay files; tools worker0421521d owns the existing E2E/capture assertions; docs worker0db62c6f owns README. Same Bead qhbv, branch menu-layouts, owning session81394790-6fbe-47f5-96ee-ccb07274e792.
- Validation: build early, refresh all72 flat/IWER gallery states because their Back corners changed, inspect actual new pills/ink/overflow, then publish exact pushed candidate and run complete public mouse E2E. Round4 local643/0 is historical; do not claim a round5 local full-suite rerun. The final current-build full public suite is stronger installed evidence for retained functionality. Native row keys remain the same, with round5 references/build and current evidence.
- Superseded: round4 public job266 was intentionally cancelled after the new request; it never passed and must not count. Current published round5 source is cd25bdf;340b48d is historical.
- Spark Center explicitly extended the same spark-d CPU-only0–3 allocation to17:30 ET at16:36 after an actual readability fix. Old reminders removed; schedule11 warns17:20. Own browser203, tunnel197, HTTP196 are unchanged; shut them down and verify by17:30, then send Center complete. Leave audio/review/bsgen alone.
- Actual QA found white glass glare occluding the top of Back at11-playlist-flat (BteacVz4). Stopped obsolete sweep273. Small fix: existing corner content plate renders after shell, depthTest/depthWrite false; no new entity/layer/shader or projection change. Ordinary pills unchanged. Runtime tests now verify actual plate/slab draw orders and material flags.
- Final captures16:51: index-Bm4Abnjg.js passed full72 flat/IWER sweep job280 with zero page errors, actual corner slab/no-ball geometry, plate-after-shell/depth flags, Back ink≤1px and live overflow assertions. Fresh11-playlist flat/IWER plus21Results and29signin flat visually confirm unoccluded dark Back/Play/Home/Play again labels with white backing and glass perimeter. All144 gallery JPEGs use this final build. IWER is a Quest3 browser mirror, not independent both-eye proof.
- Published and tested: coherent source/gallery cd25bdf pushed and published16:52 folder-only/delete/invalidation. Publisher and independent HTTP verify200/index-Bm4Abnjg.js. Actual public Spark mouse job291 completed17:09 exit0: **691 passed,0 failed**; all643 retained checks plus48 corner checks, with no page-error/live-overflow failures. Command from design/menu-layouts, with BROWSER_WS set to the owned Spark endpoint: timeout 1500 node tools/e2e.mjs https://www.aerobeat-workouts.com/review/menu-layouts/; log design/menu-layouts/shots/e2e-round5-public-spark.log. No duplicate round5 full local-suite run is claimed: current installed evidence exceeds the minimum local-built level.
- Native acceptance owner81394790 now records all nine required rows passing on currentBm4: seven flow/full-suite rows have installed evidence from291; two capture/geometry rows have actual local-built evidence from280. Its live tracker is authoritative, not a duplicate table here. Job289's16 candidate differences are12.807–42.094% versus unapproved round3: approved revisions/unmasked animation, **not golden passes**. No fidelity tier or goldens are approved.
- Cleanup complete17:11: inspected exact owned executable argv, stopped Node/Chromium/crashpad under aerobeat-menu-layouts-round4; recheck found zero owned processes and no remote9225/5211 or local9225/5211 listeners. Browser203 exited0; tunnel197 and HTTP196 intentionally stopped/collected. Center chip/0c20067c notified complete before17:30. Node/Chromium caches intentionally retained; other audio/review/bsgen work untouched.
- Delivery complete; qhbv closed17:17 with the assigned menu-layouts Task Lead actor. This final plan-only delivery record leaves public source cd25bdf unchanged, so no folder republish is needed. Coordinator43415b9f receives exact results and links after the push. Extraction remains HOLD pending Derrick's design approval; no production work or broader acceptance is authorized.

## Previous slice — Derrick review round 4 (2026-12-02 14:52 ET)

Coordinator relayed Derrick approval: apply all feedback, republish, public E2E on Spark. Same isolated worktree/branch. Previous delivery6f285fe is clean/pushed; publicb790dd0. Never treat round3 passes as round4 acceptance.

- Kit worker0750a0bc owns only src/kit.js: center Back label AND subtitle on every bubble, expose measured text-bbox center for automated check; preserve other styles.
- Account worker0db62c6f owns only src/screens-account.js: returning hosted signin returns signed-in without registration; new-account path after hosted signup has birthday/handle/rights, mock new/returning toggle, honest Mock QR label. Preserve SMS legal copy.
- Gameplay worker48eb517b owns only src/gameplay.js: pause layout cleanup, taller rows/icons, no inner borders, combined title/time/timeline, volumes outside panel, internal Up/Down scroll, remove instructional headings.
- Parent owns src/screens-music.js and tests/docs/integration: remove redundant Premium/free banners; every My Music playlist opens preview/detail rather than gameplay. Add automated text-bbox centering check and new/returning flow and scroll journeys, build, Spark flat/IWER capture sweep plus mouse E2E, publisher folder-only sync then actual public Spark E2E.
- Asked Friends Lead for actual handle suggestion/profanity rule and pin; mock static examples/refusal must not be misrepresented as production algorithm. Asked Spark Center for fresh CPU-only15:15–16:15 window; previous server stopped/lease released. Timer schedule7 armed.
- Bead aerobeat-web-assembly-qhbv is in progress, owned by the menu-layouts Task Lead. The native tracker has nine required rows after the addendum; see Live acceptance below. Old passes never count toward round4. Source/tool workers are done; actual QA is in progress.
- Fresh Spark Center allocation: spark-d CPU-only15:15–16:15 ET, own /home/derrick/aerobeat-menu-layouts-round4 directory, few cores, SwiftShader/disable-gpu. Own launchServer9225, stop explicitly by16:15. Leave audio/review/bsgen alone. a→d key is intentionally forced rank probe; do NOT alter. Center explicitly approved Pico-mediated read-only tar copy of Chromium1234+Node+Playwright into own d directory, completed. Own Python5211 job196 and SSH forward9225/reverse5211 job197 running; browser not started before15:15.
- Extraction remains HOLD until Derrick approves a layouts round; no production/mock fidelity tier granted.

### Approved round4 addendum — 15:23 ET

Derrick added: Premium opens only after completed select, never hover; remove Home For You; put Mon–Sun stamps in a second account-chip row (remove separate weekly panel); new-account order Handle→Avatar→Birthday with 8 local placeholder premade avatars across pets/icons/shapes/nature, no uploads; add valid day selection and Happy Birthday suffix on today's month/day for creation/edit; preview progress gap, colored-on/grey-off theme switch; Options Automatic(default) or Premium-only fixed difficulty1–5; corner Back/Play white contrast mat inside bubble around text ANDicon, an explicit every-theme contract rule. Themes and kit Leads informed; extraction HOLD unchanged. Account worker owns registration/day/art, kit worker owns full-select/mat, former gameplay worker now owns screens.js Home/preview/options, parent owns main.js chip and docs/integration. Tools worker owns actualjourneys/capture update.

**Current checkpoint, 15:45 ET.** Expanded implementation and regression tools are pushed as e6276fc, bundle index-BizlKV68.js. Coordinator clarified that white backing covers every labelled/icon round bubble, including Library/Search. README includes the eight required production avatar assets; current art is explicitly placeholder. All four workers are done.

**Observed checks.** Initial nine flat/IWER cases passed on5511bf2. Expanded nine passed on intermediateCWKLzluQ. Visual review caught partial-capture highway contamination and overlapping difficulty dots; both fixed before the final sweep. Old full mouse job209 finished412 passed/18 failed, not counted: transient between-song acceleration and split input RPCs caused cascades. Runner now uses one real mouse.click operation, asserts signup mode before code switch and resets acceleration inside the page on Between entry. Product acceptance still needs a fresh complete run.

**Native acceptance owner.** Session-81394790-6fbe-47f5-96ee-ccb07274e792 (menu-layouts Task Lead). Stable keys: round3-local-e2e, round3-captures, round3-public-e2e, back-centering, signin-paths (Avatar/day Birthday), music-preview (gap/colors/difficulty), pause-layout, home-chip and premium-select-only. Criteria follow the latest delivered slice above despite historical round3 key names. Current build, evidence and percentage live in that native tracker. Never count historical builds from the run notes below.

**Exact resume point, 16:02 ET.** Job230 finished: all71 base flat/IWER states passed. Subsequent real review found free Auto text under its crown; removed the duplicate. Source review also found Fixed Level ignored by the mock run; Premium fixed1–5 now persists through songs, with actual HUD pixel regression. Rebuilt index-Bb6o7yWR.js. Job244 passed three affected flat/IWER cases (Options, fixed Options, new fixed-level gameplay case72), then the complete final local Spark mouse E2E: **643 passed, 0 failed**. This includes actual fixed-level HUD pixels on two songs, both hosted/code signup paths, Gregorian day clamps, birthday greetings, Premium hover/click/hold, all Music previews and pause actions. Ready to publish the validated candidate; public E2E remains required.

**Published checkpoint, 16:16 ET.** Job260 completed the explicit Free Options recapture,16 candidate diff pairs/metrics and push340b48d. Publisher synced only design/menu-layouts with deletion and invalidated that prefix at16:14. Both publisher and independent HTTP check verify200/index-Bb6o7yWR.js at https://www.aerobeat-workouts.com/review/menu-layouts/. Public full Spark mouse E2E job266 started16:15 and is active; result pending. Coordinator received the requested public-URL progress milestone. All eight local-built native rows passed; installed row awaits266.

Next: collect266 and record its exact result. If it passes, mark the installed row, stop/verify browser203 plus tunnel197 and server196, notify Spark Center before16:45, close the Bead, push final plan/results and report completion. Gallery has72 entries/144 images, not a claimed full72 final-build rerun. Candidate differences against unapproved round3 references are10.372–38.232% at channel threshold24, above default5%; residuals are approved layout/contrast changes plus unmasked animated world. No approved golden or extraction tier is claimed.

**Owned processes and deadline.** Spark-d CPU-only extension is approved through16:45 ET, same few-core terms. Reminder schedule9 at16:35 replaces the old16:15 deadline. Own launcher job203 uses endpoint9225/883c79b3cbbe8b56308364111a79f510; Python server196 and tunnel197 remain active. Stop/verify only these owned resources and send Spark Center complete by16:45. Source-copy188 and failed transfers185/187 were collected. The a→d forced-rank SSH key must stay unchanged.

## Completed slice — Derrick review round 3 (2026-12-02 13:05 ET)

Approved through Coordinator: apply all changes, republish, and run E2E on Spark. All three round3 workers completed; no active delegation. Published61d6e88 at14:29 ET, bundle index-UrzACsis.js. Spark local mouse E2E234/234 passed.54 flat/IWER capture pairs passed with no page errors/overflow; affected Premium pair recaptured after geometry-only dimmer edge correction. Full public Spark mouse E2E completed14:39 (bash-154),234/234 passed with no page errors/live overflow. Round3 native acceptance3/3 passed at61d6e88. Separate Coordinator-approved14:40 legal-copy delta: SMS consent matches approved3/week+STOP+HELP+optional-consent wording, initially empty checkbox unchanged. Local affected flat/IWER capture passes, full text visually inspected; mock only, never registration or production UI evidence. Small delta b790dd0 published14:43, bundle index-DSGZz7Ib.js; actual public affected flat/IWER check passed14:44 with no page errors/overflow and full legal wording/unchecked checkbox visually inspected. No behavioral changes; full234/234 public round3 result remains pinned61d6e88, not misreported as a full rerun on b790dd0. Current native acceptance rows are authoritative; prior-build results do not count for the new bundle without affected-boundary proof.

Tasks: birthday title/editor/non-editing confirmation and cancellation; Guest Athlete noninteractive chip; remove Account strip button; signin Back respects setup; plain centered bubble text; separate calibration figure/text; padded topmost Premium prompt with screen dim and dark locked elements; remove Home progress, signed-in score+Mon–Sun stamps, move progress to Account; Library/Search icon tiles and no Daily Free badge; update tests/docs/captures, request publish, Spark public E2E. Slice complete. My Music released its14:40 slot; at14:45 verified handed-over Node3256551 argv/CWD then SIGTERM only it; confirmed Node and childChromium3256563 exited. Spark Center and My Music Lead informed. All own local servers/tunnels stopped/collected, all children finished, no active jobs; hourly timer disarmed. Next design work requires Derrick review; extraction remains HOLD, stat A/B/C decision remains open without blocking this mockup delivery. Live acceptance is held in this menu-layouts Task Lead's native acceptance_tracker, row keys `round3-local-e2e`, `round3-captures`, `round3-public-e2e`; do not duplicate its matrix here.

Pre-round3 Spark result: 148 passed,8 failed. My Music journeys pass. Premium hover-click pin regression reproduced (debug note), transient theme-swap assertion and temporary-server404 remain separate diagnostics. Spark browser window shared by My Music Lead until13:15, CPU-only; remote connection/tunnel managed by parent, do not kill shared Chromium server. Round3 integrated source build and syntax checks passed at13:12. Targeted Spark hover150ms→click→leave→3s check now PASSES; actual screenshot shows padded foreground prompt and dimmed background. Isolated favicon404 fixed with inline favicon declaration. Tools coder `0421521d-d37d-4d94-a834-e78783ba01a6` verified running, owns E2E/shots updates including remote browser support. Full round3 QA window offered13:40–13:50 on My Music Lead's9223 shared Spark server; use own5211 reverse tunnel and disconnect only own context. No browser remains active from our completed targeted test. Spark Center chip/session-0c20067c-e726-47ae-b07c-ffe81bedf425 approved own spark-a CPU-only14:00–15:00 window; few cores/SwiftShader/disable-gpu, shared with bsgen GPU work. Must stop owned/transferred server and report complete by15:00, touch neither bsgen nor release/controller directories. Amended handover explicitly approved by Spark Center: use9224, not9223. Endpoint ws://127.0.0.1:9224/3d5120d30fe823b702097441d2722a51 works for13:40 slot and14:00–15:00. Remote server PID3256551, argv /home/derrick/aerobeat-release/node/bin/node launch-spark-calibration.cjs, CWD ~/aerobeat-mymusic, calibration.pid. At end verify argv then SIGTERM ONLY3256551; it closes own Chromium. My Music Lead retains native forwarding jobs66/44 and collects them, not this Lead. Do not kill release/worker processes. Allow one sequential My Music published check (~6min) after14:05. Reminders13:38 and14:50 armed.

## Historical checkpoint — 2026-12-02 12:03 ET (superseded by Current slice)

Old build, validation gaps and Pico browser commands below are historical, not current instructions. All current browser work is Spark-only; use the current slice and actual jobs.

- Owner: menu layouts Task Lead, working in the isolated `aerobeat-web-assembly-menu-layouts` worktree, branch `menu-layouts`. Do not edit the unrelated shared-main worktree. Coordinator: `session-43415b9f-d800-4133-977e-393b093a76a8` (local Pico).
- Delivered revision 2: commit `f8a1651`, public `/review/menu-layouts/`, bundle `index-BaI4KkHe.js`. Actual public mouse E2E: 101 passed / 0 failed. Captures: 42 screens × flat and IWER VR; no page errors or text overflow. README has Derrick's Decided section, remaining questions, and mock-only highway warning.
- Revision 2 applies Derrick's December 2 review: welcome/sign-in, automatic webcam framing and torso-only, per-athlete preferences, explicit Back targets (no history), partial control redraws, Pause workout, between-songs countdown and three stat options, Activity/You tabs, keyboard/mic, no-UI previews, and text backgrounds/overflow checks. This remains a fake-data interactive mockup, not production gameplay.
- Current HEAD: `ab58ab0`, fast-forward merged from `origin/my-music-screens` (based on `bb17e80`, the README Library-access question). **Included in the pushed checkpoint (8b97da4); not publicly published.** My Music Lead reports 152/152 E2E and 10 additional screenshot pairs. New `src/screens-music.js`, MUSIC fixtures, Library registration, tools and README. Free signed-in athletes reach Shared with me; other tabs remain crowned. This placement is a proposal recorded as an open question, not a new human decision.
- Current validation gap (12:54 ET): rebuild succeeded after merge; parent verification has no final verdict. Initial foreground attempt hit the 600 s cap. Managed retry `bash-42` waited behind the Pico browser lock and was canceled/collected before E2E started. Coordinator now directs **all browser tests to Sparks, not Pico**. Asked My Music Lead for its spark-a remote Chromium endpoint and a safe shared window (message 65409a04-5ecb-4733-88f5-12e76308bb70). Await that answer, then run merged E2E remotely as a managed background job. Do NOT claim parent verification passed or restart a Pico browser.
- Next executable steps: (1) finish local merged E2E; inspect/fix any demonstrated regression with My Music Lead, (2) push coherent merge, (3) request folder-only republish from publisher, if within Coordinator-approved publication scope, then rerun actual public E2E, (4) report exact results to Coordinator. Do not publish directly.
- Kit extraction HOLD: themes Lead relayed Coordinator's14:30 decision to wait for Derrick's approval of a layouts round; no provisional production extraction now. Validated61d6e88 is retained only as candidate source (handoff sent). Historical0.1.0 freeze is lifted, but this newer approval hold governs. Do not modify their source/theme repos or infer broader contract/fallback authorization.
- Derrick's stat decision is still pending: A Workout (minutes/moves/calories), B Streak & score, C Effort. Examples are screenshots 16–18 and Mock stats option on between screen. Do not silently choose production stats.
- Contacts: themes `session-f68f86c2-3be7-4e7a-af0b-65670940c67e`; theme kit `session-92c70166-d9d1-4bfd-bc39-71e66ccde096`; publisher `session-6364dc40-67fe-4170-9abf-f676429d7b6c`; My Music `session-71d8bc10-4bf4-41e3-b90f-b1b1e0cb8f53` (Bead `aerobeat-web-assembly-g23q`); integration `session-4672642e-3b18-4eaa-b364-1df9269fb221`. Route completion/questions to Coordinator, not unrelated peers. Milestones only.
- Commands from `design/menu-layouts`: `node build.mjs`; `flock -w 1800 ../../../.browser.lock timeout 1200 node tools/e2e.mjs [public-url]`; `node tools/shots.mjs`. One Chromium runner at a time on Pico, using the shared lock. Long calls must be managed background jobs. Sources/artifacts live in this folder, no runtime sibling imports in built output.
- DSH state: old goal `goal-7cec1fb2-b209-4f30-b4d7-6f47bf15bf52` completed for prior delivery; do not reopen/create on peer authority. Hourly timer `schedule-2` armed, last observed revision 1. Ordinary preview/gameplay/account workers finished; no active delegation expected. Authoritative latest job/agent tools override this note.

Global rules:
- **One scene.** Menu, gameplay and results all happen in the same theme world, in VR and in 2D. The only transition is a fade to black when the theme changes in VR.
- **Shared gameplay visuals.** Note, arrow and equipment shapes are the same in every theme. A theme only sets the note colours and the playfield colour.
- **Crowns mark paid features.** A paid feature stays visible but locked for guests and free athletes. Only a completed select (click or finished hold) opens "Part of AeroBeat Premium" with Upgrade and Close. Mere hover never opens it.
- **System strip.** Fullscreen (Exit VR in VR) and Settings sit bottom centre on menu screens. Account is reached through the top-right signed-in chip, not a strip button; setup/gameplay/pause may hide the strip.

## 1. Loading and setup
1. Progress indicator while assets load.
2. **How are you playing?** Webcam or VR. AeroBeat is a workout, so a webcam or a VR headset is **required** to reach the home screen.
   - Webcam: camera permission, framing check, then T-pose.
   - VR: Enter VR, then T-pose.
   - If neither is available: explain what's needed. There is no mouse-only mode. Mouse, touch and keyboard still work as menu pointers alongside webcam.
3. Calibration happens here, once per session, so starting a playlist never asks you to recalibrate. Recalibrate stays available in Settings and in the pause panel.
4. Returning athletes skip ahead using their last choice.
5. No sign-in prompt here.

## 2. Home
- **Daily playlist** as the hero. It's free, and guests can play it.
- **For You** (Recommended, Popular, New To You), **Library**, and later **Search**: each shows a crown when locked.
- **Account chip**, always in the same corner.
  - Guest: an eye-catching "Sign in to keep your athlete score".
  - Signed in: name and athlete score.
- System strip.

## 3. Playlist detail
- **Left:** songs, each song's length, total time, and a one-line theme note.
- **Centre:** the playlist art as a backdrop (not interactive), the **Flow or Boxing** choice (remembered per athlete), and a large **Play**.
- **Right:** **Your progress**: your last and best result on this playlist, plus a community line such as "1,240 athletes · 52k punches this week". Friends come later.
- A small **Options** button for modifiers (obstacles off, one-handed, seated). There's no difficulty setting; the athlete score sets it.
- **Playlist theme toggle** (paid): "Play in this playlist's theme" on or off, showing the playlist theme's preview thumbnail. It defaults to on and is remembered per athlete. When it's off, the athlete's personal theme is used.
- Back and Play stay where they are today.

## 4. Gameplay panel (lower left in VR, same panel in 2D)
- **While playing:** glanceable only. Playlist rows, current song timeline, level dots, song score and combo multiplier (top right), and Pause.
- **Visibility:** in VR it's near transparent until looked at, and grows when focused with the laser or wrists. In webcam and 2D it's semi transparent until the cursor or a wrist is over it.
- **On pause:**
  - The notes freeze and the world dims with a soft blur.
  - The panel expands to: Resume, Restart song, jump to any song (with confirm), scrub the timeline, rewind 10 s, music and sound volume, Calibrate, Quit playlist (with confirm, goes to Results).
  - In 2D the panel also offers Fullscreen. In VR it offers Recenter and Exit VR.
- Seeking and skipping are available only while paused.
- The athlete score counts only the sections actually played. Results marks a run with skips or rewinds as partial.

## 5. Results
- Minutes played, accuracy, athlete score change (+12 → 54), and estimated calories.
- Streak and community totals; friends come later.
- Play again, Home.

## 6. Settings
- Audio: music and sound effects.
- Input: recalibrate, camera or VR setup.
- Comfort: seated mode, recenter, reduced motion.
- **Personal theme** picker (crown): a grid of each theme's **preview image**. The personal theme is used for the home and menu screens, and for playlists when the playlist-theme toggle is off. Every theme ships a generated preview image as part of the theme kit.
- Account: sign in or out, manage subscription, privacy (capture opt-out).
- Dev mode (admin and dev accounts only).

## 7. Sign-in and payment from VR
Card entry can't be drawn inside the 3D world. Stripe requires its own hosted card fields for card security (PCI), and a browser can't show those inside an immersive WebXR session. So:
- **Sign-in in VR:** a device code. The world shows "Go to aerobeat-workouts.com/link and enter **K7QM**", with a QR code for phones. The athlete can type the code on any phone or PC, and no scanning is needed. As a second option, **Open in browser** leaves immersive mode and opens the login page in a new tab of the Quest Browser.
- **Payment in VR:** **Open in browser**, which goes to Stripe Checkout in a new tab, or **Send me a link**, which emails or shows a link and QR code to finish on a phone. After payment the account's tier updates and the game picks it up on return.
- **Flat (webcam):** the normal login page and Stripe Checkout, in a popup or a redirect.

## Later
- A friends system with accounts, friend progress and friend comparisons. It needs its own design and architecture plan before anything is built.
