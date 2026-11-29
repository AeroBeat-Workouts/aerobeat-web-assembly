# Splat pilot: terrarium contents as a Gaussian splat (concept → video orbit → COLMAP → gsplat → PlayCanvas)

**Verdict: yes. A Gaussian splat made from AI-generated views reproduces the concept far better than the TRELLIS.2 mesh.
It is still not hero-quality up close.**

- **Better than the mesh.** At menu distance the splat reads like the concept photo. Ferns look like ferns: many
  fine fronds, light-green tips, darker centre. The moss looks like moss: a fuzzy, varied surface, not smooth blobs.
  The ceramic ring is clean, glossy white. There are no black speckles, no dark "soil" band, and no torn
  edges. The pilot-1 mesh next to it looks like a low-poly papercraft (`shots/side-35.jpg`).
- **Not hero-quality up close.** At about 25 cm the fronds turn into brush-stroke streaks and the moss into soft
  noise (`shots/splat-close-35.jpg`). It looks like a painting of the concept, not a macro photo. It is still
  better than the mesh at the same distance (`shots/mesh-close-35.jpg`), which shows flat, angular facets.
- **The top is guessed.** Every generated video was shot from about 10–15° above the horizon. From high angles
  (>45°) the fern crown is a blurry green mass (`shots/splat-high-60.jpg`, `renders/gsplat_novel_views_*.jpg`).
  Adding a second "crane-up" video helped a little at the top but cost sharpness elsewhere (details below).
- **Close views are not fully faithful.** The splat matches the concept's *style* closely but not frond for frond.
  The video model redraws the plant slightly as it rotates, so the reconstruction averages those versions. Held-out
  video frames reconstruct at 24.3 dB PSNR (PSNR measures pixel accuracy against the real frame).

**Recommendation.** Use generated splats for "living" fill (plants, moss, organic clutter) seen at menu distance
or from a mostly fixed elevation. Keep glass, water and hard shapes (the ring, plinths) as shaders and meshes.
To reach hero quality, generate views at more elevations and higher resolution (see "Next steps").

Open `index.html` over HTTP (e.g. `python3 -m http.server` from `design/`, then `/splat-pilot/`).

| URL parameter | Effect |
|---|---|
| `?mode=splat\|mesh\|side` | Show the splat (pilot 2), the mesh (pilot 1), or both side by side (default) |
| `?splat=<file>` | Splat file to load. Default `terrarium.compressed.ply`; also `terrarium_125k…`, `terrarium_sh0…`, `terrarium_orbit_crane…`. The 62 MB raw `.ply` was not copied into the repo; `.sog` is covered under "What failed" |
| `?angle=<deg>` | Freeze the turntable at this angle |
| `?dist=<x>` | Multiply the camera distance (`0.45` is a close-up) |
| `?elev=<deg>` | Camera elevation |
| `?glass=0` | Hide the globe |
| `?ped=0` | Hide the plinth |

Buttons in the top-right corner switch modes live. The page sets `window.__compReady` after 30 frames and
`window.__info` with the splat and triangle counts. `node shoot.mjs out.png "<query>" [w h]` serves `design/` and takes a screenshot.

## Results

| | Pilot 2 splat (default) | Pilot 1 TRELLIS.2 mesh |
|---|---|---|
| File | `terrarium.compressed.ply` | `../asset-pilot/terrarium_clean.glb` |
| Primitive count | **250,000 splats** (SH degree 3) | 48,000 triangles |
| Size | **15.3 MB** compressed PLY (raw PLY 62 MB; SOG 5.8 MB) | 3.9 MB |
| Glass | Separate shader globe (not part of the asset) | Separate sphere in the GLB |
| Looks like the concept? | Yes from the side; soft up close; muddy from above | No; recognisable layout, wrong materials and detail |

Variants in the folder:

| File | Splats | Size | Notes |
|---|---|---|---|
| `terrarium_125k.compressed.ply` | 125,000 | 7.7 MB | `splat-transform -d 50%`. At menu distance it looks almost the same (`shots/side-125k-35.jpg`) |
| `terrarium_sh0.compressed.ply` | 250,000 | 4.1 MB | Spherical-harmonic colour dropped (`-H 0`). View-dependent shading is lost, but this is mostly diffuse content |
| `terrarium_orbit_crane.compressed.ply` | 250,000 | 15.3 MB | Trained on the orbit plus the crane-up video. Slightly better top, softer sides (see below) |

### Screenshots

All are in `shots/`, rendered by PlayCanvas 2.21.4 at 1600×1000 in headless Chromium. They used the **real AMD
Radeon 780M iGPU** through ANGLE/Vulkan; SwiftShader timed out on 250k splats.

- `side-35.jpg`, `side-160.jpg`, `side-270.jpg`: splat (left) and mesh (right) at three turntable angles.
- `splat-close-35.jpg`, `splat-close-200.jpg`, `mesh-close-35.jpg`: close-ups at about 0.45× distance.
- `splat-noglass-35.jpg`: the splat with no globe.
- `splat-high-60.jpg`: a 55° elevation, showing the weak top.
- `side-orbitcrane-high.jpg`: the orbit-plus-crane splat at 50° elevation.
- `side-125k-35.jpg`: the 125k version.

Renders straight from gsplat, with no PlayCanvas involved, are in `renders/`:

- `gsplat_heldout_gt_vs_render.jpg`: held-out video frame (left) vs splat render (right).
- `gsplat_novel_views_orbit_only.jpg` and `gsplat_novel_views_orbit_plus_crane.jpg`: rows at 0°, 25°, 50° and
  80° elevation, columns 90° apart in azimuth.

## Pipeline as run

All GPU work ran on **dgx-spark-c** (aarch64, GB10 sm_121) under `~/aerobeat-splat-pilot/`. It used a plain venv
with torch 2.13.0+cu130 (`venv/`; no Docker containers were needed). The scripts are copied to `pipeline/`.

1. **Concept.** FLUX.1-schnell, Q5_K_S GGUF transformer, 4 steps, 1024², ~12 s/image (`gen_concept.py`, `gen_concept2.py`;
   prompts and seeds are in `concept/prompts_round*.json`). Round 1 (prompts D/E/F × 3 seeds) followed the brief closely:
   "a mound of lush moss … white ceramic ring … moss cushion, no glass". It gave moss-dominated, top-down shots with
   few ferns. Round 2 (G/H × 4 seeds) asked for a "lush bushy cluster of fern fronds" and an "eye-level / slightly from
   above" view. **Pick: `G` seed 1** (`concept/concept_pick.png`): a full fern crown, a white ring and a moss
   cushion, the closest match to pilot 1's look. All 17 are in `concept/contact_sheet.png`.
   BiRefNet cut it out and re-centred it on white (`concept/concept_pick_cutout.png`).
2. **Multi-view.** Two routes, both run on GB10:
   - **Wan2.1-I2V-14B-480P with the Remade-AI "Rotate" LoRA** (a 360° turntable effect) and the lightx2v 4-step
     distillation LoRA, run through ComfyUI (`run_wan.py`). It produced 81 frames at 720×720 in **165 s** (alone on
     the GPU; 285 s when sharing it with training). See `multiview/wan_orbit_seed1_every3rd.jpg`.
     **Consistency is good but not perfect.** The ring and cushion stay rigid. The fern crown keeps its overall shape
     and silhouette, but individual fronds shift a little from frame to frame (`multiview/wan_seed1_frames_0_10_20_30_40_60.jpg`).
     The video turns about 320° over frames 0–68. Over frames 69–80 it snaps back towards the start, so frames
     69–80 were dropped.
     Seed 7 (`multiview/wan_orbit_seed7_every6th.jpg`) behaves the same way. A second, prompt-only video ("the camera
     cranes up and arcs over the object", Rotate LoRA off) rose from about 10° to 60° elevation
     (`multiview/wan_crane_every8th.jpg`).
   - **MV-Adapter i2mv-SDXL** (`run_mvadapter.py`; 6 views at known orthographic poses, 50 steps, 101 s). It ran fine,
     once two `nvdiffrast` imports were stubbed (they are only needed for texturing). Its views are less faithful
     (`multiview/mvadapter_6views.jpg`). The ferns are similar but thinner. **The side and back views (90°, 180°, 270°) show the
     white ring as a hollow tube with a black interior**, and 0° elevation only. Six views are too few for a
     clean splat, so this route was not trained.
3. **Cameras.** The Wan video has no known poses, so **COLMAP 4.2.1** (CPU build from conda-forge via micromamba) ran
   on BiRefNet-masked frames: SIFT, sequential matcher, mapper (`colmap_run.sh`).
   - **Orbit: 81/81 frames registered**, 0.79 px reprojection error, 6.1k points, **37 s** in total.
   - **Orbit plus crane, 109 frames** (exhaustive matching): **all registered in one model**, 0.97 px. So two separately
     generated videos agree on one 3D object.
   - `colmap2tf.py` converts the result to a nerfstudio-style `transforms.json`. The centre is the point closest to all
     optical axes; "up" is the normal of the orbit plane; the scale puts the cameras at radius 2.
   - **Lesson:** fitting the plane to *all* cameras (including the crane) tilted "up"; fit it to the orbit frames only.
   - The recovered orbit is honest: elevation 9–15°, radius varying ±1.3%, field of view ~12° (a long-lens look).
4. **Splat.** gsplat 1.5.3 was built from source for sm_121 in 45 s (`build_gsplat.sh`). It needed Python headers,
   unpacked locally from the Ubuntu `.deb` files because there was no sudo apt.
   `train_splat.py` is a minimal trainer:
   - MCMC strategy, capped at 250k splats; random initial points in a sphere; SH degree 3; antialiased rasteriser.
   - Loss: L1 + SSIM on the frames composited over white, an L1 loss on the BiRefNet alpha so the background stays
     empty, and small opacity and scale regularisers.
   - Every 8th frame held out for testing.
   - Exports an INRIA-layout `splat.ply` (the standard layout splat tools read).

   | Run | Frames | Iterations | Time | PSNR train / held-out |
   |---|---|---|---|---|
   | v1 orbit | 69 | 15k | 530 s | 26.1 / 24.1 dB |
   | v2 orbit + learned pose correction | 69 | 20k | 574 s | 22.4 / 20.3 dB (**worse**: my simple per-frame SE(3) correction drifted; not pursued) |
   | **v3 orbit, re-centred (shipped)** | 69 | 20k | 724 s* | **26.6 / 24.3 dB** |
   | orbit + crane | 109 | 25k | 605 s | 22.6 / 21.5 dB (crane frames 20.7) |

   *The time includes GPU sharing with a Wan generation.

   Adding the crane video made the top a bit more legible but the whole model softer. The two videos disagree on
   fine detail, so the fit averages them (compare the two `renders/gsplat_novel_views_*` files).
5. **Export.** `@playcanvas/splat-transform` 3.12.0 (MIT), run on pico:
   - `-N` drops NaN splats.
   - `.compressed.ply` takes ~1 s and gives 15.3 MB.
   - `.sog` takes 2 m 40 s (k-means on the SH palette) and gives 5.8 MB.
   - `-d 50%` gives the 125k decimation; `-H 0` strips the SH colour.
6. **Viewer** (`index.html`):
   - Bright procedural sky and plinth, the same as pilot 1; 12°/s turntable.
   - `gsplat` component loaded with `app.assets` (type `gsplat`); PlayCanvas 2.21.4 accepts `.ply`, compressed
     `.ply`, `.sog` and SOGS `meta.json`.
   - Both assets are normalised to a 0.30 m footprint with the base at y=0.

### Glass around a splat: what works

- PlayCanvas 2.21's unified gsplat renderer draws all splats of a layer as **one** premultiplied-alpha mesh
  instance with **depth write off**. A transparent globe in the same layer has no reliable order relative to it.
- What works: split the globe into its **back faces on a `GlassBack` layer drawn before World**, and its **front
  faces on a `GlassFront` layer drawn after World**. The splat sits between them.
- The result in the screenshots is correct: fronds are visible through the front glass; the back wall's tint sits
  behind the plants; highlights sit on top.
- The glass is the pilot-1 thin-glass material: fresnel, gloss 0.97, opacity 0.10 front / 0.05 back, no refraction.
  So there is no grab pass, which would also not include splats correctly.
- Limits:
  - Splats do not write depth, so nothing can depth-test against them. A mesh placed *inside* the globe in front of
    the splat would still sort per object, not per pixel.
  - Refraction or distortion of the splat through the glass would need the splat rendered to a texture first.
- In the shots the globe hugs the fern crown closely; that is a sizing choice, adjustable in `index.html`.

## Timings (wall clock, 2026-11-29)

| Stage | Time | Notes |
|---|---|---|
| Setup: copy torch venv and FLUX weights from spark-b | ~2 min | Over the 10.77.x direct cable via spark-a (`ssh -J`) at **~330 MB/s**. Spark-b's WiFi gave 3 MB/s and pico→spark over tailscale 4 MB/s |
| Downloads on spark-c (Wan fp8 16.4 GB, umt5 6.7 GB, CLIP-H, VAE, 2 LoRAs; SDXL + MV-Adapter 10 GB) | ~75 min, in the background | Parallel ranged curl (`dl.sh`), ~5–7 MB/s in total |
| gsplat build / COLMAP install | 45 s / 28 min | micromamba linking ffmpeg/qt/openvino for COLMAP was the slow part |
| FLUX concepts | 3 min per round (load 66–76 s + ~12 s per image) | 17 images in total |
| Wan turntable (81 frames, 720², 4 steps) | **165 s** | First model load included; 285 s when sharing the GPU |
| MV-Adapter (6 views, 50 steps) | 121 s | Includes an 18.8 s load |
| BiRefNet masks (81 frames) + COLMAP | ~1 min + 37 s | 109 frames exhaustive: 141 s |
| gsplat training (250k, 20k iterations) | 9–12 min | ~25 ms/iteration alone on the GB10 |
| splat-transform | 1 s (compressed PLY), 2.7 min (SOG) | On pico's CPU/iGPU |
| Debugging (SOG context loss, scene centring, ComfyUI wiring) | ~45 min | |

Total elapsed was about 3 h. With weights cached, repeating it is about **15 minutes per asset**: 3 min concept,
3 min video, 2 min masks and COLMAP, 10 min training, 1 min export, plus a human pick.

## What failed, and why

- **`.sog` in the browser.**
  - The file loads: the asset reports 250k splats and a correct bounding box.
  - But rendering it on pico's AMD 780M (ANGLE/Vulkan) **lost the WebGL context** on the first frame after the
    `gsplat` component was added. The compressed PLY of the same splat renders fine on the same GPU and page, so
    this is the SOG GPU-decode path on this driver.
  - Loading the SOG with `decompress: true` threw inside the engine (`Cannot read properties of undefined
    (reading '0')` in `GSplatSogData.decompress`). Stripping SH (`-H 0`) did not fix the context loss.
  - SwiftShader was too slow to tell. Not root-caused; time-boxed.
  - **Shipped `.compressed.ply` instead.** Before production, retest SOG on a discrete GPU, Quest and Chrome-on-Mac. It is 2.6× smaller.
- **The Rotate LoRA does not stop at 360°.** It over-rotated and snapped back in the last 12 frames (COLMAP
  showed a 35° jump). Fix: drop those frames, or generate a longer video and trim at 360°.
- **No elevation variety from one video.** Both turntable seeds stayed at 10–15°. The separate crane prompt worked,
  but its frames disagree slightly with the orbit (21.5 dB vs 24.3 dB held-out).
- **Learned pose correction made things worse** (v2). For these synthetic videos, COLMAP poses plus axis
  re-centring were better than learning per-frame offsets.
- **MV-Adapter back views.** It invented a hollow, black-lined ring at 90°, 180° and 270°. It gives only 6 views at
  0° elevation, so it was not used for training. (SV3D / Zero123++ were not tried: their licences are below, and
  their native resolution is lower.)
- **Process hygiene.** A `pgrep -f` wait loop matched its own command line and waited forever; it was killed.
  An `ssh … pkill -f <pattern>` also killed the SSH session itself. Pick PIDs explicitly.

## Licences

| Component | Licence | Notes |
|---|---|---|
| FLUX.1-schnell (city96 GGUF, unsloth mirror) | Apache-2.0 | Same as pilot 1 |
| Wan2.1-I2V-14B-480P (Comfy-Org fp8 repack), umt5-xxl, CLIP-H, Wan VAE | Apache-2.0 | Wan's model card claims no rights over generated content |
| Remade-AI/Rotate LoRA | Apache-2.0 | |
| lightx2v I2V step/CFG distill LoRA (Kijai repack) | Apache-2.0 (upstream lightx2v repo) | Kijai's repo has no licence tag; the upstream does |
| ComfyUI | GPL-3.0 | A tool only; its outputs are not covered |
| MV-Adapter code + weights | Apache-2.0 | `nvdiffrast` (non-commercial) was **not** installed; its imports were stubbed |
| SDXL base 1.0 | CreativeML Open RAIL++-M | Use-based restrictions; outputs are allowed. Only used by MV-Adapter, which did not ship |
| sdxl-vae-fp16-fix | MIT | |
| BiRefNet | MIT | |
| COLMAP 4.2.1 (conda-forge `cpu_lgpl` build) | BSD-3-Clause (+LGPL dependencies) | |
| gsplat 1.5.3 | Apache-2.0 | **Not** the INRIA 3DGS rasteriser (non-commercial); none of it was used |
| @playcanvas/splat-transform, PlayCanvas engine | MIT | |
| *Not used:* SV3D | Stability AI Community Licence | Free under $1M revenue, then enterprise licence; requires "Powered by Stability AI" |
| *Not used:* Zero123++ v1.2 weights | CC-BY-NC-4.0 | Non-commercial |

The whole shipped chain (FLUX → Wan + LoRAs → BiRefNet → COLMAP → gsplat → splat-transform → PlayCanvas) is under
permissive or tool-only licences. Pilot 1's nvdiffrast blocker does not apply here.

## VR and performance

- **Frame time.** On pico's Radeon 780M iGPU at 1600×1000, every mode measured ~15–16 ms/frame (capped by vsync):
  splat, splat + glass, 125k, mesh, and side by side. The 250k splat is not the bottleneck on a laptop iGPU.
  This was not measured on Quest.
- **Sorting.** WebGL sorts splats on the CPU in a worker; WebGPU sorts on the GPU (`GSPLAT_RENDERER_AUTO`).
  - For WebXR, a stereo pair is two sort viewpoints, close together.
  - PlayCanvas exposes `scene.gsplat.splatBudget` and LOD settings for capping splats globally.
  - For Quest, start at the 125k file (7.7 MB) or lower, and budget ~300–500k splats for the whole scene.
- **Close-up and VR.** A headset puts the eye 20–40 cm from a menu prop, so the soft "painterly" close-up is
  what players will see. Fixes:
  - Train on higher-resolution views; Wan 720p is the ceiling here, so upscale or regenerate keyframes at 1024+.
  - Keep the prop at arm's length or behind glass, which hides softness well (compare `splat-close-35.jpg` to `splat-noglass-35.jpg`).
- **No relighting.** The splat's lighting is baked from the generated video: soft studio light from the front-left.
  It will not respond to the scene's sun or shadows, and it casts no shadow (the plinth under the splat has no
  contact shadow; the mesh casts one). A blob shadow decal is the cheap fix.
- **Download size.** 15 MB (compressed PLY) or 6 MB (SOG, once it works) per prop is fine for one hero. For a
  menu full of props, use SOG or the 125k/SH0 variants (4–8 MB).

## Next steps (if pursued)

1. **More elevations from video.** Generate 3 turntables at about 0°, 30° and 60°, keyframing each from the
   concept with an elevated camera (e.g. FLUX Kontext / image edit to "same object seen from above"). Or use a
   camera-controlled video model. Then register all of them together; COLMAP has already shown it can register
   separate generated videos together.
2. **Sharper fine detail.** Train at 1024+ (upscale the video frames, or use Wan2.2 / 720p), and use 400–600k
   splats before decimating with `--decimate-adaptive`.
3. **SOG** on other GPUs (see above). If it is a PlayCanvas bug, report it upstream (regenerate the SOG with `splat-transform -N <ply> out.sog`).
4. **Shadows.** Add a blob shadow under splat props, or a proxy mesh that casts shadow only.

## Files

- `index.html`, `shoot.mjs`: viewer and screenshot tool.
- `terrarium*.compressed.ply`: splats.
- `concept/`: picked concept, cutout, contact sheet and prompts.
- `multiview/`: Wan orbit, crane and MV-Adapter contact sheets.
- `renders/`: gsplat-only renders.
- `shots/`: PlayCanvas screenshots.
- `pipeline/`: all scripts (`gen_concept*.py`, `run_wan.py`, `run_mvadapter.py`, `rembg.py`, `prep_views.py`,
  `colmap_run.sh`, `colmap2tf.py`, `train_splat.py`, `render_novel.py`, `build_gsplat.sh`, `install_colmap.sh`, `dl*.sh`)
  and `pipeline/results/` (training eval JSON, COLMAP log, MV-Adapter camera metadata).
