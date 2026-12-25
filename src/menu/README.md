# Shared menu runtime (`src/menu`)

The AeroBeat menu world and input runtime that every theme shares. A theme ([contract](../../../aerobeat-web-contracts/src/menu-theme-contracts.js)) draws and animates. The production integration uses `createMenu({ ..., stockUi: false })`: the common kit owns every screen, and stock theme menu targets are never built, registered or warmed up—not briefly rendered and hidden later. The runtime still owns the world, hands and XR session. Standalone theme previews keep the default stock controls.

Theme authors: skip to [How to create an AeroBeat menu theme](#how-to-create-an-aerobeat-menu-theme).

## What lives here

- `runtime.js`: `createMenu({ pc, canvas, theme, content, coverUrl })`. It runs the PlayCanvas app and camera and handles:
  - screen flow (home, playlist preview, library, more, back, play) and the hero's "keep holding" reward beat;
  - target registration with flat hit planes;
  - input lockout while things move, and the resting-wrist safety gate (a target that rises under a resting wrist must be left once before a hold can fire it);
  - wrist markers placed on the camera ray (`camera.screenToWorld`), so they line up at any aspect ratio and DPR;
  - any window shape, 32:9 to tall portrait: the 1600×1000 design frame stays fully visible and a wider or taller screen shows more of the same 360° world (nothing is cropped);
  - the sky in every direction (the theme's `environment.sky`, centred on the viewer, behind everything);
  - WebXR (`xr.js`): Enter VR, head tracking, and VR controller or hand rays as one more pointer on the same target rules;
  - content textures, drawn by the theme's `art` functions.
- `themes.js`: the theme registry and runtime theme switching (see [Choosing a theme](#choosing-a-theme)).
- `hands.js`: the target rules for every input (moved from `design/style-comps/_shared/hands.mjs`; the comps keep their copy):
  - **wrists**: tracked camera wrists share the shoulder-relative mapping below. `setWebcamControlMode(id)` selects `two-hand-hold` (default: both wrists agree,520ms), `one-hand-hold` (either wrist,780ms), or `point-swipe` (point, then a rapid downward stroke while on target; holding alone never selects). All reuse native hover/selection feedback and must release before selecting again. `setWrists([left,right],timestampMs)` accepts the original measurement clock so15fps camera samples are not mistaken for60fps motion. Without a camera, the mouse still simulates both wrists with the unchanged520ms rule;
  - **click and touch**: a click or tap selects the target under it. Touch never hovers or arms;
  - **VR ray** (`setRay`): one wrist-sized disc where the controller or hand ray meets the menu. It hovers; holding the trigger or pinch arms the target and it selects after the same 520 ms, once per press.
- `verbs.js`: interactable verbs in the scenery (`pop`, `draw`, `launch`, `spin`) and their rules; the runtime feeds it every input. See [Verbs](#verbs).
- `xr.js`: `createXr` (used by the runtime) and `mountVrButton(menu)`, a DOM "Enter VR" button shown only where immersive VR is available.
- `xr-hand-batch.js`: with tracked hands, feeds PlayCanvas's per-hand update from one batched joint read (`fillPoses`) instead of 25 `getJointPose` calls.
- `webcam.js` (`@aerobeat/web-assembly/menu/webcam`, separate so camera-less menus import no CV code): `startWebcamWrists` and `mountCameraButton`, the real AeroBeat pose pipeline as a menu input. See [Webcam wrists](#webcam-wrists).
- `content.js`: turns playlist data into menu content (names, counts, first three songs, cover URLs).

## Production parts kit

`createKit(menu, pc)` builds panels, pills, bubbles, rings and content plates on the actual menu. It uses optional `theme.parts`, with neutral defaults. Aqua supplies the first production appearance. This is a library API; screen migration is separate.

```js
import { createKit } from '@aerobeat/web-assembly/menu';
const kit = createKit(menu, pc);
const back = kit.add({ name: 'back', kind: 'pill', x: 180, y: 880,
  w: 320, h: 120, corner: true, label: 'Back', onSelect: onBack });
back.set({ label: 'Return', onSelect: onReturn });
// Later: kit.clear() animates non-kept parts out; kit.dispose() tears down immediately.
```

The host supplies its callbacks, routes, text/keypad values and scroll offsets. Compose those controls from ordinary parts; update content with `set`/`redraw` rather than adding a second input controller. `kit.draw` contains per-kit canvas helpers, and `kit.tokens` exposes the merged palette/font. Geometry changes use remove/add; content patches preserve identity. Parts have a stable `key` and fresh native `id`, even across kit instances.

Selection uses existing mouse/touch/wrist/XR rules. Disabled, hidden and removing parts cannot select. Locked parts open Premium only after completed selection. An `inset` option changes the actual native registration; `part.target` is only drawing state. The Home design uses inset32 on its three recommendation targets, not a global default.

Dispose the kit before rebinding to a different menu/theme. Menu destruction also disposes it. Disposal removes native targets, update listeners, timers, textures and owned visual resources. `menu.removeTarget(id)` unregisters a host target without destroying its visual; `menu.onDestroy(fn)` returns an unsubscribe function.

Do not call `menu.setHidden(true)` merely to hide stock controls: it hides custom menu input too. Screen composition and stock-control replacement belong to the integration adapter. The kit owns no screen registry or navigation state. Its optional appearance contract is documented in web-contracts; required legacy theme roles/HUD remain mandatory.

## Why here

The runtime is AeroBeat product composition: screen flow, input policy and content. That is what this repo assembles. `aerobeat-web-renderer` owns gameplay rendering with its own `Application` lifecycle, and `aerobeat-web-ui` owns DOM Web Components. Neither fits a world-space PlayCanvas menu. If a second consumer appears, the folder can move into its own package unchanged: it imports only PlayCanvas (passed in as `pc`) and `@aerobeat/web-contracts/menu-theme-contracts`.

## Use

```js
import * as pc from 'playcanvas';                       // 2.21.x
import { createMenu, mountVrButton } from '@aerobeat/web-assembly/menu';
import theme from '@aerobeat/theme-frutiger-aqua';
const menu = await createMenu({ pc, canvas, theme, content, coverUrl, onPlay });
menu.screen;          // { id: 'home' | 'preview' | 'library' | 'more' | <place id> | 'hidden', index? }
menu.wristCentre(0);  // marker centre in canvas CSS px (alignment probe)
mountVrButton(menu);  // "Enter VR" / "Exit VR", shown only where immersive VR is available
menu.xr;              // { supported, available, active, hit, enter(), exit(), end({ restoreFlat }), runAfterSelect(fn), onChange(fn) }
menu.addTarget(name, entity, { onSelect });  // a host-owned hand target (for example a theme picker)
menu.destroy();       // removes every listener, destroys the app and releases the WebGL context
```

**Play and handing VR to gameplay.** `onPlay(item)` is called once each time Play is selected on a playlist preview, with `{ index, playlist, name, xr }`: `playlist` is the entry from `content` as given (ids, maps), and `index` is 0 for the playlist of the day, 1–3 for the recommendations. In VR it runs inside the WebXR `select` event of the trigger or pinch release that ends the hold, which the Quest browser treats as a user activation. **AeroBeat production keeps menu, gameplay and results in one theme world and one XR session.** Do not end or recreate XR during a normal play transition.

**Standalone SDK hosts only:** a host that deliberately uses a separate renderer must end the menu's WebXR session and start its own in the same activation task. The example below demonstrates that generic SDK case, not AeroBeat's production handoff:

```js
onPlay: (item) => {
  if (!item.xr) return game.play(item.playlist);
  menu.xr.end({ restoreFlat: false });   // the menu's camera stays as it was; no flat view flashes
  game.playInVr(item.playlist);          // starts gameplay's own XR session
}
```

`menu.xr.end()` (or `exit()`) later restores the flat design view.

**Host hooks: items, places, new playlists.** The four song items (bubbles) and extra screens belong to the host:

```js
const menu = await createMenu({ ..., onItem: (item) => {} });
// item = { screen, index, key, data, xr }: screen is 'preview', 'library', 'more' or a place id; index 0-3.
// data: on a preview, the playlist's map entry for that song (null for "+N more");
//       on a place, the item exactly as given to setPlace (built-in places: { title, sub }).
// The item still dips and flashes. In VR onItem runs inside the XR select event, like onPlay.

await menu.setPlace('results', {           // add or replace a screen; resolves when applied
  title: 'Results', lines: ['Score 9001'], art: coverImageOrUrl,   // the hero, drawn by art.info
  items: [{ title: 'Again' }, { title: 'Home', sub: 'Back to start' }],  // 1-4; art.song if an item has art, else art.label
  more: false,                             // true also shows More (as Library does)
});
menu.goTo({ id: 'results' });              // also 'home', 'library', 'more', { id: 'preview', index }; unknown ids are ignored (false)

await menu.setContent(newContent);         // same shape as createMenu's content; waits until nothing moves, then goes home
```

Back on a place returns home. Replacing the open place refreshes it. Art is an image, bitmap, canvas or URL (loaded like covers). Replaced textures are destroyed once nothing shows them. While `setHidden(true)` is in effect, `setContent` swaps the playlists without leaving hidden. `node scripts/probe-menu-hooks.mjs` checks these hooks in a browser.

**Exit VR inside VR.** Every theme gets a world-space "Exit VR" pill, centred just below the menu (look down a little). It shows only while in VR and leaves VR on the usual hold: aim, then hold the trigger or pinch (`menu.exitVr` is its entity).

**Poppable bubbles: `ctx.addPoppable(entity, { radius, onPop })`.** A theme registers an ambient bubble (its entity's world position is the centre; `radius` in metres) and gets `{ enabled, remove() }`. The runtime pops it, calling `onPop({ point })` once, when a click or tap lands on it, a webcam wrist passes over it, or a VR controller or hand presses its trigger or pinch while aimed at it. It is then disabled until the theme sets `enabled = true` again (for example after it regrows). The theme only draws the pop; the input stays here. It is the `pop` verb (see [Verbs](#verbs)); `ctx.verbs.pop` is the same function. Wiring the menu into `<aero-game>` is a separate decision.

`addTarget` registers an extra hand target outside the theme's roles. The host builds and draws the entity (use `menu.context` for `worldAt`, `pxAt`, `entity`, `addRender`). The runtime applies the same rules as for menu targets: two-wrist hold or click selects it, it is locked while things move, and it is blocked when it appears under resting wrists. It returns live `{ hover, arm, live, blocked }` for drawing.

## Verbs

A verb is a small toy in the scenery, outside the menu targets: pop a bubble, draw in the snow, launch a firework, spin a floating globe. The runtime (`verbs.js`) owns the input on every device; the theme registers only a shape and a callback through `ctx.verbs` and draws the result. For `spin` the runtime also turns the entity itself.

```js
ctx.verbs.supported;   // frozen { pop: 1, draw: 1, launch: 1, spin: 1 }: verb name -> version (the theme kit's clientVerbs)
ctx.verbs.pop(entity, { radius, onPop });     // pop: the same function as ctx.addPoppable
ctx.verbs.draw(entity, {                      // draw
  plane: { point, normal },   // optional: defaults to the entity's position and up (0, 1, 0)
  extent: [4, 2],             // or radius: 1.5 (metres)
  onStroke: ({ phase, point, uv }) => {},   // phase "start" | "move" | "end"; uv 0..1 (u east/right, v north on a floor, up on a wall)
});
ctx.verbs.launch({                            // launch
  minElevationDeg: 15, rateLimitMs: 400,   // defaults; excludeMenuBand must stay true
  onLaunch: ({ direction, point }) => {},  // unit direction from the eye, and a point 30 m along it
});
ctx.verbs.spin(entity, {                      // spin: the runtime rotates the entity, with inertia
  radius: 0.5,                // grab sphere around the entity's world position (metres)
  axis: "y",                  // "y" (default): turns about world up only; "free": any axis
  friction: 2.0,              // default: exponential slow-down per second after release (0: forever)
  onSpin: ({ angularVelocity }) => {},     // optional: while grabbed and on release (rad/s, world axes)
  onRelease: ({ angularVelocity }) => {},  // optional: once when the grab ends (e.g. settle back to idle drift later)
});
// each returns { enabled, remove() }; disabling or removing a spinnable lets go and stops it
menu.verbs;   // probe hooks: { supported, active, poppables, surfaces, skies, spinnables }
```

| Verb | Mouse | Touch | Webcam wrists | VR controller or hand |
|---|---|---|---|---|
| `pop` | Click on it | Tap on it | One wrist passes over it | Trigger or pinch aimed at it |
| `draw` | Press and drag | Touch and drag | One wrist held still 300 ms over the surface starts a stroke; moving draws; leaving the surface or resting (still 2 s) ends it | Hold trigger or pinch and move the ray |
| `launch` | Click on open sky | Tap on open sky | One wrist raised into the sky and held 400 ms; once per raise | Trigger or pinch aimed at open sky |
| `spin` | Press on it, drag, release (the flick is the last 80 ms of motion) | Touch, drag, release | One wrist swiping across its screen disc spins it by the swipe speed; it lets go on leaving, on entering the menu band, or after resting 2 s | Squeeze (grip) on it, move the ray, release; the trigger does not grab it |

Rules, for every input:

1. **Menu targets always win.** A click, tap, press or wrist on a menu target selects it and reaches no verb. A VR press uses the nearest verb along its ray (bubble, draw surface, or open sky, which is infinitely far) unless a hovered menu target is nearer; then it selects (the same rule as popping before).
2. **The menu band never reaches a verb.** The band is every shown target plus a wrist radius (28 px). Nothing starts there, the sky ends at it, and a stroke ends as soon as its pointer enters it.
3. **Resting wrists never start a verb.** A wrist that appears already over a surface, the sky or a spinnable must leave it once. Verbs need one wrist: both wrists on the same surface, sky or spinnable (arms hanging down, or both raised) start nothing. A drawing or spinning wrist that rests ends its stroke or grab and must leave before using it again.
4. **Off during gameplay.** Every verb is off while `setHidden(true)` is in effect (gameplay plays in the same scene then), as popping already was; strokes in progress end and grabs let go (`onRelease` fires; the spin it had coasts down).
5. **Reduced motion keeps verbs on.** Themes shorten their own effects when `ctx.reduced` is set.

A spinnable in front of a bubble or a draw surface hides it from that pointer (nearest hit wins), and a VR squeeze uses the same nearest-along-the-ray rule against a hovered menu target as the trigger press. A spin is capped at 12 rad/s. Registering a draw surface or a spinnable sets the canvas's `touch-action` to `none`, so a touch drag draws or spins instead of scrolling the page. Tests: `test/menu-verbs.test.js` (rules, in `test:unit`) and `node scripts/probe-menu-verbs.mjs` (real mouse in a browser: draw, launch, target precedence, band, off while hidden, a spin flick).

## VR (WebXR)

`mountVrButton(menu)` adds an "Enter VR" button. It appears only where `navigator.xr` reports immersive VR, which needs HTTPS (a secure context), for example the Quest browser. In VR:

- **True scale.** One world unit is one metre everywhere, and the viewer is never scaled. The ground or water is the plane y = 0. The athlete faces north (-Z) with the menu in front.
- **Where the athlete stands.** The session uses the `local-floor` reference space, so the head is at the athlete's real height above y = 0. If the browser refuses `local-floor`, it falls back to `local` with the head at the design eye (`view.eyeHeight`, 1.6 m for a standing athlete). `menu.xr.space` says which one is running. Head tracking turns and moves the camera; the menu and the world stay put, including when the head goes down to or below the water.
- **Real-size targets.** Each target is a real object 1.5–2 m in front (the hero 1.75 m away, about 0.6 m across). See `ctx.menuPlace` below: it keeps the design-frame pixels, so a screen shows exactly the designed layout.
- **Input.** Each VR controller or tracked hand casts a ray from its WebXR target-ray pose. The active ray (the one that last pressed, else the right hand) is mapped onto the design frame and given to `hands.js` as `setRay`: aim to hover, hold the trigger or pinch to arm, select after 520 ms, once per press. The theme's wrist marker becomes the cursor where the ray meets the menu, and the runtime draws the rays. The squeeze (grip) button is reported separately (`xr.onSqueeze`, `xr.ray(source).squeezing`) and only grabs a `spin` verb; it never selects a menu target.
- **Hit areas** are measured from the design eye while in VR, so moving your head never changes what a ray hits.
- **Leaving VR** returns the camera to the design view.

The theme repo's `npm run test:xr` (`tools/xr.mjs`) proves this on an emulated Quest 3 (IWER, injected test-only): enter VR, look behind and up and down, controller hover and hold, Play fires once on a long hold, hand pinch, and exit.

After `destroy()` the canvas cannot be reused (its WebGL context is released). Start the next menu on a fresh canvas; `createThemeSwitcher` does that for you.

## Webcam wrists

`webcam.js` connects the game's own camera and pose code to `hands.js`. It adds no CV code:

1. `getUserMedia` with the game's `defaultLiveCameraConstraints` (`@aerobeat/web-video`).
2. `createLockedVideoFrameSource` and `createLockedProductionCvService` (`src/production-cv-service.js`): the same 15 fps service the game runs, with the MediaPipe worker pose adapter (`@aerobeat/web-vendor-mediapipe`, CPU-WASM, Pose Landmarker Lite) and the locked thresholds from `production-cv-profile.js`.
3. `shoulder-pointer.js` maps each wrist's own shoulder-relative comfort box independently across the full menu canvas. Both shoulders and the chosen wrist require confidence 0.5. Raw camera X is mirrored once; physical shoulder span is measured in source pixels so portrait/landscape video behave consistently. Until a current-camera per-hand span is available, reach is the approved fallback `R=1.6*S` (shoulder span). At shoulder height, player-facing X spans `[-.85R,+.15R]` for the left wrist and `[-.15R,+.85R]` for the right. Both wrists use Y `[-.6R,+.7R]`. The outward edge follows a `.9R` shoulder arc near the top and bottom so the same-side corners are reachable without stretching past full extension. Pointers clamp to the canvas edges. Gameplay coordinates and calibration are untouched.
4. `hands.setWrists([left, right])`: two independent 56 px wrist discs on the same rules as the mouse wrists. A wrist that is not seen is null. If no new pose arrives for 500 ms, both wrists disappear instead of freezing.

```js
import { mountCameraButton } from '@aerobeat/web-assembly/menu/webcam';
mountCameraButton(menu, { modelUrl, wasmRootUrl, tasksVisionScriptUrl });  // "Use camera" + mirrored corner preview
```

The MediaPipe files must come from the page's own origin (the worker refuses others). Clicks and taps still select while the camera is on. The review page `design/theme-demo/aqua-360` has the button. `design/theme-demo/aqua-360-camera-probe.mjs` proves it with a fake webcam that plays a recorded athlete.

This menu mapping requires no menu-specific calibration and does not alter the Play-time T-pose. The standalone camera button above owns its CV lifetime. `native-webcam.js` provides a separate host binding that borrows an already-running game's CV without creating, starting or stopping a second service; it clears stale/future frames and releases pointers across source changes or host disable. Native integration and single-wrist hold acceptance are tracked in `.plans/2026-12-09-webcam-menu-pointer.md`; a source regression is not browser or physical comfort proof.

## Choosing a theme

```js
import { createMenu, createThemeRegistry, createThemeSwitcher } from '@aerobeat/web-assembly/menu';
const registry = createThemeRegistry({ defaultId: 'frutiger-aqua' });   // remembers the choice in localStorage
registry.register(frutigerAqua);    // throws, listing every problem, if the theme fails the contract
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

This is the one guide for theme authors. The two existing themes are working examples: `aerobeat-theme-frutiger-aqua` (few assets, the simplest to copy) and `aerobeat-theme-frutiger-aero` (procedural scenery, ambient life, shaders built from the camera).

## What a theme is

Every AeroBeat menu has the same screens, the same twelve targets and the same interaction rules. A theme only changes how they look and move. The split is fixed by the menu theme contract, `aerobeat/menu_theme` v2, in `aerobeat-web-contracts/src/menu-theme-contracts.js` (rationale in that repo's `docs/decisions/menu-theme-contract.md`).

- **The runtime owns behaviour** (this folder): screen flow, hit areas, every input (wrists, mouse, touch, VR controllers and hands) and its rules, the resting-wrist gate, input lockout while things move, wrist-to-screen alignment, fitting to any window size or rotation, entering VR, content loading and all menu text. Never put menu or input logic in a theme.
- **The theme owns looks**: everything in the slots below.

A theme is one JavaScript object. The runtime calls it only through the contract, so any theme that passes the contract check runs in any AeroBeat menu and can be switched in and out at runtime.

## The contract slots

| Slot | What you provide |
|---|---|
| `schema`, `version`, `id`, `name`, `themeVersion` | `"aerobeat/menu_theme"`, `2`, a kebab-case id, a human name, your version |
| `palette`, `typeface` | Named `#RRGGBB` colours and the main font family (shown by theme pickers and docs) |
| `view` | `eyeHeight` (metres above the ground plane y = 0), `horizonY` (horizon row on the 1600×1000 design frame), `clearColor`, `farClip` |
| `load(ctx)` | Fetch fonts and textures, build shared pools (effects). Runs once per menu, so reset module state here and load fonts only once per page |
| `environment` | The 360° place around the athlete: `sky` (every direction), optional `build(ctx)` for near geometry, optional `update(ctx, dt)` for motion. See [Environments](#environments) |
| `targets` | One visual per role: `hero`, `recommendation`, `songItem`, `secondary`, `primaryAction` (below) |
| `motion` | The one show/hide motion: `hide` and `show` steps (duration, ease), `showDelay`, staggers, the hero `glide` between home and centre, the hero content `swap` |
| `art` | `info`, `recommendation`, `song`, `label`, `action`: draw content onto canvases. The runtime supplies text and loaded cover images |
| `wrist` | `build(ctx, i)` returns `{ entity, rim }` on a unit quad, where `rim` is the radius (quad units) that equals the real hit disc; `update` styles it each frame. The runtime places and sizes it. In VR marker 0 is the ray cursor (`state.xr` is true) |
| `update(ctx, dt, ready)` | Per-frame global work (uniforms, effects); runs before ready too |
| `warmUp(ctx, scene, on)` | Draw every material once, invisibly, so no shader compiles in the middle of a hold |

Each target visual has:

- `build(ctx, target)`: create entities under `target.root` and return the placement: `depth` (metres; use `ctx.menuPlace(sx, sy)` for it), design-pixel `position`, the hero's `center`, and the `hit` rectangle. The runtime builds the flat hit plane from `hit`, so what you see is what the wrists hit.
- `update(ctx, target, dt)`: render the runtime's state every frame: `show` (0 hidden to 1 shown), `hoverAmt`, `progress` (the hold), `head` and `band` (the hero's "keep holding" lap), `flash`, `dipT`, `swap`. Position `target.root` from `target.base` plus your own offsets.
- `setContent(ctx, target, texture)`: show a new content texture.
- optional `select(ctx, target)`: a one-shot effect when the target fires.

## Environments

**Where targets stand: `ctx.menuPlace(sx, sy)`.** Lay a target out in design pixels, with (sx, sy) the design pixel where it touches the ground or water. Standing there at full size it would be a giant 5–15 m away, so `menuPlace` scales it toward the eye to 1.5–2 m and returns `{ depth, px, scale, floor, ground }`. Use `depth` as the placement depth and `px` as the size of a design pixel. The target's own contact plane (its waterline, reflection, splash or shadow) is at height `floor`, not 0. On a screen that line projects exactly onto the real ground behind it. In VR it would float in front of the ground. Either draw such contact effects only when `ctx.xr` is false (frutiger-aero), or, while `ctx.xr` is true, scale the target root by `1 / scale` about `ctx.cameraPosition`: it then stands on the real ground at the same angular size, and the runtime's hit areas still match because they are measured from the design eye (frutiger-aqua does this, see its `applyMode`). Scale any physics by the target's world size. Ground and water shaders should ray-cast from the per-eye `view_position` to the fixed plane y = 0 and handle an eye below it (frutiger-aqua shows an underwater tint).

A theme is a place. The athlete stands fixed at the origin, facing north: forward is -Z, up is +Y, east is +X (`menuWorldAxes`), and the design camera is at (0, `view.eyeHeight`, 0). A very wide or tall screen sees far to the sides and above and below, and a VR viewer turns all the way round, so the place must make sense in every direction.

Build it in layers by distance:

1. **Sky and far world** (`environment.sky`), behind everything, centred on the viewer so it is infinitely far away. The runtime draws it after the opaque scenery, depth-tested, on a sphere just inside `view.farClip`, so covered sky pixels cost nothing; keep scenery well inside `farClip`. Pick one:
   - `{ kind: 'equirect', url }`: a 2:1 equirectangular panorama. Its centre column faces north and east is to the right.
   - `{ kind: 'cubemap', urls }`: six images in the order +X, -X, +Y, -Y, +Z, -Z.
   - `{ kind: 'shader', material(ctx) }`: your own material on the sky sphere, for procedural skies, seas and horizons. Compute the view direction as `normalize(vWorld - view_position)`. PlayCanvas sets `view_position` per eye, so stereo VR is right. A distant ground or sea can be ray-cast here too (frutiger-aqua draws its whole sea this way).
   - Far scenery (mountains, skylines) can be baked into the panorama or put on cards on rings at compass bearings.
2. **Near geometry** (`environment.build(ctx)`): ground, water's edge, grass and props as real meshes in world space, created with `ctx.entity`/`ctx.addRender`. These give depth in VR. frutiger-aqua adds an 80 m water disc around the athlete that uses the same shader as its sky.
3. **Motion**: animate on top in `environment.update(ctx, dt)` or the theme's `update` (water, fish, balloons, bubbles). Skip ambient motion when `ctx.reduced` is set.

Check: look behind, straight up and straight down in the theme's `test:xr` screenshots, and look at 32:9 and 390×844. Nothing should end, repeat obviously or show a seam.

Camera context: `ctx.cameraPosition`/`ctx.cameraRotation` are the fixed design camera, which targets are laid out from. `ctx.headPosition` is the live viewer (the head in VR), and `ctx.xr` is true while presenting.

## Rules

- Use `ctx.pc`, never your own PlayCanvas import, so menu and theme share one engine.
- Create entities with `ctx.entity` (under the menu's scene), so `menu.destroy()` removes them. Add no window or document listeners.
- Keep target positions and hit sizes close to the existing themes'. The flow script requires every target to be at least 170–180 px on its short side, with 60 px gaps.
- Use `view_position` (per eye), not `ctx.cameraPosition`, for view directions in shaders, so reflections and the sky stay right in VR.
- No input handling and no DOM in themes: the runtime owns mouse, touch, wrists and VR rays, and the host owns the Enter VR button.

## Repo layout

Make one repo per theme, named `aerobeat-theme-<name>`, side by side with `aerobeat-web-assembly` and `aerobeat-web-contracts`. Copy `aerobeat-theme-frutiger-aqua` and keep its shape:

| Path | What |
|---|---|
| `src/index.js` | The theme object (default export) |
| `src/art.js`, `src/shaders.js`, `src/geometry.js`, `src/palette.js` | Content drawings, GLSL, meshes, colours (split as you like) |
| `assets/`, `fonts/` | Binary assets and fonts, each with its licence. Large binaries use the S3 mirror pattern |
| `demo/` | `index.html` + `demo.js`: the shared runtime running this theme with the prototype playlists |
| `tools/` | `check-theme.mjs`, `align.mjs`, `shots.mjs` (flow script), `xr.mjs` (VR probe), `capture.mjs`, `serve.mjs`, `review-copy.mjs` |
| `shots/` | Screenshots from the tools (git-ignored) |
| `LICENSE.md`, `README.md` | Licences of every file; what the theme looks like, with a link back to this guide |

`package.json` scripts: `check`, `test:align`, `test:flow`, `test:xr`, `capture`, `serve`, and `test` running the checks and probes. `test:xr` needs `iwer` (the Immersive Web Emulation Runtime, MIT) as a dev dependency.

## Review copies

The design review server is rooted at `aerobeat-web-assembly/design/` and may only load files inside it. It is served over HTTPS on the tailnet at https://pico.tail613fcb.ts.net:8460/ (tailscale serve in front of a static server on 127.0.0.1:4230), so a Quest browser can open a review copy and enter VR. `node tools/review-copy.mjs` in a theme repo writes a self-contained copy to `design/theme-demo/<id>/`: the theme, the shared runtime (`lib/menu`), the contract (`lib/contracts`) and PlayCanvas, with content from `design/hand-ui/assets`. Never edit a review copy; change the source repos and regenerate.

To add a theme to the picker page (`design/theme-demo/index.html`), add its import-map entry there and a `registry.register(...)` line in `design/theme-demo/theme-demo.js`. The page's probe, `node design/theme-demo/probe.mjs`, switches themes several times and checks targets, leaks, persistence and alignment.

Regenerate every theme's review copy whenever `src/menu` or the contract changes: the picker page loads the runtime from one copy and each theme from its own.

## Required proofs

A theme is ready when all of these pass, with results recorded in the plan and a row in `design/REVIEW.md`:

1. **Contract check**: `npm run check` (`menuThemeProblems` is empty, every asset and licence file exists).
2. **Alignment**: `npm run test:align`: wrist markers on the wrists at 1600×1000, 1715×1032, 844×390 and 390×844, DPR 1 and 2. Existing themes measure 0.00 px; the limit is 3 px.
3. **Flow**: `npm run test:flow`: hero hold with keep-holding cue and reward lap, previews, back, library, more, Play fires once, resting-wrist gate, and target sizes and gaps on every screen.
4. **VR**: `npm run test:xr`: Enter VR on an emulated Quest 3, look behind, up and down, controller ray hover and hold, Play fires once, hand pinch, exit VR.
5. **Screenshots**: `npm run capture` (idle, arming, selected) plus the flow script's `shots/nav-*.png`, compared by eye with the approved comp; the VR probe's `shots/xr-*.png` (behind, up, down); and the window shapes 32:9, 16:10, 16:9, 844×390 and 390×844. List the differences you accept (animation phase, random effects).
6. **Switching**: the theme loads again in the same page without errors or leaks (add it to the picker page and run its probe).

## Licences

- Record every third-party file in `LICENSE.md`: file, what it is, source URL, author, licence. Ship the licence text next to fonts.
- Prefer CC0 or public-domain art and plain font licences (OFL, GUST). Avoid AGPL and non-commercial terms.
- Procedural code needs no asset licence; say so in `LICENSE.md`.
- Theme code is MIT (Copyright (c) 2026 Gambit Games LLC); AeroBeat-made theme art is CC BY-NC 4.0. Third-party files keep their own licences.
