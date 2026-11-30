# Shared menu runtime (`src/menu`)

The AeroBeat menu that every theme shares. It owns screens, targets and interaction rules; a theme ([contract](../../../aerobeat-web-contracts/src/menu-theme-contracts.js)) only draws and animates. Not wired into the live game yet: `aero-game` and its UI are untouched.

Theme authors: skip to [How to create an AeroBeat menu theme](#how-to-create-an-aerobeat-menu-theme).

## What lives here

- `runtime.js`: `createMenu({ pc, canvas, theme, content, coverUrl })`. It runs the PlayCanvas app and camera and handles:
  - screen flow (home, playlist preview, library, more, back, play) and the hero's "keep holding" reward beat;
  - target registration with flat hit planes;
  - input lockout while things move, and the resting-wrist safety gate (a target that rises under a resting wrist must be left once before a hold can fire it);
  - wrist markers placed on the camera ray (`camera.screenToWorld`), so they line up at any aspect ratio and DPR;
  - resize and rotation fitting (the 1600×1000 design frame stays fully visible, and the backdrop follows the field of view);
  - content textures, drawn by the theme's `art` functions.
- `themes.js`: the theme registry and runtime theme switching (see [Choosing a theme](#choosing-a-theme)).
- `hands.js`: the two-wrist overlap-and-hold rule (moved from `design/style-comps/_shared/hands.mjs`; the comps keep their copy). Input is simulated from the mouse until pose tracking replaces `setPointer`.
- `content.js`: turns playlist data into menu content (names, counts, first three songs, cover URLs).

## Why here

The runtime is AeroBeat product composition: screen flow, input policy and content. That is what this repo assembles. `aerobeat-web-renderer` owns gameplay rendering with its own `Application` lifecycle, and `aerobeat-web-ui` owns DOM Web Components. Neither fits a world-space PlayCanvas menu. If a second consumer appears, the folder can move into its own package unchanged: it imports only PlayCanvas (passed in as `pc`) and `@aerobeat/web-contracts/menu-theme-contracts`.

## Use

```js
import * as pc from 'playcanvas';                       // 2.21.x
import { createMenu } from '@aerobeat/web-assembly/menu';
import theme from '@aerobeat/theme-helvetica-aqua';
const menu = await createMenu({ pc, canvas, theme, content, coverUrl });
menu.screen;          // { id: 'home' | 'preview' | 'library' | 'more', index? }
menu.wristCentre(0);  // marker centre in canvas CSS px (alignment probe)
menu.addTarget(name, entity, { onSelect });  // a host-owned hand target (for example a theme picker)
menu.destroy();       // removes every listener, destroys the app and releases the WebGL context
```

`addTarget` registers an extra hand target outside the theme's roles. The host builds and draws the entity (use `menu.context` for `worldAt`, `pxAt`, `entity`, `addRender`). The runtime applies the same rules as for menu targets: two-wrist hold or click selects it, it is locked while things move, and it is blocked when it appears under resting wrists. It returns live `{ hover, arm, live, blocked }` for drawing.

After `destroy()` the canvas cannot be reused (its WebGL context is released). Start the next menu on a fresh canvas; `createThemeSwitcher` does that for you.

## Choosing a theme

```js
import { createMenu, createThemeRegistry, createThemeSwitcher } from '@aerobeat/web-assembly/menu';
const registry = createThemeRegistry({ defaultId: 'helvetica-aqua' });   // remembers the choice in localStorage
registry.register(helveticaAqua);    // throws, listing every problem, if the theme fails the contract
registry.register(frutigerAero);
registry.list();                     // [{ id, name, themeVersion, typeface, palette }, ...] for a picker
registry.current();                  // the stored choice, or the default if it is unknown or invalid
registry.choose('frutiger-aero');    // remembers it (key "aerobeat.menuTheme")
registry.nextId();                   // the next theme, wrapping (a one-button picker)

const switcher = createThemeSwitcher({
  registry, container: document.body,
  start: (theme, canvas) => createMenu({ pc, canvas, theme, content, coverUrl }),
});
await switcher.show();                 // the current choice
await switcher.show('frutiger-aero');  // destroys the old menu and canvas, starts the new theme, remembers it
```

The stored id is only a hint: an id that is not registered, or a theme that no longer passes `menuThemeProblems`, falls back to the default. Switches run one at a time. The review page `design/theme-demo/index.html` runs both themes with a picker that works by mouse, touch and wrists.

---

# How to create an AeroBeat menu theme

This is the one guide for theme authors. The two existing themes are working examples: `aerobeat-theme-helvetica-aqua` (few assets, the simplest to copy) and `aerobeat-theme-frutiger-aero` (procedural scenery, ambient life, shaders built from the camera).

## What a theme is

Every AeroBeat menu has the same screens, the same twelve targets and the same interaction rules. A theme only changes how they look and move. The split is fixed by the menu theme contract, `aerobeat/menu_theme` v1, in `aerobeat-web-contracts/src/menu-theme-contracts.js` (rationale in that repo's `docs/decisions/menu-theme-contract.md`).

- **The runtime owns behaviour** (this folder): screen flow, hit areas, the two-wrist overlap-and-hold rule, the resting-wrist gate, input lockout while things move, wrist-to-screen alignment, fitting to any window size or rotation, content loading and all menu text.
- **The theme owns looks**: everything in the slots below.

A theme is one JavaScript object. The runtime calls it only through the contract, so any theme that passes the contract check runs in any AeroBeat menu and can be switched in and out at runtime.

## The contract slots

| Slot | What you provide |
|---|---|
| `schema`, `version`, `id`, `name`, `themeVersion` | `"aerobeat/menu_theme"`, `1`, a kebab-case id, a human name, your version |
| `palette`, `typeface` | Named `#RRGGBB` colours and the main font family (shown by theme pickers and docs) |
| `view` | `eyeHeight` (metres above the ground plane y = 0), `horizonY` (horizon row on the 1600×1000 design frame), `clearColor`, `farClip` |
| `load(ctx)` | Fetch fonts and textures, build shared pools (effects). Runs once per menu, so reset module state here and load fonts only once per page |
| `backdrop(ctx)` | Build scenery; return the material for one camera-pinned quad behind everything |
| `targets` | One visual per role: `hero`, `recommendation`, `songItem`, `secondary`, `primaryAction` (below) |
| `motion` | The one show/hide motion: `hide` and `show` steps (duration, ease), `showDelay`, staggers, the hero `glide` between home and centre, the hero content `swap` |
| `art` | `info`, `recommendation`, `song`, `label`, `action`: draw content onto canvases. The runtime supplies text and loaded cover images |
| `wrist` | `build(ctx, i)` returns `{ entity, rim }` on a unit quad, where `rim` is the radius (quad units) that equals the real hit disc; `update` styles it each frame. The runtime places and sizes it |
| `update(ctx, dt, ready)` | Per-frame global work (uniforms, effects); runs before ready too |
| `warmUp(ctx, scene, on)` | Draw every material once, invisibly, so no shader compiles in the middle of a hold |

Each target visual has:

- `build(ctx, target)`: create entities under `target.root` and return the placement: `depth` (metres), design-pixel `position`, the hero's `center`, and the `hit` rectangle. The runtime builds the flat hit plane from `hit`, so what you see is what the wrists hit.
- `update(ctx, target, dt)`: render the runtime's state every frame: `show` (0 hidden to 1 shown), `hoverAmt`, `progress` (the hold), `head` and `band` (the hero's "keep holding" lap), `flash`, `dipT`, `swap`. Position `target.root` from `target.base` plus your own offsets.
- `setContent(ctx, target, texture)`: show a new content texture.
- optional `select(ctx, target)`: a one-shot effect when the target fires.

Rules:

- Use `ctx.pc`, never your own PlayCanvas import, so menu and theme share one engine.
- Create entities with `ctx.entity` (under the menu's scene), so `menu.destroy()` removes them. Add no window or document listeners.
- Keep target positions and hit sizes close to the existing themes'. The flow script requires every target to be at least 170–180 px on its short side, with 60 px gaps.

## Repo layout

Make one repo per theme, named `aerobeat-theme-<name>`, side by side with `aerobeat-web-assembly` and `aerobeat-web-contracts`. Copy `aerobeat-theme-helvetica-aqua` and keep its shape:

| Path | What |
|---|---|
| `src/index.js` | The theme object (default export) |
| `src/art.js`, `src/shaders.js`, `src/geometry.js`, `src/palette.js` | Content drawings, GLSL, meshes, colours (split as you like) |
| `assets/`, `fonts/` | Binary assets and fonts, each with its licence. Large binaries use the S3 mirror pattern |
| `demo/` | `index.html` + `demo.js`: the shared runtime running this theme with the prototype playlists |
| `tools/` | `check-theme.mjs`, `align.mjs`, `shots.mjs` (flow script), `capture.mjs`, `serve.mjs`, `review-copy.mjs` |
| `shots/` | Screenshots from the tools (git-ignored) |
| `LICENSE.md`, `README.md` | Licences of every file; what the theme looks like, with a link back to this guide |

`package.json` scripts: `check`, `test:align`, `test:flow`, `capture`, `serve`, and `test` running the first three.

## Review copies

The design review server is rooted at `aerobeat-web-assembly/design/` and may only load files inside it. `node tools/review-copy.mjs` in a theme repo writes a self-contained copy to `design/theme-demo/<id>/`: the theme, the shared runtime (`lib/menu`), the contract (`lib/contracts`) and PlayCanvas, with content from `design/hand-ui/assets`. Never edit a review copy; change the source repos and regenerate.

To add a theme to the picker page (`design/theme-demo/index.html`), add its import-map entry there and a `registry.register(...)` line in `design/theme-demo/theme-demo.js`. The page's probe, `node design/theme-demo/probe.mjs`, switches themes several times and checks targets, leaks, persistence and alignment.

Regenerate every theme's review copy whenever `src/menu` or the contract changes: the picker page loads the runtime from one copy and each theme from its own.

## Required proofs

A theme is ready when all of these pass, with results recorded in the plan and a row in `design/REVIEW.md`:

1. **Contract check**: `npm run check` (`menuThemeProblems` is empty, every asset and licence file exists).
2. **Alignment**: `npm run test:align`: wrist markers on the wrists at 1600×1000, 1715×1032, 844×390 and 390×844, DPR 1 and 2. Existing themes measure 0.00 px; the limit is 3 px.
3. **Flow**: `npm run test:flow`: hero hold with keep-holding cue and reward lap, previews, back, library, more, Play fires once, resting-wrist gate, and target sizes and gaps on every screen.
4. **Screenshots**: `npm run capture` (idle, arming, selected) plus the flow script's `shots/nav-*.png`, compared by eye with the approved comp. List the differences you accept (animation phase, random effects).
5. **Switching**: the theme loads again in the same page without errors or leaks (add it to the picker page and run its probe).

## Licences

- Record every third-party file in `LICENSE.md`: file, what it is, source URL, author, licence. Ship the licence text next to fonts.
- Prefer CC0 or public-domain art and plain font licences (OFL, GUST). Avoid AGPL and non-commercial terms.
- Procedural code needs no asset licence; say so in `LICENSE.md`.
- The theme code licence waits on the AeroBeat web licence decision. Until then mark it "licence pending" and do not publish the package.
