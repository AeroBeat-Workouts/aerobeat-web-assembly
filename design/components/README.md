# Component gallery

This page shows Derrick one AeroBeat UI component at a time, for approval on a flat screen and in VR. It is design work, not game code.

Each component stands alone at real size, 1.75 m in front of a 1.6 m eye. It sits on a neutral backdrop: the frutiger-aero panorama, the frutiger-aqua sea and sky, or a night sky (theme kit components).

All content is generic (`parts/content.js`): made-up playlist and song names and procedural cover art. No real band, game or song names and no third-party cover art appear on the page or in its screenshots.

## Open it

Serve `aerobeat-web-assembly/design/` and open `components/`:

```sh
node design/components/serve.mjs 4231      # then http://127.0.0.1:4231/components/
```

On the review server (https://pico.tail613fcb.ts.net:8460/components/), a Quest browser can open it and enter VR.

**Flat screen:**

- The list on the left picks a component.
- The bar on top has the state buttons (idle, hover, holding 50%, selected, disabled, where they apply) and an **Action** button where the component has a verb (Pop, Flick).
- **Turn** rotates the component by 45°, or runs a turntable.
- **Sky** switches the backdrop: frutiger-aero, frutiger-aqua, or night. Theme kit entries open on night.
- **View** sets magnification. Auto uses each entry's own zoom; 1× is the true 40° design view.
- Keys: ↑↓ change component, ←→ change state, space runs the action.
- The line at the bottom is the approval line: component name, theme and version, and status ("candidate").

**VR:** "Enter VR" shows only where immersive VR is available. The session is `immersive-vr` with `local-floor`; the runtime falls back to `local`. Below the component are two arrows and a label:

- Trigger on an arrow, or thumbstick left or right: previous or next component.
- Trigger on the label, or thumbstick down or up: next or previous state.
- Trigger anywhere else: the component's action (pop, flick).
- Squeeze (grip) on the glass shape: grab and spin it (the runtime's spin verb).
- The runtime's own "Exit VR" pill sits below the controls.

The query string can preselect: `?id=<entry id>&state=<state>&bg=aero|aqua|night&zoom=2&turn=1`.

## How it is built

- `gallery.js` starts the shared menu runtime with the frutiger-aero theme. That gives the place, the camera and WebXR. It hides the menu's targets, wrist markers and ambient bubbles every frame. It also loads the frutiger-aqua theme into the same context, for its shaders, art, wrist marker and backdrop.
- Everything comes from the review copies through the import map in `index.html`:
  - `../theme-demo/frutiger-aqua/`: the runtime with verbs (`lib/menu`), the contract, PlayCanvas and the frutiger-aqua theme;
  - `../theme-demo/aero-360/`: the frutiger-aero theme.
- Never edit those copies. They are regenerated from the theme repos.
- Components reuse each theme's own code wherever it is exported: shaders, meshes, content art and the wrist slot. The themes build their menu targets and ambient bubbles inside unexported code, so `parts/` holds thin wrappers. They call the same shader and material constructors with the same uniforms, driven by the gallery's state buttons.

| File | What |
|---|---|
| `index.html`, `gallery.js` | The page: list, controls, approval line, stage, VR controls |
| `registry.js` | Every entry, in list order |
| `parts/lib.js` | Shared helpers: the themes' material setup, the loaded shader sets, the prototype content |
| `parts/aero.js` | frutiger-aero frosted panels and HUD parts |
| `parts/aqua.js` | frutiger-aqua glass ring, sphere and dome, and the spinnable glass shape |
| `parts/effects.js` | Wrist markers and VR ray cursors, poppable bubbles, the monorail sprite mover |
| `parts/content.js` | Generic playlists and procedural covers |
| `parts/floor.js` | Floor entries |
| `kit/` | The theme kit Lead's components (snow particles, snow draw surface, aurora, fireworks), its own README, preview page and probe |
| `serve.mjs` | Tiny static server rooted at `design/`, plus the Playwright and IWER paths |
| `shots.mjs` | Screenshots: every entry and state, flat and VR, into `shots/` |
| `e2e.mjs` | End-to-end check (below) |

## Registry entry format

`registry.js` exports `registry`, an array. To add a component, import its builder and push an entry:

```js
{
  id: 'winter-snow',                 // stable kebab-case id: ?id=, shot folders
  name: 'Snow particles',            // the list and the approval line
  theme: 'winter-holidays',          // theme id (shown with its version when the theme is loaded)
  group: 'Winter holidays',          // list heading
  states: ['idle', 'heavy'],         // the state buttons; the first is the default
  build(ctx) { ... },                // returns the instance below
  zoom: 2,                           // optional: flat-view magnification for small parts (default 1)
  status: 'candidate',               // optional (default 'candidate')
  note: 'stand-in for …',            // optional: what is a stand-in or TODO
}
```

A second format, the theme kit's, is also accepted. An entry with `view: { pitch }` is built as `build(themeCtx, { palette: entry.theme })`, where `themeCtx` is the runtime's theme context. It keeps its own world placement (snow around the athlete, sky effects in the north), the flat camera pitches to `view.pitch`, VR screenshots look there, and the backdrop opens on night. Optional `farClip` (m) raises the camera's far clip while the entry is shown; aurora and fireworks get 900 m (they need at least 450 and 650 m). Optional `backdrop` picks `aero`, `aqua` or `night`.

`build(ctx)` returns `{ root, setState(state), dispose() }`, and optionally:

- `update(dt)`: called every frame;
- `action()` with `actionLabel`: a one-shot verb, run by the Action button, space, or a VR trigger;
- `pointer(kind, x, y)`: canvas drags on the flat screen.

The gallery places `root` on the stage: centred 1.75 m away at eye height, +Z toward the athlete. It turns `root` on the turntable and destroys it when another entry is selected. `dispose()` releases anything outside `root`, for example a registered verb (`handle.remove()`).

`ctx` contains:

| Field | What |
|---|---|
| `ctx.pc` | PlayCanvas (the runtime's) |
| `ctx.theme` | The runtime's theme context: `entity`, `addRender`, `mesh`, `quad`, `texture`, `loadImage`, `worldAt`, `pxAt`, `menuPlace`, `addPoppable`, and `verbs` (`pop`, `draw`, `launch`, `spin`) |
| `ctx.stage` | The turntable entity the root is added to |
| `ctx.stageFixed` | The stage without the turntable |
| `ctx.stageY`, `ctx.distance` | The stage height (1.6 m) and distance (1.75 m) |
| `ctx.headPosition`, `ctx.xr`, `ctx.time`, `ctx.camera`, `ctx.app` | The live head (VR or flat), presenting flag, clock, camera and app |
| `ctx.lib` | `parts/lib.js`: the frutiger-aero shader set (`lib.aero.SH`), the frutiger-aqua sky textures, `lib.themes[id]` and `lib.content` (prototype playlists and covers) |

Draw scenery verbs (snow drawing, fireworks) with `ctx.theme.verbs.draw` and `ctx.theme.verbs.launch`, so the input is the runtime's. A new theme's code needs an import-map entry in `index.html` and, for its name on the approval line, a `lib.themes` entry in `gallery.js`.

## Components

| Entry | Built from | Notes |
|---|---|---|
| Hero panel, Recommendation card, Song card, Bars (Library / More / Back), Play gel | frutiger-aero `FS_PANEL` and `art.js` (`infoCanvas`, `recCanvas`, `songCanvas`, `actionCanvas`), `PANEL` sizes, sizes from `ctx.menuPlace` | Wrapper for the theme's `buildPanel`/`updatePanel`; states drive the same uniforms (hover lift, hold band, select glow). The hero shows "Keep holding" while held, as the runtime does |
| HUD plain panel, button, list row, timeline, level pips | frutiger-aero `FS_PANEL`, drawn in the style of `design/gameplay-hud-proposal/hud.js`, 0.52 m per 440 px | The theme has no HUD parts yet; these follow the proposal |
| Ring, Sphere, Dome | frutiger-aqua `FS_GLASS`, `torusMesh`, `sphereMesh`, `FS_TEX`, `infoCanvas`, `recCanvas`, `domeLabelCanvas`, sizes from `ctx.menuPlace` | Wrapper for `buildRing`/`buildSphere`/`buildDome`. No sea under the stage: the ring and sphere stand fully out of the water; the dome keeps its own water line |
| Wrist marker (both themes) | `theme.wrist.build` (each theme's own slot) | Sized as the runtime sizes the VR cursor at 1.75 m (56 design px) |
| VR ray cursor (both themes) | the same marker, plus the controller ray the runtime draws | |
| Poppable bubble (aero) | frutiger-aero `FS_BUBBLE`, `FS_DROP`, `FS_RING`, its pop timing | Registered with `ctx.addPoppable` (pop verb): a click, a webcam wrist or a VR trigger pops it; it regrows after 2.5 s |
| Poppable bubble (aqua) | frutiger-aqua `FS_BUBBLE`, `VS_BURST`/`FS_BURST` | Same; the burst is the theme's one-draw droplet ring |
| Sprite mover: monorail | the train picture from `design/theme-concepts/frutiger-aero-360-v4/train/` (`work/train_s3_bleed.png`), drawn as a ribbon that turns about the track to face the viewer | A 1.4 m model track drawn in the gallery (not theme art) |
| Falling snow, Snow you can draw in, Aurora, Fireworks | the theme kit Lead's `kit/entries.js` (see `kit/README.md`) | Real verbs: a drag draws in the snow (`ctx.verbs.draw`), a click on open sky launches a firework (`ctx.verbs.launch`, state `loop+launch`). Night backdrop, Winter Holidays or New Year's palette |
| Floor: glass disc (frutiger-aqua) | the theme's own `floor.js` (`build`, `FLOOR`, `FLOOR_STYLE`, theme commits ccfba6f and d61f665): a still glass disc 1.0 m in radius at the origin, top at the sea, bright rim | World-placed format (`view.pitch` -58°: the camera looks down at it). The aqua backdrop also shows the theme's own floor (its `environment.build`); while this entry is shown that one is hidden, so only the entry's disc draws |
| Floor (frutiger-aero) | — | **TODO**: built later by another worker. A placeholder card on the ground, status TODO |
| Spinnable glass shape | frutiger-aqua `SOLIDS.octa`, `edgeMesh`, `FS_GLASS_TINT`, `FS_EDGE` | Uses the runtime's spin verb (`ctx.verbs.spin`): mouse or touch flick, webcam wrist swipe, VR squeeze. The "spinning" state and Flick action add a gallery-only impulse with the same friction, because the verb cannot set a spin |

**"disabled" is a stand-in.** The menu theme contract has no disabled target state yet. The gallery dims the target (alpha 0.45, no hover), and the aqua glass sinks it slightly. This needs a theme decision.

## Checks

Wrap browser runs in the shared lock:

```sh
flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/components/e2e.mjs
flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/components/shots.mjs [id ...]
```

`e2e.mjs` checks:

- the four theme kit entries and both floor entries are listed; the aqua floor is the theme's `floor.build` (disc and rim) at the origin;

- the page loads and lists every entry;
- every entry builds, steps through all its states and runs its action, with no page errors;
- switching entries leaks no poppables, spinnables, draw surfaces or skies;
- a real mouse click pops the aero bubble;
- a real mouse flick spins the glass shape through the spin verb;
- the four theme kit entries open on the night backdrop, aurora and fireworks with the far clip at 900 m, and it returns to the design value after;
- a real mouse drag draws one groove in the snow (draw verb), and a real click on open sky launches a firework (launch verb);
- the prototype playlist data (real names and covers) is not loaded;
- under IWER (an emulated Quest 3), Enter VR runs in `local-floor` with the eye at 1.6 m and the stage 1.75 m away;
- the thumbstick and the trigger on the side arrows and label step components and states;
- the thumbstick walks all entries in VR without errors;
- Exit VR ends the session.

`shots.mjs` writes these files to `shots/<id>/` (git-ignored; only the sheets `shots/<id>.jpg` are kept, see `.gitignore`):

- `flat-<state>.jpg`: 1600×1000;
- `vr-<state>.jpg`: the IWER frame;
- `vr-<state>-zoom.jpg`: its centre at 2×.

It also writes a sheet, `shots/<id>.jpg`, with the flat row on top and the VR row below. Rendering uses the GPU (`--use-angle=vulkan`); IWER frames are emulator renders, not headset captures.
