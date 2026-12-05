# Round 2 theme panel review

Approved changes: Derrick December4 19:03 via Coordinator434; follow-up Bead `aerobeat-web-assembly-xrfpp`. Round1 evidence remains historical and is not reused as proof of these changes.

## Actual local browser result

`node tools/theme-panel-style-check.mjs`, job350, exit0 on December4 at19:16ET. Actual page, Chromium, desktop1440×1000 and phone390×844, DPR1, bundled Aqua Sans. Twelve full-page screenshots cover both border choices in each theme; Aqua remains the reference except in the direct white/dark Aero comparison.

- Nine palette/border combinations return the same19 source parts. Panel760×650; nine176×120 cards,20px gaps,210px row step; six44×44 arrows,26px actual edge inset.
- Christmas-light pixels changed over420ms and stopped changing over240ms after the normal Pause twinkle control. Screenshots use that paused state. Other border choices are static.
- All six options are selected through normal controls. Each theme loads its actual source image. Both Aero panels use the same image; their interior pixels match Light `#F6F9FC` and Dark `#0B4566`. Aqua reference expands through its normal disclosure.
- All card-title and owner paint stays dark/light identically across themes: actual sampled title-area pixels match, dark-footer pixels are exactly `[11,69,102,255]`. Shared source is Layouts `COVER_SCRIM`: dark `#0B4566` at75%, light ink `#F6F9FC`.
- Worst white-art contrast is4.811 analytic,4.779 after conservative8-bit rounding. White is the worst-case backing because source-over brightness is monotonic in each cover-art channel. This proves the solid text/backing colour pair, not every antialiased glyph pixel. Panel/secondary/arrow token pairs also meet4.5.
- No page/console errors or horizontal overflow. Local Index target is correct. Public Index journey still requires the republished page.

Geometry truth: Layouts `25d86124350f47f81d7646d5328d8ebcd0df9e41`. Revised Light/Dark and card paint truth: `eb43f51741c951a901cc9048802691b78c498463`, palette blob `aa749994c764f5b3dcc548a05a651a499b1f6035`. Coordinator434 clarified that “recent darker blue” means this Home v2 Dark set, not a newer canonical Aero shader. Labels are **Original white** and **Current dark (Home v2)**.

## Scope limits

Borders are proposed canvas studies, not final game shaders. Existing Aqua/New Year's images are clean rendered captures; Winter/Aero are actual theme panoramas shown as static crops, not spherical game-camera projection parity. Aqua's existing ignored capture has no recorded capture commit; this is documented, not invented. No new image generation or GPU allocation occurred. No people, animals or developer text are intended. This is review-page delivery, not whole-theme, installed-game, physical Quest2/3080, performance or human golden acceptance.

Independent focused QAac1: GO at19:18ET. Opened all12 real PNGs and checked page/source/checker; distinct on-theme borders, actual scenery, correct white/dark Aero labels, universal dark cards and clean responsive composition. No demonstrated blocker. Nonblocking cleanup opportunity: demand-driven animation scheduling for static/paused modes; unused optional surfaceBottom branch. Neither has a measured defect and neither changes delivery scope. Publication remains pending, same review URL via sole publisher bsgen.
