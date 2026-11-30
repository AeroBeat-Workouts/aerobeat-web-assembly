# Frutiger-aero 360° panorama candidates

These are sky panoramas for the frutiger-aero menu theme. They cover slice 6.3 of `.plans/2026-11-29-menu-themes.md` and Bead `aerobeat-web-assembly-iyzb`. Each candidate is a full sphere around the athlete. The athlete faces north, which is the centre of each image.

They are waiting for Derrick's pick. None is wired into the theme yet.

## How to review

Open `index.html` over HTTP. The live copy is at https://pico.tail613fcb.ts.net:8460/theme-concepts/frutiger-aero-360/index.html.

- Drag to look around and scroll to zoom. The N, E, S, W, Up and Down buttons jump to a direction.
- Each candidate also has five 90° crops in `crops/`, named `<id>_N/E/S/W/UP.jpg`.
- `contact-sheet.jpg` shows all six candidates side by side, each with its crops.

The viewer is plain WebGL2 with one full-screen shader. It loads only files in this folder.

## Files

| File | What it is |
|---|---|
| `A.jpg` … `F.jpg` | 4096×2048 equirectangular panoramas, 1.3–1.6 MB each |
| `crops/` | 90° perspective views facing N, E, S, W and straight up, 1024×1024 |
| `contact-sheet.jpg` | All candidates with their crops |
| `prompts.json` | Models, licences, prompts, seeds and a verdict for each candidate. The viewer reads this file. |
| `scripts/` | The generation scripts as run on dgx-spark-c (see Method) |

Image layout: north is at x = W/2, east at 3W/4, west at W/4, and south is at the left and right edges. The top row is the zenith and the bottom row is the ground below the athlete.

## Verdicts

| Id | Verdict |
|---|---|
| **A ★ (recommended)** | Best overall. The sky has a bright sun up and to the left of north, big cumulus clouds and a clean zenith. North shows a white ring-deck glass tower and two ribbed glass domes in front of hazy blue mountains. West has the mossy cliff and waterfall, and east has the white monorail bridge. A stray grass slab over a pond at south-west was erased and inpainted again. Weak points: the city is one tower rather than a skyline, the meadow has no daisies, and the near ground is a little softer than the horizon. |
| B | Good runner-up. It has strong clouds and the largest, most detailed cliff. North has two glass towers, a large dome and a Ferris wheel, which is not in the brief. There is a pale grass patch at south-west and a faint blend halo on the cliff's right edge. |
| C | Same horizon as A with a calmer sky, and the cleanest wrap seam of the set. The fill invented small inland ponds with a grey rim around the cliff, and the meadow looks lumpy. |
| D | Pleasant sky and city. The fill added a beige footpath through the meadow and a dark shadow under the cliff, so it reads like a park or golf course. |
| E | The cleanest ground: one even meadow. The city and monorail are small and far away, so north looks empty. It works if near scenery cards supply the city. |
| F | Weakest. Water colour bleeds into the foreground grass as blue streaks and yellow patches, and the cliff stands alone in open water. Kept only for comparison. |

### Recommendation

Use **A** as the 360° environment sky. Two planned layers should cover its weak points:

- Daisies and grass detail belong to the near geometry layer, which the plan already calls for.
- The city skyline can be strengthened with the approved 4b and 5b scenery cards placed on the north bearing.

## Quality checks

- **Wrap seam:** the left and right edges join without a visible line. I checked this by rolling each image 50% horizontally and by facing south in the viewer. As a numeric check, the mean colour step across the seam is 1.8–3.6, while neighbouring columns inside the image step by 2.2–3.9. The seam is therefore no stronger than ordinary image detail. This works because the SDXL-360 pass and the upscaler both run with horizontal circular padding.
- **Zenith:** every candidate has clean blue sky with clouds straight up. There is no pinch or swirl.
- **Nadir:** plain grass. The last few degrees are softened on purpose with a radial blur so no swirl shows. The athlete's own ground geometry will cover this area.
- **Known artefacts:** the four FLUX views are separate photos. Where two views meet near the horizon, the architecture style can change, for example a tower beside a dome that does not match it. A soft blend hides the join, but in A and B you can see a faint haze at the north-east and north-west joins.

## Method

I tried a single-model panorama first. It did not work:

- SDXL-360 text-to-image produced clouds-only spheres or swirling interiors, with no horizon or lagoon.
- SDXL-360 image-to-image from a painted colour layout produced flat cartoon output.

So the final candidates use a two-model composite:

1. **FLUX.1-schnell views.** FLUX renders one photoreal perspective photo for each compass direction (N, E, S, W) at 1344×768, with four seeds per direction. The prompts follow the art direction: north shows the city across the lagoon; west the cliff and waterfall; east the monorail bridge; south the meadow and trees. The prompts are in `prompts.json` (`flux_view_prompts`).
2. **Reprojection** (`scripts/compose.py`). Each view is projected onto a 4096×2048 equirectangular canvas with a 104° field of view. Each view is tilted so its horizon lands on the equator. Neighbouring views are feathered together. A mask marks what to regenerate: all sky except solid objects (cliff, towers, balloons), all ground except the lagoon water, and the gaps between views.
3. **SDXL-360-Diffusion fill** (`scripts/inpaint360.py`). The masked areas are inpainted at 2048×1024. Every convolution in the UNet and VAE uses circular padding horizontally, which makes the 360° seam continuous. A second whole-frame pass at strength 0.3 evens out the light and grain.
4. **Upscale and paste back.** Real-ESRGAN x2 upscales the fill to 4096×2048, also with wrap padding. The sharp FLUX horizon band is then pasted back with a soft mask.
5. **Fixes and packaging.** Candidate A had a stray grass slab. Its area was erased (OpenCV fill) and inpainted again (`scripts/ground.py`, `scripts/fixA2.json`). Packaging (`scripts/package.py`) cleans up the poles, writes JPEG at quality 92, and makes the crops and the contact sheet.

The final candidates took about 15 minutes of GPU time on dgx-spark-c (GB10), and about an hour including rejected rounds. Each fill took about 52 seconds and each FLUX view about 12 seconds.

## Licences

| Component | Source | Licence |
|---|---|---|
| FLUX.1-schnell | black-forest-labs/FLUX.1-schnell (Unsloth ungated mirror; city96 Q5_K_S GGUF transformer) | Apache-2.0 |
| SDXL-360-Diffusion UNet | [ProGamerGov/sdxl-360-diffusion](https://huggingface.co/ProGamerGov/sdxl-360-diffusion), sha256 `39953ed8…dfca` | MIT, as stated in the model card citation |
| SDXL base 1.0 (text encoders, base of the fine-tune) | stabilityai/stable-diffusion-xl-base-1.0 | CreativeML Open RAIL++-M: commercial use allowed, with use restrictions |
| SDXL VAE fp16 fix | madebyollin/sdxl-vae-fp16-fix | MIT |
| Real-ESRGAN x2plus | xinntao/Real-ESRGAN | BSD-3-Clause |

No LoRA was used. The known FLUX 360 LoRAs (Flux360-LORA, Flux-LoRA-Equirectangular-v3 and DiT360) all need FLUX.1-dev, whose weights are licensed for non-commercial use only. They were rejected for that reason.

## Reproducing

The scripts expect the dgx-spark-c layout: `~/aerobeat-pano/` and the venv and weights in `~/aerobeat-splat-pilot/`. Run them in this order:

1. `flux_views.py views.json`
2. `cands.py`
3. `compose.py specs/cN.json`
4. `mkinpaint.py` then `inpaint360.py`
5. `package.py`

`gen360.py` and `layout.py` are the rejected single-model attempts. They are kept for reference.
