# Theme panel styles — WebGL review, round 3

This page shows proposed Home v2 frames using the game's PlayCanvas engine and rounded frame geometry. It is a design review, not a game release or final theme approval. Derrick approved this round through Coordinator434 on December4, including publication at the existing review URL.

## Choices

- Winter Holidays: twinkling Christmas lights, or peppermint candy.
- New Year's: gold with subtle rising champagne bubbles and twinkling glints, or coloured confetti.
- Frutiger Aero: three new animated proposals—chrome-aqua bevel with a slow white sweep, gliding aurora ribbons, and clear dewy glass with a lens-flare glint. The previous white glossy edge and chrome/cobalt choices remain available.
- Aqua remains the glass-bubble reference. Aero's **Original white** and **Current dark (Home v2)** use the same Aero background and chosen border. Aqua is available below.

The two Aero fills are Layouts' shared Light/Dark Home sets, not a claim about the history of the Aero shader. **Pause animation** freezes the shader. Reduced-motion preference starts it frozen. No CSS border animation or per-frame Canvas2D repaint drives these effects.

## What actually renders

`webgl-panel.js` loads a local PlayCanvas bundle. Each preview has three renderable objects: an actual theme-image background, the native rounded slab, and the Home face. The background and face share one quad mesh. No separate mesh is created for each bulb, bubble, ribbon or droplet.

The native slab and vertex shader are reused from the Aqua theme. Static face paint is created when a style changes. Gold and light decoration uses that texture; time-driven material effects animate the twinkle and rising shimmer. The browser changes only shader time during animation. The renderer has no animation loop of its own; the page runs one loop only while a moving choice is active, visible and unpaused.

The existing slab has7,086vertices and13,312triangles; those are source geometry counts, not measured GPU timings. The standalone comparison uses two separate WebGL scenes, plus a third only when the extra Aqua reference is opened. A game integration would reuse its existing scene and frame. This review does not measure Quest2 frametime or certify a device budget. Source pins, notices and API details are in `webgl/SOURCES.md`.

## Fixed Home structure and paint

`panel.js` retains the19part Layouts geometry from `25d86124350f47f81d7646d5328d8ebcd0df9e41`: one760×650 face, nine176×120 cards, three row titles and six44×44 arrows. New ornament stays in the existing10px edge, clear of arrows and text. Layout numbers are design coordinates before the WebGL camera projects the face.

Shared paint comes from Layouts `eb43f51741c951a901cc9048802691b78c498463`:

- Light Home fill `#F6F9FC`, ink `#0B4566`; Dark fill `#0B4566`, ink `#F6F9FC`.
- Every card has a75% dark `#0B4566` cover layer, `#F6F9FC` title ink and an opaque dark footer. It does not follow a theme's lighter surface.
- Worst-white cover art gives4.811:1 analytic title contrast, or4.779:1 with conservative8-bit rounding. This is not a claim about antialiased glyph-edge contrast.

There are no people, animals or developer labels. Cover art is abstract. Aqua Sans is TeX Gyre Heros under the retained GUST font license.

## Backgrounds and limits

The backgrounds are actual existing theme assets, now sampled inside WebGL rather than applied with CSS. Aqua and New Year's use clean rendered captures. Winter and Aero use their current panoramas, sampled with a rectilinear direction mapping. Both Aero comparisons use the same image and framing.

This does not instantiate the full theme world or its live snow, fireworks, water or camera tracking. Captured fireworks stay in their existing image. Do not treat the preview as game-camera, WebXR or whole-world parity. Exact asset origins and known capture limits remain in `environments/README.md`; no new panorama was generated.

## Build, checks and publication

From the owning repo:

- Build: `node design/theme-panel-style/webgl/build.mjs`. This reuses the existing local PlayCanvas dependency; no install or paid service is needed.
- Browser check: `node tools/theme-panel-style-check.mjs`. It exercises nine choices at desktop/phone sizes, all five shader animations, normal Pause, reduced-motion, unchanged layout, actual projected footer/fill pixels, and fixed texture-upload counts during animation. It captures18screenshots.
- Set `THEME_PANEL_URL` to test the actual public page and its panel → Index → Theme panel styles → panel journey. Set `THEME_PANEL_OUTPUT` for a separate evidence folder.

Only bsgen Lead6364 publishes. The target stays `/review/theme-panels/` with the same Index entry. Publish the frozen runtime closure and required notices only; do not change Home v2, the game or other pages. Source documentation and build inputs need not be public. Screenshots are review candidates until Derrick accepts the new appearance; browser proof is not installed-game or physical-device acceptance.
