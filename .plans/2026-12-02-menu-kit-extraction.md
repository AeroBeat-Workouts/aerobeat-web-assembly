# Extract the approved menu kit

Status: COMPLETE — local-built library scope. Derrick approved round5 via Coordinator at19:04 ET, December2; Layouts supplied the final green pin at19:41. Source: `810b438a658032a76ecb5c4f4aae176bb31f3aec`, bundle `index-CCDNW_zl.js`. Installed screen migrations and release approval remain with their existing owners.
Owner: menu themes Lead `f68f86c2`. Bead: `aerobeat-web-assembly-j1w4`.

## Current decision and next check

Final baseline evidence: actual full public363 passed756/0 at19:32:55; all72 current flat/IWER356 checks passed; affected public370 captured5states/10images, with framing/chip bounds passing. Owner verified all QA processes/ports stopped19:35:54. Documentation handoff is `c93d58d392d962d91b1bd2dea00449cd64822d77`; approved source remains810b438. Current affected images are in project `.review/menu-layouts-CCDN-public-20261202`. Older144images/16diffs are explicitly7Qq illustrations, not repinned production goldens.

**The neutral library flow passes.** Source2dd21c1 passed15/15 actual browser checks, including seven visible parts and five upright labels. Parent opened the main and Premium images and confirmed readable text. The neutral bugs q0uc/8s7h are closed; the core acceptance row passes. Qualified evidence is in2e7d9d5 (`.ui-fidelity/evidence/menu-kit-j1w4-q0j3-2dd21c1/`). The Premium heading is ellipsized, not a claim that all copy is visible. Earlier failed captures remain unchanged in5651352/1df9571. The run ended21:21:18 with no owned processes left; the slot was returned early by21:25:48.

**Both theme kit checks pass at the real library boundary.** Driver0fd3efb ran one approved batch on December2,23:01:15–23:03:04ET. Aqua passed24/24 WebXR-emulator checks, then Aero passed25/25. Each candidate and terminal approved reference shows seven content-bearing parts and five upright labels. Canvas, graphics drawing buffer, XR layer and actual eye viewport all measured2560×1600, while the canonical mirror stayed1280×800/DPR1. Parent opened both native candidate images, both native references and both reference/actual/diff composites. No production appearance was changed to make the test pass.

Aqua matches all99 reference token/geometry rows; its advisory channel40 difference is0% both full-frame and in all seven named regions. Aero passes its17 own-token checks and48 reference size/root-center checks. Its25 remaining Aqua-reference differences describe intentional palette, font, content and material geometry changes. The complete difference set records2.1486328125% full-frame drift (22,002pixels) and all seven region percentages; this is not Aqua appearance approval. Genuine Aqua fonts and sky textures support the historical reference without changing Aero's active world or shader. Earlier desktop results remain accepted: Aqua83token/24coordinate rows and Aero57 own-token/geometry rows. The earlier Aero desktop world/style difference65.529125% remains advisory, not a failed branded match.

**The XR evidence finding is resolved, not waived.** The unchanged orientation guard now measures genuinely rendered framebuffer pixels: all four candidate/reference observations pass5/5 labels, with minimum observed ink98, upright F1.985294 and margin.137176 across the pairs. The old5da XR15/16 failure remains intact. New canonical-mirror orientation scores also remain raw and unqualified: Aqua1/5 and Aero4/5. There is no pixel upscaling, floor correction or threshold change. Four recorded ReadPixels-stall warnings per context are capture diagnostics, not page/module errors or performance proof. All owned Node/browser processes were gone23:03:04; QA owner returned Center's slot early23:04:21, and both guards were removed. No further remote work is authorized by that completed loan.

**Ready for Integration.** Qualified evidence6ea891939b97dd4dd7b8a084a9dc65592aa762e1 is published and verified. Its assessment and all46 unchanged raw files are under `.ui-fidelity/evidence/menu-kit-j1w4-native-reference-0fd3efb/`; QA executionj1w4.4.2.1 is closed. The native core/neutral row and `kit-aqua-parts`/`kit-aero-parts` rows in owning sessionf68f86c2 now pass; unrelated historical rows are neither removed nor restamped. Source remains core2dd21c1, contracts5b6e536, Aquaad53b0e and Aero6d13c3a, with runner0fd3efb. Public API, supplier ownership/disposal and migration guidance are in `src/menu/README.md` and the owning theme/contract READMEs. Preserve one world and one XR session across menu/gameplay/results; the standalone end/restart example is not the Integration recipe.

Continuation belongs to Integration4672642e: after0.1.2 shipment, take the approved0.1.3 root/core/headset/settings/account/privacy/full-reader cut, then0.1.4 remainder. Follow its existing screen plan and verify the installed journey there; these representative library anchors do not silently approve all72 screens. This acceptance is not physical-headset, whole-theme, human-glass or performance approval. No library code or verification remains open in this extraction slice.

Source-gate debugging report (20:05):
- **Exact observed failure:** `check:jsdoc` reports missing `// @ts-check` in kit/index.js, drawing.js, neutral.js and test/menu-kit-core.test.js.
- **Expected behavior:** new JS files meet the existing header/no-escape gate.
- **Execution path:** npm script invokes scripts/validate-jsdoc-no-any.js, which scans src/test/demo/scripts and rejects absent markers at lines33–35 before later checks run.
- **Most likely root cause:** extracted/new file headers omitted this repository marker; their first lines were read and confirm it.
- **Alternative hypotheses:** type errors or runtime defects do not produce these four literal missing-marker messages; no evidence of either from this run.
- **Why previous fixes failed:** no correction has been attempted; source-only worker tests did not invoke this gate.
- **Unknowns:** browser behavior is still untested and independent of this header issue.
- **Minimal reproduction:** run `npm run check:jsdoc` on these current files.
- **Proposed verification:** add required markers, rerun the unchanged gate and source regressions.
- **Recommended fix:** prepend standard headers; do not weaken the validator or add escape types.

Debugging record: Problem=source gate; symptom=four missing markers; cause=omitted headers; evidence=validator/first-line reads; failed approaches=none; correction=standard headers; verification=existing gate+source tests; related=three kit modules/core test; uncertainty=actual browser acceptance remains pending.

## Observed neutral rendering defect —20:26

- **Exact observed failure:** QA53 raw37/37 exited0, but neutral.png contains only the water/sky background; none of the seven content-bearing parts or labels is visible. Parent read the PNG and confirms. Aqua visibly renders all eight descriptors,83 token rows match and advisory diff is0.
- **Expected behavior:** the optional-supplier absence renders readable neutral content for all five kinds; background colors alone never satisfy that check.
- **Execution path:** createKit selects neutralParts.create, builds ShaderMaterials from neutral.js VS/FS, binds actual content textures and alpha, and registers real native targets. Native journeys pass even while pixels are absent. The capture guard checks full-frame distinct colors, so the world falsely satisfies it.
- **Most likely root cause:** neutral fragment code overrides float precision to mediump while the vertex shader retains PlayCanvas's device precision. PlayCanvas prepends precision to both stages (shader-definition-utils.js106/110/182), and its varying processor preserves the unqualified vec2 (shader-processor-glsl.js228–243). The vUv0 interface therefore has mismatched stage precision on a highp device, preventing linking. This is a supported source hypothesis, not an observed compiler-log confirmation yet.
- **Alternative hypotheses:** transforms and native bounds are live (actual callbacks and24 root coordinates were checked); textures are populated (canvas pixel samples exist). A depth issue alone cannot explain missing corner plates with depthTest=false. Shader failure is strongest; exact GL link diagnostics were not captured.
- **Why previous checks failed:** source/NullGraphicsDevice tests cannot link a real GPU program; the browser's global-color guard measures the world, not the parts. No fix has been tried yet.
- **Unknowns:** exact GL link message and corrected visible pixels. Resolve in the next authorized real browser run, not another simulated menu.
- **Minimal reproduction:** original55eaaf5 runner's neutral mode; saved neutral.png and report in project .review/menu-kit-j1w4-odi6/results-55eaaf5.
- **Proposed verification:** use the engine's common precision for both stages; rerun neutral with screenshot-region content assertions. The saved bad PNG must fail that assertion, and corrected content must be visible while native/lifecycle checks remain green.
- **Recommended fix:** remove the two neutral fragment-only precision overrides. Worker37ae57bc corrects the observed visual false-pass in the runner; parent owns renderer fix. Worker e65dbcf3 (verified running) owns Aero supplier/j1w4.5 after actual Aqua success. No new browser or capacity is held; QA53 returned the old slot early.

Debugging record: Problem=neutral rendering; symptom=live invisible parts; likely cause=GLSL varying precision mismatch; evidence=actual PNG/native results plus engine/source precision path; failed approaches=source and world-only guard; correction=common engine precision plus part-region regression; verification=next actual browser capture; related=neutral.js/menu-kit-e2e.mjs; uncertainty=compiler log and corrected visible render remain unverified. Neutral acceptance is FAIL; raw37/37 is retained, not relabelled.

## Neutral orientation residual —20:57

Corrected source995dcba actually renders all seven content-bearing parts; raw14/14 exits0 and all eight observed shader variants are ready/not failed with empty program logs. However, all five labels are vertically reflected. Parent opened the fresh neutral.png and confirms. Presence is repaired; neutral legibility and Aero clearance are NOT accepted. QA53 ran once20:52:13–35, verified no owned Node/browser at20:52:35, and returned Center early by20:54:41. The slot is closed; no reuse.

Diagnosis before the next edit: neutral FS samples uTex at vUv0 unchanged, while the proven Aqua FS_TEX samples vec2(vUv.x,1-vUv.y). Runtime texture() uploads the same caller canvas without an explicit flip override; runtime quad UV0 starts at its bottom-left. The supplier therefore needs the same vertical texture-coordinate inversion. Missing data/GL compilation/timing are contradicted by now-visible glyphs and ready shaders; changing shared drawing or global texture upload would wrongly affect the already-correct Aqua path.

Minimal fix is the neutral fragment sample's Y inversion only. Verification is a fresh actual neutral capture with native checks, plus five upright label checks against the actual caller canvas; a generic presence/ink count cannot establish orientation. Exact old raw14/14 and images remain unchanged in project .review/menu-kit-j1w4-q0j3/results-995dcba. New slot required. Debug record: symptom=all five labels reflected; cause=neutral sampler missing the established canvas Y convention; evidence=actualPNG plus working Aqua shader/runtime texture path; previous precision fix=presence restored, not complete visual acceptance; correction=local sampler Y flip; uncertainty=corrected render/label comparison not yet run.

## Scope and ownership

- Menu themes owns `src/menu/kit/`, the optional `theme.parts` contract and neutral defaults. Extract behavior from the approved source, not imports of mockup code into production.
- Preserve the existing declarative `createKit(menu, pc)` shape where practical: stable semantic key, unique target id, add/set/redraw and explicit Back destination. Publish the bounded contract before the integration adapter is written.
- Separate shared layout/input/lifecycle from theme appearance. Implement Aqua first, then Aero. Neutral defaults apply only to the new optional kit parts; do not weaken required legacy theme roles or HUD styling requirements.
- Integration Lead `4672642e` owns `src/integration`, the kit adapter and screen-by-screen swaps. It reports no live `src/menu` edits; its source is clean/pushed at `9b7f3e9`.
- Production screen swaps additionally wait for0.1.2 shipment. Proposed0.1.3 cut: Home, playlist preview, Library, in-world Flow/Boxing and More/Settings/Account shell. Proposed0.1.4 cut: remaining Friends/MyMusic/DMCA/auth, earlier if green. These are proposed cut lines, not a release freeze or publication authorization.

The API handoff must cover lifecycle/rebind/disposal, existing native inputs, frame/navigation, text/keypad/scroll and theme tokens. Prefer current APIs and small concrete functions over a new framework. Preserve the integration privacy `5723980` and DMCA `4c92bc8` behavior; never copy fake design data, hosted-auth stand-ins, calibration bypasses or mock gameplay into production. Menu, gameplay and results remain in one theme world.

## Bounded implementation contract

`theme.parts` is optional and additive to menu_theme/2. It has optional `tokens` and `create(ctx)`. Tokens are `palette` (color map), `typeface`, `soft`, `hairline` and `lockedOverlay`; absent values use neutral kit defaults. Missing `create` uses neutral geometry; a supplied but broken factory is an error, not a silent fallback.

`create(ctx)` creates one kit-owned visual supplier: `{build(options), dispose()}`. Context is the real menu context plus `menu`, `app` and `pc`. `build({inner,kind,w,h,corner,order})` attaches appearance beneath the supplied entity and returns `{plateSize:[width,height], setTexture(texture), update({alpha,hover,arm,flash,locked,accent}), setOverlay(enabled), dispose()}`. It owns its materials and cached mesh references, not the caller's texture or root entity. No shader parameters cross back into the shared core. The core owns layout, native targets, state/selection callbacks, content textures, show/hide motion, premium prompt and deterministic destruction.

`createKit(menu,pc)` returns existing add/set/redraw/remove/clear/reveal/items/tip APIs plus `dispose()` and bound `draw` helpers/tokens. `set({onSelect})` must rebind the current handler. Each part exposes its unique native target id; optional `inset` is copied to its actual hands registration, never the returned draw-state object. Repeated kits must not reuse target ids. Custom content uses `kit.draw` so palette/font are per-kit, not mutable module globals. Frame/nav/text/keypad/scroll remain declarative part compositions using native inputs and explicit destinations; no new routing or keyboard framework.

## Milestones

1. Receive final green round5 pin and evidence; record the approved reference and exact API.
2. Extract core and neutral defaults, including deterministic ownership/disposal; document and hand off the bounded contract.
3. Implement Aqua, then Aero parts in their owning theme sources. Do not hand-edit generated consumers.
4. Exercise the real `createMenu` + production kit + actual theme boundary, then support Integration's screen swaps and public journey. Commit/push owned coherent changes and update the native acceptance rows as genuine evidence arrives.

After the pin/API are stable, delegate useful independent implementation/test slices to ordinary workers. Do not commission an audit chain or implement against a provisional reference merely to keep workers busy.

## Required checks

Reuse existing project tests. Focus coverage on the actual public/runtime wrapper, not mocks that invent methods absent from `createMenu`.

- Actual descriptor consumption and neutral-default behavior on the real menu/runtime, then Aqua and Aero appearance.
- Native mouse/touch selection, shared hand/VR inputs, target overlap and unchanged resting-wrist/hold semantics. Preserve the approved Home hit-area correction.
- Redraw and handler rebinding use current values without duplicate selections. Removal/disposal releases targets, listeners, timers, entities, textures and materials owned by the kit; does not destroy theme-owned shared resources.
- Repeat mount/screen change/theme change/dispose at the real boundary. Confirm the existing one-scene and VR head-tracking rules.
- Use existing real text-fit/contrast and state captures. For the visual states, compare to the pinned baseline using the declared fidelity artifact set. A source suite, page load or hash alone is not installed acceptance.
- The installed journey belongs to the canonical integration/review build with the new adapter. Coordinate the existing publisher and authorized QA lane; no unsolicited developer page, replacement server or rollout.

Documentation includes the public kit/parts API, ownership/disposal rules, theme-author instructions, integration migration notes and relevant project docs. The owning Coordinator receives the exact build, test command/output, visual artifacts and residuals before closure.

Coverage inventory for this library slice:
- Visual anchors: neutral desktop; Aqua and Aero eight-primitive desktop and WebXR-mirror captures. Each branded anchor carries its reference, actual, diff, composite, token table, metric and residuals.
- Shared rules: five primitive kinds, h120 corner pills, root positions, content bounds and supplier ownership. These do not prove unmeasured application screens.
- Interactions: real menu targets, current callback selection, hold/rest behavior and repeated disposal; genuine emulator session entry, eye projection, controller selection and exit use the existing SDK boundary.
- Explicit gaps outside this slice: installed screen migrations, physical-headset/hand observations, whole-theme aesthetics and hardware performance. Integration and the existing separate owners retain them.

## UI Fidelity

Design truth is the conditionally approved Aqua round5 mockup, owned by Layouts. Register the final green commit and reference captures **before production code edits**. Current source location is `aerobeat-web-assembly-menu-layouts/design/menu-layouts/`; relevant files are `index.html`, `src/kit.js`, `src/screens.js`, `src/screens-account.js`, `src/screens-music.js` and `src/main.js`. Never import these screen/mock modules into production.

- Approval date:2026-12-02; revision:round5, source810b438a658032a76ecb5c4f4aae176bb31f3aec. Conditional approval is now active; provisional describes maturity, not a new fidelity tier.
- Canonical design frame:1600×1000. Copy the actual additional viewport/IWER definitions from the final handoff rather than inventing coverage.
- Aqua migrated states: structural layout/flow, exact declared theme colors, length/radius tolerance±1px; font fallback explicitly recorded. Capture actual/reference/diff+metric, per-token parity and residual deltas. A tighter state declared in the final design reference remains tighter.
- Aero: same approved structure/flow, its own theme appearance and tokens rather than Aqua's white/palette. Record intentional theme deltas; do not claim an Aqua pixel match.
- Neutral fallback: functional/legibility and nonblank rendering; no approved branded visual baseline is implied.
- Human gate: none added by this extraction slice. Existing Coordinator-led release/review gates remain. Material deviations from the approved baseline need Derrick's decision; a faithful implementation with the agreed checks does not need a second design approval.

```yaml
ui_fidelity:
  design_truth:
    repo: aerobeat-web-assembly-menu-layouts
    files: [design/menu-layouts/src/kit.js, design/menu-layouts/src/screens.js, design/menu-layouts/src/main.js]
    approved: 2026-12-02
    revision: 1
    commit: 810b438a658032a76ecb5c4f4aae176bb31f3aec
  viewports:
    desktop: {width: 1600, height: 1000}
    vr_mirror: {width: 1280, height: 800}
  states:
    - state: aqua-kit-primitives
      tier: structural
      mockup: {file: design/menu-layouts/src/kit.js, anchor: createKit}
      drive: Real createMenu plus production kit and actual Aqua descriptor; same primitive descriptors rendered by the pinned reference kit.
      selectors: {surface: canvas}
    - state: aero-kit-primitives
      tier: structural
      mockup: {file: design/menu-layouts/src/kit.js, anchor: createKit}
      drive: Same structure with actual Aero descriptor and its own tokens; intentional appearance differences listed.
      selectors: {surface: canvas}
    - state: neutral-kit-primitives
      tier: freeform
      mockup: {file: design/menu-layouts/src/kit.js, anchor: createKit}
      drive: Real menu with no optional parts supplier; exercise all five kinds and native selection/disposal.
      selectors: {surface: canvas}
  real_app:
    build: Existing browser test page plus built production menu/kit and actual theme modules; canonical integration consumer after its adapter lands.
  human_gate: none
```

Coverage inventory: representative five-kind/corner/content captures are **visual anchors**; native lifecycle, rebinding and premium callbacks are **interaction-covered**; per-part geometry, typography, palette, white-backed Aqua content and empty decorative glass are **rule-covered**. Full screen/state migration is an **explicit gap** owned by Integration, not a kit-library acceptance claim. Reuse its existing72-entry SHOTS inventory; do not create a second screen registry. No mobile approval is implied. Canvas token parity uses actual part geometry/material/tokens, not invented DOM elements. Reference and production captures must share viewport/host; keep diff+metric, token table and residual list.

Live native acceptance belongs to Lead `f68f86c2`, row keys `kit-core-runtime`, `kit-aqua-parts`, `kit-aero-parts` linked to j1w4. Library boundary evidence is local-built; full installed screen journeys belong to Integration's migration checks. Existing desktop/HUD/preview rows remain separate; do not duplicate live percentages here.
