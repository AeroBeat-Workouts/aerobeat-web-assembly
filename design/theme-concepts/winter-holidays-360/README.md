# Winter Holidays 360° panorama (pilot theme)

Bead `aerobeat-web-assembly-tq9k`. Plan: `.plans/2026-12-01-theme-kit.md` (sections 3–5). Method: the frutiger-aero single-pass method (`../frutiger-aero-360-v2/README.md`, `-v3`, `-v4`): FLUX.2 klein base 4B plus the nomadoor 360 ERP outpaint LoRA, both Apache-2.0, on cookie's RTX 3080. Every candidate is one 2048×1024 equirectangular image made in a single pass.

Open `index.html` to look around each candidate (drag, scroll to zoom, N/E/S/W/Up/Down buttons).

## Ranked picks

1. **W4s16** (recommended): `pano/W4s16.jpg`, 4096 versions `pano/W4s16_4096.jpg` and `pano/W4s16_4096.webp` (lossless, 3.3 MB), crops `crops/W4s16_crops.jpg`. Its wrap seam was redone on 2026-12-01 evening by re-outpainting with the 360 LoRA (see "Wrap seam" below); bearings for the overlays are in "Overlay anchors".
   - **Scene:** blue hour. Due north is the lit tree with a gold star, in front of five timber houses with warm windows and pine forest behind.
   - **West:** snowy pine forest with lit cabins among the trees, and a round frozen pond about 9 m away.
   - **East:** gentle hills, one small arched footbridge over one frozen creek, and a distant village glow.
   - **South:** dense forest with five lanterns on posts along a low snow bank.
   - **Checks:** clean snow floor all round, clean zenith, no people, animals or birds.
   - **Weak points:** the creek is a short open pool under the bridge, not a long creek; the eastern horizon glow is bright; very few stars.
2. **W5s19**: `pano/W5s19.jpg`, `pano/W5s19_4096.jpg`, `crops/W5s19_crops.jpg`.
   - **Strength:** the cleanest floor of every seed. The snow is empty and even out to the horizon all round, so it is the safest `draw` surface.
   - **Weak points:** the pond is far off at the foot of the western forest, so it reads as a dark strip. It has fewer lanterns than W4s16.

Both picks are rolled so the tree sits due north (bearing 0.0° / +0.2° measured). W4s16's original wrap joint was re-outpainted with the 360 LoRA (below). W5s19 still carries the earlier paste repair and has to be redone the same way before it can ship.

## Brief

Christmas week. Generic: no trademarks, brands, named characters, real landmarks, people or animals.

| Heading | Content |
|---|---|
| Viewer | Athlete at eye level (1.6 m) on flat snow, facing north. Evening blue hour. |
| North | Across a snowy clearing, a large decorated evergreen tree with warm lights (generic ornaments, a plain star) in front of a small village of timber houses with warm windows. |
| West | Snowy pine forest edge with a frozen pond. |
| East | Gentle snowy hills, a small wooden footbridge over a frozen creek, distant village lights. |
| South | Deep snowy pine forest, lanterns on posts. |
| Near ground | Clean, even snow everywhere (it becomes the `draw` surface): no paths, footprints, objects or water near the athlete. |

**Placement decisions** (if it moves, it is not in the skybox):

| Element | Placement | Why |
|---|---|---|
| Tree, village, forests, pond, bridge, hills, lantern posts | skybox | Static. Measured from eye height, the tree is about 10 m away and 5–6 m tall; everything else is farther. |
| Falling snow | geometry (particles) | Moves. Every prompt says "no falling snow"; no streaks in any crop. |
| Chimney smoke | geometry (particles) | Moves. Every prompt says "no smoke"; no plumes in any crop. |
| Window and tree-light flicker | geometry or shader overlay | Moves. The painted lights are steady; an overlay can twinkle them later. |
| Northern lights | shader (sky layer) | **Choice: left out of the painting.** The upper sky is clean dark blue, so the aurora can be a moving shader band low in the north. A painted aurora would be frozen and would fight the shader. |
| Near snow (`draw` surface) | geometry (ground plane) | Must be one material; checked in the down and 45°-down crops. |

## Round log (defect → change → result)

Seeds 1–20 over five rounds. Every round's crop sheets are in `crops/rounds_W<round>s<seed>_crops.jpg`. Every round's input canvas is in `inputs/winter-r<round>.jpg`.

| Round | Defects seen (10-direction crops) | Change for the next round | Result |
|---|---|---|---|
| r1 (N 60°, W/E/S 62°, horizon band only, seeds 1–4) | The layout lands: tree + timber village at N, forest + pond at W, hills + bridge + creek at E, forest + lantern posts at S. Clean snow floor, clean zenith, no people, no falling snow, no smoke. Defects: (a) the sky is too bright and flat for blue hour (reads as day); (b) the tree is small; (c) at E the creek is painted twice, in pieces, with two bridges (seeds 1–3); (d) the pond water is dull olive green; (e) seed 4 moves the tree to NW–W and adds a boardwalk at N. | (a) darker "deep dark blue twilight, first faint stars" style; (b) narrower 44° square N view with a big tree; (c) "one single creek, one bridge" in the E view and the panorama prompt; (d) pond of "pale blue-white ice with snow dusting". | see r2 |
| r2 (darker style, 44° N view, seeds 5–8) | Fixed (a): true blue hour with a warm afterglow low in the east. Defects: (f) the E creek now runs straight at the viewer and becomes a dark trench in the near snow at NE–E (seeds 5–7), a smeared floor; (g) the tree is no bigger and drifts to NW (the model shrinks narrow views, as in frutiger v3 r1); (h) the village shrinks to two houses; (i) the ice glows turquoise like water (seeds 7–8); (j) seed 8 adds wooden fences at S. | Back to the r1 60° N view (bigger village) with the dark style. E view with the creek running sideways across the middle distance and an empty foreground, keeping only rows 30–66 % so the model owns the near ground. Prompt: the creek never comes near the viewer, "no trenches". | see r3 |
| r3 (r1 N composition, dark style, sideways creek, seeds 9–12) | Fixed (f): no trench reaches the viewer. Defects: (k) the creek now multiplies into 2–3 small bridges over separate ponds (seeds 9, 11, 12); (l) new near-ground objects: a wooden pier on a second pond (seed 10), dry bushes and fences (seed 11); (m) the tree sits 18–46° west of north in every seed (measured with `scripts/bearing.py`); (n) a bright sunset band on the E horizon. | E view with "exactly one bridge" over a creek "mostly buried in snow". Prompt lists the near-ground objects to avoid (piers, docks, fences, benches, bushes) and says "the only decorated tree, the only pond". Tree bearing is fixed after generation by a lossless horizontal roll instead of re-prompting. | see r4 |
| r4 (one-bridge E view, near-ground blocklist, seeds 13–16) | Fixed (k, l): one bridge over one creek in the middle distance; no piers or fences. The tree is consistently about 18° west of north and about 31–33° tall in the view. Seed 16 is the best of the pilot. Seed 14: the pond reaches to about 4 m from the viewer at SW–W. Seed 13: two bridges again, plus a fence line at S. Seed 15: hard rectangular sky cut-outs in the W forest (a generation artefact). | W view with the pond "far from the camera" and an empty foreground; "no birds, no snowmen" added after Derrick's new rule. | see r5 |
| r5 (far pond W view, no-animal prompts, seeds 17–20) | Cleanest floors of the pilot (seed 19: empty snow to the horizon all round). The pond is now a thin dark strip at the forest edge. Seed 17: the creek widens into a pond at E. Seed 18: two bridges. Seed 20: a tree and a lantern drift onto the hill at E. | Stopped: W4s16 and W5s19 are the two picks. | final |

## Wrap seam (Derrick's rule: re-outpaint with the 360 LoRA, never clone or patch)

**The defect.** The generator (`klein360.py`) blends the left and right edges over 32 px so the wrap matches exactly. That shifts each row by its own offset and drags trees sideways into a smear next to the joint (`crops/W4s16_seamcheck_genjoint_before.jpg`: stretched trees at pitch 0 and +15). After the roll that puts the tree due north, this original joint sits in the southern forest at bearing −162°.

**The earlier repair broke the rule and is withdrawn.** On 2026-12-01 afternoon the smear was covered by pasting a colour-matched forest band (rows 420–560) from a LoRA frame (`scripts/seamfix.py`). That is a patch. On 2026-12-01 evening W4s16 was redone from the unrepaired raw output as described below. W5s19 still has the paste repair and needs the same redo.

### How W4s16 was redone (`scripts/seamredo.py`, on spark-c)

1. **Input:** the unrepaired raw output `winter-r4b/pano_s16.png` (bit-identical to `winter-r4/pano_s16.png`).
2. **Roll** it by half its width, so the original joint sits mid-image.
3. **Mask** a full-height green band over the joint. A full-height band has no top or bottom edge, so it can never show as a rectangle.
4. **Re-outpaint** with FLUX.2 klein base 4B plus the 360 ERP outpaint LoRA at weight 0.9.
   - Prompt: the r4 panorama prompt and style, with "no animals, no birds" added (`scripts/winter-seamredo-*.json`).
   - Seeds: 16 (the original seed), then 1, 2 and 3.
5. **Merge:** the LoRA's pixels go in the band, with a 24 px feather into the band's neighbours. A per-row Lab offset, measured on the untouched columns beside the band, removes the LoRA's colour drift. Nothing is copied from another part of the image.
6. **Finish:** unroll, then roll the tree due north with `bearing.py` (lossless, +102 px).
7. **Upscale** with `upscale.py` (Lanczos-4, circular padding).

### Attempts (defect → change → result)

All attempts are side by side in `crops/W4s16_seamredo_attempts.jpg`.

| Attempt | Setup | Result |
|---|---|---|
| A1–A4 | Plain LoRA pass, 160 px band, 24 steps, cfg 5, full r4 prompt, seeds 16/1/2/3. | **Rejected.** The LoRA frame comes back **teal and soft** everywhere: forest Lab b 103 vs 110, edge sharpness 19 vs 30. Even after the row colour match, the band reads as a blurred stripe. The full prompt also brings northern content into the south: seeds 1–3 paint a lit house in the forest, and seeds 16 and 3 add a fence. |
| B1 | Narrower band (128 px), more steps (32). | **Rejected.** Same softness, and a half house appears at the band edge. B2–B4 were cancelled. |
| C1–C4 | 128 px band, 32 steps, a south-only prompt ("deep dense snowy pine forest with lanterns on posts … no houses, no cabins, no buildings, no fences"). | **Better content.** Seeds 2 and 3 give a clean forest with lanterns, no buildings. **Still soft:** band sharpness 18 vs 31. Seed 16 shows a faint ghost of a tree in the sky. Not good enough. |
| **Cause** | — | `diffusers`' `Flux2KleinPipeline` shrinks any reference image above 1024² px to 1024×512 before encoding. The LoRA therefore re-renders the whole 2048 frame from a half-resolution copy, which explains both the softness and the colour drift. |
| D1–D4 | **Latent inpainting with the same LoRA.** Same 128 px band canvas as the reference, 28 steps, cfg 5, full r4 prompt, seeds 16/1/2/3. After every denoising step, the latents outside the band are reset to the full-resolution original, re-noised to the current noise level with the run's own seed noise. The LoRA paints only the band, against the real sharp neighbours. | **Fixed.** Colour drift is now under 3 L (was up to 37). Band sharpness is 25 vs 30, while the raw smeared band was 29 from its stretched streaks. Seed 16 adds a short unlit post. Seeds 1 and 3 add a cabin (a lit timber house / a house in front of a big fir), which breaks the "forest only" south. **Seed 2 (D3):** continuous forest, one new lantern, and the snow bank lines up on both sides. |

**Chosen: D3** (seed 2, latent inpainting, 128 px band, 28 steps, cfg 5, LoRA 0.9).

### Seam verdicts (final W4s16, 2048 and 4096)

Both joints were checked with the v4 `seamcheck.py`, unchanged: heading S, 30° field of view, pitch +15/0/−15. The original joint was checked by rolling it back to S. The full numbers are in `scripts/seamcheck-results.txt`.

| Sheet (`crops/`) | By eye | Tool |
|---|---|---|
| `W4s16_seamcheck_S.jpg`, `W4s16_4096_seamcheck_S.jpg`: the image edge (bearing 180°) | **Clean.** Trees, the lantern at 178° and the snow bank run straight across. No streaks, ghosts or rectangles. | 2048: all bands "ok". 4096: the two sky bands are flagged at 0.2 vs 0.1 (sky noise level). |
| `W4s16_seamcheck_genjoint.jpg`, `W4s16_4096_seamcheck_genjoint.jpg`: the original joint (bearing −162°) | **Clean.** The stretched trees are gone: separate, sharp, snow-laden spruces. One lantern at −151.6°. The sky is smooth with no streaks, and the snow bank is continuous. | "CHECK" on the forest-edge band (6.1 vs 2.1) and two sky bands (0.7 vs 0.2). |

The tool's "neighbour step" is averaged over the whole width. At the original joint, the lantern, the forest foot and the snow bank all cross the same rows, so those rows are flagged even though the content is continuous. `scripts/localstep.py` compares the joint step with the 128 column steps right beside it, in the same rows. At both joints, in 2048 and 4096, every band is **within the local range** (no outlier). As before, the sheet is the real check: the step number did not see the original smear either (step 0.0).

### Overlay anchors (measured in the final W4s16)

Measurements are in degrees. Bearing is clockwise from north (east is positive, west negative). Elevation is above (+) or below (−) the horizon, at the 1.6 m eye.

Light positions come from the warm-blob list (`scripts/lights.py`). Each blob was labelled by eye on gridded 4× zooms of the 4096 image (`scripts/zoomgrid.py`). Accuracy is about ±0.3°.

| Element | Bearing | Elevation | Notes |
|---|---|---|---|
| Decorated tree | 0.0 (measured +0.2) | trunk base −7.1, canopy top +18.8 | The canopy is about −8.8 to +8.6 wide at −5° and narrows upwards. The warm lights cover the whole canopy. |
| Tree star | +0.3 | +20.5 (centre) | Spans +19.8 to +21.4. |
| Chimney, NW house | −11.4 | top +1.2 (base −0.3) | Red-brown chimney. |
| Chimney stack, NW house | −10.3 | top +1.9 (base +0.8) | Dark stone stack just right of the red chimney. |
| Chimney, NE house | +13.8 | top +2.0 (base 0.0) | Red brick, on the ridge joint. |
| Village windows, NW house A | −21.0 / −20.8 | +0.1 (upper) / −1.5 (lower) | Each window group is about 1.5° wide. |
| Village door glow, NW | −17.9 | −1.9 | Between houses A and B. |
| Village windows, NW house B | −13.9 / −13.8 | 0.0 (upper) / −1.6 (lower) | Porch glow from −12.0 to −8.7 at −1 to −2.4. |
| Village windows, NE left house | +9.5 / +9.5 | −0.2 (upper) / −1.9 (lower) | Door glow at +12.3, −2.2. |
| Village windows, NE right house | +18.0 / +17.9; +21.3 | 0.0 (upper) / −1.7 (lower); −1.5 | |
| Forest cabins, W | −75.5, −71.3, −68.4, −60.2, −56.8 (main, 4 panes), −52.2, −51.5, −50.1 | −0.6 to +0.5 (main window spans −1.0 to +0.9) | Lit windows among the trunks of the western forest. |
| Forest cabin glows, SW | −107.1, −104.4, −102.4, −100.0 | +0.2 to +0.7 | Dim orange glows between the trunks. |
| Lantern, NE hill | +44.9 | lamp −0.7, post base −3.2 | |
| Lantern, SW | −118.4 | lamp +0.3, post base −2.9 | At the end of the snow bank. |
| Lanterns, S forest edge | −138.1; −151.6 (made by the seam redo); +178.0; +161.0 | lamps −1.4; −2.4; −2.5; −1.7. Post bases −5.8; −6.7; −7.4; −5.6 | Each lantern throws a glow pool on the snow below its post. |
| Distant village lights, E | +74 to +88 (brightest glow +84) | 0 to +0.7 | On the horizon behind the bridge. |
| Footbridge, E | +74 to +85 | deck −2 to −4 | Over the open pool. |
| Frozen pond, W | −101 to −67 (centre about −84) | −4.7 to −9.6 | |

## Earlier paste repair (withdrawn, kept for the record)

Tool runs from the afternoon, for both picks:
- `W5s19_seamcheck_S.jpg` and `W5s19_seamcheck_genjoint.jpg` (2048 and 4096) were all "ok".
- `*_seamcheck_genjoint_before.jpg` shows the raw smear.

**Lesson for the checklist.** The colour-step number alone does not catch this smear. The generator's blend makes the two edges match exactly (step 0.0), so the smear sits *beside* the joint, not across it. The sheet is the real check, and after a roll the original joint has to be checked too.

## Checklist self-assessment (plan section 4; panorama lines only)

| # | Issue | Result | Evidence |
|---|---|---|---|
| 1 | Unrelated regions blend | **Pass.** One sky, one light, one snowfield. The forests at W and S meet the village at NW and the hills at E–SE along continuous tree lines and snow slopes. No hard edges, no objects cut in half. | `crops/W4s16_crops.jpg`, `crops/W5s19_crops.jpg` (all joins N–NE–E–SE–S–SW–W–NW) |
| 3 / 12 | Painted things that should move | **Pass.** No falling-snow streaks, no smoke plumes, no aurora. Window and tree lights are steady (an overlay can flicker them). | crops; zoomed horizon bands, 3× |
| 4 | Floors smeared with non-floor content | **Pass.** The down crop and the near ground at all eight headings are one even snow material. W4s16 has the pond about 9 m away at W (water ice, but beyond the `draw` area in front of the athlete, which faces north). W5s19's floor is clean to the horizon. | DOWN and lower halves of each heading in the crop sheets |
| 7 | Trademarks and real names | **Pass.** Generic tree (warm lights, gold and red balls, plain star), generic timber houses, generic bridge and lanterns. No text, logos, characters or landmarks. The prompts were checked for names (none). | `scripts/winter-r*.json`; crops |
| 8 | Seam and poles | **W4s16: pass after the LoRA re-outpaint.** Both joints are clean by eye on the v4 `seamcheck.py` sheets at 2048 and 4096. The tool flags the forest-edge rows at the original joint against its whole-width average, but `localstep.py` puts every band within the local range (see "Seam verdicts"). **W5s19: still the withdrawn paste repair; needs the same redo.** Zenith: clean, even dark blue (row spread 0.6–0.7), no specks or bands. Nadir: plain snow (spread 1.2–1.8); real ground geometry will cover it. | `crops/*_seamcheck_*.jpg`, `scripts/seamcheck-results.txt`; UP and DOWN crops |
| 9 | People or creatures | **Pass.** None in either pick. The final W4s16 was rechecked after the seam redo: horizon bands zoomed 2× (`horizon.py`) plus the 4× sector zooms used for the anchors; no people, animals or birds; floor clean snow; one sky from horizon to zenith (`crops/W4s16_crops.jpg`). "No people, no animals, no birds, no snowmen" is in every prompt from r5 on, plus the seam patches. r1–r4 said "no people, no animals". No person or animal appeared in any round's crop sheets. The picks' horizon bands were zoomed 3× in four quarters and checked by eye. | zoomed horizon quarters (working files, not shipped) |
| 13 | Viewpoint height and scale | **Pass, with a note.** The horizon sits at the middle row (0° elevation) all round. Near objects are seen from just above: the tree's base is 7.1° below the horizon (glow pool to 8.7°) and its star top 21° above, which puts a 1.6 m eye about 10 m from a 5.6 m tree. That is a believable decorated tree, so the scene reads as eye level, not the aero v4 "10 m up" look. The house doors and windows are at normal human scale next to the tree. | `scripts/bearing.py` measurement; N crop |

Not panorama lines (2, 5, 6, 10, 11, 14): they belong to the theme build.

## How it was run

- **Machine:** cookie's RTX 3080, aerobeat claim `05fa335ca77d48b2b42cdf271fc1be3f`. About 50 s per reference view and 142–150 s per 2048×1024 panorama.
- **GPU time:** about 75 min in total. That covers 24 panoramas over five rounds plus a determinism rerun of r4 seeds 14 and 16, 10 reference views, and 6 seam-patch passes.
- **Sharing the GPU:** another agent's frutiger-aero v4c jobs ran on the same GPU. From r3 on, every run takes `pano-v2/gpu.lock` with `flock`, so jobs queue instead of sharing VRAM.
- **Launch method:** jobs are launched as transient systemd user units (`systemd-run --user`). The first nohup launch was killed at 10:41 by the DSH fleet watchdog, which reaps orphaned process groups.
- **Output folder:** our own folder, `cookie:~/.dsh/tmp/pano-winter/`. The model files stay in `pano-v2`. At about 12:09 another session's cleanup moved the first four rounds' outputs out of `pano-v2/out/` into this design folder as `cookie-raw/` (41 MB). They are back on cookie at `pano-winter/out/raw-r1-r4/` and out of the repo folder. The two picks were regenerated exactly from their seeds in the new folder: the mean difference from the earlier published JPEG was 0.8/255, which is JPEG noise.
- **Seam redo (2026-12-01 evening):** spark-c (GB10, aarch64, assigned by the Spark Center Coordinator), folder `~/theme-kit-pano/seamredo`, venv `~/aerobeat-splat-pilot/venv` (torch cu130, diffusers 0.43), model fully on GPU. Load about 125 s; 139 s per 24-step pass, 184 s per 32 steps, 162 s per 28-step latent-inpaint pass. 13 passes, about 37 min of GPU time. Launched with `setsid nohup`. All processes were stopped and outputs moved to pico afterwards; `nvidia-smi` shows only the desktop (gnome-remote-desktop). The full run (canvases, every candidate, logs) is in the workspace at `.winter-seamredo/` (not in the repo).
- **Upscale:** no learned upscaler is installed on cookie. `scripts/upscale.py` does a Lanczos-4 ×2 with circular wrap padding (16 px from the opposite edge) and a light unsharp mask, so the seam keeps the same filter support as the interior. The 4096 files are 0.47 MB and 0.42 MB as JPEG q88. W4s16 also has `pano/W4s16_4096.webp`: lossless WebP, 3.3 MB, pixel-identical to the PNG. Lossy WebP at q92–100 came out at only 0.3–0.7 MB, under the 2–4 MB target.
- **Where the lossless files are now:** at about 15:00 the whole `cookie:~/.dsh/tmp/pano-winter` folder was moved off cookie by another session. It now sits in the aerobeat workspace as `.winter-archive/pano-winter/` (raw seeds, seam patches, final PNGs). The full 4096 PNGs are also in `.winter-4k/`. W4s16's new lossless files are `.winter-4k/W4s16.png` (2048) and `W4s16_4096.png`. The old paste-repaired `W4s16f_4k.png` and `W5s19f_4k.png` are still there. Neither folder is inside this repo.

## Scripts

| File | What it does |
|---|---|
| `scripts/winter-r1.json` … `winter-r5.json`, `winter-r4b.json` | Round configs (klein-r4 format: reference views at N/W/E/S, horizon band only, wide gaps). `r4b` reruns r4 seeds 16 and 14. |
| `scripts/klein360w.py` | `klein360.py` with outputs in `$PANO_OUT` (default `~/.dsh/tmp/pano-winter`); generation unchanged. |
| `scripts/qwinter.sh` | Queue: flock on the GPU lock, then generate, then crops and tree bearing per seed. |
| `scripts/crops.py` | 10-direction sheet with seam and pole numbers (from v2). |
| `scripts/bearing.py` | Finds the lit tree (tallest warm-gold blob on the horizon band), prints its bearing and angular height, and rolls the panorama so it sits due north. |
| `scripts/seamcheck-results.txt` | Output of the v4 `seamcheck.py` (per-band joint step) for every sheet in `crops/*_seamcheck_*`. |
| `scripts/seamfix.py`, `winter-seam16.json`, `winter-seam19.json` | **Withdrawn** paste repair (patch, breaks the seam rule). Kept for the record. |
| `scripts/seamredo.py`, `winter-seamredo-a/b/c/d.json` | Seam redo. `prep`: roll by W/2 and paint a full-height green band. `gen`: klein 4B + 360 LoRA, either a plain pass or `blend` latent inpainting that keeps the full-resolution neighbours. `merge`: per-row Lab offset, then the band with a feather, then unroll. |
| `scripts/seamredo_post.sh`, `seamredo_final.sh` | Merge plus seam sheet per candidate. Final chain: roll north, JPG, 4096 upscale, WebP, seam sheets at both joints, crops. |
| `scripts/seamview.py`, `bandstat.py`, `localstep.py` | Joint views: raw / LoRA frame / merged. Band vs neighbour colour and sharpness. Joint step against the local column steps. |
| `scripts/lights.py`, `zoomgrid.py` | Warm-light blob bearings and elevations, and degree-gridded zooms for reading the overlay anchors. |
| `scripts/horizon.py` | Horizon-band zoom for spotting small people, animals or signs. |
| `scripts/upscale.py` | Equirect-aware Lanczos ×2 with circular wrap. |
| `scripts/polish.py` | Upper-sky polish from v3. Not needed: the zenith was clean. |

## Licences

| Component | Licence |
|---|---|
| FLUX.2 [klein] base 4B, black-forest-labs | Apache-2.0 |
| nomadoor/flux-2-klein-4B-360-erp-outpaint-lora | Apache-2.0 |

FLUX.2 klein 9B and FLUX.1-dev were not used.

## Next (theme build)

- Overlay anchors for W4s16 are measured (see "Overlay anchors"). Redo W5s19's seam the same way if it stays in the running.
- Make a snow floor mask for the `draw` surface; the ground plane covers the nadir.
- Add the aurora shader low in the north, falling-snow particles, smoke from the village chimneys, and twinkle on the tree and windows.
- If Derrick wants a longer creek at E or stars in the sky, do one more round on the E view or a star layer as a shader.
