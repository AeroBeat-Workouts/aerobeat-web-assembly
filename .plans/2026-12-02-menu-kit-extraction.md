# Extract the approved menu kit

Status: scope approved by Derrick via Coordinator `43415b9f` at19:04 ET, December2. **Production extraction has not started. Final round5 green source pin is required first.**
Owner: menu themes Lead `f68f86c2`. Bead: `aerobeat-web-assembly-j1w4`.

## Current decision and next check

Layouts Lead `81394790` is still fixing the three Home hit areas. Its current candidate keeps the artwork unchanged and applies native inset32 only to those targets. Local physical selections passed; the complete current suite and required public rerun are not yet green. Do not extract the earlier `9cbf160`/`7Qq` candidate or treat the new `CCDNW_zl` bundle as accepted before the owner supplies the exact green commit.

The next executable step is to receive that source/API/evidence handoff, register the final fidelity reference below, then extract the smallest reusable kit. Do not start another browser or compete with the active layouts QA lane.

## Scope and ownership

- Menu themes owns `src/menu/kit/`, the optional `theme.parts` contract and neutral defaults. Extract behavior from the approved source, not imports of mockup code into production.
- Preserve the existing declarative `createKit(menu, pc)` shape where practical: stable semantic key, unique target id, add/set/redraw and explicit Back destination. Publish the bounded contract before the integration adapter is written.
- Separate shared layout/input/lifecycle from theme appearance. Implement Aqua first, then Aero. Neutral defaults apply only to the new optional kit parts; do not weaken required legacy theme roles or HUD styling requirements.
- Integration Lead `4672642e` owns `src/integration`, the kit adapter and screen-by-screen swaps. It reports no live `src/menu` edits; its source is clean/pushed at `9b7f3e9`.
- Production screen swaps additionally wait for0.1.2 shipment. Proposed0.1.3 cut: Home, playlist preview, Library, in-world Flow/Boxing and More/Settings/Account shell. Proposed0.1.4 cut: remaining Friends/MyMusic/DMCA/auth, earlier if green. These are proposed cut lines, not a release freeze or publication authorization.

The API handoff must cover lifecycle/rebind/disposal, existing native inputs, frame/navigation, text/keypad/scroll and theme tokens. Prefer current APIs and small concrete functions over a new framework. Preserve the integration privacy `5723980` and DMCA `4c92bc8` behavior; never copy fake design data, hosted-auth stand-ins, calibration bypasses or mock gameplay into production. Menu, gameplay and results remain in one theme world.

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

- Approval date:2026-12-02; revision:round5, final green commit pending.
- Canonical design frame:1600×1000. Copy the actual additional viewport/IWER definitions from the final handoff rather than inventing coverage.
- Aqua migrated states: structural layout/flow, exact declared theme colors, length/radius tolerance±1px; font fallback explicitly recorded. Capture actual/reference/diff+metric, per-token parity and residual deltas. A tighter state declared in the final design reference remains tighter.
- Aero: same approved structure/flow, its own theme appearance and tokens rather than Aqua's white/palette. Record intentional theme deltas; do not claim an Aqua pixel match.
- Neutral fallback: functional/legibility and nonblank rendering; no approved branded visual baseline is implied.
- Human gate: none added by this extraction slice. Existing Coordinator-led release/review gates remain. Material deviations from the approved baseline need Derrick's decision; a faithful implementation with the agreed checks does not need a second design approval.

Coverage inventory and native required rows will be populated with the pinned slice and concrete states before implementation. Existing desktop/HUD/preview rows remain in Lead `f68f86c2`'s native tracker; do not duplicate live percentages here.
