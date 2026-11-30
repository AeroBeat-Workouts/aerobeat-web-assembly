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
