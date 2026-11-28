# Assets — frutiger-aero

| File | What | Source | Licence |
|---|---|---|---|
| `fonts/selawk.woff2`, `fonts/selawksb.woff2`, `fonts/selawkb.woff2` | Selawik Regular, Semibold and Bold. Microsoft's open, metric-compatible fallback for Segoe UI, the Windows Vista/7 system face | GitHub `microsoft/Selawik`, release 1.01, `Selawik_Release.zip`: https://github.com/microsoft/Selawik/releases/tag/1.01 | SIL Open Font License 1.1 (Reserved Font Name "Selawik"). Full text in `fonts/SELAWIK-OFL.txt`, from the repo's `LICENSE.txt` |
| Song names and song covers | Read at runtime from `../../hand-ui/assets/data.js` (the file `_shared/content.mjs` is generated from) for the preview bubbles | BeatSaver playlists | As provided by the brief |
| Playlist covers | Loaded at runtime with `coverUrl()` | `_shared/content.mjs` (BeatSaver playlists) | As provided by the brief |

Everything else is procedural and built in code at startup:

- The sky, sun, sunburst, lens streak, flare ghosts and bokeh, plus the lagoon and the meadow, are drawn by one GLSL shader.
- These are painted with Canvas 2D and placed as world-space plates: mountains, the glass city, the pavilion, the greenhouse domes, the far treeline, the monorail and its train, the mossy cliff, clouds, hot-air balloons, dewy foreground leaves, grass blades, the terrarium interior (moss, ferns, pebbles, daisies), and the daisy, buttercup and grass-tuft billboard atlas.
- These come from GLSL shaders: the glass, soap-film and gel materials, the waterfall, fish, ripples, sparkle stars, background soap bubbles and wrist dew drops.
- The water noise texture is built from periodic sines.

No HDRI, photo or downloaded texture is used. A procedural sky keeps the cobalt saturated and the sun exactly where the composition needs it.

The `tools/` folder holds this comp's own Playwright probes, adapted from `helvetica-aqua/tools/`. `align.mjs` checks wrist alignment, `shots.mjs` captures the navigation flow and checks sizes and gaps, `states.mjs` captures non-hero hover, arming and selected states, and `serve.mjs` is a shared static server. They are not part of the comp.
