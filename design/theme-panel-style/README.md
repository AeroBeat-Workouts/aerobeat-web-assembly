# Theme panel style mockups

This static review page proposes Home v2 finishes for Winter Holidays, New Year's and Frutiger Aero beside an Aqua reference. It does not change the game or imply approval of a finished theme. No additional January themes were approved in the source plans.

## Shared structure

Layouts supplied branch `menu-layouts`, commit `25d86124350f47f81d7646d5328d8ebcd0df9e41`, from the separate `aerobeat-web-assembly-menu-layouts` worktree. Source: `design/menu-layouts/src/screens-home-v2.js`, `workouts()` and `chevron()`; material and text helpers: `src/kit.js`. `panel.js` retains its common centre-panel, row, card and arrow geometry for every style. This page is a representative static panel, not the full interactive Home screen or a WebXR renderer.

Only colours, border treatment and material finish vary. All text and icons have opaque contrast backings. Common scenic cover artwork contains no people or animals. Aqua Sans is TeX Gyre Heros, bundled under the adjacent GUST font license.

## Style sources

`styles.js` uses existing theme palette colours:

- Aqua: `aerobeat-theme-frutiger-aqua/src/palette.js`; ink `#0B4566`, cloud `#F6F9FC`, sunlight `#FFD978`.
- Winter Holidays: `aerobeat-theme-winter-holidays/src/palette.js`, `src/shaders.js` and README. Deep-blue frost, snow-white rim and warm gold. The content backing is opaque, unlike a scene-sampling shader.
- New Year's: `aerobeat-theme-new-years/src/palette.js` and `src/art.js`. Champagne mat, midnight ink and gold outline. The rectangular Home structure stays unchanged; this does not reintroduce bubble geometry.
- Frutiger Aero: `aerobeat-theme-frutiger-aero/src/palette.js`, `src/shaders.js`, `src/parts.js` and README. Cloud mat/cobalt ink with a light blue-tinted rim. The opaque cloud mat is a proposal for this shared panel: it does not claim the old translucent white-on-glass text passed contrast. No rejected dark text blobs or heavy navy bands are added.

Source styles are approved directions; these new Home adaptations still await Derrick's review. Materials here are static illustrative finishes, not new game shaders or physical/performance evidence.

## Validation and publishing

Serve this folder as ordinary static files. No build or dependency installation is required. The parent-owned browser check lives outside the public folder at `tools/theme-panel-style-check.mjs`; it exercises every theme, checks layout parity/contrast, records desktop and phone screenshots and verifies the Index link. Screenshots are review evidence, not accepted game goldens.

Publisher: bsgen Lead6364, after Coordinator434's GO. Requested target: `/review/theme-panels/`; review-index button: **Theme panel styles**. Only this static folder and that additive index button are in scope. Publication must not overwrite Home v2, the game, or other review pages.
