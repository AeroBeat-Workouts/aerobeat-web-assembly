# Licence

## Theme code

Licence pending. Do not publish or redistribute this theme as a released package until the AeroBeat web licence decision is recorded.

## Third-party assets

| File | What | Source | Licence |
|---|---|---|---|
| `assets/sky/new-years-360-4k.webp` | The 360° panorama (NY6s6), 4096×2048, lossy WebP q90 (`tools/pano-encode.py`) from the lossless 4096 master | Generated for AeroBeat (Bead `aerobeat-web-assembly-ue5k`; record in `design/panorama/`) with FLUX.2 [klein] base 4B (black-forest-labs) and the nomadoor/flux-2-klein-4B-360-erp-outpaint-lora | Both models Apache-2.0; the output is AeroBeat's own art. Listed in `theme.json` `provenance.models` |
| `fonts/aqua-sans-regular.otf`, `fonts/aqua-sans-bold.otf` | TeX Gyre Heros 2.004 (Regular, Bold) by the GUST e-foundry (B. Jackowski, J. M. Nowacki), unmodified, copied from `aerobeat-theme-frutiger-aqua`. Only the files are renamed, and the theme loads them under the family name "Aqua Sans" | https://www.gust.org.pl/projects/e-foundry/tex-gyre/heros (`qhv2.004otf.zip`) | GUST Font License (LPPL 1.3c, with a request to rename modified versions). Full text: `fonts/GUST-FONT-LICENSE.txt` |

The GUST Font License asks that redistributed or derived copies carry new file and font names, so the files are renamed `aqua-sans-*.otf` and the theme registers them as "Aqua Sans". The font data inside is unchanged.

## Reused AeroBeat code

- The menu's bubble system (glass ring, spheres, domes, water ripples and droplets, the wrist droplet, the pop burst) is adapted from `aerobeat-theme-frutiger-aqua` (AeroBeat, same licence as this theme), recoloured.
- `src/kit/fireworks.js` and `src/kit/common.js` are copied from the theme kit component gallery, `aerobeat-web-assembly/design/components/kit/` (branch `theme-kit-components`, commit 97f61be). `fireworks.js` has one addition, marked in its header.

Everything else is procedural and built in code: the fallback night sky, stars and generic skyline, the fallback harbour water, the terrace floor, the quay twinkle, the balloons and their pop, and the preview image (`assets/preview.webp`, a screenshot of this theme's own place with the menu hidden, made by `tools/preview.mjs`). No photos are used; the panorama above is the only generated image.

## Not included here

- Playlist names, song names and covers are content supplied by the game at runtime (the demo uses the prototype BeatSaver playlists from `aerobeat-web-assembly/design/hand-ui/assets`; the preview image shows no menu, so none of that content appears in `assets/preview.webp`).
- PlayCanvas (MIT) is a development dependency; the menu runtime passes it to the theme.
- `iwer` (Immersive Web Emulation Runtime, Meta, MIT) is a test-only development dependency used by `tools/xr.mjs`, `tools/goldens.mjs` and `tools/contrast.mjs` to emulate a Quest 3; it is never shipped.
