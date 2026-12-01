# Licence

## Theme code

Licence pending. Do not publish or redistribute this theme as a released package until the AeroBeat web licence decision is recorded.

## Third-party assets

| File | What | Source | Licence |
|---|---|---|---|
| `assets/sky-kloofendal48-upper.jpg` | Sky panorama: the upper half (horizon to zenith) of an equirectangular photo, 4096×1024 JPG | Poly Haven, "Kloofendal 48d Partly Cloudy (Pure Sky)" by Greg Zaal (photo) and Jarod Guest (sky edits), https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky. Downloaded as the 8K tonemapped JPG, cropped to the top half and scaled. | CC0 1.0 (public domain), https://polyhaven.com/license |
| `fonts/texgyreheros-regular.otf`, `fonts/texgyreheros-bold.otf` | TeX Gyre Heros, a Helvetica-metric sans by the GUST e-foundry (B. Jackowski, J. M. Nowacki) | https://www.gust.org.pl/projects/e-foundry/tex-gyre/heros (`qhv2.004otf.zip`) | GUST Font License (LPPL 1.3c, with a request to rename modified versions). Full text: `fonts/GUST-FONT-LICENSE.txt` |

TeX Gyre Heros was chosen over Nimbus Sans because the GUST licence is a plain font licence, while Nimbus Sans is AGPL with a font exception.

Everything else is procedural and built in code: torus, sphere and polyhedron meshes (the glass shapes around the athlete), the water texture, ripples, droplets, bubbles and their pop, and the wrist marker. No new assets were added for the surroundings.

## Not included here

- Playlist names, song names and covers are content supplied by the game at runtime (the demo uses the prototype BeatSaver playlists from `aerobeat-web-assembly/design/hand-ui/assets`).
- PlayCanvas (MIT) is a development dependency; the menu runtime passes it to the theme.
- `iwer` (Immersive Web Emulation Runtime, Meta, MIT) is a test-only development dependency used by `tools/xr.mjs` to emulate a Quest 3; it is injected into the test page and never shipped.
