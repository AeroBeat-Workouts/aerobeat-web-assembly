# Theme panel review: browser result

The proposed static page renders Aqua beside Winter Holidays, New Year's or Frutiger Aero. It reuses one extracted Home v2 panel component from Layouts25d86124350f47f81d7646d5328d8ebcd0df9e41. No additional January themes were approved in the inspected project plans.

## Actual check

`node tools/theme-panel-style-check.mjs` completed with exit0 on December4 around16:30 ET. It served the actual static files over an ephemeral local HTTP server, loaded the real Aqua Sans fonts and exercised all three theme buttons in Chromium. The browser and server closed in the check's finally block.

- Four token sets return identical19part geometry: one panel,9cards,3title plates and6arrows.
- Panel760×650; cards176×120 with20px horizontal gaps and210px row step; card centres604/800/996 and330/540/750; arrow centres468/1132.44px arrow targets give26px outer inset, meeting the source24px minimum.
- Six actual full-page screenshots cover desktop1440×1000 and phone390×844 for all three comparisons. No horizontal overflow; one selected theme; Index target `../`; zero page/console errors.
- Token text/backing contrast checks pass. Minimum supporting-text ratio6.746:1. New Year's decorative gold falls back to midnight ink for the selected check icon. The common opaque panel is the row-title backing; card titles, footers and arrows have opaque backings.
- Parent opened all six PNGs: no people, animals, developer text, clipping or per-theme layout differences observed.

`report.json` records the actual parts, contrast ratios and screenshot paths. These are local review-page results, not installed AeroBeat, WebXR, physical headset, performance or human visual approval.

## Explicit adaptations and limits

This is a static representative ready/three-row/wide/zero-scroll panel, not the full Home application. The actual common positions, sizes, rounded silhouettes and type baselines are retained. Offscreen cards, scroll/navigation services and the WebGL lifecycle are intentionally omitted. Common scenic cover art and a music mark replace source fixture covers/avatar marks; all variants use those same substitutions. Opaque text backings satisfy the current assignment.

The finishes illustrate material direction in2D, not physically accurate reproductions of game shaders. Winter uses deep-blue frost/white edge; New Year's champagne enamel/gold edge; Aero cloud backing/blue edge. The opaque Aero adaptation avoids the old white-on-translucent-glass contrast issue without reintroducing rejected dark per-line blobs. These adaptations await Derrick's review. No new accepted product golden or whole-theme approval is claimed, and no pixel-similarity score against a different material is used as acceptance.

## Publication

Pending Coordinator434 GO and bsgen's additive publication to `/review/theme-panels/` with the **Theme panel styles** index button. Only the folder closure is publishable; evidence and this assessment are not public-site files.
