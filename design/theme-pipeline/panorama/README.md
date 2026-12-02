# Panorama scripts (pipeline steps 2–5)

These are the canonical copies of the scripts that made the Winter Holidays and New Year's panoramas. The step-by-step use is in `../GUIDE.md`, steps 2–5; this file is the field reference.

| Script | Step | Needs | What it does |
|---|---|---|---|
| `klein360.py` | 2, 3 | GPU env, `MODELS` | Paints the reference views, projects them onto a green equirect canvas, then outpaints the whole sphere with the 360 LoRA, once per seed. Also repaints green boxes on an existing panorama (`canvas_file`). |
| `seamredo.py` | 4 | `gen`: GPU env, `MODELS` (and `OFFLOAD=1` on a 10 GB GPU); `prep`, `merge`: small env | Re-outpaints the wrap seam with the 360 LoRA (latent inpainting). |
| `zoomgrid.py` | 5 | small env | Zoomed crop with a 1° bearing/elevation grid: `zoomgrid.py pano.png out.jpg b0 b1 e0 e1 [zoom]`. |
| `rollto.py` | 5 | small env | Lossless roll so a bearing sits due north: `rollto.py in.png <bearing> out.png`. Prints where the old image edge (the generator's joint) went. |
| `bearing.py` | 5 | small env | Winter Holidays only: finds the lit tree (the tallest warm-gold blob) and rolls it north. Use `zoomgrid.py` + `rollto.py` for other subjects. |
| `upscale.py` | 5 | small env | 2048×1024 → 4096×2048, Lanczos with circular wrap so the seam stays continuous: `upscale.py in.png out.png [out.jpg]`. |
| `pano-encode.py` | 5 | small env, `cwebp`/`dwebp` | Lossless master → shipped lossy WebP q90 without opening a step at the wrap joint: `pano-encode.py master.png out.webp [cwebp]`. |
| `localstep.py` | 4, 5 | small env | The joint's colour step against the 128 column steps beside it, per row band: `localstep.py pano.png [joint_x]`. |
| `lights.py` | 5 | small env | Bearings and elevations of warm light blobs near the horizon, plus gridded sector sheets: `lights.py pano.png prefix [centre:halfwidth …]`. |
| `example-round.json` | 2, 3 | | The Winter Holidays round that was shipped (`winter-r4`). Copy it for round 1. |
| `example-seam-jobs.json` | 4 | | One latent-inpainting seam job. |

"Small env" is `numpy` + `opencv-python-headless` (`GUIDE.md` step 0). "GPU env" adds torch and diffusers (`GUIDE.md`, steps 2–5).

## Models

Every GPU script reads the model folder from the `MODELS` environment variable and stops if it is not set:

```
$MODELS/klein-base-4b/      black-forest-labs/FLUX.2-klein-base-4B (Hugging Face snapshot, ~23 GB)
$MODELS/klein-360-lora/     nomadoor/flux-2-klein-4B-360-erp-outpaint-lora (~45 MB; file flux-2-klein-4B-360-erp-outpaint-lora_V1.safetensors)
```

Both are Apache-2.0. Download commands: `GUIDE.md`, steps 2–5, "Models".

Memory: by default the whole model goes on the GPU (about 24 GB, or a unified-memory GPU such as the GB10). `OFFLOAD=1` streams the model from CPU memory and fits a 10 GB GPU, for both `klein360.py` and `seamredo.py gen` (the same group-offload settings; `klein360.py` took about 150 s a panorama on an RTX 3080 this way, and the seam redo's offload has not yet been run on a 10 GB GPU).

## Round config (`klein360.py <round>.json`)

| Field | Required | Meaning |
|---|---|---|
| `name` | yes | Round name; outputs go to `$PANO_OUT/out/<name>/`. |
| `seeds` | yes | Seeds for the panorama pass, one `pano_s<seed>.png` each. 4–8 per round. |
| `views` | yes, unless `canvas_file` | One entry per heading, keyed by any label (`N`, `E`, `S`, `W`). Fields below. |
| `style` | no | Text appended to every view prompt and to the panorama prompt: light, time of day, camera height, and the "no people, no animals, no text" list. |
| `pano_prompt` | yes | The whole-sphere description for the outpaint pass: what is at each heading, the near ground, the sky, and what must not appear. A fixed instruction to outpaint a seamless 2:1 equirect is put in front of it. |
| `steps` | no (20) | Denoising steps for the panorama pass. The pilots used 24. |
| `cfg` | no (5.0) | Guidance scale for the panorama pass: how strictly it follows the prompt. |
| `lora` | no (0.9) | Strength of the 360 LoRA, 0–1. |
| `view_steps`, `view_cfg` | no (28, 4.0) | Steps and guidance for the reference views. |
| `canvas_file` | no | Repaint mode: an existing 2048×1024 panorama to use as the canvas instead of projecting views. |
| `green_boxes` | no | With `canvas_file`: `[[x0, y0, x1, y1], …]` pixel boxes painted green, the only regions the LoRA repaints. |
| `edge_blend` | no (false) | Old frutiger fix that smears the joint. Leave it off. |

Each view in `views`:

| Field | Required | Meaning |
|---|---|---|
| `prompt` | yes | What this heading shows. Start with "Eye-level landscape photograph, camera level, horizon exactly across the vertical middle of the frame." |
| `yaw` | yes | Bearing of the view's centre in degrees: 0 north, 90 east, 180 south, −90 west. |
| `seed` | yes | Seed for this view. |
| `hfov` | no (80) | Horizontal field of view of the view, degrees. Narrow views shrink their subject; 60–62 worked. |
| `pitch` | no (0) | Degrees up (+) or down (−). |
| `w`, `h` | no (1024, 768) | View size in pixels. |
| `keep_rows` | no | `[top, bottom]` as fractions of the view's height (0 = top row, 1 = bottom row). Only that horizontal band is projected, so the LoRA paints the sky and ground. `[0.28, 0.72]` keeps the middle 44%. |
| `tag` | no (`v`) | Part of the cached file name (`views/<label>_<tag>_s<seed>.png`). Change it when you change the prompt, or the old cached view is reused. |
| `file` | no | Use this image as the view instead of generating one. |

## Seam jobs (`seamredo.py gen jobs.json`)

A JSON array; each job writes one 2048×1024 image and is skipped if `out` already exists.

| Field | Required | Meaning |
|---|---|---|
| `canvas` | yes | The canvas from `seamredo.py prep` (rolled by half the width, green band over the joint). |
| `out` | yes | Output PNG. Pass it to `merge`. |
| `seed` | yes | Seed. Try 2–4. |
| `prompt` | yes | The round's `pano_prompt` and `style`, unchanged (add anything you now need to forbid). |
| `steps`, `cfg`, `lora` | no (24, 5.0, 0.9) | As in the round config. The final Winter Holidays seam used 28 steps. |
| `blend` | recommended | Latent inpainting: `{"raw": <the un-rolled panorama>, "hw": <half band width, the number given to prep>, "pad": 0, "free_last": 0}`. After every step the latents outside the band are reset to the original, so the LoRA paints only the band against sharp, real neighbours. Without `blend` the whole frame is re-rendered from a half-resolution reference: soft and blue-shifted. `pad` widens the painted band by that many 16-px latent columns each side; `free_last` leaves the last N steps unblended. |

Then `seamredo.py merge raw.png out.png merged.png <hw>` takes the LoRA's band (plus a 24 px feather), matches its colour row by row to the untouched columns beside it, and unrolls. No pixels are copied from elsewhere in the image.

## Where these came from

- `klein360.py`: `klein360w.py` (Winter Holidays) and `klein360ny.py` (New Year's) in `design/theme-concepts/winter-holidays-360/scripts/` on branch `theme-kit-winter-pano` and in `~/theme-kit-pano/scripts/` on dgx-spark-c. The generation is unchanged; the model folder is now `$MODELS` for both, and offload is the `OFFLOAD=1` switch.
- `seamredo.py`: the Winter Holidays script; the model folder is now `$MODELS`, and `gen` gained `OFFLOAD=1` (copied from `klein360.py`).
- `pano-encode.py`: `aerobeat-theme-new-years/tools/pano-encode.py` (the Winter Holidays encoder plus WebP deblocking off).
- The rest are copied unchanged from the Winter Holidays and New Year's script folders.
