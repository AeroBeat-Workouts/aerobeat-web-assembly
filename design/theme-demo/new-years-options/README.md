# New Year's: three interaction options (proposal mock)

Bead `aerobeat-web-assembly-zzjy`, plan `.plans/2026-12-02-theme-kit-review.md` task 4.

From Derrick's flat review (December 2): the sky-click fireworks are good, but the bubbles and rings are left over from Aqua. These are three replacement ideas for the harbour at night. **They are proposals, not design truth.** Derrick picks one; only then is it built into `aerobeat-theme-new-years` as a real effect (PlayCanvas, VR, Quest budget).

Open `index.html` and switch options with the buttons or keys 1, 2 and 3 (or `#a`, `#b`, `#c` in the URL). Each option responds to clicks and taps. In every option a tap on open sky still launches a firework.

| Option | What you do | Tradeoff |
|---|---|---|
| **A · Wish lanterns** ([still](stills/a-wish-lanterns.jpg)) | Warm paper lanterns float on the harbour. Tap one and it lifts off and rises into the sky. Tap open water to set a new one down. | The calmest and cheapest option (one lit card and a glow each). It reads as a midnight wish. But it is the least energetic, and lanterns feel festival-generic more than New Year specific. |
| **B · Sparkler writing** ([still](stills/b-sparkler-writing.jpg)) | Drag in front of you to write with a sparkler ("2027", a heart). The trail glows white, then gold, then ember red, and fades in about 2 s. A tap gives a small star burst. | The most active and personal option, and the most New Year specific. Big arm movements suit a fitness game. It uses the existing draw verb (as Winter does), on a surface that always yields to the menu. The sparks are the costliest of the three and need a particle cap. |
| **C · Harbour fountains** ([still](stills/c-harbour-fountains.jpg)) | Tap the water and a small firework fountain bursts up off the surface, mirrored in the harbour. Distant ones go off on their own now and then. | The same family as the sky fireworks Derrick liked, now on the water the panorama is full of. But it is the loudest, so bursts close in front could compete with the menu. It needs a tap target on the water plane. |

## What this mock is

- A single 2D-canvas HTML page drawn over the **real** New Year's panorama (NY6s6, `aerobeat-theme-new-years/assets/sky/new-years-360-4k.webp`). `background.jpg` is that panorama reprojected to the menu's design view (1600x1000, north, 40° vertical field of view, 1.6 m eye). No new panorama.
- The menu is shown only as dashed outlines ("Menu areas" toggles them). A tap inside one does nothing but show "menu target wins", as the runtime's target precedence does.
- `stills/` are static renders of each option over the same background, made with a Python/OpenCV script. They are **not** browser screenshots of the page or of the product.
- It is not production effect code, is not built from the theme, and makes no VR or performance claim. Lantern, spark and fountain counts and costs are estimates for the eventual real build.

The bubbles and rings to be replaced live in `aerobeat-theme-new-years/src/balloons.js` and the ripples in `src/index.js`. Nothing there changes until Derrick picks.
