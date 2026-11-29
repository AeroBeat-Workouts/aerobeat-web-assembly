# Menu themes: shared contract, theme repos, asset pipeline

Status: APPROVED by Derrick 2026-11-29. Owner Pico (session 43415b9f). Builds on the design exploration in `.plans/2026-11-08-playlists-and-hands-mode.md` and `design/style-comps/`.

## Outcome

AeroBeat menus support swappable themes. Every theme shares the same screens, targets, interaction rules and flow; a theme only changes how things look and move. Themes are easy to add, create and choose. Frutiger-aero is rebuilt with realistic assets from the agent asset pipeline.

## Decisions

1. **One shared theme contract** lives in `aerobeat-web-contracts`, next to the existing `aerobeat/theme_descriptor`. Menu code calls the theme only through it.
2. **One repo per theme** (for example `aerobeat-theme-helvetica-aqua`, `aerobeat-theme-frutiger-aero`), holding the theme's code and assets. Large binaries use the existing S3 mirror pattern.
3. **Shared, not themed:** hit planes, the two-wrist overlap-and-hold rule, the resting-wrist safety gate, screen flow, wrist-to-screen alignment, resize/rotation fitting.
4. **Themed slots:** backdrop; one visual per target role (hero, recommendation, secondary, primary action, song item); hover, arming progress and selected states; the one show/hide motion; wrist marker; type and palette; UI audio (later).
5. **Older Godot-era repos** (`aerobeat-environment-*`, `aerobeat-template-environment`, `aerobeat-asset-core`) are reference only. Expect a rewrite for the web era rather than reuse.
6. **Order:** extract the contract and port helvetica-aqua first (few assets, cheap proof); then rebuild frutiger-aero through the asset pipeline.
7. **Asset pipeline routing:** glass, water, sky = shaders; hard surfaces = simple meshes; distant organic and architectural scenery = splat-baked impostors; live Gaussian splat only for at most one hero object per screen, with an impostor fallback. Spark time is requested from the Spark Center Coordinator (chip session 0c20067c).
8. **Asset approval:** concept renders go to Derrick in batches (contact sheets of 6–10) for approve/reject before 3D work.

## Slices

1. **Contract + helvetica-aqua port.** Define the theme contract and the shared menu runtime; move helvetica-aqua onto it in its own repo; prove behaviour is unchanged (wrist alignment 0 px, flow script, capture).
2. **Frutiger-aero on the contract**, with its current procedural assets, proving a second theme plugs in unchanged.
3. **Frutiger-aero asset inventory and concept batches** for approval.
4. **Asset production** of approved concepts through the pipeline; swap in and screenshot-check.
5. **Theme selection** in the game (choose a theme), plus documentation of how to create a theme.

Each slice ends with docs updated, work committed and pushed, and a link for Derrick.
