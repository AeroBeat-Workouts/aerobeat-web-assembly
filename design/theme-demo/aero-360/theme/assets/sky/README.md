# Sky panorama

`frutiger-aero-360-V4d.jpg`: the theme's 360° sky, a 4096×2048 equirectangular panorama. North (the
direction the athlete faces) is the image centre, east is to the right, south is at both edges.

**V4d, approved by Derrick.** It is V4 (made in `aerobeat-web-assembly/design/theme-concepts/frutiger-aero-360-v4/`,
see its README) with the wrap seam re-outpainted with the 360° LoRA, the sky above 22° regenerated as cumulus,
and a transparent ghost tower right of the cliff removed. Below 22° up it is the same picture as V4b, so the
measurements of the cliff, the pool and the monorail deck carry over. The painted monorail train was removed
too: the theme draws a moving train on the painted bridge (`src/monorail.js`). No humans or animals appear in it.

Generated at 2048×1024 with FLUX.2 klein 4B (Apache-2.0) and a 360° panorama LoRA (Apache-2.0), then
upscaled 2× with Lanczos. Swap the picture by changing `PANORAMA` in `src/index.js`, run the seam check
(`python3 tools/seamcheck.py <pano> shots/seam.jpg`: heading S, fov 30°, pitch +15°/0°/−15°) and look at the
sheet, and re-measure `SUN`, `CLIFF`, `POOL` and the monorail deck (`DECK`, `FEET` in `src/monorail.js`).
