# 1xlab: athlete theme after a playlist, and the POTD → Home → POTD hitch

Bead: aerobeat-web-assembly-1xlab. Branch `fix/1xlab-theme-revert` off `bf193c3b`.
Owner: Task Lead pico/session-5ba9b6d3-929e-42a2-b3df-772acf81661a.

Derrick (Quest 3, Dec 21): after a playlist that switched him to Winter, he expected his own
Aqua theme back when the playlist completed or when he cancelled out of loading. Only the
Preview Home button restored it. He also saw a small hitch going POTD → Home → POTD in VR.

## (a) Theme revert

### Root cause

`applyHomeTheme()` (the athlete-theme restore) had two callers on the way back from a playlist:

1. Preview's Home/Back buttons.
2. A native-menu screen watcher (`m.screen.id === "home"`).

The Round5 screens (Results/Playlist Complete, Up Next, Preparing) never change the native
menu screen, so the watcher never fires after a run. Results' Home and `backToMenu()`'s
"no result" Home called `showRound5("home")` only. On top of that, a load cancelled during the
first song returns Home while `startRun()` still holds `starting = true`, and `applyHomeTheme`
deliberately skips under `starting`.

### Fix (src/integration/app.js, three call sites)

- Playlist Complete → Home: `showRound5("home"); applyHomeTheme()`.
- `backToMenu()` with no song result (cancelled "Preparing your workout"): same.
- `startRun()` `finally`: once `starting` clears, restore if the athlete is already Home.

Choice: restore on leaving Playlist Complete for Home, not on entering it. Playlist Complete
is still part of the playlist (and "Play again" replays it), so it keeps the playlist's world;
going Home is "after the playlist is completed". Cancelling from Up Next (song 2 loading)
shows Playlist Complete with the played songs, so it follows the same rule.
No change to `syncFlatGameplay` or Up Next (fix/nxvov-on-latest owns those lines).

### Evidence

Source tests (Spark-D, node 22), base `bf193c3b` vs candidate `ffbc7c24`:

| Suite | Base | Candidate |
| --- | --- | --- |
| integration-next-song | 144 / 0 fail | 148 / 0 fail (+4 1xlab) |
| integration-round5-host | 134 / 9 fail | 137 / 9 fail (+3 1xlab; same 9 pre-existing) |
| integration-theme-picker | 16 / 0 | 16 / 0 |
| integration-calibration-app | 46 / 20 fail | 46 / 20 fail (same) |
| menu-native-webcam | 9 / 2 fail | 9 / 2 fail (same) |
| round5-primary | 11 / 0 | 11 / 0 |
| integration-next-song-recipe | 6 / 17 fail | 6 / 17 fail (same) |

Counterfactual: the 7 new 1xlab tests against base `app.js` → 4 fail (cancel-during-load,
leave-while-starting, Results Home ×2); the 3 that assert unchanged behaviour (Up Next →
Playlist Complete keeps Winter, completed playlist reaches Playlist Complete in Winter,
Preview Home/Back) pass on both.

Real build, IWER Quest 3 on Spark-D (driver `drv/hitch-1xlab.mjs --cancel-load`, guest, today's
POTD `daily-2026-12-21` with `themeId: winter-holidays`, song package requests held so the
"Preparing your workout" card stays up, then Between Exit):

- base: Home Aqua → loading Winter → after Exit, route `home`, theme **winter-holidays** (bug reproduced)
- candidate: Home Aqua → loading Winter → after Exit, route `home`, theme **frutiger-aqua**

Real build, same rig, `--results-home` (POTD Start → playing → Pause → Exit → Playlist Complete
→ Home):

- base: playing Winter → Playlist Complete Winter → Home **winter-holidays** (bug reproduced)
- candidate: playing Winter → Playlist Complete Winter → Home **frutiger-aqua**

Screenshots on Spark-D: `~/aerobeat-songprep2/out-1xlab-cancel/{cancel-load,results-home}-{base,cand}/`.

Flat e2e on Spark-D (`scripts/e2e-integration.mjs --local --journey=round5-first-vertical
--round5-mode=flat --round5-play-mode=flow --round5-input=mouse`, SwiftShader):

- base `bf193c3b`: PASS 245/245. Final Home stays winter-holidays (no theme change after gameplay).
- candidate `ffbc7c24`: the first run failed 229/230 at "native Resume reaches actual playing".
  That step is pause/resume timing, which this change does not touch. An immediate rerun
  PASSED 245/245, and its log shows `final Home: flat theme change winter-holidays -> frutiger-aqua`.
- Logs: `~/aerobeat-songprep2/out-1xlab-flat-e2e{,-base}.txt`.

Review (fresh reviewer subagent): GO, no blockers. Its test-comment nit is fixed in `aa9ad104`.
Its unlikely-bug finding is filed as `aerobeat-web-assembly-253gy`: cancel a load, then leave
Home before the load settles, and the playlist theme stays (cosmetic). Recommendation: leave it.

## (b) POTD → Home → POTD hitch (measurement)

Driver: `~/aerobeat-songprep2/drv/hitch-1xlab.mjs` on Spark-D, IWER Quest 3, guest, candidate
dist, 4 cycles of Home → POTD Preview → Home (nav-home). Recorder: rAF gaps > 50 ms,
longtask observer, WebGL link/compile and texImage2D timings, CPU profile.

The guest stays in Aqua on Preview (the playlist theme applies only at Start), so this hitch is
**not a theme swap**; no shader links occur after the first cycle.

| Run | Transition | Settle | Worst frame | Long-task ms |
| --- | --- | --- | --- | --- |
| GPU GL, no throttle (warm avg) | Home → POTD | 789 ms | 178 ms | 253 |
| | POTD → Home | 742 ms | 139 ms | 143 |
| GPU GL, CPU ×4 (≈ Quest) | Home → POTD | 1465 ms | 544 ms | 1063 |
| | POTD → Home | 1301 ms | 400 ms | 760 |
| SwiftShader (warm avg) | Home → POTD | 823 ms | 183 ms | 248 |
| | POTD → Home | 837 ms | 183 ms | 189 |

Per transition the kit repaints and re-uploads ~190 canvas textures (≈ 50 MPx) going to POTD
and ~110 (≈ 30 MPx) going Home, ~100–150 ms of `texImage2D` alone on SwiftShader.

CPU profile inside long tasks (CPU ×4, 4 cycles, 7.5 s of long tasks):

- `texImage2D` (kit `redraw` → `ctx.texture(canvas, {mips:true})` → upload): **2.46 s (33 %)**
- Canvas 2D painting (`scale`, `drawImage`, `measureText`, `getContext`): ~1.24 s (17 %)
- `(program)` native/GC: ~2.3 s
- Entry points: `round5Host.show` → screen build (`openPlaylist` 1.88 s, `home` 1.37 s)

Top cause: each route change rebuilds every part from scratch, including the shared header,
top bar, nav bar and utility buttons, which paint identical pixels on Home and Preview. Each
part is a new 2–3× scale canvas, freshly uploaded with mipmaps, so the frame that shows the new
screen pays for all of them at once.

### Proposed fix (not implemented here; needs the web-ui kit owner)

1. Keep the primary chrome (`withPrimaryChrome` bars: header, top bar, nav, utilities) alive
   across Home ↔ Preview and only redraw the nav selection. Expected: drops ~40 % of uploads
   per transition (the chrome is the common part of Home and Preview).
2. Defer below-the-fold Preview parts (results board, song rows past the first page, modifier
   rows) with the existing `kit.deferInitialPaint`, one group per frame, which Preview already
   uses for one group. Expected: the worst frame falls from ~180 ms to under ~60 ms on desktop
   GL (≈ 540 → ~180 ms at CPU ×4) because uploads spread over frames instead of one.
3. Reuse a part's GL texture when its canvas size is unchanged (`tex.setSource` + `upload`)
   instead of destroy/create; removes allocation churn and GC, small but cheap.

Expected combined gain: worst frame ~3× lower and total main-thread work ~40 % lower per
transition. On Quest 3 that turns a visible hitch (several dropped frames) into at most one.
