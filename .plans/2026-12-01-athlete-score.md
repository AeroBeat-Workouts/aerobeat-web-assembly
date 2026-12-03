# Athlete score: a rating that picks the difficulty for you

Status: **APPROVED; implementation in progress.** Epic Bead `aerobeat-web-assembly-3r8t`; slice Beads `3r8t.1`–`3r8t.7`.

## Current handoff — 2026-12-03 07:50 ET

**Isolated fixed-difficulty client is ready for Integration.** Branch `athlete-fixed-difficulty`, implementation `a4dea6a`, docs/tests `53cf3ba` + `a0824fb`, tested runner extension `06689b1`. Only feature branch was pushed; main, frozen0.1.2, API deployment and public release remain untouched. The parent ported the exact exercised runner copy (byte comparison passed). Final normal `npm run check` passes in the clean pinned QA assembly; all Node files pass210/210. Independent source QA passed33/33.

Actual local-built game on assigned Spark-c: final fixed22/22 and weak-fixed22/22; original Automatic rise17/17 and fatigue16/16. These are77/77 applicable functional assertions across runs, not a single all-four green command. Fixed Play makes zero rating-store saves, preserves rating/doubt/sections/blend, posts one ordinary marked activity, and signout/downgrade starts the next genuine Automatic Play. Initial next-Play timeouts were a test assumption: repeated XR enters tracking recovery rather than calibration; normal controller T-pose resumes play. No product change was needed. Candidate-only calibration comparison differs0.06%; no accepted golden approval.

Exact artifact: build source `a4dea6a07aa5d5f175c60de8fba919081c0bc356`, entry `index-DqcMDLMF.js`, index SHA256 `1c95e7ad2fb16983cce182346dc14c96df3d6dca0d54391da5d620f37e1ec9b7`. Fresh `npm run build` passed with unchanged10 producer commit/tree/status checks and private dependency install under `.vr-height-fix/athlete-fixed-qa`. Full normal `npm test` remains NOT green: its178 Node tests passed, then an existing isolated-layout provenance harness observed the shared renderer instead of the pinned sibling. No gate or pin was bypassed. Final browser logs retain2 resource404 messages with uncaptured URLs (likely absent version.json probe, not proven); no zero-error claim. Host entitlement/API were stand-ins, not real signed-in/server/installed proof.

Evidence and exact commands: `/home/derrick/.dsh/projects/aerobeat/.athlete-fixed-evidence/qa-4d20d90e/RESULT.md`, `final-run.log`, `run.log`, `runner.patch`, and native screenshots in `attempt3/public` (fixed) / `attempt1/public` (Automatic). No worker/job/browser/server remains; Spark Center was notified of release at07:45. Own task evidence retained. Parent session `session-dda2cd23-21bd-417f-9011-c0a31f515d82` tracker: `fixed-client-built-routing` and `fixed-client-automatic-parity` both local-built PASS (2/2 for this slice); total open tracker2/4 because historical HUD row is stale against this runtime and visual approval remains pending. Existing HUD artifact evidence is still pinnedfc125b9, not invalidated as a design result or reassigned to this game build.

Next: Integration consumes the feature commits, attaches existing Options preference and genuine `/me` paid tier, and supplies the final combined build. At07:59 Integration relayed Coordinator's eventual proof ownership: backend Lead `session-6364dc40-67fe-4170-9abf-f676429d7b6c` owns genuine-paid setup and live API proof; this athlete-score lane owns fixed-difficulty gameplay checks on the PUBLISHED combined build. This is pending release clearance and an exact artifact handoff, not permission to deploy, create fixtures or start another browser. Current77 assertions cover only the isolated f9/471 build, not Integration's eventual SDK273 tuple. HUD approval remains independent. Existing harness gaps are tracked in follow-up Bead `aerobeat-web-assembly-3m6r`; no gate waiver is implied.

## Implementation checkpoint — 2026-12-03 06:58 ET

Coordinator cleared isolated **0.1.3 client implementation now**. Do not change frozen 0.1.2, deploy the API or publish until 0.1.2 ships. Use branch `athlete-fixed-difficulty`, worktree `/home/derrick/.dsh/projects/aerobeat/.athlete-fixed`, Bead `aerobeat-web-assembly-3r8t.8`. Coder child `8b3ad667-6bbd-4ffa-9813-be48e5a3e344` verified running at 06:59 owns `src/athlete-adaptive.js`, `src/index.js`, focused tests and hook documentation. Parent owns this execution note and contract/hardware handoffs. Push only the feature branch; hand tested client commit to Integration Lead.

Backend Lead confirms difficulty object below. **Actual `/me` entitlement is `tier === 'paid'`, not `paid === true`.** Server fixed-mode support remains planned, not deployed. Host must supply entitlement from signed-in account; server separately enforces authoritative tier. Final host hook agreed with Integration: synchronous `setAthleteDifficulty('auto' | 1 | 2 | 3 | 4 | 5, {paid})` returns the effective value. Host derives `paid` from actual signed-in `state.athleteTier === 'paid'`. Levels 1–5 map to existing Easy–ExpertPlus chart keys; activity serialization still uses the agreed difficulty object. Existing local Options owns preference storage; no new server-options endpoint or preference store. Missing requested fixed chart fails explicitly rather than substituting another chart. No new playlist UI in this game slice.

Implementation commits `a4dea6a`, `53cf3ba`, `a0824fb` are pushed to the feature branch (runtime changes in the first). Coder reports all Node files 210/210; independent source QA child `3132d31c-4ba8-4d7e-8c85-1eb2e7d430b4` verified focused 33/33 and no demonstrated in-scope defect. Built-game QA child `4d20d90e-73ae-4cb6-866b-73abc23f8544` verified running; assigned Spark Center window spark-c Dec3 07:25–08:00 ET, CPU8–15, memory16GiB, one SwiftShader browser, physical GPU off. Start only after clean build. Own QA assembly `/home/derrick/.dsh/projects/aerobeat/.vr-height-fix/athlete-fixed-qa` uses private node_modules/cache and unchanged read-only matching producer siblings; all10 commit/tree/status guards passed. No shared checkout reset or repin. Normal npm test passes its178 Node cases then fails existing isolated-layout provenance harness (`dirty renderer authority`, observing shared renderer c0a94f3 rather than pinned445e1d1); this is not waived or claimed green. Normal `npm run build` subsequently passed on runtime source `a4dea6a`; later feature-head docs/tests do not alter production source. Fresh artifact is that own QA assembly's `dist/`, never the stale committed review bundle. Task wrapper and existing runner are being transferred to the assigned Spark; start browser only at 07:25. Native tracker in parent session retains old HUD rows and adds `fixed-client-built-routing` / `fixed-client-automatic-parity`; old HUD evidence is stale under this new current runtime build, not silently re-attributed.

Milestones: implement additive host option and fixed chart routing; prove fixed runs never mutate adaptive state while still posting normal activity; retain Automatic behavior; run existing focused tests and actual affected local-built game on approved remote Spark; document hook/results and hand branch to Integration. Published acceptance waits for release/integration, not part of this isolated handoff. No Pico browser, no unassigned fleet claim. HUD design approval remains an independent open condition.

## Earlier checkpoint — 2026-12-02 21:58 ET

Published release-candidate panel QA is finished; no further browser runs are authorized from this lane. Exact staged target is `/review/release/0.1.2/`, full root `78466004896aa5b2e85f691d6e5749bd26d7a7a6`, runtime marker `78466004`, bundle `integration-BPSfkvfe.js`. Final bounded runner passed 16/17 assertions: real browser account response paid=true and devMode strictly true enables the game; guests/menu have no panel; actual flat Play with the approved five-chart Bad Hatter source shows four rating rows, blend, served chart and next decision; reading is rating-neutral; signout clears the panel. Native screenshot and exact result: `/home/derrick/.dsh/projects/aerobeat/.athlete-public-devmode/run-2026-12-03T02-38-43-345Z/flat-dev-panel.png`, `result.json`, `RESULT.md` in the same directory.

**Remaining gap:** VR menu ray navigation timed out before hosted Play/presenting XR, so the actual published VR panel is NOT proven. This is not a diagnosed product defect. Coordinator accepted this as a nonblocking developer/admin-only known issue; Release Lead owns filing/linking it under the release before publication. Existing local component 25/25 remains separate evidence, not a public VR pass. The original 15/17 single-chart-fixture attempt and earlier setup/pin-format failures remain in separate evidence directories, not rewritten as green.

All runner-created remote contexts and Pico clients exited by 21:39:27; Release browser/tunnel/default tabs were untouched. Credentials were not logged or persisted. Final fixture-only execution reused Release's approved token privately in memory, with no AWS, account writes or auth configuration changes. Do not rerun the obsolete first loader: its Pico account preflight failed before assertions, and generic error handling discarded the cause. No auth denial was established. Use the owner's established fixture if a future QA task is approved.

Open product work still awaits explicit freeze clearance and HUD visual approval. No workers are active. Next implementation remains the approved 0.1.3 fixed-difficulty amendment after clearance, not another browser proof loop.

## Earlier checkpoint — 2026-12-02 15:58 ET

- No active workers at this checkpoint. Webcam journey and dev overlay are on main; current open conditions are Derrick's HUD visual review and explicit clearance of the 0.1.2 freeze before the fixed-difficulty amendment. Do not reactivate completed workers just because their registry state says ready.
- HUD final menu-aligned revision is `fc125b9`, superseding `9ffa5c6`. Folder-only publication completed. Public worker QA matched index/chunks to that exact build and passed 58 desktop, phone portrait/landscape and IWER VR checks across both themes; no load/page/console errors or text overflow. Evidence: `/home/derrick/.dsh/projects/aerobeat/.hud-public-qa/run.log`, `public-flow.mjs`, and 14 real public captures in its `shots/`. These are SwiftShader/IWER results, not physical-headset results. Calibration and recentring remain explicitly unwired demo notes.
- Native acceptance tracker belongs to Lead `session-dda2cd23-21bd-417f-9011-c0a31f515d82`, scope HUD proposal r3 only, build `fc125b9`: keys `hud-r3-public-flows` and `hud-r3-visual-approval`. Query it for live state; no duplicate percentage here. Candidate visuals need Derrick's approval before becoming production design truth.
- Public integration auth hookup proof belongs to integration Lead: latest reported `963ad1d` free/paid real `/me` enables devMode and clearing token disables it. Panel implementation/renderer equality to built-local source `832ecf6` was checked by that Lead. Local panel 25/25 is not public VR panel proof. Our redundant Pico auth runner was stopped; its AWS setup defect was `file:///dev/stdin` on an execFileSync socket (ENXIO), not permissions. Do not reuse its defective auth call or rerun successful owner auth proof.
- Release Lead owns upcoming public webcam/panel gates. No new production edits or release-branch changes from this checkpoint. Existing unrelated full-suite failures must be repaired by owners, never waived by these focused passes.

## Approved follow-on: premium fixed difficulty — 0.1.3

Coordinator approval relayed by backend Lead 2026-12-02 15:28 ET. **Planning only until the 0.1.2 freeze is explicitly cleared. Do not change its freeze branch.** This amendment supersedes the original no-difficulty-choice rule only for premium playlist Options. Guests/free athletes remain Automatic; no in-play difficulty selector is introduced.

- Shared stored option and play-event field: `difficulty: {mode:'automatic'} | {mode:'fixed', level:'Easy'|'Normal'|'Hard'|'Expert'|'ExpertPlus'}`. Missing field means Automatic for old clients. Workout mode remains independently Flow/Boxing.
- Backend Lead owns authoritative tier validation at playlist-option writes and activity submission. Fixed requests from free accounts fail explicitly; effective downgraded options resolve to Automatic before play. Final server API contract must be confirmed before client implementation.
- Menu/integration owner exposes premium playlist Options and hands the effective setting to the game. Existing `forcedDifficultyPackageId` remains a test hook, never a premium-entitlement mechanism.
- Athlete-score client slice: resolve requested fixed chart for song start, disable live chart switching, mark the result/event as fixed. Keep normal workout duration, completion, score and Boxing punches. Fixed runs count workouts, minutes, activity and streaks but must not update any adaptive rating, doubt, rated-section count or adaptive blend-playtime weight; mirror this rule in local and server storage. No local guest/account rating mutation before the server returns.
- Next execution point after freeze clearance: claim a bounded follow-on Bead, confirm API contract and source ownership with backend/integration Leads, then implement in an isolated main-based worktree. No implementation worker started for this amendment yet.
- Required checks: unchanged Automatic step-up/down; premium fixed chart remains fixed through strong/weak play; local and server rating/doubt/blend unchanged; one normal activity record; free/guest fixed denied or unavailable; downgraded account starts Automatic; docs and affected public-build checks updated.

Latest delivery checkpoint: webcam E2E `0b4cc68` local static 17/17; dev overlay `1a4b86a`, review rebuild `772f158`, candidates `336b302` (local 25/25; integration Lead public auth enable/clear on `b058771`, not public panel proof). HUD proposal r3 `9ffa5c6` has 96 local checks and 36 candidates, now folder-only published; Calibrate/Recenter remain demo notes. Older worker details below are historical; those workers have completed.

## RESUME — 2026-12-02 12:00 ET

This section supersedes older status prose below. Remain a bounded athlete-score Task Lead, not a Coordinator. Owning repo: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly`. Current Lead session: `session-dda2cd23-21bd-417f-9011-c0a31f515d82`.

**Shipped source and evidence**
- Slices 0–2: shared beat grid checked; gameplay rating math `21bdbf8`, safe chart seam/live swap `e19f00d`; content siblings `7e43a13`. Unit suites passed. Rating doubt shrinks 2% per counted section (not original 7%).
- Slice 3a: assembly `5f8faeb` automatically selects and live-switches charts; `8e63ea3` posts counted songs through host-supplied `setAthleteApi`. UI `efa45a6` removes difficulty choice. Worker reported 115 node tests, VR adaptive 17/17 and struggle 15/15 on a local dev build. Parent independently verified initial adaptive unit tests 8/8. These are not public-build acceptance results.
- Slice 4 server/client: API live tests passed 7/7; web-api `4bd6c57` fixes canonical `/v1/activity` and percent accuracy; `9384d41` adds Boxing punches and browserRegion. Integration Lead owns API pin and sign-in/out hookup; verify its landing before claiming signed-in operation. Account rating storage still needs `setAthleteRatingStore` integration.
- HUD proposal revision 2: assembly `e0ebcaa`, published at `https://www.aerobeat-workouts.com/review/gameplay-hud-proposal/index.html` and `shots.html`. Seven review points applied, 22 candidate screenshots. Worker verified standalone bundle, both themes and IWER VR; parent inspected Aero desktop screenshot. This is a proposal, not a production HUD or approved golden.
- Test override: **do not resurrect** local-only `1b8e4cd` / `setChartOverride` / `?chart=`. Coordinator cancelled it; branch/worktree removed. VR Lead shipped `game.forcedDifficultyPackageId` in `e8898d5`, published; Playlist Reviewer uses it.

**Live workers (registry checked 11:59 ET: all three running)**
1. Webcam live-switch E2E — child `2b117db3-6d00-4e62-abf6-8fb613296fa1`; worktree `.athlete-webcam`, branch `athlete-webcam-e2e`; remote reboot checkpoint `fcb4651`, local HEAD last observed `25ae672`. Journey `adaptive-webcam` must exercise webcam Play, step up, preserve notes/score and persist the webcam rating. Await actual report; no verified result yet. Worker also touched release gates: coordinate with release Lead before treating gate changes as owned.
2. Slice 4b read-only dev overlay — child `c852c1b7-f710-419c-a252-17684a2561b9`; worktree `.athlete-devmode`, branch `athlete-devmode`; remote reboot checkpoint `40081a4`, local HEAD last observed `7d83392`. Host API `setDevMode(me.devMode)`; local dev URL exception only. Show four ratings, blended score, level, next switch and decision log in flat DOM and VR HUD. Require tests plus candidate screenshots. Await report; not shipped/accepted yet.
3. Real Aero HUD parts — child `2b965796-e4ce-4fd0-9a16-57488bfb62cc`; worktree `.athlete-hudparts`, last observed clean detached HEAD `7635483`. Replace proposal placeholders with theme 0.4.0 `FS_PANEL` and exported `aeroIconButton` from theme commits `ca9f044` / `badc3c6`; rebuild and recapture. Do not publish independently. Await report; no parts-swap commit verified.

**Exact next steps**
- Collect these three workers. On restore use `list_agents`; ready means stored, not completed. Resume exact children with `send_message` if needed; do not assume running from elapsed time or timer messages.
- Verify returned commits/files and focused actual built journeys. Browser runs share `flock /home/derrick/.dsh/projects/aerobeat/.browser.lock`. Existing VR gate command is `node scripts/e2e-vr-visual-test.mjs --local --journey=adaptive` (also struggle); `--local` uses committed static review build, which must be rebuilt from the relevant source commit by the VR Lead. Local dev pass does not prove published review acceptance.
- Give release Lead the webcam command and integration Lead the devMode host call. Request proposal republish through Coordinator after real parts swap; production HUD awaits Derrick's approval. No new difficulty controls in athlete UI.
- Remaining scope: production HUD, results card/home badge, account rating store/claim/history integration, session-best carry-over between songs, 14-day idle doubt, final published E2E/goldens/docs (slice 5). Do not describe the whole epic as complete.
- Shared main checkout is dirty and diverged (11:59: ahead 9/behind 96), with extensive foreign edits. Never pull/reset/stash/stage it wholesale. Use isolated worktrees from origin/main and explicit owned paths. Rebase before push; don't overwrite peer work.
- Hourly timer `schedule-1` remains armed. Use real registry/git checks, not repeated unsupported status claims. No known parent background shell jobs. Original planning-only goal was completed; do not infer a current implementation goal.

**Contacts (all on Pico; use full session IDs)**
- Assigned Coordinator: `session-43415b9f-d800-4133-977e-393b093a76a8`. Send only questions, blockers or verified milestones.
- Release Lead: `session-4c3a4f76-3b21-4ed8-8d63-f2aa8b810958` (owns gate set and release decision).
- Integration Lead: `session-4672642e-3b18-4eaa-b364-1df9269fb221` (menu-integration, account API hookup, totals).
- Menu themes Lead: `session-f68f86c2-3be7-4e7a-af0b-65670940c67e` (real Aero frost/icon parts now landed).
- Theme kit Lead: `session-92c70166-d9d1-4bfd-bc39-71e66ccde096` (HUD schema after approved revision).
- bsgen/API Lead: `session-6364dc40-67fe-4170-9abf-f676429d7b6c`.
- Playlist Reviewer: `session-c1650448-f3df-4165-a84b-c87bb469e301` (already uses forcedDifficultyPackageId).
- VR gameplay Lead: discover exact current session through Coordinator/session listing; owns review rebuilds and existing forced chart hook.

Owner: athlete-score Task Lead under the AeroBeat Coordinator (Pico, session-43415b9f).
Verification: `2026-11-30-aerobeat-verification-standard.md` applies to every slice.

## Summary

- **There is no difficulty menu.** Every song has all five generated charts (Easy to
  ExpertPlus). The game picks the chart for you and changes it during the song.
- **Each athlete has a rating, measured in the same "stars" the charts use.** A rating of
  4.0 means "plays a 4-star chart comfortably". New athletes start at Easy (2 stars) with
  a wide margin of doubt, so their first few songs move them quickly.
- **The song is cut into 8-bar sections.** After each section the game compares how many
  notes you hit with how many someone at your rating should hit. Better than expected
  nudges the rating up; worse nudges it down. This is the Elo idea: the chart section is
  the opponent, and its star rating is its strength.
- **"In flow" means hitting about 85% of notes.** The game aims for the hardest chart
  where you hit about that many. It steps up slowly (two good sections in a row). Early in
  a session it steps down fast; late in a session it steps down slowly and counts misses
  at half, because those misses are more likely tiredness than skill.
- **Switching charts mid-song works because all five charts share one beat grid.** bsgen
  detects the tempo once per song and every difficulty uses it. Only which beats carry
  notes differs. The switch happens on an 8-bar boundary, in a short gap with no notes,
  walls or arcs across it. Notes keep one speed for the whole song, so nothing on screen
  jumps.
- **Four ratings are kept: Flow and Boxing, each for webcam and VR.** The athlete sees one
  number from 0 to 100, the **athlete score**: the four blended by how much you play
  each. ExpertPlus is the top chart.
- **Difficulty disappears as a concept**, including on the Test pages. Admin and developer
  accounts get a **dev mode** setting that shows the hidden ratings, the level playing and
  the controller's decisions. End-to-end tests run as a dev account.
- **Guests** keep a rating for the browser session. **Free sign-up** keeps it. **Paid**
  adds history and trends.
- **Effort:** about 9 days in 7 slices. Slice 0 (half a day) checks the shared beat grid
  on real service-made songs before anything else is built.

## What exists today (facts this plan builds on)

| Fact | Where |
|---|---|
| bsgen makes 5 charts per song (stars 2, 3, 4, 5, 6 → Easy..ExpertPlus), seed 42, v3 format | `aerobeat-bsgen-service/src/local/compute-runner.js:59-75`, `src/domain/identity.js:85-102`, `gambit-bsgen/bsgen/export.py:10-48` |
| Tempo is detected **once per song**; every difficulty uses the same tempo map and offset; one BPM is written | `gambit-bsgen/scripts/generate.py:430-465, 565-603`, `export.py:111` |
| Each difficulty is a **separate model run**, so hit times differ, but all sit on the shared grid (48 ticks per beat) | `generate.py:566-569, 671-698`, `bsgen/tokens.py:3` |
| Note speed (NJS ≈ 11→16) and reaction time (≈1340→750 ms) differ per difficulty | `export.py:11-29`, `aerobeat-web-content/src/spawn-timing.js:21-27` |
| Walls can be long (seen: 20 beats ≈ 10 s on ExpertPlus); arcs span beats. Boxing caps walls at 3 s; Flow keeps them whole | `bsgen/tokens.py:18`, `aerobeat-web-content-authoring/src/converter.js:150-151, 466-547` |
| Each difficulty is imported as its own package; the athlete picks one from a Difficulty select | `aerobeat-web-assembly/src/index.js:3701, 4232, 4905`, `aerobeat-web-ui/src/elements/aero-product-presenters.js:945, 1090` |
| Judging: Flow hit = great, near miss = almost; Boxing early half = great, late half = good; 180 ms window; per-note records via `getJudgements()` | `aerobeat-web-gameplay/src/session-coordinator.js:238, 1524-1542, 2000-2009, 2574-2579` |
| Score: great 100, good/almost 50, × combo multiplier up to ×8. **No accuracy %, no max score.** VR has its own score bucket | `session-coordinator.js:2044-2087, 2632` |
| Future notes can be replaced (`applyFutureContent`), but **only while paused** and only within one package | `session-coordinator.js:659-681`, `aerobeat-web-content/src/content-runtime.js:185-196` |
| The activity profile (`POST /v1/plays`, table `aerobeat-activity`) already stores mode, input, difficulty and `score {points, accuracy, combo}` per song play | `aerobeat-bsgen-service/src/domain/activity.js`, `src/api/handler.js:328-335`, `aerobeat-vendor-aws/src/index.js:553-589` |
| The game sends nothing to the API yet; there is no results screen and no leaderboard | `aerobeat-web-assembly/src/index.js:2364-2370, 2521`, `aerobeat-web-api/src/index.js` |

## 1. The rating model

**Scale.** A rating `R` is in chart stars. Each chart section has a difficulty `D`, the
star value of the chart it came from (2–6). Later, `D` can be the section's own measured
stars (bsgen already rates maps); the whole-chart value is good enough to start.

**Expected hit rate.** For an athlete at `R` playing a section at `D`:

```
expected(R, D) = 1 / (1 + exp((D − R) / 0.5 − ln(0.85/0.15)))
```

That is a logistic curve placed so that `R = D` gives 85%. One star below your rating
gives about 97%; one star above gives about 43%.

**Section result.** `S` = weighted hits ÷ notes in the section:
great = 1, good and almost = 0.75, miss = 0. A bomb or wall contact counts as one miss.
Sections with fewer than 6 notes are skipped (too noisy).

**Update after each section** (Elo-style):

```
R ← R + K · (S − expected(R, D)) · min(1, notes / 16)
```

**Doubt (confidence).** Each rating carries `σ`, a margin of doubt in stars, in the
spirit of Glicko but simpler:
- new rating: `R = 2.0`, `σ = 1.5`;
- `K = 0.15 + 0.6 · σ/1.5`, so a new athlete moves up to ~0.75 stars per section, a settled
  one ~0.15;
- each counted section shrinks `σ` by 2%, down to a floor of 0.25 (slice 1 tuning: 7%
  settled doubt within ~2 songs, while strong athletes were still on Easy, and 5.8-star
  athletes then needed ~30 songs to converge);
- every 14 days without play adds 0.1 to `σ` (up to 1.0), so a returning athlete settles
  quickly again.

**Per song**, the rating change is just the sum of its section updates. A strong first song
takes a new athlete from Easy to about Hard; that is intended.

**What does not count:** Visual Test, mouse, touch and keyboard input, hands-mode, practice
modifiers that remove notes (`no_obstacles` etc. still count; they don't change hits), and
songs abandoned in their first minute.

## 2. The difficulty controller

Runs in the game, decides at each 8-bar boundary which chart plays the next section.

- **Target:** the hardest chart whose `expected(R, D)` is at least 85%. With whole-star
  charts this is `floor(R)` clamped to 2..6. While doubt is unsettled the target is
  optimistic: `floor(R + σ − 0.25)` (slice 1 tuning). It equals `floor(R)` once σ
  reaches its floor.
- **Slice 1 simulation (8 seeds, 40 songs):** athletes at 2.5, 4.0 and 5.8 stars converge
  within ±0.3 in at most 0, 0 and 3 songs; 0–0.35 chart switches per song at steady
  state; a 1.5-star drop steps down at the next boundary; a 7-star athlete sits on
  ExpertPlus with the rating below 7. Code: `aerobeat-web-gameplay/src/athlete-rating.js`
  (21bdbf8).
- **Step up (slow):** only when the target is above the current chart **and** the last two
  counted sections both scored at least 85% with no combo break longer than 3 misses.
  One step at a time.
- **Step down:** at the next boundary when the last section scored below 70%. How fast
  depends on how far into the session the athlete is (below). One step at a time.
- **Settling:** after a step down, no step up for 2 sections. This stops flip-flopping.
- **Start of song:** the chart for `floor(R)`. The **first song of a session starts one
  step lower** as a warm-up (matching the playlist rule "warm-up first").
- **Fatigue is asymmetric (Derrick, 2026-12-01).** A session clock starts at the first
  song. Misses early in a session most likely mean the chart is too hard; misses late in
  a session most likely mean the athlete is tired.
  - **Early (first 20 minutes): step down fast.** Besides the 70% rule, 5 misses in the
    last 10 notes step down at the next **4-bar** boundary, and two bad sections in a row
    allow a second step at once. Full `K`.
  - **Late (after 30 minutes): step down slowly, count misses at half.** A step down needs
    two bad sections in a row; the 4-bar early trigger is off. Rating updates use half
    `K`, so a tired evening doesn't erase a week's progress.
  - **In between (20–30 minutes):** the normal rule above.
  - **Step-ups after 20 minutes** need three good sections instead of two, and stop for
    the rest of the song if the last 3 sections average 10 points below the athlete's
    session best on the same chart.
- **No "push me / take it easy" setting** (Derrick). The controller is the only input.

## 3. Switching charts mid-song

**Why it can work:** all five charts share one tempo map and offset, so beat 128 is the
same millisecond in every chart. Slice 0 confirms this on real service-made songs before
any splicing code is written (two known edge cases: bsgen's tempo-warp steps, which the
converter flattens to one BPM anyway, and off-grid hits on detected sounds).

**The splice.** The game loads all five difficulty packages of the song for the current
mode at start (they're small JSON). A switch at time `T` means: notes from the old chart
with hit time before `T`, notes from the new chart at or after `T`.

**Choosing `T` (revised after slice 0, measured on 20 real songs).** Start at each 8-bar
boundary (4-bar for a fast early step down). `T` may slide forward to any half beat up to
8 beats past the boundary. Take the first `T` where:
- no wall, arc or chain of either chart crosses `T`;
- the spliced stream (old-chart notes and bombs before `T`, new-chart ones at or after it)
  has a gap of at least 250 ms across `T` (Boxing: 360 ms);
- Boxing: the first new punch doesn't use the same hand within 360 ms of the last old one.

If none passes, wait for the next boundary. Slice 0 measured this rule: a usable seam
exists for **95%** of adjacent switches; for 84% of boundaries every possible switch
has one. The first rule in this plan (empty 250 ms on both sides of an exact downbeat)
passed only 10%, because these charts usually put a note on the downbeat.
Evidence: `.plans/evidence/2026-12-01-athlete-score-grid-check.md`.

**Slice 0 result: the grid is shared (20/20 songs).** One BPM, offset 0, no tempo
changes, and every note, wall and arc sits on one 1/48-beat grid, at the same per-song
phase in all five charts. Only bomb sweeps are off-grid (2–4 bombs spread inside a beat);
they are timed objects like notes and the gap rule covers them. Longest wall seen 16
beats, longest arc 9. Script: `aerobeat-bsgen-service/scripts/grid-check.js` (54cca75).

**Slice 2 result (2026-12-01).** `findChartSeam` and `spliceChartEvents`
(`aerobeat-web-gameplay/src/chart-seam.js`), the coordinator's `applyLiveChartSwap`
(e19f00d), and the content runtime's `loadSiblingPackages` and `swapSiblingChart`
(`aerobeat-web-content`, 7e43a13). On 5 real songs a seam was found for 99% of adjacent
Flow switches and 100% of Boxing switches. Siblings are matched by song and source
identity plus identical tempo and offset (lengths differ by 1–2 s, so length is not
compared). Boxing event IDs repeat across difficulties; incoming duplicates are renamed.

**Slice 3a result (2026-12-01, Bead 3r8t.4; HUD panel not in scope).** The live game adapts.
Difficulty is gone from BeatSaver detail and the library (web-ui efa45a6). At Play start
(webcam or VR only) `src/athlete-adaptive.js` plans the song from the guest rating in
sessionStorage, loads the start chart and holds all five siblings. During play, judgements
feed the controller, it decides at each 4-bar boundary, and a level change splices content
and gameplay at one seam at least the visible lead plus 250 ms ahead. At song end (completed,
or stopped after a minute) the rating is stored and the result goes on `element.athleteResult`,
the `athlete_score_changed` event and `aerobeat-hosted-play-end` `summary.athlete`.
`element.athleteScoreDebug` is the dev-mode getter; `setAthleteRatingStore` is the slice 4
seam. E2E on the dev build with real BeatSaver Bad Hatter in emulated Quest 3 VR: a new guest
hitting every note steps Easy → Normal at bar 16 (0 lost, 0 doubled, rating 2.00 → 2.82,
score 10 → 26); a 5.4-star guest missing most notes steps Expert → Hard → Normal → Easy
(rating 5.40 → 4.71). Five charts on one song: about 4.2× one Expert chart, about 235 KB
gzipped in total, and no extra download (the BeatSaver ZIP and the bsgen bundle already
hold all five). Remaining: themed HUD panel (awaits Derrick), end card, home badge, review
page rebuild.

**Webcam flat E2E (2026-12-01, Bead 3r8t.4).** `--journey=adaptive-webcam` in
`scripts/e2e-vr-visual-test.mjs` runs the same step-up in flat webcam Play. It uses the real
camera path: Chromium's fake capture device, the real video element, and the MediaPipe CV
service running. The fake camera shows a test pattern, not a person, so the body is injected
at one seam, the CV service's landmark output (`graph.cv.getLatestPoseFrame`). Everything
after that seam is the game's own code: input calibration, equipment and the judge. Dev build
with real BeatSaver Bad Hatter: a new guest starts on Easy and steps Easy → Normal at bar 16
(0 lost, 0 doubled, 86/89 hits). The score went 18100 → 59500 and the `flow-webcam` rating
went 2.00 → 2.77. It is release gate `athlete-adaptive-webcam`. In `--local` mode (the gate's
mode, serving the committed `design/vr-visual-test` build) the script also serves the git-ignored
MediaPipe files at `/assets/mediapipe/`, where the built game loads them and where the published
site serves them. It places them with `design/theme-demo/mediapipe-assets.mjs` into
`.tmp/vr-e2e/site-root/`.

**Notes in flight.** New-chart notes appear at their normal lead time, so some spawn while
old-chart notes are still approaching. That is fine as long as the gap rule holds.
Old-chart notes spawned for times after `T` never exist, because the switch is decided
one lead time (about 1.5 s) before `T`.

**One note speed per song.** Today note speed is already constant; only spawn distance
comes from each chart's reaction time. The song keeps the starting chart's spawn distance
for its whole length, so a switch never changes how fast or from how far notes come.
(This ignores bsgen's per-difficulty NJS. That is the price of smooth switches; the
lower-density easy charts don't need the extra time.)

**Visual cue.** The level lives on the current song's row in the themed gameplay panel
(section 5). At each switch it gains or loses a step with a short glow, and the
environment lighting brightens one notch on a step up. No level names, no pause, no menu.

**Code change.** `applyFutureContent` today works only while paused and within one package.
It gains a live mode for difficulty swaps across sibling packages of the same song and
mode, with identical collider settings (they are, today: the windows are mode constants).
Past judgements and combo carry over untouched.

## 4. Scoring fairness

- **The rating uses hit rate, not points.** Points depend on density and combo, which
  differ by chart. Hit rate against an expected value is fair across difficulties.
- **Song score stays points-based.** A song played half on Hard and half on Expert scores
  the notes actually served. Harder sections have more notes, so they earn more; that is
  the reward for climbing.
- **Two numbers are added to every song result:**
  - **accuracy** = weighted hits ÷ notes served (0–100%), and
  - **average stars** = section stars weighted by notes.
- **Leaderboards (later)** rank song scores **only within the same mode and input** (Flow
  webcam vs Flow webcam, and so on; Derrick's VR decision 3). The rating itself is the
  best athlete-vs-athlete number, because it already accounts for difficulty.
- **Sandbagging** (missing on purpose to stay easy) only lowers your own score and rating,
  so it needs no guard. Inflating via mouse or Visual Test is excluded by the input rule.
- **Trust:** scores come from the client, as with every web rhythm game. The server
  recomputes ratings from the section summary it receives and bounds each field; it does
  not try to detect cheating in v1.

## 5. Where it lives

| Part | Repo | Change |
|---|---|---|
| Rating math and controller | `aerobeat-web-gameplay` | New pure module `athlete-rating.js`: `expected`, `updateRating`, `chooseChart`. No I/O, so the server can import the same file |
| Live splice | `aerobeat-web-gameplay` (`session-coordinator.js`), `aerobeat-web-content` (`content-runtime.js`) | Load sibling difficulty packages; choose `T`; live `applyFutureContent` for difficulty swaps |
| Wiring, HUD, results | `aerobeat-web-assembly`, `aerobeat-web-ui` | Remove the Difficulty select; level pips; end-of-song card; athlete score on the home menu; post plays |
| API client | `aerobeat-web-api` | `postPlay()`, `getRating()`, `claimGuestRating()` (it has none of these yet) |
| Server | `aerobeat-bsgen-service` (`activity.js`, `handler.js`), `aerobeat-vendor-aws` (store) | See below |

**Server changes (extending the tiers-v2 activity profile):**
- `song_play` events gain `ratingKey` (`flow-webcam`, `flow-vr`, `boxing-webcam`,
  `boxing-vr`), `sections` (up to 64 entries of `{stars, notes, s}`), `accuracy`,
  `avgStars`, and `rating {before, after}`. Schema version 2; version-1 events stay valid.
- **Rating record** in the meta table: `rating#<athlete>` with the four `{R, σ, sections,
  playSeconds30d, updatedAt}`. Written by `POST /v1/plays`, which recomputes it from the
  sections with the shared module and returns it.
- `GET /v1/rating` (signed in): the four ratings plus the blended athlete score.
- `POST /v1/rating/claim` (signed in, once per account, only while the account has no
  rating): adopts a guest's session rating, bounded to `R ≤ 6.5` and `σ ≥ 0.5`.
- `GET /v1/rating/history?days=90` (paid): daily points from activity events. Free
  athletes keep the current rating only on screen; their play events are still recorded,
  as tiers v2 already does.
- Guests: the four ratings live in `sessionStorage`; nothing is sent.

**Two scales (Derrick, 2026-12-01).**
- **Internal ratings** stay on the star scale, stored and shown in dev mode as `R × 100`
  (Easy = 200, ExpertPlus = 600).
- **The athlete score shown to athletes is 0–100.** Blend first: the four ratings weighted
  by play time in the last 30 days (a rating with no play in 30 days drops out; with no
  play at all, the most recent one). Then normalize:
  `score = clamp(round((R_blend − 1.5) / 5 × 100), 0, 100)`.
  A new athlete (2.0) shows **10**; comfortable on ExpertPlus (6.0) shows **90**; the top
  10 points are for athletes who beat ExpertPlus easily (up to 6.5). This leaves visible
  room to grow at both ends. Named ranks can be added later as a visual layer over the
  same number.

**Expert+ is the ceiling** (Derrick). No 7th chart. Ratings above 6 are allowed, so the
top of the score still moves, but the chart never goes past ExpertPlus.

**Dev mode (Derrick, 2026-12-01).** Difficulty is removed as a concept everywhere,
including the Test and Visual Test pages. In its place:
- **Account capability: already live** (bsgen Lead, session-6364dc40, 2026-12-01).
  `GET /v1/me` returns `roles` (`admin`, `dev`) and `devMode` (true for admin or dev).
  The game gates dev mode on `devMode`. Roles are set only by admins through
  `POST /v1/admin/athletes/:idOrEmail/roles {roles, reason}`. `derrickbarra@gmail.com` is
  admin. Verified live by `aerobeat-vendor-aws/ops/e2e-roles.sh` (6/6).
- **Dev accounts: already live.** `dev1`–`dev3` are paid tier with the dev role, for the
  Leads and the end-to-end tests. Their credentials are in Secrets Manager
  `aerobeat-dev-accounts`. They sign in with a password through the separate Cognito app
  client `aerobeat-dev-tests`; the game's own client still refuses password sign-in.
  Never print the credentials.
- **The dev mode setting:** visible in Settings only when `/v1/me` says `dev`. Off by
  default, remembered per device. Turning it on shows a small overlay panel (DOM on
  desktop; a world-space panel in VR) with:
  - the four internal ratings `R × 100` and `σ`;
  - the blended score, raw and normalized;
  - the chart level now playing, and the next planned switch point;
  - a rolling log of controller decisions ("bar 64: up to Hard, last two sections 91%,
    88%"; "bar 96: switch delayed, wall crosses the boundary").
- Dev mode only reads. It cannot set a rating or force a level; tests drive the game with
  scripted input like an athlete does.
- **Built (slice 4b, Bead 3r8t.6, 2026-12-02).** The game takes the flag from the host:
  `element.setDevMode(bool)`. The menu integration host calls `setDevMode(me.devMode)` on sign-in
  (and `false` on sign-out); if it adds the Settings toggle, it passes `me.devMode && toggle`.
  `?dev=1` works only on a dev build or a localhost page. The overlay shows only during Play:
  a DOM panel top right in 2D, the renderer's `setXrDevPanel` world-space panel to the right
  in VR. E2E: `node scripts/e2e-vr-visual-test.mjs --journey=dev-overlay` (`--dev` or `--local`).

**Game UI, no menus:**
- **Home menu:** the athlete score badge, with a small arrow and change since last session.
- **During a song: the themed gameplay panel (Derrick, 2026-12-01).** A world-space panel
  built from the current theme's own parts (bubbles in aqua, frosted glass in aero; no
  generic fallback). It is a shared runtime element that every theme styles.
  - It lists the current playlist. The current song's row holds a progress timeline and
    the current level indicator.
  - Under the list: pause/resume, calibration and volume; in 2D also fullscreen; in VR,
    Exit VR and recenter.
  - **Layout first:** no mockups exist. I propose the layout with screenshots of both
    themes, in 2D and VR, for Derrick's approval before building it out.
  - **Owners:** this plan owns the layout and the part list. The theme kit Lead
    (session-92c70166) adds the parts to the `aerobeat/theme_kit` schema (today a stub
    `hud` object: panel, button, timeline, row, pips). The menu themes Lead (f68f86c2)
    adds a theme-code hook for drawing each part (proposed `hudPart(role, state)` on
    menu_theme v3). The menu integration Lead (session-4672642e) wires it into gameplay.
  - Proposed parts: panel surface, list row, active row, progress track and fill, level
    indicator, icon button, and an icon set (pause, resume, calibrate, volume, fullscreen,
    Exit VR, recenter).
- **End of song:** one card: score, accuracy, how far up the pips you climbed, athlete
  score `47 (+2)`. Guests see "Sign up free to keep your score". Paid athletes get a "Trends"
  link to a simple 90-day line chart.

## 6. Test plan (verification standard)

**Rule 1: end-to-end journeys on the real build** (the deployed review URL where one
exists; real API and real package downloads, not mocked):
1. **Guest climbs:** open as a guest, play the daily song in emulated VR with the scripted
   controller from the VR slices hitting every note. Expect the level pips to step up at
   least once mid-song and the end card's athlete score to rise. Reload: score kept within
   the session; new browser session: back to 10.
2. **Athlete struggles:** same song, scripted to miss 40% of notes after the first minute.
   Expect a step down within one 8-bar boundary and a lower score.
3. **Sign-up keeps it:** guest plays, signs up with a test account, `GET /v1/rating`
   returns the claimed rating.
4. **Plays recorded:** a signed-in test athlete plays; the `aerobeat-activity` row has the
   sections, accuracy and rating fields; `rating#` item updated.
5. **Paid trends:** a paid test athlete sees the trends chart; a free one does not.
6. **Dev mode:** the E2E dev account sees the Dev mode setting and, with it on, the
   overlay shows the four ratings, the level and a logged step-up during journey 1. A
   free test account and a guest never see the setting, and `/v1/me` returns
   `devMode: false` for the free account.
7. **No difficulty anywhere:** the library, BeatSaver detail and Test pages show no
   Difficulty select or difficulty name.

All journeys run signed in as the E2E dev account with dev mode on, so their screenshots
include the same hidden stats Derrick sees.

**Simulated athletes (unit and simulation, `aerobeat-web-gameplay`):** a simulated
athlete has a true skill θ; each note is hit with probability `expected(θ, D)` plus noise.
Run 40 songs of 3–4 minutes from a fresh rating.
- θ = 2.5, 4.0 and 5.8 each converge to within ±0.3 stars of θ within 6 songs.
- At steady state, at most 3 chart switches per song on average (no flip-flopping).
- A sudden drop of 1.5 stars in θ (simulated fatigue) causes a step down within one
  boundary and a rating drop that recovers once θ recovers.
- Asymmetric fatigue: the same burst of misses steps down within one 4-bar boundary at
  minute 5, but needs two bad sections at minute 35; and the minute-35 burst costs about
  half the rating.
- θ = 7 (better than the hardest chart) settles at ExpertPlus without the rating running away
  (it should rise slowly, bounded by the 97% ceiling).

**Splice tests (real data):**
- Slice 0 script: for 20 real service-made songs, all five charts have identical BPM,
  offset and tempo map, and every note time is on the shared grid. Report any song that
  is not.
- For the same songs, every chosen `T` passes the gap, wall/arc and Boxing hand rules;
  no note is lost or duplicated across the seam.

**Rule 2: goldens** (candidates for Derrick's approval, 5% tolerance): the gameplay panel
in both themes (desktop and VR), the level indicator at each level, its glow on a step, the end-of-song card (guest, free,
paid), the home athlete-score badge, and the dev mode overlay (desktop and VR).

## 7. Slices and effort

| # | Slice | Repos | Effort |
|---|---|---|---|
| 0 | Shared-grid check on 20 real songs (script + report) | bsgen-service | 0.5 day |
| 1 | Rating model and controller module, simulated-athlete tests | web-gameplay | 1 day |
| 2 | Load all five charts, choose switch points, live splice | web-gameplay, web-content | 2 days |
| 3 | Game wiring: remove difficulty everywhere (incl. Test pages); themed gameplay panel (layout proposal and screenshots for Derrick first, then build with the theme kit and menu integration Leads); end card, home badge, guest storage | web-assembly, web-ui, theme repos | 3 days |
| 4 | API: event v2, rating record, `/v1/rating`, claim, paid history; API client | bsgen-service, vendor-aws, web-api | 1 day |
| 4b | Dev mode setting and overlay, read from `/v1/me` `devMode` (the account roles and dev accounts are already live) | web-api, web-assembly | 0.5 day |
| 5 | End-to-end journeys, goldens, docs (README, game API contract) | web-assembly | 1 day |

About 9 days. Slices 1 and 4 can run in parallel with slice 2; the panel layout proposal
can start alongside slice 1.

## Decisions (Derrick, 2026-12-01, via the Coordinator)

1. **Score display:** internal ratings stay on the star scale (`R × 100`); the athlete
   sees a blended score normalized to **0–100**. Named ranks may come later as a visual
   layer.
3. **Fatigue is asymmetric:** late in a session, step down slowly and count misses at
   half; early in a session, repeated misses step down faster (a skill gap).
4. **Expert+ is the ceiling.**
6. **Difficulty is removed everywhere**, including the Test pages. A **dev mode** setting,
   visible only to admin and developer accounts, shows the hidden stats instead. Dev
   accounts are created for the Leads and the end-to-end tests. The account capability is
   agreed with the bsgen Lead.

2. **Level during play:** not bare pips. A themed world-space gameplay panel shows the
   playlist, the current song's progress and the level, with common buttons below.
   Layout to be proposed with screenshots first (section 5).
5. **8-bar sections are approved.**

## Gameplay panel review (Derrick, 2026-12-01, via the Coordinator)

1. **Placement:** VR bottom-left approved (headset check pending). 2D reuses the same
   panel; only narrow or portrait screens get a different layout.
2. **No "PLAYLIST · Song # of #" header text.**
3. **Level dots stay** on the song row (the live level). **No athlete score during
   play**; its change shows on the results card. The top right shows the song's score
   and combo multiplier.
4. **VR buttons need clear padding** from the panel edges.
5. **Visibility:** in VR the panel fades to near-transparent unless gazed or pointed at.
   In webcam/2D it stays semi-transparent unless the cursor or wrist is over it.
6. **Aero styling:** real frosted glass (light, translucent, blurred), not dark blue.
   No heavy outer stroke or bevels. Each icon sits in a circle inside a rounded square,
   with its label below. Reference with the menu themes Lead (f68f86c2).
7. **Notes, arrows, playfield and equipment are not themed.** Always use AeroBeat's
   current shapes. Themes set only the left/right note colours and the playfield colour
   (no longer per song).

## Gameplay panel review, revision 3 (Derrick, 2026-12-02, via the Coordinator)

Approved. It replaces the placement and buttons of revision 2 (points 1, 4 and 5 above). Points 2, 3, 6 and 7 still apply.

1. **Flat (2D and webcam): the HUD never sits inside the gameplay area.** During play it is a small card at the
   top right, in space the playfield does not use. The card shows the song score, the combo multiplier, the
   song's progress and the level (5 dots; this is the chart level, not the athlete score). Its only control is
   **Pause**.
2. **Pause opens the full panel, front and centre,** with every option: Resume, Restart song, Next song,
   Calibrate, Volume, Full screen (Recenter and Exit VR in VR) and Exit workout. The options work only while
   paused. No option row during play anywhere; one Pause button instead. The pause contents follow the menu
   layouts mock's pause panel (`design/menu-layouts`, menu layouts Lead).
3. **Phone portrait:** the stats card across the top, no bottom icon row, one Pause. Paused, a condensed panel,
   centred. Phone landscape is captured too.
4. **VR:** the world panel stays at the lower left, with one Pause button instead of the row. Paused, the
   panel comes front and centre.

Pause design source: the menu layouts Lead's mock (branch `menu-layouts` 81e29d4,
`design/menu-layouts/src/gameplay.js` `buildPlaying`/`buildPaused`): a "Pause workout" pill under the VR
panel, and a paused panel front and centre with a column of option pills (part names `hud-pause`,
`pause-resume` … `pause-quit`). Its lower-left flat placement and stand-in highway are not copied (the
top-right card and the real renderer are the approved delta).

Proposal: `design/gameplay-hud-proposal/` (README "Revision 3"). The demo's buttons work (volume through Web
Audio, the Fullscreen API, Exit VR). Calibrate and Recenter show a demo note: the game's own calibration and
recentring are not wired into the mock.

## Risks

- **Grid not shared on some songs** (tempo warp, off-grid hits). Slice 0 finds out first.
  Fallback: such songs don't switch mid-song; they pick one chart per song.
- **Seam feel.** A legal splice can still feel abrupt in Flow (a hand swap or direction
  change right after the gap). Playtests decide whether a longer gap (half a bar) is needed.
- **Five charts per load** is about five times the chart download. They are small JSON, so
  this should be fine; slice 2 measures it.
