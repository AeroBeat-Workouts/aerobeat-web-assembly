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

## VR Visual Test: end-to-end journey test

`scripts/e2e-vr-visual-test.mjs` does what a person does on the built review page (`design/vr-visual-test/`), in headless Chromium with an emulated Meta Quest 3 (IWER):

1. Opens the page.
2. Searches BeatSaver for "Bad Hatter" over the real network, picks map 1dcf4, clicks Download, waits until the song is selected in the library, and chooses Easy. It then checks that Start and Test become enabled (no camera needed). If they stay disabled, it prints why (playable state, pending library selection, library and content state), selects the song in the library as a person would, and checks again.
3. Chooses Flow, clicks Test, then clicks Enter VR.
4. Swings the emulated controller through real upcoming notes of that song until one scores a hit. It then checks that the score is above zero and that a haptic pulse fired on that hand.
5. Clicks Exit VR and checks that the flat view comes back.
6. Takes screenshots and compares them with goldens.

It prints PASS or FAIL for each step, then a final `ORACLE` line. It exits 1 on any failure.

```sh
# The published page (primary target)
node scripts/e2e-vr-visual-test.mjs
# Local static server for design/ under /review/ with the fixed public CSP (BeatSaver allowed)
node scripts/e2e-vr-visual-test.mjs --local
# Local server with the pre-fix public CSP: fails at the BeatSaver search (Derrick's "Failed to fetch")
node scripts/e2e-vr-visual-test.mjs --csp=current
```

Any other URL can be given as an argument or in `AEROBEAT_E2E_URL`. Options: `--query=...` and `--map=<id>` choose another song. `--update-candidates` rewrites the candidate goldens. `--headed` shows the browser.

**Goldens:** they live in `design/vr-visual-test-goldens/`. `manifest.json` lists each state with its viewport, build, date and status. Every run compares each screenshot with `accepted/<state>.png` when that exists, otherwise with `candidates/<state>.png`. A pixel counts as different when a colour channel changes by more than 25 of 255. A state fails when more than 5% of pixels differ. Diff images and `metrics.json` go to `.tmp/vr-e2e/<run>/`.

- `menu-search-results`: strict, full resolution with the fps counter masked. It is pure UI, but the results come from the live BeatSaver catalogue, so a catalogue change shows up as a diff.
- `test-running-flat`, `vr-entered`, `vr-sabers`, `vr-after-hit`, `flat-after-exit`: loose. Both images are shrunk to 1/8 size first, so moving notes and the song position blur out, while the environment, track, sabers, HUD and button layout still count. The three VR states also mask the near end of the track, where big notes pass the headset at times that depend on the song.

**Emulator limits:** while presenting, IWER moves the canvas into a full-page overlay, so the test clicks the Exit VR button element directly rather than at its screen position. VR screenshots show the emulated left eye. Scoring is aimed from the chart and audio clock, so this proves the controller-to-score path, not human timing.

All goldens are **candidates** until Derrick approves them. To accept one, copy it to `accepted/` and set its status in the manifest.
