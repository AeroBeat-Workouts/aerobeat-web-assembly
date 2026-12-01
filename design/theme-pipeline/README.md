# Theme pipeline

These scripts take one AeroBeat theme from brief to publish, the same way every time, so we can ship about four themes a week.
Plan: `.plans/2026-12-01-theme-kit.md` (section 3 is the pipeline, section 4 the checklist). Bead `aerobeat-web-assembly-4pgr`.

| File | What it does |
|---|---|
| `quest2-frame.mjs` | **Emulated Quest 2 frame-time gate** (checklist line 14). Exit 0 under budget, 1 over, 3 if there is no real GPU (no verdict). |
| `budget.mjs` | **Budget meter** (line 10): download bytes by tier, theme triangles, draw calls, texture memory, and each hero prop. Exit 1 when anything is over. |
| `checklist.mjs` | **Checklist runner**: all 19 lines of plan section 4, written to `checklist.md` and `checklist.json` with evidence links. |
| `seamcheck.py` | The wrap-seam sheet (heading S, 30° FOV, pitch +15/0/−15) and the colour step across the joint per row band. Copied unchanged from `theme-concepts/frutiger-aero-360-v4/scripts/seamcheck.py`. |
| `crops.py` | Crop sheets of the panorama (10 directions, the floor, the seam) plus seam and pole numbers. Ported from `theme-concepts/frutiger-aero-360-v2/scripts/crops.py`. |
| `reviewer-prompt.md` | Instructions for the **adversarial reviewer**: a fresh agent that hunts for faults and returns JSON. |
| `TEMPLATE.md` | How to make a new theme repo from frutiger-aero (frosted panels) or helvetica-aqua (bubbles). |
| `lib.mjs` | Shared helpers: Playwright, real-GPU Chromium, local static server, IWER Quest 2. |
| `calibration/jetstream2.mjs` | One-off CPU calibration for the gate (see below). |

Outputs go to `out/` (git-ignored). Wrap any browser run in the shared lock: `flock ~/.dsh/projects/aerobeat/.browser.lock …`. The checklist runner takes the lock itself.
Python needs `opencv-python-headless` and `numpy`. The runner uses `~/.dsh/projects/aerobeat/.theme-pipeline-venv` when it exists; set `THEME_PIPELINE_PYTHON` to use another interpreter.

## The 13 steps

Every step names its tool. `P=aerobeat-web-assembly/design/theme-pipeline`, `T=aerobeat-theme-<id>`.

1. **Brief.** One page: occasion, place, what is at N/E/S/W, what moves, menu style, verbs, palette. Scan it for blocked names before any image is made: `node $P/checklist.mjs --theme $T --manifest $T/theme.json --brief brief.md --skip crops,contrast,xr,budget,quest2` (line 7).
2. **Reference views.** FLUX.2 klein base 4B on cookie, one view per heading, horizon band only, wide gaps, "no people" in every prompt (`theme-concepts/frutiger-aero-360-v2/scripts/klein360.py`).
3. **Panorama.** One-pass outpaint with the nomadoor 360 ERP LoRA on cookie, 4–8 seeds a round. Log every round as defect → change → result.
4. **Crops and numbers.** `python $P/crops.py pano.png out/pano`. Fix passes as needed (`polish.py` for the upper sky, `detrain.py`-style clone-outs for painted things that must move).
5. **Upscale and measure.** Equirect-aware upscale to 4096×2048. Measure the sun and key bearings. Make the water, snow or floor masks.
6. **Build the theme.** New repo per `TEMPLATE.md`. Fill in `theme.json` (schema `aerobeat/theme_kit` v1).
7. **Automatic checks.** `npm test` in the theme (manifest validator, `align.mjs`, flow, `xr.mjs`), `node tools/contrast.mjs`, `node $P/budget.mjs $T/theme.json $T --map …`, `node $P/quest2-frame.mjs $T`.
8. **Goldens and end-to-end.** `node tools/goldens.mjs` (5% tolerance). The E2E test runs on the published review URL and uses each verb with mouse, touch, emulated VR and a fake webcam.
9. **Checklist.** `node $P/checklist.mjs --theme $T --manifest $T/theme.json --brief brief.md --prompts <prompt files> --map …`. This runs steps 4 and 7 again and writes `out/<id>/checklist.md`.
10. **Adversarial reviewer.** Start a fresh agent with `reviewer-prompt.md`, the brief, `out/<id>/pano_*.jpg`, the VR and menu shots, and the checklist. Its faults go back to step 3, 4 or 6.
11. **Lead confidence gate.** No checklist line is fail, no-verdict or not-run; the reviewer reports zero `likely` faults; goldens and E2E pass.
12. **Derrick review.** He gets one link, `checklist.md` and the crop sheets. Each fault he catches becomes a new checklist line.
13. **Publish.** `node tools/review-copy.mjs --camera ../aerobeat-web-assembly/design/theme-demo/<id>-360`, then `design/publish-review.sh`. Upload the assets, publish the manifest, attach the theme to its playlist.

## Quest 2 frame gate (`quest2-frame.mjs`)

```sh
flock ~/.dsh/projects/aerobeat/.browser.lock node design/theme-pipeline/quest2-frame.mjs <url | theme-repo | review-copy dir> [--out f.json]
```

**This is an emulation, not a headset.** It shows whether a theme is in the right range on Quest 2-class hardware. Treat a pass by a small margin as "probably fine", not proven, and spot-check on a real Quest 2.

How it works:

- **Device.** Chromium runs on the real GPU (ANGLE/Vulkan). IWER (the Immersive Web Emulation Runtime) emulates a Meta Quest 2 in stereo. The window is 3664×1920, so the XR framebuffer is Quest 2's recommended eye buffer, 1832×1920 per eye.
- **Views.** In VR the head looks north (the menu in view), then east, south and west. Each view measures for at least 4 s and at least 30 frames.
- **CPU (`cpuMs`).** Main-thread time from PlayCanvas `frameupdate` to `frameend`: scene update plus render submission. The CPU is throttled with CDP `Emulation.setCPUThrottlingRate` (default **2**).
- **GPU (`gpuMs`).** `EXT_disjoint_timer_query_webgl2` times the whole frame on the GPU. Without that extension it falls back to the frame interval, an upper bound. Chromium cannot throttle the GPU, so the measured time is multiplied by a throughput factor (`gpuMsScaled`, default **×7.4**).
- **Frame (`frameMs`).** max(cpuMs, gpuMsScaled) for each frame. Quest 2 runs a frame's CPU and GPU work in parallel, so the slower one sets the pace. The gate passes when the p95 over all views is ≤ 13.9 ms (72 Hz), the limit `themeKitQuest2Budget.frameMs` in the contract.
- **Output.** JSON with `{cpuMs, gpuMsScaled, frameMs, budgetMs, pass}` (p95s), plus results per view, draw calls, the renderer and the factors used.

**CPU throttle rate: 2.** JetStream 2 run in this same headless Chromium on this machine (Ryzen Z1 Extreme), `calibration/jetstream2.mjs`, 2026-12-01:

| Run | JetStream 2 score |
|---|---|
| unthrottled | **91.6** |
| `--rate 2` | **40.2** |
| Quest 2, estimated | **≈ 43** |

The Quest 2 figure is an estimate because no published Quest Browser JetStream 2 score exists. It is the average Snapdragon 865 Chrome score (63.6, Notebookcheck) times Quest 2's single-core speed relative to a Snapdragon 865 phone: Geekbench 5, about 610 vs about 900, ≈ 0.68. Quest 2 clocks the same chip lower. Rate 2 lands about 7% below that estimate, which errs on the strict side. Rerun the calibration after a Chromium or machine change: `node calibration/jetstream2.mjs [--rate N]` (it needs internet).

**GPU factor: 7.4.** Radeon 780M at 2.7 GHz is 8.9 TFLOPS FP32 when counted with RDNA 3 dual-issue, against about 1.2 TFLOPS for Quest 2's Adreno 650 at 587 MHz. Counted single-issue, the 780M is 4.15 TFLOPS, a factor of 3.5. The real-world ratio probably lies between the two. 7.4 is the strict end, so a theme that passes here should have room on a headset. Change it with `--gpu-factor` once a real Quest 2 run gives a better number.

**Limits. Read these before trusting a number.**

- **Real GPU required.** On a software renderer (llvmpipe, SwiftShader) the gate prints `cannot-measure` and exits 3. This happens, for example, in a DSH sandbox with no `/dev/dri`. `--allow-software` runs it anyway, for harness testing only; those numbers are never a result.
- **The GPU scaling is linear in FLOPS.** Quest 2's tile-based Adreno handles overdraw, blending and memory bandwidth differently from a desktop GPU. Frosted panels and full-screen transparent layers may cost relatively more on the headset. Fixed foveated rendering and lens-distortion compositing are not modelled.
- **CPU throttling slows the page's main thread evenly.** It does not model the Quest browser's own compositor, thermal throttling over a long session, or memory bandwidth.
- **Headless Chromium has no vsync,** and IWER adds a copy of each frame to the page canvas. That copy is in the measured GPU time, so it errs strict.
- **No gameplay is measured.** The menu scene only stands in for gameplay, and the theme gets its share of the frame (the plan's 3 ms "theme update + render" line is a separate budget).

### Results

Real-GPU numbers: **not yet measured.** The session that built this ran in a sandbox with no GPU device (`/dev/dri` missing, `glxinfo` reports llvmpipe), so the gate gave no verdict for both themes. To record real numbers, run this from a session with GPU access:

```sh
cd ~/.dsh/projects/aerobeat/aerobeat-web-assembly-theme-kit-pipeline
L=~/.dsh/projects/aerobeat/.browser.lock
flock $L node design/theme-pipeline/quest2-frame.mjs https://www.aerobeat-workouts.com/review/theme-demo/aero-360/index.html --out design/theme-pipeline/out/aero-360-quest2.json
flock $L node design/theme-pipeline/quest2-frame.mjs https://www.aerobeat-workouts.com/review/theme-demo/aqua-360/index.html --out design/theme-pipeline/out/aqua-360-quest2.json
```

Harness check on llvmpipe with `--allow-software`, 2026-12-01. **Not Quest 2 numbers:** the GPU times are the CPU rasteriser's.

| Page | Framebuffer | GPU timer | cpuMs p95 | gpuMs p95 (raw) | Gate output |
|---|---|---|---|---|---|
| aero-360 (published) | 3664×1920 | timer query | 39.1 | 186.6 | exit 3 without the flag (no verdict) |
| aqua-360 (published) | 3664×1920 | timer query | 12.9 | 159.1 | exit 3 without the flag (no verdict) |

What the check shows: IWER Quest 2 stereo, the Quest 2 framebuffer size, timer queries, CPU throttling and the views all work. Draw calls per view run from 12 to 84 (north, with the menu, is the highest).

## Budget meter (`budget.mjs`)

```sh
flock ~/.dsh/projects/aerobeat/.browser.lock node design/theme-pipeline/budget.mjs <theme.json> <url | theme dir> --assets <theme dir> --map element=entity+entity [--frame quest2.json]
```

The limits come from `themeKitQuest2Budget` in the contract (`aerobeat-web-contracts` `src/theme-kit-contracts.js`), with the plan's numbers as a fallback.

- **Download.** Every manifest asset, sized from the file on disk when it is found (otherwise its declared size), summed by tier: core ≤ 8 MiB, total ≤ 25 MiB.
- **Scenery.** Measured on the home screen at 1600×1000. Every enabled mesh instance that is not a menu target, the VR exit button, a webcam wrist marker or the athlete rig counts: triangles ≤ 100k, draw calls ≤ 80 (one per mesh instance). The meter samples for 8 s and keeps the busiest moment, because ambient things such as ripples and bubbles come and go.
- **Texture memory ≤ 96 MiB.** Every texture a scenery mesh samples, plus textures bound as global shader uniforms (where themes put the panorama and its masks). The page total from PlayCanvas (`device._vram.tex`, which includes menu covers and text) is reported alongside.
- **Hero props.** For each manifest element that is not in the skybox, the meter finds the entities named by `--map` (default: an entity named like the element id) and checks ≤ 20k triangles and a largest texture ≤ 2048 px and ≤ 8 MiB. An element with no matching entity is listed under `heroesNotFound`.
- **Folding in the frame gate.** `--frame quest2.json` adds the gate's `frameMs` as `frameMsQuest2`. Copy `measured` into the manifest's `budget.measured`.

Results, 2026-12-01 (llvmpipe; these counts do not depend on the GPU), with the manifests `aerobeat-web-contracts-theme-kit/test/fixtures/theme-kit/*.json`:

| Theme | Core | Total | Theme textures (page) | Scenery triangles | Scenery draws | Result |
|---|---|---|---|---|---|---|
| frutiger-aero | 3.22 MiB | 12.57 MiB | 39.71 MiB (116.36) | 12,814 | 51 | PASS (exit 0) |
| helvetica-aqua | 0.37 MiB | 0.37 MiB | 17.42 MiB (56.19) | 75,368 | **82** | **FAIL** (exit 1): 82 > 80 draw calls at peak |

frutiger-aero used `--map waterfall=fall+mist,lagoon-and-pool=ground+ripple,ambient-bubbles=bubble+drop+pop-ring`. Each of those is far below the hero limits. `monorail-train` has no entity in the theme repo yet (the moving train is a v4 prototype). The frutiger sizes are partly the fixture's declared bytes, because its `-4k.webp`/`-8k.webp` files do not exist yet. helvetica-aqua's glass (34 draws, 23k triangles), its glass edges (25) and the panel reflections in the water (6) make up most of its count. With 3 ripples live, it reaches 82 draws, over the 80 limit. Its fixture's declared 28 draws is far below the measured figure. That is a real finding for the menu themes Lead: merge the glass meshes or raise the limit. The Quest 2 frame gate decides whether those draws actually cost too much.

## Checklist runner (`checklist.mjs`)

```sh
node design/theme-pipeline/checklist.mjs --theme <theme repo> --manifest <theme.json> [--pano F] [--url U] [--brief F] [--prompts a.json,b.txt] [--map …] [--skip crops,contrast,xr,budget,quest2]
```

One row per plan section-4 line (19 lines), each with a status and evidence links:

- **Automatic:** 2 contrast (the theme's `tools/contrast.mjs`), 6 VR scale (the theme's `tools/xr.mjs`), 7 names (the contract blocklist run over the manifest, brief and prompts), 8 seam and poles (`crops.py` numbers: seam step ≤ 1.1× inside detail, zenith row spread ≤ 4, nadir hidden by floor geometry), 10 budget, 12 moving skybox (manifest `elements`), 14 Quest 2 frame, 17 HUD parts (manifest `hud` styles `panel`, `button`, `timeline`, `row` and `pips`).
- **Automatic, then manual:** 15 humans or animals. It fails on a person or animal element kind, a living-thing word in the brief, prompts or manifest (negated phrases such as "no people, no birds" are ignored), a scene entity named like one (from `budget.json`), or a prompt missing "no people" or "no animals". Otherwise the reviewer checks the crops and VR shots.
- **Manual,** with crop sheets attached for the reviewer: 1 blending regions, 3 painted movers, 4 smeared floors (floor sheet), 5 floating effects (crops plus VR shots), 9 unwanted people (it also counts prompts missing "no people"), 11 verbs vs targets (the E2E result), 13 viewpoint height (the recorded `viewpoint` plus VR shots), 16 wrap-seam smear and 18 clone/patch at the seam (`seamcheck.py` sheet, with the row bands where the joint step is over 2.5× its neighbours), 19 cloud type from horizon to zenith (the UP tile next to the horizon tiles).
- **Exit code:** 0 when no line is fail, no-verdict or not-run.

Result on frutiger-aero, 2026-12-01 (llvmpipe), first run with the 14 seed lines: 4 pass, 2 fail, 7 manual, 1 no-verdict.

- **Line 2 fail.** contrast.mjs found 5 of 88 text lines below the limit; the worst is "Silver Songs" at 3.61:1 in VR over the western cumulus. 4 of 24 panel edges fail, the worst 2.22:1.
- **Line 6 fail.** xr.mjs: "trigger held: rec-1 arms: arm 0.00".
- **Line 14 no-verdict.** There is no real GPU in this sandbox.
- **Line 9 note.** None of the 5 klein-r7 prompts says "no people".

The validator reports the manifest as valid. Both failures come from the theme's own tools run against the current frutiger-aero working tree, which has uncommitted changes. They are for the menu themes Lead to confirm on the real GPU; this pipeline does not decide them.

Rerun on frutiger-aero with the 19 lines, 2026-12-01: V4 panorama (`assets/sky/frutiger-aero-360-V4.jpg`, the menu themes Lead's working tree), `--skip contrast,xr`.

| Line | Status | Detail |
|---|---|---|
| 15 | fail | A scene entity is named `fish` (the lagoon fish break the no-animals rule), and none of the 5 klein-r7 prompts says "no people" or "no animals". |
| 16 | manual | `seam_sheet.jpg` attached. Rows 0–768 (the sky) are flagged `CHECK`, with a joint step of 1.3–2.2 against 0.2–0.9 in the neighbouring columns. By eye, at pitch +15 a vertical band of smeared cloud runs through the centre of the tile. |
| 17 | pass | The fixture's `hud` styles all five parts. |
| 18 | manual | The sheet is attached for the reviewer. |
| 19 | manual | The crop sheet is attached for the reviewer. |
| 8 | pass | Seam step 3.53 vs inside detail 4.81. |
| 10 | pass | 14,178 scenery triangles, 53 draws, 40.14 MiB of theme textures. The V4 train adds triangles. |
