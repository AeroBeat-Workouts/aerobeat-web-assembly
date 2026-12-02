# Licence

## Theme code

Licence pending. Do not publish or redistribute this theme as a released package until the AeroBeat web licence decision is recorded.

## Third-party assets

| File | What | Source | Licence |
|---|---|---|---|
| `fonts/selawk.woff2`, `fonts/selawksb.woff2`, `fonts/selawkb.woff2` | Selawik Regular, Semibold and Bold: Microsoft's open, metric-compatible fallback for Segoe UI, the Windows Vista/7 system face | GitHub `microsoft/Selawik`, release 1.01, `Selawik_Release.zip`: https://github.com/microsoft/Selawik/releases/tag/1.01 | SIL Open Font License 1.1, Reserved Font Name "Selawik". Full text: `fonts/SELAWIK-OFL.txt` (from the repo's `LICENSE.txt`) |
| `assets/sky/frutiger-aero-360-V4d.jpg` | The 360° sky panorama (V4d, approved) | Generated for this project with FLUX.2 klein 4B and a 360° panorama LoRA; painted train and a ghost tower removed, wrap seam and upper sky regenerated with the LoRA; Lanczos 2× upscale (`aerobeat-web-assembly/design/theme-concepts/frutiger-aero-360-v4/`) | Models: FLUX.2 klein 4B Apache-2.0; 360° LoRA Apache-2.0 |
| `assets/train/train.png` | The monorail train's side view (alpha) | Generated for this project with FLUX.2 klein 4B (`aerobeat-web-assembly/design/theme-concepts/frutiger-aero-360-v4/train/`) | Model: FLUX.2 klein 4B Apache-2.0 |
| `assets/cards/`, `assets/cards-recommended/` | Scenery cards | FLUX.1-schnell concept images generated for this project; cutouts by BiRefNet | Apache-2.0 / MIT |

Everything else is procedural and built in code at startup:

- One GLSL shader draws the panorama sky and ray-casts the meadow and lagoon detail over it.
- Canvas 2D paints the hot-air balloons, the daisy / buttercup / grass-tuft atlas (where no card is used) and the panel content (cover art and Selawik type).
- GLSL shaders draw the frosted-glass panels and the Play gel, the waterfall, ripples, the ambient soap bubbles with their pop (droplets and ring) and the wrist dew drops.
- The water noise texture is built from periodic sines.

## Not included here

- Playlist names, song names and covers are content supplied by the game at runtime (the demo uses the prototype BeatSaver playlists from `aerobeat-web-assembly/design/hand-ui/assets`).
- PlayCanvas (MIT) is a development dependency; the menu runtime passes it to the theme.
- `iwer` (Immersive Web Emulation Runtime, Meta, MIT) is a test-only development dependency used by `tools/xr.mjs` to emulate a Quest 3; it is injected into the test page and never shipped.
