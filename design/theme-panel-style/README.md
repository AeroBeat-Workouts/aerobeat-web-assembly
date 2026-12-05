# Theme panel style mockups — round 2

This review page proposes borders for the shared Home v2 panel, shown on existing theme scenery. It does not change the game or approve a final theme, shader, performance result or game golden.

## What to compare

- Aqua: glass-bubble reference.
- Winter Holidays: twinkling Christmas lights or peppermint candy.
- New Year's: gold sparkle or coloured confetti.
- Frutiger Aero: white glossy edge or chrome/cobalt. **Original white** and **Current dark (Home v2)** sit side by side on the same Aero environment. Aqua remains available below.

The two Aero fills are Layouts' shared Light/Dark Home token sets, not a claim about the chronological history of the Aero shader. Coordinator434 clarified this comparison for Derrick on December4 at19:09. Borders are newly proposed canvas illustrations, not existing game materials. Only Christmas lights animate; Pause twinkle and reduced-motion preference stop the animation.

## Source and fixed structure

`panel.js` retains Layouts'19part geometry from `menu-layouts@25d86124350f47f81d7646d5328d8ebcd0df9e41`, `design/menu-layouts/src/screens-home-v2.js`, `workouts()`/`chevron()` and `src/kit.js`. Every palette and border uses the same760×650 panel, nine176×120 cards, three title plates and six44×44 arrows. Border decoration stays inside the original10px edge, clear of the arrows and text.

Current shared paint comes from Layouts `eb43f51741c951a901cc9048802691b78c498463`, `src/palette.js` and its `COVER_SCRIM`:

- Light Home fill `#F6F9FC`, ink `#0B4566`; Dark fill `#0B4566`, ink `#F6F9FC`.
- Every card has the same translucent dark cover layer: `#0B4566` at75%, title/owner ink `#F6F9FC`, opaque dark footer. It never follows the theme's lighter mat.
- Worst-case white cover art gives4.811:1 analytic title contrast. The browser check conservatively rounds the backing brighter and verifies at least4.5:1. This is not a claim that antialiased glyph edges themselves have that contrast.

Winter and New Year's retain their existing theme palette direction. No extra January themes, humans, animals or developer text are introduced. Common abstract cover art avoids character imagery. Aqua Sans is TeX Gyre Heros under the bundled GUST font license.

## Real backgrounds and limits

`environments.js` selects actual existing theme assets. Aqua and New Year's use clean rendered scenery captures. Winter and Aero use their actual current approved panoramas, displayed as static crops rather than spherical camera renders. This is real theme imagery, not camera-projection parity with the game. Exact asset origins and known capture limitations are in `environments/README.md`; no new panorama was generated. Both Aero panels use the same image and framing.

## Validation and publication

No build or dependency install is needed. The existing checker is `node tools/theme-panel-style-check.mjs` from the owning repo. It drives all six border selections on desktop/phone, asserts unchanged geometry and universal dark card paint, checks title contrast over worst-case art, observes real twinkle/pause, verifies actual background images and captures twelve screenshots. With `THEME_PANEL_URL` it also follows the public panel→Index→Theme panel styles→panel journey. Evidence is review-page proof, not installed-game or physical-device acceptance.

Sole publisher: bsgen Lead6364. Same target `/review/theme-panels/`, same **Theme panel styles** index entry. Publish only this static closure; do not overwrite Home v2, the game, or other review pages. README files are source documentation and need not be public.
