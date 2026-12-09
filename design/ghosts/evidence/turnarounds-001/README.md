# Equipment turnaround sheets — work in progress

**Not ready for approval.** The first actual FLUX pass missed required views and proportions. Both fresh critics returned NOT YET. No new model or game asset has been made.

## Dimensions

The shipped Saber is **0.750 asset units** long. Current non-XR Flow and ghost configuration applies **×2**, giving **1.500 world units (WU)**: 0.360 hilt + 1.140 blade including tip. The sheets will state both, not mislabel 0.75 as the configured WU length. WU is not automatically metres; XR has separate calibration. See [dimensions.md](dimensions.md) for measured sources and transforms.

Measured frozen hand envelope: **0.219337 × 0.233544 × 0.143041 WU**. Proposed Glove outer dimensions: **0.28 width × 0.32 length × 0.19 thickness WU**. Proposed Saber strap clear opening: **0.24 × 0.16 WU**, band 0.03 wide / 0.008 thick. These are reference-design proposals, not accepted posed clearance or grip contact.

## Actual pass 001

- Source/settings checkpoint: `0194864af350582c1539d71f89fd8290834e00df`, exact pushed branch `ghosts-xke31-ingame-review`.
- Existing local-cache FLUX.2-klein-4B, image-conditioned with the original front crops as **style only**, BF16, 4 steps, guidance 1, 1536×1024. Full prompts/seeds are in [generation-001.json](generation-001.json). Raw images remain unchanged in [raw-001](raw-001/).
- Saber: four visible objects, duplicate fronts, no true TOP, no clear back/three-quarter; blade under half the total instead of 76%; strap and blade construction vary. [Fresh review](reviews/saber-001.md).
- Glove: three views, missing side and TOP; too narrow, changing seams/recesses and matte leather styling. [Fresh review](reviews/glove-001.md).
- Actual load 114.816s; image generation 5.818s Saber / 5.598s Glove. All observed B processes/threads and scope were absent, GPU empty, MainPID0/unit not found **before** any image inspection. [Physical return](physical-return-001.json). Cgroup memory peak 8,455,254,016 bytes is not a measurement of total GPU memory.

## Next correction

Pass 002 uses five-slot **flat 2D layout sketches**, not new 3D geometry, to make missing end-on views, common scale and long-blade/short-hilt proportions explicit. The original images still supply simplified glossy Frutiger Aero style. Three-quarter sketch slots are placement guides, not a claim of a rendered three-quarter camera. The actual new images must be inspected again; labels alone cannot repair contradictory projections.

C4 assigned B claim `14933e47ae114fcb9a5479bca18a7c0a`, GPU/no Spark Center recipe, **CPUs8–15, below64GiB**. Opus uses0–7 and remains untouched. Each actual pass uses a 300s remote user unit, 330s local driver, no swap, kernel/all-thread CPU checks and full return before image analysis or another heavy pass. No downloads, installations, Meshy calls or paid generations.

Final deliverable remains two dimensioned PNG sheets and `index.html`, each with front/side/back/TOP orthographic views of one unchanged object, a distinct three-quarter, neutral background and scale bar. **Stop before modeling until Derrick approves.**
