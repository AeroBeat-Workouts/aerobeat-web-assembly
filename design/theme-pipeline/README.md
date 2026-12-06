# Theme pipeline

These scripts take one AeroBeat theme from brief to publish, the same way every time, so we can ship about four themes a week.
Plan: `aerobeat-web-assembly/.plans/2026-12-01-theme-kit.md` (section 3 is the pipeline, section 4 the checklist). Bead `aerobeat-web-assembly-4pgr`.
New to themes? Start with [GUIDE.md](GUIDE.md), "How to make an AeroBeat theme": it gives every step in order, with setup. This README is the tool reference.

**Standing rules:** read [THEME-RULES.md](THEME-RULES.md) before building or reviewing any theme. Derrick's December 5 rules require real floor geometry, a VR-sharp skybox, nearby/animated geometry or particles, separate material meshes, a solid join-hiding athlete platform, visible-face-only static geometry with sampled no-hole coverage, and iterative per-asset angle plus VR review. They supersede conflicting older impostor guidance. Complete its review checklist alongside the existing 25-line runner; a green runner alone does not establish these new visual checks.

**Where the tools are.** This folder is on `aerobeat-web-assembly` `main` (integrated at `f09ce1a`); see `GUIDE.md` step 0. The tools find `aerobeat-web-contracts` and theme repos as siblings of the assembly checkout.

| File | What it does |
|---|---|
| `quest2-frame.mjs` | **Emulated Quest 2 frame-time gate** (checklist line 14). Exit 0 under budget, 1 over, 3 if there is no real GPU (no verdict). Record its result only from a calibrated GPU (see "Calibrated GPUs" below); on GB10 pass `--gpu-factor 11.1`. Advisory until the factor is spot-checked on a real Quest 2. |
| `theme-e2e.mjs` | **Theme E2E** (step 8, checklist line 11): reads `theme.json` and exercises only the declared verbs (pop, draw, launch, spin) with mouse, touch and emulated VR; menu targets win over and next to every home target; VR look N/E/S/W, eye 1.6 m, floor at y = 0. Takes the browser lock itself. Writes `out/<id>/e2e/e2e.json`. No song play (the game repo's E2E covers gameplay). Allow at least 20 min per run on software rendering. Earlier pilot runs passed 28/28 and 27/27 before a band-test path defect was found; the corrected runner's public E2Es are pending. Do not treat those earlier totals as acceptance of the corrected band test. |
| `catalog-preview.py` | The 640×360 catalog JPEG (step 13) from the theme's `assets/preview.webp`. |
| `gpu-free-run.sh` | Runs a command only while the NVIDIA GPU has no python (panorama) job, under the GPU lock named by `GPU_LOCK`, and discards the result if one starts mid-run. |
| `budget.mjs` | **Budget meter** (line 10): download bytes by asset tier, triangles and draw calls of the whole visible scene, texture memory, and each hero asset (non-skybox prop). Exit 1 when anything is over. |
| `checklist.mjs` | **Checklist runner**: all 25 lines of plan section 4, written to `checklist.md` and `checklist.json` with evidence links. `--scan` is the step 1 text scan (brief and prompts only). |
| `textcheck.mjs` | **Text checks** (lines 23–25): text on a background, text overflow (demo and long content, every menu state), preview with no UI. |
| `seamcheck.py` | The wrap-seam sheet (heading S, 30° FOV, pitch +15/0/−15) and the colour step across the joint per row band. Copied unchanged from `theme-concepts/frutiger-aero-360-v4/scripts/seamcheck.py`. |
| `crops.py` | Crop sheets of the panorama (10 directions, the floor, the seam, horizon to zenith) plus seam and pole numbers. Ported from `theme-concepts/frutiger-aero-360-v2/scripts/crops.py`. |
| `panorama/` | **The panorama scripts** (steps 2–5): generation (`klein360.py`), seam re-outpainting (`seamredo.py`), roll, upscale, encode and measuring tools, with the round-config and seam-job field reference in `panorama/README.md`. Every GPU script reads the model folder from `$MODELS`. |
| `reviewer-prompt.md` | Instructions for the **adversarial reviewer**: a fresh agent that hunts for faults and returns JSON. |
| `TEMPLATE.md` | How to make a new theme repo from `aerobeat-theme-winter-holidays` (panels) or `aerobeat-theme-new-years` (bubbles). |
| `lib.mjs` | Shared helpers: Playwright (`$PLAYWRIGHT`), real-GPU Chromium, local static server, IWER (the Immersive Web Emulation Runtime; `$IWER`, else `node_modules/iwer` in the theme or a starting theme repo). |
| `calibration/jetstream2.mjs` | One-off CPU calibration for the gate (see below). |

**Names in the results below.** The **Coordinator** hands out shared machines (GPU machines and their lock files); the **menu themes Lead** owned the frutiger themes; **Derrick** is the project owner and the project reviewer. cookie, pico and spark-c (a DGX Spark, NVIDIA GB10) are the machines the numbers were measured on.

Outputs go to `out/<id>/` (git-ignored). Wrap any browser run in the shared lock: `flock ~/.dsh/projects/aerobeat/.browser.lock …`, except `checklist.mjs` and `theme-e2e.mjs`, which take it themselves per browser step. Wrapped anyway, they detect the lock above them (an ancestor `flock … .browser.lock`, or `BROWSER_LOCK_HELD=1`) and do not lock again; before this, a wrapped checklist deadlocked on its own lock and held it for every other session.
Python needs `opencv-python-headless` and `numpy` (`GUIDE.md` step 0). The runner uses `~/.dsh/projects/aerobeat/.theme-pipeline-venv` when it exists; set `THEME_PIPELINE_PYTHON` to use another interpreter. The GPU scripts in `panorama/` need their own environment (torch, diffusers 0.43; versions in `GUIDE.md`, steps 2–5).

## The 13 steps

`GUIDE.md` section 5 has the full commands. In short, with `P` this folder, `T` the theme repo and `OUT=$P/out/<id>`:

1. **Brief.** One page: occasion, place, what is at N/E/S/W, what moves, menu style, verbs, palette. Scan it before any image is made: `node $P/checklist.mjs --scan --brief brief.md` (rows 7 and 15; no theme repo needed).
2. **Reference views.** FLUX.2 klein base 4B on a GPU, one view per heading, horizon band only, wide gaps, "no people, no animals" in every prompt. Round config from `panorama/example-round.json`; scan it with `--scan --prompts`.
3. **Panorama.** `MODELS=… flock "$GPU_LOCK" python $P/panorama/klein360.py <round>.json` paints the views and outpaints the sphere with the nomadoor 360 ERP LoRA, 4–8 seeds a round. Log every round as defect → change → result.
4. **Crops and the seam.** `python $P/crops.py pano.png $OUT/pano` and `seamcheck.py`. Fix faults only by re-outpainting with the 360 LoRA: a better prompt, `canvas_file` + `green_boxes`, or `panorama/seamredo.py` for the wrap seam. Never clone or patch (checklist line 18).
5. **Roll, upscale, encode, measure.** `panorama/rollto.py`, `upscale.py` (4096×2048), `pano-encode.py` (WebP); measure the sun and anchors with `zoomgrid.py` and `lights.py`.
6. **Build the theme.** New repo per `TEMPLATE.md`. Fill in `theme.json` (schema `aerobeat/theme_kit` v1); `npm run check:kit`.
7. **Automatic checks.** `npm test`, `npm run contrast`, `node $P/budget.mjs $T/theme.json $T --assets $T --map … --out $OUT/budget.json`, and on the GPU machine `GPU_LOCK=<lock file> $P/gpu-free-run.sh node $P/quest2-frame.mjs $T --out $OUT/quest2-frame.json`. Copy `measured` into `budget.measured` (the frame time is `frameMsQuest2`).
8. **Goldens and end-to-end, locally.** `npm run goldens` (5% tolerance). `node $P/theme-e2e.mjs $T` (the theme E2E). Make the review copy (`node tools/review-copy.mjs --camera $A/design/theme-demo/<id>-360`) and run `theme-e2e.mjs` on it too.
9. **Checklist.** `node $P/checklist.mjs --theme $T --manifest $T/theme.json --brief brief.md --prompts <round configs> --map … --quest2-result $OUT/quest2-frame.json --e2e-result $OUT/e2e/e2e.json`. This runs steps 4 and 7 again and writes `$OUT/checklist.md`. Exit 0 ready, 1 not ready, 2 could not run.
10. **Adversarial reviewer.** Start a fresh agent with `reviewer-prompt.md`, the brief, `$OUT/pano_*.jpg`, the VR and menu shots, and the checklist. Its faults go back to step 3, 4 or 6.
11. **Confidence gate.** No checklist line is fail, no-verdict or not-run (line 14 is advisory while the gate is provisional); the reviewer reports zero `likely` faults; goldens and the local E2E pass.
12. **Publish the review copy; project review.** `design/publish-review.sh` in `aerobeat-web-assembly` (needs the `aerobeat` AWS profile) syncs `design/theme-demo/` to `https://www.aerobeat-workouts.com/review/`; rerun `theme-e2e.mjs` on the published page. The project reviewer (Derrick) gets the link, `checklist.md` and the crop sheets. Each fault they catch becomes a new checklist line.
13. **Release.** On branch `menu-integration` of `aerobeat-web-assembly`: bundle the theme package (`package.json`, `scripts/release-fingerprint.js`, `src/integration/app.js`), add it to `src/integration/theme-catalog.json` with a 640×360 preview made by `catalog-preview.py` in `src/integration/theme-previews/`, and set the playlist's `themeId` in `aerobeat-bsgen-service` (`PUT /v1/admin/playlists/<id>/theme-notes` or `POST /v1/admin/playlists`).

## Quest 2 frame gate (`quest2-frame.mjs`)

```sh
# on a GPU assigned by the Coordinator; GPU_LOCK is the lock file every GPU job on that machine takes
GPU_LOCK=<lock file> design/theme-pipeline/gpu-free-run.sh node design/theme-pipeline/quest2-frame.mjs <url | theme-repo | review-copy dir> [--out f.json]
```

**This is an emulation, not a headset.** It tells you whether a theme is in the right range for Quest 2-class hardware. Treat a narrow pass as "probably fine" rather than proven, and spot-check on a real Quest 2.

How it works:

- **Device.** Chromium on the real GPU (ANGLE/Vulkan) with IWER (the Immersive Web Emulation Runtime) emulating a Meta Quest 2 in stereo. The window is 3664×1920, so the XR framebuffer is Quest 2's recommended eye buffer, 1832×1920 per eye. Frames are uncapped (`--disable-gpu-vsync --disable-frame-rate-limit`).
- **Views.** In VR the head looks north (the menu in view), then east, south and west. Each view gets two passes, at least 4 s and 30 frames each.
- **GPU pass.** The CPU is unthrottled. `EXT_disjoint_timer_query_webgl2` times each frame on the GPU; without that extension the gate falls back to the frame interval, which is an upper bound. The CPU is unthrottled here because under throttling the GPU timer would also count the GPU waiting for slow commands. `nvidia-smi` samples the GPU clock during this pass, and the GPU time is converted to the clock that the TFLOPS figure assumes.
- **CPU pass.** The CPU is throttled with CDP `Emulation.setCPUThrottlingRate`. It measures main-thread time from PlayCanvas `frameupdate` to `frameend`: the scene update plus render submission (`cpuMs`).
- **Scaling.** Chromium cannot throttle a GPU, so the GPU time is multiplied by the GPU's FP32 throughput over Quest 2's (`gpuMsScaled`).
- **Pass rule.** `frameMs = max(cpuMs p95, gpuMsScaled p95)` over all views. Quest 2 runs a frame's CPU and GPU work in parallel, so the slower one sets the pace. The gate passes at ≤ 13.9 ms (72 Hz), which is `themeKitQuest2Budget.frameMs` in the contract.
- **Output.** JSON with `{cpuMs, gpuMsScaled, frameMs, budgetMs, pass}`, plus per-view numbers, the GPU clock, draw calls, the host, the CPU, the renderer and the factors used. Exit 0 pass, 1 over, 2 harness error, 3 software renderer (no verdict).

**`gpu-free-run.sh`** waits until no python compute app (the panorama jobs) is on the NVIDIA GPU for three checks in a row. It then runs the command under `flock "$GPU_LOCK"`. `GPU_LOCK` is required and has no default: agree the lock file with the Coordinator when they assign the GPU, and make every panorama job on that machine take the same lock, so no panorama round starts mid-measurement. Without `GPU_LOCK` the script exits 2. It discards the result (exit 75) if a python job appears anyway. Lock test, 2026-12-01 15:24 (cookie, before it was returned to Derrick, with its lock `~/.dsh/tmp/pano-v2/gpu.lock`): while the gate ran, `fuser gpu.lock` showed the flock and its child; helvetica-aqua (now `aerobeat-theme-frutiger-aqua`, with `helvetica-aqua` as a symlink) passed at 9.94 ms.

### Calibrated GPUs and `frameMsQuest2`

Record a gate result in `theme.json` only when it was measured on a **calibrated** GPU: one whose factor was cross-checked against the reference GPU (the RTX 3080) on the same theme.

| GPU | Factor | Calibrated? |
|---|---|---|
| NVIDIA GeForce RTX 3080 | 24.83 (default) | The reference GPU. No longer available. |
| NVIDIA GB10 (DGX Spark) | **11.1**, pass `--gpu-factor 11.1` (the default 24.58 is wrong for it) | Yes, against the RTX 3080 on frutiger-aqua (see "Cross-check" below). Provisional until a real Quest 2 spot-check. |
| AMD Radeon 780M | 7.42 (default) | No: FP32 throughput only. |

**`frameMsQuest2` until then.** No pilot has a gate result from a calibrated GPU yet (the GB10 runs below used the default factor). So both pilots record `frameMsQuest2: 13.9` and their READMEs mark it **unmeasured**: a placeholder at the limit, because contract v1 requires a positive number of at most 13.9 and cannot mark a value as unmeasured. Replace it with the measured `frameMs` once the gate has run with `--gpu-factor 11.1` on a GB10, or on another calibrated GPU.

### GPU factor: per GPU, chosen from the renderer string

The factor is the measuring GPU's FP32 throughput divided by the Adreno 650's (Quest 2). The Adreno 650 is about 1.2 TFLOPS at 587 MHz. The table is `GPU_TFLOPS` in the script; an unknown GPU is refused unless you pass `--gpu-factor`.

| GPU | FP32 TFLOPS | Clock it assumes | Factor |
|---|---|---|---|
| NVIDIA GeForce RTX 3080 (cookie, returned to Derrick 2026-12-01) | 29.8 (8704 CUDA cores × 2 × 1.71 GHz) | 1710 MHz | **24.83** |
| NVIDIA GB10 (DGX Spark, e.g. spark-c; Blackwell, aarch64) | 29.5 (6144 CUDA cores × 2 × 2.4 GHz; NVIDIA's [GB10 whitepaper](https://www.nvidia.com/content/dam/en-zz/Solutions/dgx-spark/nvidia-gb10-superchip-whitepaper.pdf) gives 6144 cores and a 2.4 GHz boost, and NVIDIA quotes about 31 TFLOPS) | 2400 MHz | **24.58** |
| AMD Radeon 780M (pico, Ryzen Z1 Extreme) | 8.9 (RDNA 3 dual-issue; 4.15 single-issue) | 2700 MHz | 7.42 |

**Why the clock correction exists.** A desktop GPU drawing a light scene at 60 Hz drops to an idle power state: the RTX 3080 sat at P8, 210 MHz. That made frames look about 8× slower, and the first cookie runs reported 125–170 ms. Uncapping the frame rate keeps the GPU busy and boosted (1725–1905 MHz in the runs below). The measured time is then scaled to 1710 MHz, so a GPU that boosts higher is not credited for it.

**A new machine needs calibrating.** The gate refuses a GPU missing from `GPU_TFLOPS` unless you pass `--gpu-factor`, and an unknown CPU falls back to rate 2. When the Coordinator assigns a machine that is not in either table, run the CPU calibration below, look up the GPU's FP32 TFLOPS and rated boost clock, and add both rows (Bead `aerobeat-web-assembly-8eaz`).

### CPU throttle rate: per host CPU, from JetStream 2

`calibration/jetstream2.mjs` runs JetStream 2.0 in the same headless Chromium. No published Quest Browser JetStream 2 score exists, so the target is an estimate of **≈ 43**: the average Snapdragon 865 Chrome score (63.6, Notebookcheck) × Quest 2's single-core speed relative to a Snapdragon 865 phone (Geekbench 5, about 610 / 900 ≈ 0.68; Quest 2 clocks the same chip lower). The table is `CPU_RATE` in the script; `--cpu-rate` overrides it.

| Host | CPU | Unthrottled | Throttled | Rate used |
|---|---|---|---|---|
| cookie | Intel i7-12700KF | 398.6 | 54.9 at rate 8; **42.9 at rate 10** | **10** |
| pico | AMD Ryzen Z1 Extreme | 91.6 | **40.2 at rate 2** | **2** |
| spark-c (DGX Spark) | Arm Cortex-X925 + Cortex-A725 (Node reports `unknown`; the gate reads `lscpu`) | 314.6 | 61.8 at rate 7; **45.8 at rate 8** (rates 9–10 not measured: the window ran out) | **8** |

Rerun the calibration after a Chromium or machine change: `node calibration/jetstream2.mjs [--rate N]` (it needs internet).

### Results: real GPU (spark-c, NVIDIA GB10), 2026-12-02

Both runs: theme repos synced from pico at 07:15 (without `node_modules`, then `npm ci`) into `spark-c:~/theme-kit-pano/gate/`, served locally from `demo/`. Playwright 1.62.1 with its aarch64 Chrome Headless Shell 151. Renderer `ANGLE (NVIDIA, Vulkan 1.4.312 (NVIDIA NVIDIA GB10 (0x00002E12)), NVIDIA)`, not llvmpipe. Timer queries available. CPU rate 8, GPU factor 24.58, GPU clock 2398–2405 MHz (scale ≈ 1.00). `GPU_LOCK=~/theme-kit-pano/gpu.lock`, the lock every panorama job on spark-c took.

| Theme | cpuMs p95 | gpuMsScaled p95 | **frameMs** | Budget | Result |
|---|---|---|---|---|---|
| new-years (0.1.0, 56b37d7) | 3.1 | 24.78 | **24.78** | 13.9 | **FAIL (exit 1)** |
| winter-holidays | 3.1 | 23.71 | **23.71** | 13.9 | **FAIL (exit 1)** |

Per view (gpuMsScaled p95 / cpuMs p95 / draw calls):

| Theme | N (menu) | E | S | W |
|---|---|---|---|---|
| new-years | 25.43 / 3.2 / 66 | 22.61 / 3.0 / 20 | 22.40 / 2.9 / 20 | 22.57 / 3.8 / 18 |
| winter-holidays | 23.88 / 3.4 / 64 | 22.49 / 3.8 / 22 | 22.61 / 3.0 / 18 | 22.51 / 2.5 / 20 |

**Reading the results.** The raw GPU time is about 0.9 ms per stereo frame in every view, even E/S/W with 18–22 draw calls. That flat floor across views and themes suggests a fixed per-frame cost on this GPU (the IWER copy to the page canvas, or the unified-memory GB10 under ANGLE/Vulkan) rather than theme content. GB10 has about 273 GB/s of shared LPDDR5x, a tenth of an RTX 3080's bandwidth, so pure FLOPS scaling overstates the Quest 2 cost of this fill-bound work. Do not treat these two FAILs as theme verdicts until the same theme has been compared on GB10 and another calibrated GPU; frutiger-aqua (10.9 ms on cookie) is the obvious cross-check.

**Cross-check, 2026-12-02 10:19–11:02 (spark-c; note `.review/gate-gb10-xcheck.md`, Bead `aerobeat-web-assembly-4pgr`).**

- frutiger-aqua (`main` 39234ac) measured **24.79 and 24.49 ms** on GB10 (raw GPU p95 0.95–1.01 ms per view, draws 46–80). The same theme measured 10.90 and 11.07 ms on cookie's RTX 3080, so the TFLOPS factor is wrong for GB10.
- **It is not a fixed per-frame cost.** A bare PlayCanvas WebXR page with no draws (`.review/gate-floor/aerobeat-theme-empty`) measures **0.001 ms** raw GPU. One full-screen textured sphere measures **0.15 ms**. The ~0.9 ms "floor" above is the themes' own full-screen fill.
- GB10 is about 2.25× slower than the RTX 3080 on this fill-bound work (aqua raw 0.99 vs 0.44 ms) at equal FP32 TFLOPS. Its shared memory bandwidth is about 273 GB/s, against 760 GB/s on the 3080.

**Calibration rationale: factor 11.1 is provisional; real-headset verification is pending.** The optional floor subtraction below is a proposed follow-up, not an implemented gate feature:

1. On each machine, measure the empty page first and subtract its raw p95 before scaling: `(raw − floor) × factor`. On GB10 the floor is 0.001 ms, so this changes nothing there. It is only a guard for hosts that do have a fixed cost.
2. Calibrate the factor from a reference GPU on the same theme, not from TFLOPS. GB10: 24.83 × 0.443 / 0.99 ≈ **11.1**; pass it with `--gpu-factor 11.1`. With that factor, winter-holidays would score ≈ 10.7 ms and new-years ≈ 11.2 ms.
3. Long term, derive each factor from a fill-rate probe (the empty-sky page at the Quest 2 eye buffer) timed on a real Quest 2.

Until then, the two GB10 FAILs above are not theme verdicts.

### Results: real GPU (cookie, RTX 3080), 2026-12-01

These runs were made on cookie before Derrick took it back the same day. They stay as the reference results; new runs go on a GPU assigned by the Coordinator.

Both runs: theme repos served locally (`aerobeat-theme-*/demo`, synced from pico at 13:39). Renderer `ANGLE (NVIDIA, Vulkan 1.4.312 (NVIDIA GeForce RTX 3080))`, timer queries available, CPU rate 10, GPU factor 24.83, GPU free of the panorama job (`gpu-free-run.sh`). Each view had about 5,000–6,700 GPU-pass frames and 240 CPU-pass frames.

| Theme | Run | cpuMs p95 | gpuMsScaled p95 | **frameMs** | Budget | Result |
|---|---|---|---|---|---|---|
| frutiger-aero (V4 panorama, monorail, uncommitted working tree) | 1 | 6.1 | 15.11 | **15.11** | 13.9 | **FAIL (exit 1)** |
| frutiger-aero | 2 | 5.8 | 15.45 | **15.45** | 13.9 | **FAIL (exit 1)** |
| helvetica-aqua | 1 | 6.1 | 10.90 | **10.90** | 13.9 | PASS (exit 0) |
| helvetica-aqua | 2 | 7.0 | 11.07 | **11.07** | 13.9 | PASS (exit 0) |

Per view, run 2 (gpuMsScaled p95 / cpuMs p95 / draw calls):

| Theme | N (menu) | E | S | W |
|---|---|---|---|---|
| frutiger-aero | **16.11** / 6.2 / 84 | 11.63 / 5.5 / 24 | 11.27 / 5.4 / 16 | 13.29 / 5.6 / 40 |
| helvetica-aqua | 11.27 / 7.7 / 76 | 10.48 / 6.7 / 62 | 10.12 / 6.5 / 50 | 10.23 / 6.0 / 42 |

**Reading the results.**

- **Both themes are GPU-bound.** The CPU side has room: 6–7 ms p95 under the 10× throttle.
- **frutiger-aero is about 10% over budget.** Facing north (the menu over the frosted panels) is the worst view, and it is still 13.3 ms facing west, with no menu in view. Every pixel of its sky, ground and frosted panels runs a full-screen panorama shader, so the cost is per-pixel fill, not draw calls (16–84).
- **helvetica-aqua passes with about 3 ms to spare,** even with more draw calls.
- The FLOPS scaling is the strict end (see Limits). The frutiger result therefore says "reduce or cut" under the approved rule. That decision belongs to the menu themes Lead.

**Limits. Read these before trusting a number.**

- **Real GPU required.** On a software renderer (llvmpipe, SwiftShader) the gate prints `cannot-measure` and exits 3. This happens, for example, in a DSH sandbox without `/dev/dri` (pico sessions). `--allow-software` runs it anyway for harness testing; those numbers are never a result. On an NVIDIA machine (cookie was tested), `--use-angle=vulkan` gets the NVIDIA GPU; `--use-angle=gl` falls back to SwiftShader.
- **GPU scaling is linear in FLOPS.** Quest 2's tile-based Adreno handles overdraw, blending and memory bandwidth differently from a desktop GPU, so frosted panels and full-screen transparent layers may cost relatively more on the headset. Fixed foveated rendering and lens-distortion compositing are not modelled.
- **CPU throttling slows the page's main thread evenly.** It does not model the Quest browser's compositor, heat throttling over a long session, or memory bandwidth.
- **IWER adds a copy of each frame to the page canvas.** That copy is inside the measured GPU time, which makes the result stricter.
- **No gameplay is measured.** The menu scene stands in for it. The plan's 3 ms "theme update + render" line is a separate budget.

## Budget meter (`budget.mjs`)

```sh
flock ~/.dsh/projects/aerobeat/.browser.lock node design/theme-pipeline/budget.mjs <theme.json> <url | theme dir> --assets <theme dir> --map element=entity+entity [--frame quest2.json]
```

The limits come from `themeKitQuest2Budget` in the contract (`aerobeat-web-contracts` `src/theme-kit-contracts.js`), with the plan's numbers as a fallback.

- **Download.** Every manifest asset, sized from the file on disk when it is found (otherwise its declared size), summed by tier: core ≤ 8 MiB, total ≤ 25 MiB.
- **Triangles and draw calls: the whole visible scene, menu included.** The contract's 100k triangles and 80 draw calls cover everything visible at once, not only theme scenery (Coordinator ruling, 2026-12-01). Measured on the home screen at 1600×1000: every enabled mesh instance counts, one draw call per mesh instance. The meter samples for 8 s and keeps the busiest moment, because ambient things such as ripples and bubbles come and go.
- **Per-group breakdown.** `detail.groups` splits the gated totals into `scenery` (the theme), `menu` (the menu targets, `window.__menu.targets[].root`) and `other` (the VR exit button, the webcam wrist markers and the athlete rig), each with `triangles` and `drawCalls`. `detail.sceneryByEntity`, `menuByEntity` and `otherByEntity` list the entities in each group.
- **Texture memory ≤ 96 MiB.** Theme textures only: every texture a scenery mesh samples, plus textures bound as global shader uniforms (where themes put the panorama and its masks). The page total from PlayCanvas (`device._vram.tex`, which includes menu covers and text) is reported alongside.
- **Hero props.** For each manifest element that is not in the skybox, the meter finds the entities named by `--map` (default: an entity named like the element id) and checks ≤ 20k triangles and a largest texture ≤ 2048 px and ≤ 8 MiB. An element with no matching entity is listed under `heroesNotFound`.
- **The environment panorama is counted once, under theme textures, never against a hero prop.** Many materials sample it for reflection and refraction, so it belongs to the environment, not to the prop that happens to sample it. The hero texture check skips it and still checks every other texture on the prop. The meter finds it by the image URL matching a manifest `environment.panorama[].url`; when nothing matches (for example a panorama drawn from a canvas), it falls back to the texture bound as the sky's `uSky` (or the sky material's largest texture). `detail.environmentPanorama` names the texture and how it was found (`manifest url`, `sky texture` or `not found`), and each hero lists `panoramaSkipped` and its remaining `textures`. Self-test for the URL matching: `node design/theme-pipeline/budget.mjs --selftest`.
- **Folding in the frame gate.** `--frame quest2.json` adds the gate's `frameMs` as `frameMsQuest2`. Copy `measured` into the manifest's `budget.measured`.

Panorama rule, 2026-12-02 (real GPU on pico). frutiger-aqua `main` (39234ac) with `--map sea=near-water,ambient-bubbles=aqs-bubble,glass-shapes=aqs-glass+aqs-edges+aqs-refl+aqs-edges-refl,glass-disc-floor=aqf-disc+aqf-rim`: before, sea, ambient-bubbles, glass-shapes and glass-disc-floor each failed on the 4096×1024 sky photo (4096 px, 16–17 MiB). After, the photo is found by manifest URL, and those heroes' largest own texture is 512 px (0.25–0.58 MiB), all within limits. glass-shapes still fails on triangles (25,378 > 20k on `main`, before the budget cut). On the `budget-cut` branch (7ba3d1a) the same run was FAIL only on the four panorama texture pairs before, and is PASS after (exit 0: 72,152 triangles, 47 draws, glass-shapes 19,234 triangles). With the panorama URL removed from a copy of the manifest, the sky fallback finds the same texture. winter-holidays (`--map snow-ground=ground,snow-drawing=snow-draw,snowflake-ornaments=ornament+shard+pop-ring`) finds its 4096×2048 panorama by URL and passes before and after; none of its heroes samples the panorama directly.

Results with whole-scene counting, 2026-12-01 evening (real GPU on pico; triangle and draw counts do not depend on the GPU). frutiger-aero used the contract fixture `aerobeat-web-contracts/test/fixtures/theme-kit/frutiger-aero.json` and the `--map` below; helvetica-aqua used its repo's `theme.json`:

| Theme | Core | Total | Theme textures (page) | Visible triangles (scenery / menu / other) | Visible draws (scenery / menu / other) | Result |
|---|---|---|---|---|---|---|
| frutiger-aero | 3.28 MiB | 12.63 MiB | 40.14 MiB (116.79) | 15,484 (15,460 / 24 / 0) | 60 (48 / 12 / 0) | PASS (exit 0) |
| helvetica-aqua | 0.54 MiB | 0.54 MiB | 17.42 MiB (56.19) | **112,324** (81,128 / 31,192 / 4) | **104** (84 / 18 / 2) | **FAIL** (exit 1): over on triangles and draw calls |

helvetica-aqua's menu targets alone cost 31k triangles (three 4,800-triangle balls, two 4,800-triangle domes and a 7,168-triangle ring), which pushes it over the triangle limit; its scenery was already at or over 80 draws at peak. That is a finding for the menu themes Lead.

Earlier results, scenery only (before the whole-scene ruling), 2026-12-01 (llvmpipe), with the manifests `aerobeat-web-contracts-theme-kit/test/fixtures/theme-kit/*.json`:

| Theme | Core | Total | Theme textures (page) | Scenery triangles | Scenery draws | Result |
|---|---|---|---|---|---|---|
| frutiger-aero | 3.22 MiB | 12.57 MiB | 39.71 MiB (116.36) | 12,814 | 51 | PASS (exit 0) |
| helvetica-aqua | 0.37 MiB | 0.37 MiB | 17.42 MiB (56.19) | 75,368 | **82** | **FAIL** (exit 1): 82 > 80 draw calls at peak |

frutiger-aero used `--map waterfall=fall+mist,lagoon-and-pool=ground+ripple,ambient-bubbles=bubble+drop+pop-ring`. Each of those is far below the hero limits. `monorail-train` has no entity in the theme repo yet (the moving train is a v4 prototype). The frutiger sizes are partly the fixture's declared bytes, because its `-4k.webp`/`-8k.webp` files do not exist yet. helvetica-aqua's glass (34 draws, 23k triangles), its glass edges (25) and the panel reflections in the water (6) make up most of its count. With 3 ripples live, it reaches 82 draws, over the 80 limit. Its fixture's declared 28 draws is far below the measured figure. That is a real finding for the menu themes Lead: merge the glass meshes or raise the limit. The Quest 2 frame gate decides whether those draws actually cost too much.

## Checklist runner (`checklist.mjs`)

```sh
node design/theme-pipeline/checklist.mjs --theme <theme repo> --manifest <theme.json> [--pano F] [--url U] [--brief F] [--prompts a.json,b.txt] [--map …] [--skip crops,contrast,xr,budget,quest2,text] [--quest2-result F]
node design/theme-pipeline/checklist.mjs --scan --brief brief.md [--prompts a.json,b.txt]      # step 1, before theme.json exists
```

One row per plan section-4 line (25 lines), each with a status and evidence links:

- **Automatic:** 2 contrast (the theme's `tools/contrast.mjs`), 6 VR scale (the theme's `tools/xr.mjs`), 7 names (the contract blocklist plus "trademark", ™ and ® run over the manifest, brief and prompts; negated mentions such as "no trademarks, brands" are ignored), 8 seam and poles (`crops.py` numbers: seam step ≤ 1.1× inside detail, zenith row spread ≤ 4, nadir hidden by floor geometry), 10 budget, 12 moving skybox (manifest `elements`), 14 Quest 2 frame. From the contract's validator (`themeKitProblems`, problems about one manifest field): 17 HUD parts (`hud` styles every part in the contract's `themeKitHudParts`), 20 gameplay keys (`gameplay` sets only `noteColors` and `playfieldColor`), 21 floor (`floor` present, geometry, never rotates, track join at north; attach the floor-join VR shot) and 22 preview (`preview` present, within limits, listed as a core asset).
- **Automatic, then manual:** 15 humans or animals. It fails on a person or animal element kind, a living-thing word in the brief, prompts or manifest (negated mentions are ignored: a "no", "not", "without", "never", "avoid", "exclude" or "free of" up to 6 words before the word in the same clause, or opening a comma list that runs up to it, as in "no people, animals or birds"; "from a standing person's height" is a camera height, not a person), a scene entity named like one (from `budget.json`), or a prompt missing "no people" or "no animals". Otherwise the reviewer checks the crops and VR shots.
- **Manual,** with crop sheets attached for the reviewer: 1 blending regions, 3 painted movers, 4 smeared floors (floor sheet), 5 floating effects (crops plus VR shots), 9 unwanted people (it also counts prompts missing "no people"), 11 verbs vs targets (the E2E result), 13 viewpoint height (the recorded `viewpoint` plus VR shots), 16 wrap-seam smear and 18 duplicated/cloned objects or patch rectangles at the seam (`seamcheck.py` sheet, with the row bands where the joint step is over 2.5× its neighbours; a bad seam is fixed only by re-outpainting with the wrap-aware 360 LoRA), 19 cloud and sky type from horizon to zenith (`pano_sky.jpg`: N, E, S and W at +10° and +45°, then +60° and UP).
- **Automatic, from `textcheck.mjs`** (Derrick's standing rules, 2026-12-02; it runs the theme's `tools/states.mjs` in probe mode, under the browser lock, about 5 minutes):
  - **How text is recorded.** An init script wraps `CanvasRenderingContext2D` before the page runs. `fillText`/`strokeText` record the string, font, x/y, alignment, `maxWidth`, the measured width and glyph box (`measureText`), the transform and the canvas size, plus what lies under the box before the text is drawn. `fill`/`fillRect` mark the pixels they change as background fill; `drawImage` unmarks them (cover art is not a background). `measureText` records the strings the theme's fit and wrap helpers measure. The probe's `texts()` maps each string to the states it is on screen in.
  - **23 text on a background.** At least 98% of each text's box must be opaque background fill on its canvas before the text is drawn. For a `panel` theme (`worldUi.textBacking`), the panel is a shader behind a clear canvas, so each text box must instead lie inside its panel's outline on screen (probe `edges()`, 4 design px out) in every state. A panel theme with no `edges()` makes the line manual.
  - **24 overflow.** The same rules as the menu layouts mockup (`aerobeat-web-assembly` branch `menu-layouts`, `design/menu-layouts/src/kit.js` `T()`, whose E2E fails on `window.__mlOverflow`), so both tools agree on clipping: a label **cut** (ellipsised, or squeezed by `fillText` `maxWidth`), a label **spilling past its part** (the text's advance width from size × 0.8 above to size × 0.25 below the baseline must stay inside its canvas, 0.5 design px tolerance), or a label **out of a bubble's disc** (on a round canvas, every corner from size × 0.72 above to size × 0.2 below the baseline within half the width minus 3 px of the centre; a canvas is round when it is square with clear corners and a filled centre). Every state runs twice: with the demo content any cut fails, as in kit.js; with the long-content fixtures (very long playlist titles, owners and song names, set before `data.js` runs) a cut with an ellipsis is expected and listed, and a truncation that drops characters without an ellipsis fails (a drawn line that is a strict prefix of a measured string, with no word-wrap continuation). Each clipped string is listed with its state.
    - **Inner padding** (panel themes, added 2026-12-02): in every state and every content, each text box must lie inside its panel's outline drawn 8 design px *inside* the edge (`__themeProbe.edges([-8])`). This is a separate check; line 23's outline 4 px outside the edge is unchanged. A text whose panel gives no inner outline is a harness gap, reported as a problem, never a pass.
    - **Two rows and the art's own inset, the common case** (added 2026-12-02): `textcheck.mjs` runs the theme's padding helper, `<theme>/tools/padding.mjs`, in the demo page (same browser run and lock, `$PLAYWRIGHT`). Contract: it exports `TWO_ROW` (`[[name, draw, spec], …]`: common content that wraps onto exactly two rows, named `<panel kind>-…`) and `checkPadding()`, which runs in the page, draws every `TWO_ROW` case, all the real demo content and extremes on the real canvas, and throws on the first text or shape outside the theme's inset, any cut in common or demo copy, a `TWO_ROW` title not on exactly two rows, or overlapping text; it returns `{padding, cases, results}`. Line 24 fails when it throws or its inset is under 8 px, and lists the two-row coverage per panel kind. Without the helper, line 24 is manual ("not checked"), never pass. `--check-helper` checks the exports without a browser. Winter Holidays' helper uses a 32 design px inset and 12 two-row cases (`node tools/padding.mjs --source` checks its source invariants). The long-content ellipsis rules are unchanged.
  - **25 preview with no UI.** Captures the theme at the preview's size with the menu, then with `menu.setHidden(true)` (no targets, content, wrist markers or Exit VR). Where the two captures differ (the menu's area), the preview is compared with each. It fails when the preview is closer to the capture with the menu, passes when it matches the no-UI capture (mean difference ≤ 16 of 255 in the menu's area, ≤ 20 elsewhere), and is manual otherwise, with both images attached.
  - Run alone: `flock ~/.dsh/projects/aerobeat/.browser.lock node design/theme-pipeline/textcheck.mjs --theme $T --manifest $T/theme.json` writes `out/<id>/textcheck.json` and `out/<id>/text/`.
- **Exit code:** 0 when no line is fail, no-verdict or not-run; 1 otherwise; 2 when it cannot run (a missing or unreadable manifest, brief, prompt file or `--quest2-result`, invalid manifest JSON, or a crash). A crash never exits 0.
- **Step 1 scan:** `node design/theme-pipeline/checklist.mjs --scan --brief brief.md [--prompts a.json,b.txt]` needs no theme repo or manifest. It prints row 7 hits (blocked names), row 15 hits (living-thing words) and, with `--prompts`, each prompt missing "no people" or "no animals". Exit 0 clean, 1 hits, 2 bad input.
- **Self-test:** `node design/theme-pipeline/checklist.mjs --selftest` checks the negation rule on negated and real mentions ("no people, animals, birds" is clean; "a person walking", "a deer" and "Rudolph" are hits), and the text-check math: overflow by the kit.js rules (maxWidth squeeze, each part edge with its 0.5 px tolerance, alignment, transform, a bubble's disc), cut labels, truncation without an ellipsis versus word wrap, the background classification and the panel-outline test, the inner-padding outline (6 px from the edge passes line 23 and fails padding; 8.5 px passes), and two-row coverage per panel kind from the helper's case names (79 cases).

Result on frutiger-aero, 2026-12-01 (llvmpipe), first run with the 14 seed lines: 4 pass, 2 fail, 7 manual, 1 no-verdict.

- **Line 2 fail.** contrast.mjs found 5 of 88 text lines below the limit; the worst is "Silver Songs" at 3.61:1 in VR over the western cumulus. 4 of 24 panel edges fail, the worst 2.22:1.
- **Line 6 fail.** xr.mjs: "trigger held: rec-1 arms: arm 0.00".
- **Line 14 no-verdict.** There is no real GPU in this sandbox. Measured afterwards on cookie's real GPU, frutiger-aero fails (above).
- **Line 9 note.** None of the 5 klein-r7 prompts says "no people".

The validator reports the manifest as valid. Both failures come from the theme's own tools run against the current frutiger-aero working tree, which has uncommitted changes. They are for the menu themes Lead to confirm on the real GPU; this pipeline does not decide them.

Rerun on frutiger-aero with the 19 lines, 2026-12-01: V4 panorama (`assets/sky/frutiger-aero-360-V4.jpg`, the menu themes Lead's working tree), `--skip contrast,xr`.

| Line | Status | Detail |
|---|---|---|
| 15 | fail | A scene entity is named `fish` (the lagoon fish break the no-animals rule), and none of the 5 klein-r7 prompts says "no people" or "no animals". |
| 16 | manual | `seam_sheet.jpg` attached. Rows 0–768 (the sky) are flagged `CHECK`, with a joint step of 1.3–2.2 against 0.2–0.9 in the neighbouring columns. By eye, at pitch +15 a vertical band of smeared cloud runs through the centre of the tile. |
| 17 | pass | The fixture's `hud` styles all five parts. |
| 18 | manual | The sheet is attached for the reviewer. |
| 19 | manual | `pano_sky.jpg` is attached. By eye, the V4 sky is cirrus fanning in from the horizon over cumulus, with a fan at UP. That is exactly the fault line 19 describes, so the reviewer should flag it. |
| 8 | pass | Seam step 3.53 vs inside detail 4.81. |
| 10 | pass | 14,178 scenery triangles, 53 draws, 40.14 MiB of theme textures. The V4 train adds triangles. |
