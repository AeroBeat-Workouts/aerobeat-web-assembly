# Home v2 theme panel style review

## Round 3 — DELIVERED December4 22:04 (approved20:56)

Owner Lead92; Bead `aerobeat-web-assembly-zp4l4`. Coordinator434 relays Derrick's approval and same-URL publication GO: New Year gold gets subtle rising champagne bubbles and twinkling glints; Winter gets twinkling Christmas lights. BOTH must be real WebGL panels using the existing in-game rounded frame geometry, appropriate material, face decoration texture and time-driven shader—not CSS or continuously repainted 2D imitations.

Extension approved via434 at21:02: add three Aero proposals while retaining the two previous options: chrome-aqua bevel/slow highlight sweep, aurora edge ribbons, and clear dewy glass/lens-flare glint. All three use the same real WebGL approach, for Derrick to choose. Native row `home-v2-theme-panel-mockups` new round3 reference invalidates the old result prospectively (same17required rows).

1. DONE — Native PlayCanvas2.21.4 WebGL2 renderer uses exact Aqua roundedBox/vertex-shader sources. Gold/Winter share the static face decoration texture on the real rounded frame; shader time drives glints, bulbs and rising bubbles. Three new Aero materials are implemented. Source APIs and honest source-only mesh costs are documented. Coder `d39c908f-0804-4ee6-a1e4-fe9f2944a37e` stopped; parent owns integration. No per-ornament meshes, internal renderer RAF or per-frame texture-source uploads.
2. DONE — Three parent-managed WebGL previews, with the extra Aqua one created only when opened. Actual scenery images are inside WebGL. Nine border choices, both Aero fills, normal Pause/reduced-motion, controls and unchanged19part Home/cover paint integrated. Camera padding50 restores the earlier apparent face size. No people, animals or developer text.
3. DONE — Actual initial471 smoke and integrated489/502/509 checks passed. Focused QA `ac1a014c-a1bf-4bfb-a9a5-c7f075fea332` reopened all18 final desktop/phone captures, four motion frames and eight fidelity images: GO, no in-scope blocker. Parent then corrected a mirrored top-rail direction sign; QA confirmed source math, and rebuilt actual browser528 passed all15sets/19parts/18captures/all five animations, Pause/reduced-motion/stable source uploads/zero errors.86/86 retained token rules pass. Four advisory freeform diffs/metrics and explicit residuals are recorded, without a fabricated5% golden claim. README/cost/limitations updated. See round3 evidence assessment and direction-debug record.
4. DONE — Source `4dcce9ba9275c6d96d306180c92384c0377efa64` pushed:64owned paths, remote exact, ordinary HEAD/index unchanged. Generated upstream bundle whitespace exception is documented; tested bytes stayed unchanged. Sole bsgen published17files/4,919,221bytes at the SAME review/theme-panels/; website proof `1f4eb69e2ed7d5672c8fa3b4f77a3b00a7ed0edf` pushed. All17HTTP/MIME/no-cache/source hashes match; theme-only invalidation completed. Existing Index title/target, root and unrelated bytes unchanged. Actual PUBLIC browser565 EXIT0 at22:04:15sets/19parts/18captures/all five animations/Pause/reduced-motion/stable source uploads/86rules/zero errors, and real panel→Index→Theme panel styles→panel PASS. Native required row passes. Bead zp4l4 is closed; Dolt push completed. Final public records are separate from the frozen runtime. No further code or tests. Original manual/camera/physical/human gates unchanged. Optional idle-RAF consideration d41t5 naturally resolved/closed; unrelated optional paint branch left alone.

Continuation: await Derrick's style choice or a newly approved integration change through Coordinator434. The review is not full-game integration, physical performance or final aesthetic/golden acceptance. Final local/public reports, captures and fidelity artifacts are in the round3 and round3-public evidence folders. Do not rerun historical checks without a changed input.

### UI fidelity for the approved design revision

```yaml
ui_fidelity:
  design_truth:
    repo: aerobeat-web-assembly
    files: [.ui-fidelity/evidence/theme-panel-style-round2-public/desktop-newyear-gold-sparkle.png, .ui-fidelity/evidence/theme-panel-style-round2-public/desktop-winter-christmas-lights.png]
    approved: 2026-12-04
    revision: 3
  viewports:
    desktop: {width: 1440, height: 1000}
    mobile: {width: 390, height: 844}
  states:
    - {state: newyear-gold-webgl, tier: freeform, mockup: {file: round2-public/desktop-newyear-gold-sparkle.png}, drive: "New Year’s → Gold sparkle"}
    - {state: winter-lights-webgl, tier: freeform, mockup: {file: round2-public/desktop-winter-christmas-lights.png}, drive: "Winter Holidays → Christmas lights"}
  real_app:
    build: "native PlayCanvas bundle, existing local HTTP/browser check, then actual same public review URL"
  human_gate: none
```

Coverage: both prior-style anchors are freeform for the explicitly requested change from2D to real WebGL depth/materials/animation. They are NOT exact pixel goldens. Retain a per-token parity table, reference-versus-real diff image/metric and residual-delta list for these anchors; the diff is advisory, never a fabricated <5% parity claim. Strict existing rules independently cover the19part face geometry, source Light/Dark paint, dark covers, loaded font and actual projected footer/fill colours. All nine option states have real screenshots/control checks; five animated choices have actual shader-change/pause/no-upload checks. Three new Aero concepts have no prior approved image (new requested proposals, not missing existing screens). Their screenshots remain candidates for Derrick's choice. No extra human gate before publication:434 relayed explicit same-URL GO.

Design scope: round2 New Year gold appearance is the approved style anchor (`8ce65baf`, local/public round2 screenshots). New bubbles, real depth/lighting and twinkle are an explicitly approved design revision, not an exact old-pixel target. The other source Home layout/card paint remains rule-covered. This is a new WebGL design demonstration; no production-game parity or pixel-golden claim. Keep round2 evidence historical; update existing native row reference prospectively. Original16rows/manual/camera/physical/human gates unchanged.


## Round 2 — COMPLETE/PUBLISHED, approved December4 19:03

Owner Lead92; follow-up Bead `aerobeat-web-assembly-xrfpp`. Derrick's feedback relayed by Coordinator434 supersedes round1's generic rims and opaque playlist-title mat. Keep the common Home geometry and other-theme scopes unchanged.

1. DONE — Located actual theme panoramas/background captures and the original-white/recent-dark-blue Aero treatments. Copy only the necessary static assets into this review folder; no generated substitutes or changes to theme repos.
2. DONE — Seven distinct border treatments, all inside the existing10px edge. Common full-card dark scrim and fixed dark footer now copy Layouts' actual19:03 `COVER_SCRIM` from eb43f517. No title pill or per-theme card ink. Surface geometry remains identical.
3. DONE — Actual backgrounds integrated. Aqua reference beside Winter/NY; Aero Light/Dark beside each other on the same Aero image, with optional Aqua reference below. Coordinator434 clarified19:09 that the comparison means Layouts' Light/Dark sets, not Aero shader chronology. Exact labels: **Original white**, **Current dark (Home v2)**. Source palette blob aa749994c764f5b3dcc548a05a651a499b1f6035. No humans/animals/developer text. Winter/Aero use raw panorama crops, Aqua/NY clean rendered captures; source capture limitations documented.
4. DONE — Actual Chromium job350 EXIT0:9palette-border combinations/19identicalparts,12desktop-phone screenshots, real420ms twinkle/240ms pause, correct actual backgrounds/LightDark pixels, universal dark card paint, conservative worst-white title contrast4.779:1,0errors/overflow. Initial job346 was only a too-broad test selector matching HTML plus button; narrowed to button, no product failure. Parent opened desktopWinter/Aero+phoneNY. Focused QAac1 opened all12 and checked source/checker: GO19:18, no blocker. No auditor chain. Public Index journey remains after republish.
5. DONE — Frozen source `8ce65baf30288d2c7fbf7fdd659901bf861f95aa` pushed;31owned blobs/normal HEAD/index preserved. bsgen published13files to https://www.aerobeat-workouts.com/review/theme-panels/ with existing **Theme panel styles** Index entry unchanged. Publisher reports HTTP200/exact Git bytes/MIME/no-cache, completed narrow CloudFront `IDPAGXZGLC4PUU23S0RWXTBMMR`, root/otherpages unchanged. Actual HTTPS Chromium job367 EXIT0 at19:28:9sets/19parts,12desktop-phone captures, real twinkle/pause, all options/backgrounds/LightDark pixels/title contrast,0errors/overflow and full panel→Index→exact single button→panel journey PASS. Parent opened public desktopAerochrome+phoneWintercandy. Public evidence `.ui-fidelity/evidence/theme-panel-style-round2-public/`. xrfpp CLOSED/Dolt pushed19:30. Native round2 row PASS:13/17=76%, original12/16unchanged. Final owned records include this plan, assessment and public evidence; completion report uses the resulting commit. Public folder remains frozen. All jobs collected/children stopped. STOPverification; same goal returns to original dependency wait. No product/Home v2/runtime changes, paid work or hardware allocation.

Native acceptance owner92 uses existing `home-v2-theme-panel-mockups` row with the new round2 reference; round1 pass was invalidated, then replaced by actual round2 public proof. The row is PASS for review-page delivery only. Original16rows remain unchanged; same build label preserves their evidence and the row result pins the new source independently. Optional QA cleanup filed as `aerobeat-web-assembly-d41t5` (P4): avoid idle RAF callbacks and consider removing the unused surfaceBottom branch. No measured defect; recommend later, not a delivery gate. Round1 delivery history follows.

Status: COMPLETE/PUBLISHED bounded mockup assignment. Approved by Derrick via Coordinator434 December4 at16:20 ET; publication GO16:37; actual HTTPS browser verification passed16:45.
Owner: Theme-kit Lead92. Bead: `aerobeat-web-assembly-gmkjl` (claimed). Existing theme-kit acceptance and human gates remain unchanged.

## Current decision
Reuse Layouts' actual Home v2 centre-panel structure, varying only theme colour, border/outline and material tokens. Publish one review page through bsgen with an Index button. No product integration, layout redesign, humans, animals or developer text. All text/icons have contrast backings.

Published: https://www.aerobeat-workouts.com/review/theme-panels/ with the **Theme panel styles** review-index button. Actual public browser job173 EXIT0 at16:45: all variants and desktop/phone captures pass; panel→Index→button→panel journey passes. Public evidence in `.ui-fidelity/evidence/theme-panel-style-public/`; all6PNGs byte-identical to independently reviewed local captures. Beadgmkjl CLOSED and Dolt pushed. Next: final owned record push and completion URL to434; then stop this slice. Source `2e5e7d1592a06cb708e4581694507938f5cb5534` pushed19owned files; all blob identities and unchanged ordinary HEAD/index verified. Coordinator434 gave publish GO16:37. Layouts supplied read-only worktree `../aerobeat-web-assembly-menu-layouts`, source branch `menu-layouts`, pin `25d86124`: `design/menu-layouts/src/screens-home-v2.js` (`workouts`, centre760×650,24px minimum inset, arrows468/1132, three176×120 cards per row) and `src/kit.js`. No owner files were edited.

Optional QA cleanup accepted as nonblocking: the unused `row` style token and its redundant contrast calculation remain; actual surface/title checks also run, so no present failure is hidden. No row slab will be added merely to consume an unused token. Frozen validated public files remain unchanged.

## Tasks
1. DONE — Source handoff and approved theme inventory. Layouts full pin25d86124350f47f81d7646d5328d8ebcd0df9e41 independently verified. Inventory worker found only Frutiger Aero, Winter Holidays and New Year's beyond Aqua; no separate January approvals. Existing palette/material direction is not approval of these Home adaptations.
2. DONE — Separate `design/theme-panel-style/` page, one common extracted static renderer. Shared19parts: panel,9cards,3title plates,6arrows.760×650 crop; card176×120/20gap/210rowstep; arrows468/1132 and26px real inset. Common abstract coast covers and music marks avoid people/animals. Parent removed unnecessary per-line row-title blobs; the opaque whole panel itself is the backing. New Year's decorative gold never becomes low-contrast icon ink: selected check falls back to midnight.
3. DONE — Actual Chromium job151 EXIT0, collected: four token variants return19identical parts;6actual desktop1440×1000/phone390×844 captures;0horizontal overflow/page/console errors. Token-pair contrast minimum6.746:1 (not sampled rendered-glyph contrast). Parent opened6PNGs. Read-only QAac1 independently opened all6 and compared exact source blob6736b727b4955e3ba83ea58e074f822a835dca42 against pin25d86124: GO, no blocker. Source owner HEAD advancedcd6cb75, but that component blob is unchanged. Evidence `.ui-fidelity/evidence/theme-panel-style/assessment.md` and `report.json`. This is review-mockup evidence, not installed/gameplay/physical acceptance.
4. DONE — Frozen source2e5e7d15 pushed;434GO granted;bsgen published8file closure and one exact index button. Publisher reports HTTP200/source-byte identity/MIME/no-cache and completed narrow invalidationI7J35NCEMKXMLN1AS6QIKP1UKX, with root/otherpages unchanged. Parent public job173 passed all4variants/19parts,6captures,zeroerrors/overflow and actual Index journey. Exact URL is above. Public folder never changed after source freeze. Final record commit will not alter public source.
5. DONE — Folder README explains source pin, allowed token seam, styles and review-only status; no unrelated public docs changes.

## Scope and acceptance
Design proposal, not an already-approved new product golden. Home v2 source is structure truth; style proposals await Derrick. Native acceptance owner Lead92, row `home-v2-theme-panel-mockups`, adds one approved required row (16→17); prior16rows and12passes are unchanged. Whole-session calculated snapshot after the new page passed:13/17 (76%); original scope remains12/16 separately from this bounded1/1page. Refer to the native row for current evidence. Build label remains existing theme-kit set; row result will pin the exact new mockup source independently. Browser screenshots and actual checks support completion of mockup delivery only.

## Operational notes
Shared main is dirty (ahead12/behind280 observed16:20). Preserve normal HEAD/index and foreign changes. Previous published theme-kit review remains untouched.
Memory search failed16:22 with read-only filesystem error on private memory audit; use repository truth, no memory write/rebuild or workaround in this slice.
Timer remains hourly; old dependency wait is superseded by active panel assignment.
Read-only palette inventory worker `ac1a014c-a1bf-4bfb-a9a5-c7f075fea332` verified running in direct-child catalog16:23. Parent owns integration and publication. Common renderer coder `6f3bbc96-357b-47d5-90fc-73ac1247e99d` verified running16:24, owns only `design/theme-panel-style/panel.js` and optional extracted source. Parent owns page, tokens, validation and publishing.
