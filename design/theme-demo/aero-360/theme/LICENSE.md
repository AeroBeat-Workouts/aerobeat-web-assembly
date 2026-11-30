# Licence

## Theme code

Licence pending. Do not publish or redistribute this theme as a released package until the AeroBeat web licence decision is recorded.

## Third-party assets

| File | What | Source | Licence |
|---|---|---|---|
| `fonts/selawk.woff2`, `fonts/selawksb.woff2`, `fonts/selawkb.woff2` | Selawik Regular, Semibold and Bold: Microsoft's open, metric-compatible fallback for Segoe UI, the Windows Vista/7 system face | GitHub `microsoft/Selawik`, release 1.01, `Selawik_Release.zip`: https://github.com/microsoft/Selawik/releases/tag/1.01 | SIL Open Font License 1.1, Reserved Font Name "Selawik". Full text: `fonts/SELAWIK-OFL.txt` (from the repo's `LICENSE.txt`) |
| `assets/sky/frutiger-aero-360-A.jpg` | The 360° sky panorama (candidate A, pending Derrick's pick) | Generated for this project: FLUX.1-schnell views filled by sdxl-360-diffusion, upscaled with Real-ESRGAN (`aerobeat-web-assembly/design/theme-concepts/frutiger-aero-360/README.md`) | Models: FLUX.1-schnell Apache-2.0; sdxl-360-diffusion MIT; SDXL base 1.0 CreativeML Open RAIL++-M (commercial use allowed, with use restrictions); SDXL VAE fp16 fix MIT; Real-ESRGAN BSD-3-Clause |
| `assets/cards/`, `assets/cards-recommended/` | Scenery cards | FLUX.1-schnell concept images generated for this project; cutouts by BiRefNet | Apache-2.0 / MIT |
| `assets/splat/` | Terrarium Gaussian splat | Trained for this project (`aerobeat-web-assembly/design/splat-pilot/README.md`) | gsplat Apache-2.0; FLUX.1-schnell and Wan2.1 Apache-2.0 |

Everything else is procedural and built in code at startup:

- One GLSL shader draws the panorama sky and ray-casts the meadow and lagoon detail over it.
- Canvas 2D paints the hot-air balloons, the terrarium interior and the daisy / buttercup / grass-tuft atlas (where no card is used).
- GLSL shaders draw the glass, soap-film and gel materials, the waterfall, fish, ripples, sparkle stars, background soap bubbles and the wrist dew drops.
- The water noise texture is built from periodic sines.

## Not included here

- Playlist names, song names and covers are content supplied by the game at runtime (the demo uses the prototype BeatSaver playlists from `aerobeat-web-assembly/design/hand-ui/assets`).
- PlayCanvas (MIT) is a development dependency; the menu runtime passes it to the theme.
- `iwer` (Immersive Web Emulation Runtime, Meta, MIT) is a test-only development dependency used by `tools/xr.mjs` to emulate a Quest 3; it is injected into the test page and never shipped.
