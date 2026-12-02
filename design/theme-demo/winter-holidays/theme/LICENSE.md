# Licence

## Theme code

Licence pending. Do not publish or redistribute this theme as a released package until the AeroBeat web licence decision is recorded.

## Third-party assets

| File | What | Source | Licence |
|---|---|---|---|
| `fonts/selawk.woff2`, `fonts/selawksb.woff2`, `fonts/selawkb.woff2` | Selawik Regular, Semibold and Bold | GitHub `microsoft/Selawik`, release 1.01: https://github.com/microsoft/Selawik/releases/tag/1.01 | SIL Open Font License 1.1, Reserved Font Name "Selawik". Full text: `fonts/SELAWIK-OFL.txt` |

| `assets/sky/winter-holidays-360-4k.webp` | The 360° panorama (W4s16 v2), 4096×2048, lossy WebP q90 from the lossless 4096 master | Generated for AeroBeat in `aerobeat-web-assembly/design/theme-concepts/winter-holidays-360/` (Bead `aerobeat-web-assembly-tq9k`) with FLUX.2 [klein] base 4B (black-forest-labs) and the nomadoor/flux-2-klein-4B-360-erp-outpaint-lora; the v2 fault fixes are latent inpaints with the same models (Bead `aerobeat-web-assembly-upra`, log in `design/panorama/`) | Both models Apache-2.0; the output is AeroBeat's own art. Listed in `theme.json` `provenance.models` |
| `assets/preview.webp` | The theme picker preview | A screenshot of this theme's home screen (`tools/preview.mjs`) | As the theme |

Everything else is procedural and built in code at startup:

- GLSL shaders draw the fallback blue-hour sky (gradient, afterglow, stars, the spruce treeline), the floor, the chimney smoke and window twinkle, the snow ground and its drawing grooves, the aurora, the snowfall, the snowflake ornaments and their pop, the frosted panels and the wrist marker.
- Canvas 2D draws the panel content (cover art and Selawik type).

## Not included here

- Playlist names, song names and covers are content supplied by the game at runtime (the demo uses the prototype playlists from `aerobeat-web-assembly/design/hand-ui/assets`).
- PlayCanvas (MIT) is a development dependency; the menu runtime passes it to the theme.
- `iwer` (Immersive Web Emulation Runtime, Meta, MIT) is a test-only development dependency used by `tools/xr.mjs`; it is injected into the test page and never shipped.
