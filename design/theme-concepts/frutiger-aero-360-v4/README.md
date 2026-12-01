# Frutiger-aero 360° panorama v4 and the moving monorail

Derrick picked V3r3s5 and asked for: the cliff from V3r3s7 (it blends smoothly into the grass), V3r3s5's track kept with the painted train removed, and a moving train prototyped two ways.

Live: https://www.aerobeat-workouts.com/review/theme-concepts/frutiger-aero-360-v4/index.html (panorama) and https://www.aerobeat-workouts.com/review/theme-concepts/frutiger-aero-360-v4/train/index.html (moving train; buttons (a)/(b), Enter VR).

## Panorama V4
- Base V3r3s5. The cliff region (x 40–700, y 300–536 of 2048×1024) is taken from V3r3s7 with a 14 px feather: both came from the same round-3 setup and the same west reference, so the cliff sits in the same place and the lagoon edge lines up (`scripts/v4comp.py`).
- The painted train is removed by cloning the empty deck from 70 px behind it along the deck slope, inside a thin mask on the deck (`scripts/detrain.py`); the 4× crop shows a clean deck.
- `V4-nobridge.jpg`: for option (b) only, the bridge box regenerated as open water by the 360 LoRA.
- Seam step 2.7 vs 9.3 inside; zenith clean.

## Moving train: (a) sprite vs (b) 3D — recommendation (a)
See `train/README.md` and `train/shots/compare.jpg` (real GPU, Radeon 780M; flat 1600×1000 and IWER Quest 3 VR).
- (a) a side-view train sprite (FLUX.2 klein 4B, Apache-2.0, keyed to alpha) on a ribbon along the hand-measured deck, facing the viewer around the track axis, sitting on the deck, hazed to match the painting; 25 s crossing, returns. It matches the painted style; at 120–600 m the stereo difference is <0.03°, so a flat sprite is not detectable in VR; one 58-vertex ribbon and one texture.
- (b) low-poly deck, 19 pylons and a 3-car train over the bridge-less panorama: clean but visibly CG next to the painting, ~10–15k triangles; needs texturing and painted-style lighting to match.
- Scale note: the painting reads as if seen from ~10 m above the lagoon, so the prototype puts the water 8.4 m below the floor; the train is 48 m long. Bringing this into the theme needs that height reconciled with the meadow (the theme's ground is y = 0).

## V4b: Derrick's review fixes (2026-12-01)
- Ghost: a translucent tower right of the cliff (x≈690–720, y≈462–504) removed by a Poisson clone of the sky to its right. Before/after: `crops/fix-ghost-before-after.jpg`.
- Wrap seam (heading S): the tree on the joint was smeared and the sky above streaked. Covered by a clone of the clean tree beside it and clean sky from 230 px left. Before/after: `crops/fix-seam-before-after.jpg`; seam check sheet `crops/V4b_seam.jpg`. Script `scripts/fixv4.py`.
- **Standing seam check** (`scripts/seamcheck.py`): after a panorama is applied to the skybox, look at the wrap joint at heading S, fov 30, pitch +15/0/−15, and compare the colour step across the joint with neighbouring columns per row band. Part of every panorama change from now on.
- **No humans or animals** (new rule for all themes): V4b's horizon band was checked at 3×; none found. The theme's fish are being removed in the integration.

## V4c: seam and sky regenerated (2026-12-01)
Derrick saw two problems in V4b: the cloned trees and patch edges on the seam, and cirrus fanning out from the zenith above cumulus near the horizon.
- **Seam:** V4's wrap joint (rolled to mid-image) was painted green over 280 px × 260 px and regenerated with the wrap-aware 360 LoRA, then pasted back with a 10 px feather. It is one painted landscape, with no copies and no rectangles. Before (V4b) and after: `crops/fix-v4c-seam-before-after.jpg`.
- **Sky:** everything above 22° elevation was painted green and regenerated from the cumulus below it, with a cumulus-only prompt. Before and after: `crops/fix-v4c-sky-before-after.jpg`. Scripts: `scripts/v4c_prep.py`, `scripts/v4c-*.json`.
- **Standing checks** (also in the theme kit checklist):
  - The seam sheet must show no duplicated objects and no patch rectangles. Fix seams by re-outpainting, never by cloning.
  - The cloud type must stay the same from the horizon to the zenith.

## V4d: ghost tower removed again (2026-12-01)
V4c was regenerated from V4, so the translucent tower right of the cliff came back. It is removed again with a Poisson clone of the sky beside it (`crops/fix-v4d-ghost-before-after.jpg`). Every later panorama step must start from the cleaned image.
- **Standing check:** no transparent or partial buildings. Inspect the skyline at 4x for see-through or cut-off towers.
