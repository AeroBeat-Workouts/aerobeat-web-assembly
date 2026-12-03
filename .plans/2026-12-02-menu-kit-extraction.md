# Extract the approved menu kit

Status: APPROVED, EXECUTING. Derrick approved round5 via Coordinator at19:04 ET, December2; Layouts explicitly supplied the final green pin at19:41. Source: `810b438a658032a76ecb5c4f4aae176bb31f3aec`, bundle `index-CCDNW_zl.js`. The extraction gate is cleared.
Owner: menu themes Lead `f68f86c2`. Bead: `aerobeat-web-assembly-j1w4`.

## Current decision and next check

Final baseline evidence: actual full public363 passed756/0 at19:32:55; all72 current flat/IWER356 checks passed; affected public370 captured5states/10images, with framing/chip bounds passing. Owner verified all QA processes/ports stopped19:35:54. Documentation handoff is `c93d58d392d962d91b1bd2dea00449cd64822d77`; approved source remains810b438. Current affected images are in project `.review/menu-layouts-CCDN-public-20261202`. Older144images/16diffs are explicitly7Qq illustrations, not repinned production goldens.

Next acceptance check: actual `createMenu` + production kit + Aqua/neutral, native input/lifecycle, then pinned-reference captures. Core/drawing and source regressions are ready from worker d1a41398; parent added neutral rendering, public export, real target removal and destroy-unsubscribe. Contracts5b6e536 and Aquaad53b0e are pushed. Source tests are not visual acceptance. Worker37ae57bc prepares the focused browser journey; Theme-kit/QA53 has Coordinator approval to assist and is negotiating20:10–20:30 software capacity. No browser is started or held by this Lead.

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
