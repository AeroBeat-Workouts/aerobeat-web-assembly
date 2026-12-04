# Home v2 theme panel style review

Status: APPROVED bounded mockup assignment, relayed by Coordinator434 December 4, 2026 at16:20 ET.
Owner: Theme-kit Lead92. Bead: `aerobeat-web-assembly-gmkjl` (claimed). Existing theme-kit acceptance and human gates remain unchanged.

## Current decision
Reuse Layouts' actual Home v2 centre-panel structure, varying only theme colour, border/outline and material tokens. Publish one review page through bsgen with an Index button. No product integration, layout redesign, humans, animals or developer text. All text/icons have contrast backings.

Next check: acquire exact pinned component and approved theme palette inventory, then render matching panels. Layouts supplied read-only worktree `../aerobeat-web-assembly-menu-layouts`, branch `menu-layouts`, revision `25d86124`. Current source is `design/menu-layouts/src/screens-home-v2.js` (`workouts`, centre760×650,24px minimum inset, arrows468/1132, three176×120 cards per row) and `src/kit.js` for materials. A palette refactor is in progress upstream; do not edit that owner's files.

## Tasks
1. DONE — Source handoff and approved theme inventory. Layouts full pin25d86124350f47f81d7646d5328d8ebcd0df9e41 independently verified. Inventory worker found only Frutiger Aero, Winter Holidays and New Year's beyond Aqua; no separate January approvals. Existing palette/material direction is not approval of these Home adaptations.
2. DONE — Separate `design/theme-panel-style/` page, one common extracted static renderer. Shared19parts: panel,9cards,3title plates,6arrows.760×650 crop; card176×120/20gap/210rowstep; arrows468/1132 and26px real inset. Common abstract coast covers and music marks avoid people/animals. Parent removed unnecessary per-line row-title blobs; the opaque whole panel itself is the backing. New Year's decorative gold never becomes low-contrast icon ink: selected check falls back to midnight.
3. DONE — Actual Chromium job151 EXIT0, collected: four token variants return19identical parts;6actual desktop1440×1000/phone390×844 captures;0horizontal overflow/page/console errors. Token-pair contrast minimum6.746:1 (not sampled rendered-glyph contrast). Parent opened6PNGs. Read-only QAac1 independently opened all6 and compared exact source blob6736b727b4955e3ba83ea58e074f822a835dca42 against pin25d86124: GO, no blocker. Source owner HEAD advancedcd6cb75, but that component blob is unchanged. Evidence `.ui-fidelity/evidence/theme-panel-style/assessment.md` and `report.json`. This is review-mockup evidence, not installed/gameplay/physical acceptance.
4. IN PROGRESS — Push frozen source, obtain Coordinator434 GO, then publish through bsgen; verify served page and Index link. Target `/review/theme-panels/`, index label **Theme panel styles**. Preserve other pages and ordinary Git index/HEAD. Source/publication pins will be recorded below.
5. DONE — Folder README explains source pin, allowed token seam, styles and review-only status; no unrelated public docs changes.

## Scope and acceptance
Design proposal, not an already-approved new product golden. Home v2 source is structure truth; style proposals await Derrick. Native acceptance owner Lead92, row `home-v2-theme-panel-mockups`, adds one approved required row (16→17); prior16rows and12passes are unchanged. Current whole-session calculated count12/17; report original scope12/16 separately from this bounded page. Build label remains existing theme-kit set; row result will pin the exact new mockup source independently. Browser screenshots and actual checks support completion of mockup delivery only.

## Operational notes
Shared main is dirty (ahead12/behind280 observed16:20). Preserve normal HEAD/index and foreign changes. Previous published theme-kit review remains untouched.
Memory search failed16:22 with read-only filesystem error on private memory audit; use repository truth, no memory write/rebuild or workaround in this slice.
Timer remains hourly; old dependency wait is superseded by active panel assignment.
Read-only palette inventory worker `ac1a014c-a1bf-4bfb-a9a5-c7f075fea332` verified running in direct-child catalog16:23. Parent owns integration and publication. Common renderer coder `6f3bbc96-357b-47d5-90fc-73ac1247e99d` verified running16:24, owns only `design/theme-panel-style/panel.js` and optional extracted source. Parent owns page, tokens, validation and publishing.
