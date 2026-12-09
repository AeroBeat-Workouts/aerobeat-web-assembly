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

## Actual pass 002 — still NOT YET

Source/settings checkpoint `ef04b2eeabf7500b05577ce5096fcb5c779b9f4d`. Five-slot **flat 2D layout sketches** improved view count and Saber proportions; they are not new 3D models. Actual1536×1536 images are unchanged in [raw-002](raw-002/), with settings in [generation-002.json](generation-002.json). Load106.325s; image generation12.766s /12.471s. [Physical return](physical-return-002.json): one observed PID/33 TIDs absent, scope absent, GPU empty, MainPID0/unit not found before parent inspection. Cgroup peak8,456,552,448 bytes, not total GPU memory.

Parent rejected this pass without calling more critics: Saber SIDE repeats front controls, TOP becomes a short controller-like fragment and three-quarter still resembles a front. Glove three-quarter invents a different ornate cyan frame; palm and TOP details remain unresolved. All five labels do not make these consistent projections.

## Current deterministic finish005

Real-camera guide task.10.4 is complete. Parent corrected only temporary Glove orientation/scaling and camera up; actual source hashes are unchanged. `layout-003/attempt-003/` has all five cameras and full resource return. Saber is400pixels/WU; Glove1500pixels/WU. Neither guide nor proposed envelope proves posed hand clearance.

Actual FLUX004 also failed despite those guides: Saber TOP became sideways and3q lost finish; Glove BACK duplicated the dorsal badge while3q lost it. [Raw004](raw-004/) and [full return](physical-return-004.json) are preserved. Parent collected exit0/full1PID33TID/scope/GPU/local-driver return before inspection. No additional blind diffusion loop.

Finish005 paints deterministic2D concept art over the existing source camera projections. It does not create or export a mesh. Parent's `saber-turnaround.png` is drawn by `scripts/draw-saber-turnaround-005.py`; its strap is explicitly a2D projected design proposal. Glove finish is in progress with a separate owner. Fresh literal critics check final sheets against original style crops, actual dimensions, all five views and close-up joins before the board is marked ready for Derrick review.

C4 assigned B claim `14933e47ae114fcb9a5479bca18a7c0a`, GPU/no Spark Center recipe, **CPUs8–15, below64GiB**. Opus uses0–7 and remains untouched. Each actual pass uses a 300s remote user unit, 330s local driver, no swap, kernel/all-thread CPU checks and full return before image analysis or another heavy pass. No downloads, installations, Meshy calls or paid generations.

Final deliverable remains two dimensioned PNG sheets and `index.html`, each with front/side/back/TOP orthographic views of one unchanged object, a distinct three-quarter, neutral background and scale bar. **Stop before modeling until Derrick approves.**
