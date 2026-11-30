# Licence

## Theme code

Licence pending. Do not publish or redistribute this theme as a released package until the AeroBeat web licence decision is recorded.

## Third-party assets

| File | What | Source | Licence |
|---|---|---|---|
| `fonts/selawk.woff2`, `fonts/selawksb.woff2`, `fonts/selawkb.woff2` | Selawik Regular, Semibold and Bold: Microsoft's open, metric-compatible fallback for Segoe UI, the Windows Vista/7 system face | GitHub `microsoft/Selawik`, release 1.01, `Selawik_Release.zip`: https://github.com/microsoft/Selawik/releases/tag/1.01 | SIL Open Font License 1.1, Reserved Font Name "Selawik". Full text: `fonts/SELAWIK-OFL.txt` (from the repo's `LICENSE.txt`) |

Everything else is procedural and built in code at startup, with no photo, HDRI or downloaded texture:

- One GLSL shader draws the sky, sun, sunburst, lens streak, flare ghosts and bokeh, the lagoon and the meadow.
- Canvas 2D paints the far-shore panorama (mountains, glass city, pavilion, greenhouse domes, treeline), the monorail and its train, the mossy cliff, clouds, hot-air balloons, dewy foreground leaves, grass blades, the terrarium interior and the daisy / buttercup / grass-tuft atlas.
- GLSL shaders draw the glass, soap-film and gel materials, the waterfall, fish, ripples, sparkle stars, background soap bubbles and the wrist dew drops.
- The water noise texture is built from periodic sines.

## Not included here

- Playlist names, song names and covers are content supplied by the game at runtime (the demo uses the prototype BeatSaver playlists from `aerobeat-web-assembly/design/hand-ui/assets`).
- PlayCanvas (MIT) is a development dependency; the menu runtime passes it to the theme.
