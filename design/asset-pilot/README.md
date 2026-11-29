# Asset pilot: AI glass terrarium (concept → TRELLIS.2 → Blender → PlayCanvas)

**Verdict: the pipeline works end to end, but the result is not yet hero-quality Frutiger Aero.**
One asset went from a text prompt to a 48k-triangle, 3.9 MB GLB that loads cleanly in PlayCanvas 2.21.4. The
interior (moss, ferns, white ceramic ring, moss cushion) is recognisably the concept. It reads as a good
**mid-distance prop**. Up close it reads as a **3D scan, not a polished hero**. The moss surfaces are lumpy and
flat-lit; the fern fronds are coarse; the soil cup under the moss is a texture I painted on, not generated detail;
the base ring and cushion have speckle artefacts. The glass works only because it was replaced with a clean sphere and a hand-tuned material. TRELLIS.2 itself
turned the glass into an opaque dark ball (see "What failed").

Open `index.html` over HTTP (e.g. `python3 -m http.server` from `design/`, then `/asset-pilot/`).
`?glb=terrarium_raw.glb` shows the untouched TRELLIS output; `?angle=35` freezes the turntable.

## Results

| | Raw TRELLIS.2 GLB | Cleaned GLB |
|---|---|---|
| File | `terrarium_raw.glb` | `terrarium_clean.glb` |
| Triangles | 299,737 | **48,000** (44,032 interior + 3,968 glass sphere) |
| Size | 24.0 MB (two 2048² PNG textures) | **3.9 MB** (two 2048² JPEG + one 512² JPEG) |
| Units / axes | ±0.5 unit cube | metres, glTF Y-up, base on y=0, globe Ø 0.30 m, height 0.345 m |
| Materials | 1 PBR (base colour + metal/rough) | interior PBR, `SoilCup` (matte), `Glass` (blend, transmission+IOR extensions) |

Screenshots (PlayCanvas, Playwright + SwiftShader, 1600×1000):
`shot-playcanvas-clean-35.png`, `-160.png`, `-270.png`, and `shot-playcanvas-raw-35.png` for comparison.
Blender Cycles 5-view renders after every step are in `renders/` (`raw_*`, `step1_imported_*`, `step2_shell_removed_*`,
`step3_decimated_*`, `step4_final_*`, plus `raw_slice.png`, a cross-section that proves the raw mesh has an interior).

Concepts are in `concept/`: nine FLUX images (`contact_sheet.png`), the chosen `concept_B_s1.png`, and the
background-removed input TRELLIS actually saw (`concept_B_s1_bg_removed.png`). Prompts and seeds are in `prompts.json`.

## Pipeline as run

All heavy work ran on dgx-spark-b (aarch64, GB10 / sm_121, CUDA 13.0 driver 580) under `~/aerobeat-asset-pilot/`.
The scripts are copied in `pipeline/`.

1. **Concept**: FLUX.1-schnell, 4 steps, guidance 0, 1024², 3 prompts × 3 seeds (`gen_concept.py`).
   Picked B/seed 1: the clearest silhouette, a white ceramic ring (the most "Aero" detail) and the full object in frame.
2. **Image-to-3D**: TRELLIS.2-4B, `1024_cascade`, seed 42 (`run_trellis.py`), with BiRefNet background removal
   and DINOv3 ViT-L conditioning. Then the built-in `o_voxel.postprocess.to_glb` (remesh, 300k-face target, 2K texture bake).
3. **Cleanup**: Blender 4.0.2 headless (`cleanup.py`):
   join and apply transforms; drop islands < 6 faces; fit a sphere to the globe (convex hull, upper cap, iterated,
   residual 0.15 % of R); delete the generated shell; decimate to the budget; add a 64×32 UV sphere with a `Glass`
   material; scale to metres; export GLB with JPEG textures.
   The inner wall below the moss line is kept, flipped outward, and given a small procedural "layered substrate"
   texture (moss/soil/charcoal/pebbles), because TRELLIS baked it almost black.
4. **Viewer**: `index.html` builds a bright procedural sky (equirect → `EnvLighting` atlas plus a skybox), adds two
   soft "studio window" panels that paint long highlights on the glass, a white glossy plinth, a sun with soft
   shadows and a 12°/s turntable. It sets `window.__compReady` after 10 frames. `shoot.mjs` serves `design/`
   and captures the screenshots.

### Correction rounds (max 3 per step, all used in cleanup)
- Cleanup 1: shell removal by radius kept the interior, but a glossy black "bowl" remained (the inner wall of the generated globe).
- Cleanup 2: kept that wall as a soil cup with matte material. It was still near-black, because the baked texture really is dark.
- Cleanup 3: procedural substrate texture on the cup. Accepted.
- Viewer: the glass first rendered as a flat lavender disc. glTF transmission maps to PlayCanvas refraction,
  which needs a grab pass. Next it rendered as matte haze, because **the PlayCanvas glTF loader sets
  `glossInvert = true`**, so `gloss = 0.97` meant *rough*. Fix: `refraction = 0`, `glossInvert = false`,
  specular 0.6, opacity 0.10, back-face culling, and env panels for highlights.

## Timings (wall clock, 2026-11-29)

| Stage | Time | Notes |
|---|---|---|
| Downloads (models + images) | **~70 min** | The bottleneck: spark-b reaches the internet over WiFi at 5–14 MB/s total. ~31 GB of HF weights. The NGC PyTorch pull was abandoned. |
| TRELLIS.2 extension build | **3 min 50 s** | nvdiffrast 25 s, nvdiffrec 21 s, CuMesh 92 s, FlexGEMM 29 s, o-voxel 31 s, all clean first time once pip used the right env |
| FLUX concepts (9 images) | 2 min 50 s | 63 s load, then ~12–13 s per 1024² image |
| TRELLIS.2 load | 48 s | |
| TRELLIS.2 generate | **13 min 34 s** | sparse structure + shape 512 → 1024 (26 s/step × 12) + texture (13.8 s/step × 12). Produced 108 M faces / 35 M verts. |
| GPU simplify 108M → 16.7M | ~1 min 45 s | |
| `to_glb` (remesh, UV, bake) | 39 s | peak GPU memory 38.6 GB |
| Blender cleanup + 20 Cycles renders | 44 s per run | CPU Cycles, 64 spp, 640² |
| Debugging (dtype, DINOv3, BiRefNet path, glass shader) | ~45 min | |

Total elapsed time was about 2 h 35 min. Repeating it with weights cached and the image built is about **20 min per asset**:
3 min concept, 15 min TRELLIS, 1 min cleanup, plus a human pick.

## What failed and why

- **Glass is beyond image-to-3D (expected, confirmed).** BiRefNet segmented the globe as an opaque white blob,
  with a black hole where background showed through. TRELLIS.2 then built a thick, glossy, *dark* sphere around the
  plants, texturing the outer surface as dark glass and the inner surface as soil. The interior survived inside it (see
  `renders/raw_slice.png`), so shell removal works. The generated glass is unusable and was replaced.
- **TRELLIS fine detail.** Fern fronds come out as thick, low-frequency leaves. Moss becomes smooth blobs with
  painted texture. The 2K bake spread over the whole object leaves the moss soft. Decimation to 44k triangles is not
  the limiting factor: the raw renders look the same.
- **The base ring and moss cushion** have black speckles, from dark texels that bled at UV seams, and a ragged, noisy outer edge of
  moss "hair" fragments.
- **NGC PyTorch container**: abandoned. `nvcr.io/nvidia/pytorch:26.01-py3` (arm64) is 9.6 GB compressed in 82 layers.
  After 70 min only 16 layers had landed, with retries, because the WiFi link was shared with the HF downloads.
- **Official Blender ARM64 tarball does not exist.** Blender only ships Linux x64. The Ubuntu 24.04 arm64 package
  (Blender 4.0.2) in a small container worked headless; Cycles CPU works, OIDN denoise is not compiled in.
- **Gated weights.** `black-forest-labs/FLUX.1-schnell` and `facebook/dinov3-vitl16-pretrain-lvd1689m` are gated and
  there was no HF token. I used ungated mirrors: `unsloth/FLUX.1-schnell` (diffusers parts), `city96/FLUX.1-schnell-gguf`
  (transformer), `camenduru/dinov3-vitl16-pretrain-lvd1689m`. `briaai/RMBG-2.0` (TRELLIS default) is **non-commercial**,
  so it was swapped for `ZhengPeng7/BiRefNet` (MIT), which uses the same class in TRELLIS.

## Working recipe for TRELLIS.2 on GB10 / sm_121 (aarch64)

- **Container:** `lmsysorg/sglang:nightly-dev-cu13-20260918-20518d85`, which was already on spark-b. It is public and has
  torch **2.13.0+cu130**, which sees capability (12, 1) natively, plus Python 3.12, transformers 5.12.1, diffusers 0.37,
  triton 3.7.1, and flash-attn-4 (FA4 only). The image has **no nvcc**: mount the host toolkit
  `-v /usr/local/cuda-13.0:/usr/local/cuda:ro` and set `CUDA_HOME=/usr/local/cuda`.
- **Build:** `TORCH_CUDA_ARCH_LIST="12.1"`, then `pip install --no-build-isolation --no-deps .` for nvdiffrast v0.4.0,
  nvdiffrec (renderutils branch), CuMesh, FlexGEMM, `TRELLIS.2/o-voxel`, and utils3d @9a4eb15. All compiled for
  sm_121 with no source changes. The resulting image was committed as `aerobeat-pilot-trellis:local` (`build_in_container.sh`).
- **Run flags:** `--gpus all --ipc=host`, `PYTHONPATH=<shim>`, `ATTN_BACKEND=flash_attn`, `SPARSE_CONV_BACKEND=flex_gemm`, `HF_HUB_OFFLINE=1`.

**sm_121 / environment pitfalls hit:**
1. The image is a **venv**: `pip install --user` fails ("User site-packages are not visible"). Install into the env.
2. **No FlashAttention-2 API.** `import flash_attn` succeeds (FA4 namespace) but has no `flash_attn_varlen_*`.
   I didn't try building FA2 for sm_121. `pipeline/flash_attn_sdpa_shim.py` implements the six FA2 functions TRELLIS
   calls on torch SDPA (pad and mask for varlen); it matches reference SDPA exactly. It is correct but probably
   accounts for the slow 26 s/step at 1024. A native FA2/xformers build for sm_121 is the obvious speed-up.
3. **transformers 5.x**: `DINOv3ViTModel.layer` moved to `.model.layer`. TRELLIS raises AttributeError. One-line
   patch in `pipeline/trellis2-transformers5.patch`.
4. **BiRefNet dtype**: it loads half-precision weights while TRELLIS feeds float32. The error is "Input type (float) and bias
   type (c10::Half) should be the same" in conv2d. Fix: `pipe.rembg_model.model.float()` after load.
5. **HF remote code + cache symlinks**: transformers resolves BiRefNet's `trust_remote_code` files via the `blobs/`
   symlink target and fails to find `BiRefNet_config.py`. Fix: copy the snapshot to a plain directory (`cp -rL`).
6. Files written by containers are root-owned. Chown at the end, or run with `--user`.

## Licences

| Component | Licence | Notes |
|---|---|---|
| FLUX.1-schnell (weights; city96 GGUF, unsloth mirror) | Apache-2.0 | Images are free to use commercially |
| TRELLIS.2 code + TRELLIS.2-4B weights; TRELLIS-image-large ss decoder | MIT | |
| DINOv3 ViT-L/16 (camenduru mirror of facebook weights) | **DINOv3 License** (Meta, custom, royalty-free grant with redistribution, attribution and trade-control terms) | Not OSI. Used only as the image encoder at generation time; it does not ship in the asset. Read it before production use. The official repo is gated, and the mirror carries the same licence file |
| BiRefNet (ZhengPeng7) | MIT | Replaces RMBG-2.0 (CC BY-NC) |
| CuMesh, FlexGEMM, o-voxel, utils3d | MIT | |
| nvdiffrast / nvdiffrec | NVIDIA Source Code License: **research/evaluation use only** (§3.3) | **Commercial blocker to resolve.** TRELLIS.2's texture bake (`o_voxel.postprocess.to_glb`) rasterises with nvdiffrast. Nothing from them ships in the GLB, but making production assets is arguably "use". This pilot is evaluation. Before production, get legal sign-off or swap the bake for a permissively licensed rasteriser (e.g. Blender bake) |
| Blender | GPL-3 | Output is not covered |
| PlayCanvas | MIT | |

## What would get this to a real Frutiger Aero hero

1. **Model the glass and base by hand. Generate only what AI is good at.** The ring and cushion are simple
   lathe shapes that would take minutes in Blender. Use AI only for the "living" interior.
2. **Generate the interior on its own.** Prompt for "moss and ferns mound, no glass, no container" so BiRefNet and
   TRELLIS never see glass. Then drop the result into a hand-made globe and cup. That avoids the shell surgery and
   the black-soil problem completely.
3. **Higher texture density on the plants**: bake at 4K and downsample, or split plants and moss onto their own
   texture sets. Use alpha-card fern fronds (a real-time game technique) instead of meshed fronds; they will
   always beat image-to-3D on thin leaves.
4. **Real glass in PlayCanvas**: dynamic refraction (`useDynamicRefraction` plus a grab pass), a fresnel rim, and a
   real HDR sky. The glass would then bend the interior the way the concept image does. That is the single biggest
   step towards "realistic".
5. **Speed**: build FA2 or xformers for sm_121 to drop the SDPA shim; that should cut TRELLIS from about 14 min to a few minutes.
