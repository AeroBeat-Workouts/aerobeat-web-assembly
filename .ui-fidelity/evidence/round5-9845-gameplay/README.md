# Pause and Between VR — required current-build fidelity evidence

## Decision

**Gameplay fidelity is NO-GO: ordinary XR Pause is missing the approved glass playlist and control layout.** This is a valid observed structural failure, not a screenshot-only guess or a blank-capture invalidation. Between's measured shared layout is **GO WITH FOLLOW-UPS only**, with the approved incoming-countdown differences and unknowns retained. Neither is a full gameplay fidelity PASS. Bead `aerobeat-web-assembly-zffk.3.23` remains open for parent review.

Authority: active `.plans/2026-12-02-round5-real-menu.md`, registered structural `pause` and `between-stats-a`, original source `810b438a658032a76ecb5c4f4aae176bb31f3aec`, `index-CCDNW_zl.js`, revision1. Both pairs1280×800/DPR1/XR. Geometry/radius±1px, asserted colors exact, existing5%/strict max-channel>40 unchanged. No mask, crop, alignment, resize, reference rewrite or new comparison framework.

## Valid actual boundaries, not acceptance by functional count

Only completed `.tmp/integration-e2e/local-20261204-094604/` runtime files were consumed: the two requested PNGs and original observations, plus its metrics/native JSON. Metrics identify built **9845aab5**, test **1e24c269**,177/177 successful journey assertions in363s and no page errors. That functional run does **not** prove Pause's approved presentation.

Same-load observations bind the PNG SHA/bytes, kit/menu/route/part IDs and viewport. Native probes21/22 corroborate labelled `between-paused` / `paused`, guest, XR true, `paused_manual`, one XR request and zero ends. Ordinary Pause actually has route null and both menu-part arrays empty, while the nonblank image shows the stock dark native instruction HUD. This is not a failed navigation or a claim that the observer measures that native HUD's own geometry/paint. It demonstrates the approved menu presentation was not mounted; the screenshot confirms it was not merely hidden behind another glass surface.

Parent reports C4 owner release53:13.346854, native verification53:33, Center complete53:44 before first read53:47. No new runtime or hardware action was performed.

| Pair directory | Original actual PNG bytes / SHA256 | Original reference PNG bytes / SHA256 |
|---|---|---|
|`between-vr/`|680183 /7339bfa510e079e28a43cc1b1b2f355ed815555587cb84db8ceeab543166ae8f|735825 /9c5b8125dce8beea0fb31fb4f9aead4c6726b16c5e270e4cb20a7777af586cc3|
|`pause-vr/`|687080 /ab3a3eff47e5f87d5be9a865245e163acb8ed23687329ec1f10b32e07755c0f1|736914 /a27b259236e36d282c4b8d079f91d1f78dd9752b252c438878f25b2ee0512046|

All original metadata paths/hashes/bytes and exact probe source pointers are in each `pair-context.json`. Twelve copy/original bindings cover ten distinct original files (metrics/native shared). Original copies are ignored locally; nothing was relabeled or edited.

## Measurements and concrete findings

All1,024,000 pixels retained per pair; pixel drift advisory under structural tier, not a percent-based failure or pass.

| Pair | Any RGB difference | Existing max-channel>40 | Listed regions >2px | Tiny regions / pixels |
|---|---:|---:|---:|---:|
|Between|1,021,578 =99.7634765625%|371,502 =36.2794921875%|1,302|967 /1,369|
|Pause|1,021,615 =99.76708984375%|390,243 =38.10966796875%|1,279|1,019 /1,383|

Every region's bounds/count/frame and bounding-box percentages are in `metric.json`. The largest region in both is282/200/734/600, with221,300 Between pixels or244,006 Pause pixels. It spans real blades/world and UI differences, not an isolated missing-UI mask. No projected-region attribution is fabricated.

**Between:** shared panel800/430/720/460/depth1.6, Resume550/720/220/70 and Exit1060/720/240/70 retain native layout; Canvas shell/font/paint and role text positions match. Actual button depth is null/UNKNOWN, not reference1.75. C4 Dec3 10:50 delta is explicit: real incoming3-count, paused cancelled count/em dash, Resume starts a fresh3, Start Now hidden, unknown stats blank, actual outgoing Mantra/Song complete. Actual incoming Animal I Have Become, Rock Arena and2of4 are not forced to mock Blue Horizon/Morning Mix/2of20. Mock stats switch is N/A. These do not authorize an invented rest/skip system.

**Pause:** approved pause-panel560/470/720/620, the six-button column (Resume, Restart song, Calibrate, Recenter, Exit VR, Exit workout), Music/Sound effects rows and playlist/seek presentation are absent. Native stock A/X resume, stick-click recalibrate and B/Y menu text is not the approved controls. All21 reference parts are retained in the inventory;17 presence failures describe observed missing roles. The reference fifth-song row and three pagination parts are content-conditional N/A for the actual four-song playlist, not fabricated additional blockers. Literal mock score/song values are not required actual data. The missing core panel/controls alone establish NO-GO.

Each state has `token-parity.md/json`, `native-geometry.json` and complete source-indexed `paint-inventory.json`. Between218 rows include158 property matches,19 approved-delta rows,13N/A,5content residuals and23UNKNOWN. Pause446 rows include17 presence failures,204missing-UI properties,52N/A and173UNKNOWN. **Property counts are not acceptance counts or percentages.** Palette inventories are actual observed Canvas fields, not automatically matched semantic suppliers. Native stock HUD exact color, font and geometry are UNKNOWN; no black hex is inferred from pixels or Aqua runtime suppliers.

## Residuals, next owner and simplest path

Each `residual-deltas.json` contains seven explicit entries. Real controller blades/ray, runway, cubes and browser Exit VR remain unmasked. Between's card is projected lower and partly crossed by blades; native shared layout matches but pose/camera matrices and matching world phase are unmeasured. Cause stays UNKNOWN. Selected fallback, native mesh/material suppliers and gradient stops stay UNKNOWN, not PASS.

Between bracket828.2999992370605ms changes only three public uHover/uProg values, retained exactly in context. Pause bracket834.4000005722046ms has unchanged empty parts. Before explicitly awaited fonts, after did not await again; both loaded/CSS flags true. These observations are not atomic GPU/world frames or native shader freeze.

Obvious owning integration boundary, from bounded source inspection: `src/integration/round5-gameplay.js` already exports `renderPaused` with XR-specific layout/actions. `src/integration/app.js` owns mounting and only grants mounted Between the native-HUD presentation replacement. `src/index.js` already exposes `AeroGame.setHostedXrHudVisible(visible)`; it controls presentation, not input or the missing glass UI. **Simplest next scoped product work:** parent can bind the existing approved Pause renderer through the existing host and supported native actions, then exercise the actual corrected build. Do not add a parallel Pause renderer, new SDK pin/API or merely hide the native HUD without mounting its replacement. This is a handoff, not a source change or expanded implementation assignment.

## Artifacts and validation

Each pair contains reference/actual originals, exact raw diff,4x display diff, reference-left side-by-side, reference|actual|4x three-panel composite, numeric metric/regions, sourced parity, geometry/paint inventories, bindings, result and residual list. `summary.json` is the two-state index.

Existing c0b-primary RGB ImageChops operations and historical a232 pure four-neighbour function were reused; no historical output loop executes. `validate-offline.py` checks original bytes, source pointers/values, native probe binding, artifact presence, independent raw pixel counts, complete region accounting, image dimensions and owned whitespace. See `validation.md`. All changed files are inside this new directory. No product/docs/reference/driver/SDK/memory edit, browser/fleet/auth/API, stage, commit or pin change. Parent owns QA, tracker, source correction, actual regression and C4 report.
