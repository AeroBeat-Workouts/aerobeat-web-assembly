# Assets — helvetica-aqua

| File | What | Source | Licence |
|---|---|---|---|
| `assets/sky-kloofendal48-upper.jpg` | Sky panorama: the upper hemisphere of an equirect, 4096×1024 JPG (q≈4) | Poly Haven, "Kloofendal 48d Partly Cloudy (Pure Sky)" by Greg Zaal (original) and Jarod Guest (sky edits). https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky. I downloaded the 8K tonemapped JPG, kept the top half (horizon to zenith) and scaled it with ffmpeg. | CC0 1.0 (public domain), https://polyhaven.com/license |
| `fonts/texgyreheros-regular.otf`, `fonts/texgyreheros-bold.otf` | TeX Gyre Heros, a Helvetica-metric sans by the GUST e-foundry (B. Jackowski, J. M. Nowacki) | https://www.gust.org.pl/projects/e-foundry/tex-gyre/heros (`qhv2.004otf.zip`) | GUST Font License (LPPL 1.3c with a request to rename modified versions), text in `fonts/GUST-FONT-LICENSE.txt` |
| Song names and song covers | Read at runtime from `../../hand-ui/assets/data.js` (the file `_shared/content.mjs` is generated from) for the preview bubbles | BeatSaver playlists | As provided by the brief |
| Playlist covers | Loaded at runtime with `coverUrl()` | `_shared/content.mjs` (BeatSaver playlists) | As provided by the brief |

I chose TeX Gyre Heros over the installed Nimbus Sans because its GUST licence is a plain font licence, while Nimbus Sans is AGPL with a font exception. Both are metric Helvetica clones.

Everything else is procedural and built in code: torus and sphere meshes, the water slope/caustic/sparkle texture (periodic sines, generated at startup), ripple rings, droplets, wrist droplets and the portal membrane. No downloaded models or textures beyond the sky.

The `tools/` folder holds this comp's own Playwright probes (`align.mjs` for wrist alignment, `shots.mjs` for the navigation screens, `serve.mjs` as a shared static server). They are not part of the comp.
