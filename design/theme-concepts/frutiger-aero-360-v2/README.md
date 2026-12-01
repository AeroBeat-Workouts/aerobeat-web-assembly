# Frutiger-aero 360° panoramas, v2: the whole scene in one pass

Derrick rejected v1 (A–F, in `../frutiger-aero-360/`). Each of those was four separate photos with the gaps inpainted afterwards, so neighbouring regions blended for no natural reason. Every v2 candidate is generated as **one 2048×1024 equirectangular image in a single pass**, so the lagoon, the light and the sky are shared all the way round.

Open `index.html` (live: https://www.aerobeat-workouts.com/review/theme-concepts/frutiger-aero-360-v2/index.html). Drag to look around; the N/NE/E/SE/S/SW/W/NW/Up/Down buttons jump to a heading. Each candidate shows its 10-direction crop sheet and the input it was made from.

## Ranked picks

1. **K6c** (recommended). A single turquoise lagoon runs from the mossy rock cliff and its waterfall (west), past the glass city and domes (north), to the white monorail bridge over the water (north-east to east). Meadow and trees behind (south). One sun, one continuous cumulus sky. Weak points: the city is small and far, the cliff is low, a faint light band near the zenith, and 2048×1024 needs an equirect upscale for VR.
2. **K4c**. The same coherent lagoon; the cliff is a wooded hill with a thin waterfall; clean sky.
3. **K6a**. A good rock cliff and waterfall, but a short stub of the bridge stands alone beside the city.

## The three approaches

| | Approach | Model and licence | Result | Iterable? |
|---|---|---|---|---|
| **K** | Reference views placed at compass headings on a 2:1 canvas (green elsewhere), one outpaint pass | FLUX.2 [klein] base 4B (Apache-2.0) + nomadoor 360 ERP outpaint LoRA (Apache-2.0, follows the base). Reference views also made with klein 4B | Coherent from round 1; 7 rounds fixed the specific defects below | Yes: change one reference view, its heading or width, or the prompt |
| **L** | Scene blocked as simple 3D shapes at the right headings, rendered as a flat-colour 360 layout, one pass | Same klein 4B + 360 LoRA, with the layout as the reference image | Every shape lands exactly where blocked, but it looks like the blocks (cylinder towers, square cliff, empty meadow) | Poorly: each change means re-blocking |
| **Q** | Text only | Qwen-Image-2512 (Apache-2.0) + Qwen 360 Diffusion LoRA (MIT) | **Not run.** The 58 GB base model downloaded at 1–3 MB/s on the Sparks and cookie, so it could not arrive before the deadline. Script ready: `scripts/qwen360.py` | No layout control |

FLUX.2 klein **9B** and FLUX.1-dev are non-commercial and were not used. The klein 4B depth LoRA (refcontrol, Apache-2.0) was downloaded but not needed: the layout image itself was a strong enough reference.

## Seam and pole checks

`scripts/crops.py` makes the 10-direction sheet and two numbers per image (in `crops/`):

- **Seam:** the mean colour step across the left/right wrap is 3.2–4.4, against 4.7–9.7 between neighbouring columns inside the image, so the wrap is no stronger than ordinary detail (a 32 px blend spreads the last mismatch).
- **Poles:** the zenith is clean blue sky with the sun in every K candidate (row spread 0.7–6.5); straight down is grass with daisies, softer than the horizon (the theme covers it with real near geometry).
- The rolled and up/down crops were looked at for every candidate; defects are in the round log.

## Round log (defect → change → result)

| Round | Defects seen in the crops (N, NE, E, SE, S, SW, W, NW, up, down) | Change for the next round | Result |
|---|---|---|---|
| klein r1 (4 views at N/W/E/S, 75° FOV, seeds 1–3) | One continuous lagoon wraps from the cliff past the city to the bridge, with one sun: the zones read as one place. Defects: (a) the city is one cloned row of identical round towers; (b) the sky straight up is empty flat blue; (c) at S/SW a strip of lagoon pokes out from behind the cliff into the meadow with no shore logic; (d) the cliff top fades into meadow at SW without a slope. | (a) varied skyline in the N reference; (b) two cloud views pitched 55° up; (c, d) wider 85° views so less is left to invent, and a prompt saying the lagoon ends at the cliff. | see r2 |
| klein r2 (85° views + two sky views 55° up, seeds 1) | Worse. The model keeps each pasted reference exactly, so the wider views now meet edge to edge, and the sky patches have hard cut edges: cloud blocks with straight borders at N/NE/W/NW and a hard vertical join beside the cliff at W. Exactly the "regions with no natural reason" complaint, caused by our references touching. Varied skyline (a) is fixed. | Stopped after seed 1. Back to 70° views with wide green gaps; drop the sky views; keep only the horizon band of each view (rows 30–80 %), so the model paints the whole sky and near ground itself. | see r3 |
| klein r3 (70° views, horizon band only, seeds 1–2) | Much better: the sky is one continuous painted sky with one sun and clouds that flow across all headings; no cut edges. Defects: (e) at W/SW the waterfall falls into its own small round pond, cut off from the main lagoon by meadow, so the cliff and the lagoon have no relation; (f) the city is small and far at N; (g) seed 2 has a faint square patch near the zenith. | W reference shows the lagoon running edge to edge in front of the cliff; narrower 60° N reference so the city is larger; prompt says "no separate ponds". | see r4 |
| | (h) seed 3 added a person walking on the meadow at N/NE; seed 4 is the cleanest of r3 but still has (e). | Add "no people" to the prompt. | |
| klein r4 (W reference with lagoon edge to edge, 60° N, seeds 1–3) | Fixed (e): one lagoon now runs from the cliff past the city to the bridge, with shores that make sense. Defects: (i) the cliff is low and the waterfall a thin trickle; (j) the bridge's west end stops in mid-water beside the city at NW, with no landing; (k) seed 2 keeps a tiny square patch near the zenith. | Taller cliff and big waterfall in the W reference; E reference starts the bridge on the near east shore; prompt says the bridge spans only the east part. | see r5 |
| klein r5 (taller cliff prompt, bridge starting on the near east shore, seed 1) | Worse in two places: the bridge now leaves the lagoon and flies over the meadow at SE/S, ending in mid-air; the "tall cliff" became a wooded hill with a waterfall. Kept: the lagoon still joins up. | Stopped after seed 1. Revert to the r4 east view; W reference asks for sheer grey rock with moss and few trees; prompt keeps the bridge over water and says no people. | see r6 |
| klein r6 (sheer moss-and-rock cliff, r4 east view, seed 1) | Close to one real place: the lagoon wraps from the cliff (rock face, moss, waterfall into the water) past the city to the bridge; sky continuous with one sun; meadow and trees behind. Remaining defect: (l) a stub of the bridge pokes up at NW beside the city, unconnected. | Inpaint only that region: paint it green on the finished panorama and let the 360 LoRA refill it in context. | see r7 |
| | r6 seeds 2–4: seed 3 is the cleanest of the whole pilot (cliff and waterfall in the shared lagoon, bridge over water only, no orphan stub); seed 2 keeps the stub; seed 4 has small people again. Seed 3 has a faint vertical light band near the zenith. | | |
| klein r7 (inpaint of the bridge stub on r6 seed 1) | The stub stays and the whole frame comes back softer: the LoRA re-renders the full canvas, not only the green box. Not an improvement. | Stopped at 22:08; r6 seed 3 already has no stub. | final pick K6c |

## How it was run

On cookie's RTX 3080 (10 GB) under an aerobeat hardware claim, with the transformer and text encoder streamed from CPU memory (diffusers group offload): about 50 s per reference view and 142 s per panorama. The Sparks were released early: model downloads into them ran at 1–3 MB/s. Scripts and round configs: `scripts/` (`klein360.py`, `layout.py`, `crops.py`, `qwen360.py`, `klein-r*.json`, `layout-r1.json`).

## Licences

| Component | Licence |
|---|---|
| FLUX.2 [klein] base 4B, black-forest-labs | Apache-2.0 (model card; BFL knowledge base) |
| nomadoor/flux-2-klein-4B-360-erp-outpaint-lora | Apache-2.0, follows the base model |
| Qwen-Image-2512 (not run) | Apache-2.0 |
| ProGamerGov/qwen-360-diffusion (not run) | MIT |

## Next, after Derrick's pick

Upscale the pick to 4096×2048 or 8192×4096 with an equirect-aware upscaler (wrap padding), swap it in as the theme's `PANORAMA`, re-measure `SUN` and the waterfall bearing, and regenerate the water mask. If the city should be bigger or the cliff taller, one more round on the N or W reference view.
