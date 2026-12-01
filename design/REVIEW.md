# Design review links

Open each `index.html` in Workspace Explorer. The first load can take a while (PlayCanvas, fonts, covers). Mouse simulates both wrists: rest on a target to hover, hold to select, or click.

## Home-screen style comps

| Direction | Status | Open |
|---|---|---|
| Y2K early-CG | done: Bryce/Trapper Keeper chrome; gem-ring hold, one lens flare | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/style-comps/y2k-early-cg/index.html` |
| Skeuo hardware | done: mid-2000s hi-fi faceplate; hero is a disc deck with a 36-LED ring | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/style-comps/skeuo-hardware/index.html` |
| Helvetica aqua | done: clear glass in shallow turquoise sea; hero ring is a portal | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/style-comps/helvetica-aqua/index.html` |
| Frutiger aero | done: Vista eco-utopia meadow and lagoon; terrarium hero, iridescent bubbles float away/drift down | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/style-comps/frutiger-aero/index.html` |
| Wii channel | done: soft white plastic slabs; two coloured half-rings clasp like a high-five | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/style-comps/wii-channel/index.html` |
| Bubble sky | done: soap bubbles over cloud foam; wrists are duck-yellow bubble wands | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/style-comps/bubble-sky/index.html` |
| Dreamcast water | done: turquoise lagoon; raft billboard, buoys, beach sign; hold fills targets with water | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/style-comps/dreamcast-water/index.html` |
| Aero remix | done: "Air Unit", sneaker-gear Aero; hold pumps gel into the target | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/style-comps/aero-remix/index.html` |

Each comp folder also has `DESIGN.md` (plan and critique log) and `shot-idle.png`, `shot-arming.png`, `shot-selected.png`.

## Menu themes

| Item | Status | Open |
|---|---|---|
| Helvetica aqua on the shared menu runtime | done: plan slice 1; same look and behaviour as the comp, now a theme on `aerobeat/menu_theme` | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-demo/helvetica-aqua/index.html` |
| Frutiger aero on the shared menu runtime | done: plan slice 2, now the 360° place of slice 6.3 (same page as aero-360 without the camera button) | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-demo/frutiger-aero/index.html` |
| Frutiger aero recommended scenery cards | awaiting your approval: coordinator's picks 3b 4b 5b 6a 7a 9b 10a 11a 12a 18b, BiRefNet cutouts (not approved, not the live default; also on the live URL https://pico.tail613fcb.ts.net:8460/theme-demo/frutiger-aero-recommended/index.html) | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-demo/frutiger-aero-recommended/index.html` |
| Helvetica aqua 360° + VR (Quest) | ready for review: plan slice 6.1; sea and sky all the way round, any window shape shows more of the same world, Enter VR on the Quest browser (aim a controller or hand, hold trigger or pinch). Slice 6.2: "Use camera" (bottom left) drives the menu with your real wrists through the game's own body tracking; a mirrored camera preview shows top left. Raise both wrists onto a bubble and hold. URL: https://pico.tail613fcb.ts.net:8460/theme-demo/aqua-360/index.html | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-demo/aqua-360/index.html` |
| Frutiger aero 360° + VR (Quest) | ready for review: plan slice 6.3; generated panorama sky (candidate A, recommended, **pending your pick among A–F**: `design/theme-concepts/frutiger-aero-360/`) with a real meadow and lagoon around you, daisies and grass clumps, fish, the waterfall on the west cliff, balloons and bubbles. Any window shape shows more of the same world; Enter VR on the Quest browser; "Use camera" for real wrists as in aqua-360. URL: https://pico.tail613fcb.ts.net:8460/theme-demo/aero-360/index.html | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-demo/aero-360/index.html` |
| Theme picker (both themes, one runtime) | done: plan slice 5; hold, click or tap the THEME pill to switch; choice remembered across reloads. Review only: not in the live game | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-demo/index.html` |

## Other explorations

| Item | Status | Open |
|---|---|---|
| Equipment replay (real wrist motion) | done: saber worst, glove/orb hide lag, whip smooths but drifts; also see video-raw.webm, video-smooth.webm | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/equipment-replay/index.html` |
| Attract / loading flow | done: all 3 phases with real MediaPipe; 18 headless scenarios; needs your real webcam to confirm | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/attract-flow/index.html` |
| Corner Pause check | done | `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/corner-check/RESULTS.md` |

## VR review page: end-to-end journey tests

`scripts/e2e-vr-visual-test.mjs` does what a person does on the built review page (`design/vr-visual-test/`), in headless Chromium with an emulated Meta Quest 3 (IWER). It runs five journeys, each in a fresh browser with an empty library.

All journeys start the same way:

1. Open the page.
2. Search BeatSaver for "Bad Hatter" over the real network, pick map 1dcf4, click Download, wait until the song is selected in the library, and choose Easy. Then check that Start and Test become enabled (no camera needed). If they stay disabled, the test prints why, selects the song in the library as a person would, and checks again. Finally, choose Flow (the hands journey picks Boxing when the map has a Boxing variant).

**Visual Test in VR** (`--journey=test`):

3. Click Test, then Enter VR.
4. Swing the emulated controller through real upcoming notes until one scores a hit. Check that the score is above zero and a haptic pulse fired on that hand.
5. Exit VR and check that the flat view comes back.

**Camera-free Play in VR** (`--journey=play`):

3. Click "Play in VR" in the menu. Check: a Play session from XR input, an audio-only media lease, no camera stream, the pose tracker (CV) not running, and a wait in calibrating with the in-world "Hold a T-pose" prompt.
4. Hold the controllers out in a T-pose. Check: an in-world countdown numeral, then playing with the in-world Score HUD, and a calibration of about 1.6 m arm span with shoulders at 1.4 m.
5. Hit a real note with that calibration. Check: score above zero in the XR score partition (`…|input:xr`), a haptic pulse, and the new score in the HUD.
6. Press B: the run pauses and the HUD shows "Paused". Press A: it resumes.
7. Exit VR: the presentation ends and Play stays paused.

**Visual Test in VR with tracked hands** (`--journey=hands`):

3. Choose Boxing in the mode radio (Bad Hatter has a Boxing variant; a map without one falls back to Flow). Click Test, then Enter VR. Switch the emulated headset to tracked hands (`primaryInputMode = 'hand'`, no controllers). Check that `xrHandSources` reports `{left: "hand", right: "hand"}`.
4. Hold both hands in front of the shoulders. Check that the renderer's hand poses (`getXrHandPoses`, palm = middle-finger metacarpal joint) land where the emulated hand joints were placed, and that both gloves (or sabers) sit at the hands in judge space.
5. Punch a real upcoming Boxing note with a bare hand (Flow: swing with the fingers pitched along the swing). Check for a hit judgement and a score above zero that rose with the hit. Haptics on hands do nothing.
6. Exit VR and check that the flat view comes back.

**Camera-free Boxing Play in VR with real punches** (`--journey=boxing`, Bead aerobeat-web-assembly-m5ix.12):

3. Choose Boxing in the mode radio, then click "Play in VR" with the controllers at the sides. Check: a Play session from XR input with the Boxing variant, waiting in calibrating with the in-world T-pose prompt.
4. Hold a controller T-pose (controllers at (-0.8, 1.4, -0.05) and (0.8, 1.4, -0.05)). Check: countdown, then playing; Boxing geometry from the T-pose (cell = arm span / 4 ≈ 0.4 m, hit plane = 0.875 × (span / 2 − 0.18) ≈ 0.54 m ahead of the body centre); and the page's console line `[aerobeat] VR T-pose calibration: …; boxing: cell 0.402 m, hit plane 0.55 m`.
5. Held hand: park one controller exactly at an upcoming target, on the hit plane, through its whole window. Check: the judgement is a miss (VR Play needs a real punch, not a hand held in the target).
6. Real punches for about the first 60 s of the song, one 3D motion per target in metres, each through the target to about 0.3 m past the hit plane: a straight goes forward from the guard 0.25 m behind the hit plane; a hook sweeps inward from 0.6 m out to the hand's side; an uppercut rises from 0.5 m below. Check: at least one straight scores, and at least one hook or uppercut scores when the chart has them. The run prints attempted/hit per family.
7. Press B in a gap of the chart: the in-world Paused HUD shows the score (golden). Press B again: VR ends and Play stays paused.

The emulated headset renders only about 15 frames per second headless, and each controller pose reaches the judge about one frame late. The punch driver measures that interval and starts each punch one frame early. With so few frames, a fast hook sometimes has its only in-window frames well past the target, where the judge reads the wrong direction; on a Quest (72–120 frames per second) that gap does not arise.

**VR menu → Play in VR** (`--journey=handoff`, page `design/vr-menu-handoff/`): the helvetica-aqua menu with the built game in the same document. Menu and song are one continuous scene: one PlayCanvas application and one VR session (Bead `m5ix.14`).

1. Open the page. Check: menu home screen; `<aero-game>` connected and full size behind the menu canvas, with no pointer events.
2. Click the menu's Enter VR. The menu presents; the game does not.
3. Aim the right controller's ray at the playlist of the day and hold the trigger 700 ms, then release. Its preview opens.
4. Aim at Play, hold the trigger 700 ms, release. Check: Play fired once in VR with that playlist; the menu's session is still running and gameplay presents inside it (same PlayCanvas app, gameplay world under the menu's athlete rig); the menu's targets and Exit VR control are hidden. The test wraps `navigator.xr.requestSession` and the dispatch of session `end` events and prints a `SESSIONS` line: exactly one `requestSession` (the menu's Enter VR) and zero `end` events.
5. Check the in-world "Loading song" panel while the playlist's first BeatSaver map (`9e9d`, real network) imports, that the map is then in the library and selected, and that Play waits with the in-world T-pose prompt.
6. Hold a controller T-pose: countdown numeral, then playing with the Score HUD. Check the geometry: notes come from the front, above the water; the lane sits between them and the sea; the shadow light and receiver are on; the menu's sea and sky are still there.
7. Swing at a real upcoming note: a hit, and a score above zero in the XR partition (`…|input:xr`). Still one `requestSession` and zero `end` events.
8. Exit VR (B on the pause panel works too): that one session ends (exactly one `end`), Play is paused, the game is back on its own canvas, and the menu is back on its home screen in the flat design view.

Goldens: `handoff-menu-vr`, `handoff-loading`, `handoff-tpose`, `handoff-playing` (loose). The default run (all journeys) includes this journey when `<base>/vr-menu-handoff/index.html` answers, so the public run skips it until the page is published.

The emulated hands are placed with IWER's hand pin: the middle-finger metacarpal joint (the palm centre the renderer reads) goes to the target point, and the wrist gets the wanted rotation. `--hands-mode=flow` forces Flow in this journey to exercise the fallback; it captures no goldens.

By default all journeys run (handoff only when its page is reachable). The test prints PASS or FAIL for each step, then a final `ORACLE` line, and exits 1 on any failure.

```sh
# Both journeys on the published page (primary target)
node scripts/e2e-vr-visual-test.mjs
# One journey
node scripts/e2e-vr-visual-test.mjs --journey=play
# Local static server for design/ under /review/ with the fixed public CSP (BeatSaver allowed)
node scripts/e2e-vr-visual-test.mjs --local
# Local server with the pre-fix public CSP: fails at the BeatSaver search (Derrick's "Failed to fetch")
node scripts/e2e-vr-visual-test.mjs --csp=current
# Vite dev server on the working tree (unbuilt source, no CSP; BeatSaver is still the real network).
# Use this when the static build in design/vr-visual-test predates the change, as it does for hand tracking.
node scripts/e2e-vr-visual-test.mjs --dev --journey=hands
```

Any other URL can be given as an argument or in `AEROBEAT_E2E_URL`. Options: `--query=...` and `--map=<id>` choose another song. `--update-candidates` rewrites the candidate goldens: all of them, or only the states listed after `=`. `--update-reason="..."` records why in that state's `history` in the manifest. `--headed` shows the browser.

**Goldens:** they live in `design/vr-visual-test-goldens/`. `manifest.json` lists each state with its viewport, build, date and status. Every run compares each screenshot with `accepted/<state>.png` when that exists, otherwise with `candidates/<state>.png`. A pixel counts as different when a colour channel changes by more than 25 of 255. A state fails when more than 5% of pixels differ. Diff images and `metrics.json` go to `.tmp/vr-e2e/<run>/`.

- `menu-search-results`: strict, full resolution with the fps counter masked. It is pure UI, but the results come from the live BeatSaver catalogue, so a catalogue change shows up as a diff.
- Handoff journey (`design/vr-menu-handoff/`, built from `a5ec34e`): `handoff-menu-vr` (menu in VR, ray on Play), `handoff-loading`, `handoff-tpose`, `handoff-playing`. All loose; the gameplay ones mask the near track.
- Test journey: `test-running-flat`, `vr-entered`, `vr-sabers`, `vr-after-hit`, `flat-after-exit`. Play journey: `vr-play-tpose-prompt`, `vr-play-countdown` (optional, captured only while the countdown is showing), `vr-play-playing-hud`, `vr-play-paused`. Hands journey (Boxing): `vr-hands-equipment`, `vr-hands-after-hit`; first written from the `--dev` run on the working tree. Boxing journey: `vr-boxing-tpose` (optional), `vr-boxing-playing` (paused after the real punches; near track and sides masked); candidates from the `--dev` run at `2236cb8`. All of these are loose. Both images are shrunk to 1/8 size first, so moving notes and the song position blur out, while the environment, track, sabers, HUD and button layout still count. Every state except the menu also masks the near end of the track, where big notes pass the camera or headset at times that depend on the song.

**Emulator limits:** while presenting, IWER moves the canvas into a full-page overlay, so the test clicks the Exit VR button element directly rather than at its screen position. VR screenshots show the emulated left eye. Scoring is aimed from the chart and audio clock, so this proves the controller-to-score path, not human timing.

All goldens are **candidates** until Derrick approves them. To accept one, copy it to `accepted/` and set its status in the manifest.
