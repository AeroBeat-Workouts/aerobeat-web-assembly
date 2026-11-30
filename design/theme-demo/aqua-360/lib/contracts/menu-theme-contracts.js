// @ts-check

import { isFiniteNumber, isNonEmptyString, isRecord } from "./contract-guards.js";

/**
 * Menu theme contract: the only surface through which the shared AeroBeat menu
 * runtime talks to a theme.
 *
 * Every theme shares the same screens, targets, interaction rules and flow. The
 * runtime owns them:
 * - screen flow (home, playlist preview, library, more, back, play),
 * - the two-wrist overlap-and-hold rule and the resting-wrist safety gate,
 * - input lockout while targets move,
 * - flat, camera-facing hit planes registered from each visual's declared hit rectangle,
 * - wrist-to-screen alignment (wrist markers are placed by the runtime on the camera ray),
 * - fitting any window shape (32:9 to tall portrait): the 1600x1000 design frame stays fully
 *   visible and the rest of the screen shows more of the same 360-degree world, never a crop,
 * - WebXR: entering VR, head tracking, and controller/hand rays as one more pointer input on the
 *   same target rules (aim to hover, hold trigger or pinch to select),
 * - drawing the sky around the viewer (the sky layer is drawn first, before everything else),
 * - content loading (playlists, covers, songs) and all menu copy.
 *
 * A theme only changes how things look and move. It supplies:
 * - `view`: camera height and horizon row (how the design frame sits in its world),
 * - `environment`: the 360-degree place around the athlete: a sky covering every direction
 *   (equirectangular image, cubemap, or a procedural shader), optional near geometry (ground,
 *   water) and optional per-frame motion,
 * - one visual per target role (`targets`), including hover, arming progress and selected states,
 * - the one show/hide motion (`motion`), including the hero content swap,
 * - `art`: how content (covers, names, labels) is drawn onto canvases,
 * - `wrist`: the wrist marker visual, drawn by the theme and placed by the runtime,
 * - `palette` and `typeface`: descriptive tokens for theme pickers and docs.
 *
 * Themes are JavaScript objects with functions, not serializable data. Runtime
 * objects (PlayCanvas entities, materials, textures) cross the boundary as
 * `unknown`; this contract stays free of PlayCanvas and browser imports.
 *
 * World axes: the athlete stands fixed at the origin facing north. North (forward) is -Z, up is
 * +Y, east (right) is +X; the design camera sits at (0, view.eyeHeight, 0). A theme must look
 * sensible in every direction (look behind, up and down), because VR viewers turn around and
 * very wide or tall screens see far to the sides, above and below.
 *
 * Version 2 replaced version 1's camera-pinned `backdrop` quad with `environment`. Version 1
 * themes are rejected with a message that says so.
 *
 * The hero reward beat (a 0.3 s "keep holding" lap after the hold completes) is
 * timed by the runtime; the theme renders it from `MenuTargetState.progress/head/band`.
 */

/** Schema ID every menu theme declares. */
export const menuThemeSchema = "aerobeat/menu_theme";
/** Current menu theme contract version. */
export const menuThemeVersion = 2;

/**
 * The design frame: layouts are authored in design pixels on this frame, which the
 * runtime keeps fully visible at any aspect ratio (it widens the vertical field of view
 * on narrow screens). In VR the frame is a band of world space in front of the athlete, seen
 * from the design camera position.
 * @type {Readonly<{width: 1600, height: 1000, fovDegrees: 40}>}
 */
export const menuDesignFrame = Object.freeze({ width: 1600, height: 1000, fovDegrees: 40 });

/**
 * @typedef {"hero" | "recommendation" | "songItem" | "secondary" | "primaryAction"} MenuTargetRole
 */

/**
 * World axes shared by every theme: the athlete faces north.
 * @type {Readonly<{forward: readonly [0, 0, -1], up: readonly [0, 1, 0], right: readonly [1, 0, 0]}>}
 */
export const menuWorldAxes = Object.freeze({
  forward: /** @type {const} */ (Object.freeze([0, 0, -1])),
  up: /** @type {const} */ (Object.freeze([0, 1, 0])),
  right: /** @type {const} */ (Object.freeze([1, 0, 0]))
});

/** Sky kinds an environment can use. @type {readonly ("equirect" | "cubemap" | "shader")[]} */
export const menuSkyKinds = Object.freeze(["equirect", "cubemap", "shader"]);

/** Target roles a theme must provide a visual for. @type {readonly MenuTargetRole[]} */
export const menuTargetRoles = Object.freeze(["hero", "recommendation", "songItem", "secondary", "primaryAction"]);

/**
 * Stable target names per role. `hero` is also the centre object on every non-home
 * screen. `songItem` slots show songs, "+N more songs" and placeholder entries.
 * `library` and `back` share one position, as do `more` and `play`.
 * @type {Readonly<Record<MenuTargetRole, readonly string[]>>}
 */
export const menuTargetNames = Object.freeze({
  hero: Object.freeze(["hero"]),
  recommendation: Object.freeze(["rec-1", "rec-2", "rec-3"]),
  songItem: Object.freeze(["bubble-1", "bubble-2", "bubble-3", "bubble-4"]),
  secondary: Object.freeze(["library", "more", "back"]),
  primaryAction: Object.freeze(["play"])
});

/** Content drawings a theme must provide. @type {readonly (keyof MenuThemeArt)[]} */
export const menuArtKinds = Object.freeze(["info", "recommendation", "song", "label", "action"]);

/**
 * @typedef {Object} MenuThemeView
 * @property {number} eyeHeight Camera height above the ground/water plane (y = 0), in metres (a standing athlete: 1.6). One world unit is one metre; in VR the head is at its real height ("local-floor") or here.
 * @property {number} horizonY Screen row of the horizon in design pixels (0..1000).
 * @property {string} clearColor `#RRGGBB` clear colour (seen only where the sky draws nothing).
 * @property {number} farClip Camera far clip distance in metres.
 */

/**
 * What the runtime hands every theme function as `ctx`. Engine objects are typed
 * `unknown` here so the contract carries no PlayCanvas dependency; at runtime `pc` is
 * the PlayCanvas 2.21.x module the menu was created with.
 * @typedef {Object} MenuThemeContext
 * @property {unknown} pc The PlayCanvas module (use it instead of importing PlayCanvas, so menu and theme share one engine).
 * @property {unknown} app The PlayCanvas application.
 * @property {unknown} device Its graphics device.
 * @property {unknown} camera Camera entity. On screens it stays at the design camera (only its field of view changes on resize); in VR it follows the head.
 * @property {unknown} cameraPosition Design camera position (Vec3, fixed at (0, eyeHeight, 0)); targets are laid out from it.
 * @property {unknown} cameraRotation Design camera rotation (Quat, fixed); camera-facing visuals use it.
 * @property {unknown} headPosition Live viewer position (Vec3): the design camera on screens, the tracked head in VR. Shaders can use PlayCanvas's per-eye `view_position` uniform instead.
 * @property {boolean} xr Whether a VR session is presenting.
 * @property {unknown} worldLayer The rendered layer; transparent draw order is manual (`meshInstance.drawOrder`).
 * @property {boolean} reduced `prefers-reduced-motion` is set: skip ambient motion.
 * @property {boolean} software Software rasteriser detected (rendering is paced to 20 fps there).
 * @property {number} time Seconds since start (wall clock).
 * @property {number} readyAt `time` when the menu became ready, or -1 before.
 * @property {(sx: number, sy: number) => unknown} rayAt World ray direction through a design pixel (not normalised; camera depth 1).
 * @property {(sx: number, sy: number, depth: number) => unknown} worldAt World point under a design pixel at a camera depth.
 * @property {(sx: number, sy: number) => number} groundDepth Camera depth at which the ray through a design pixel meets y = 0.
 * @property {(depth: number) => number} pxAt World size of one design pixel at a camera depth.
 * @property {(sx: number, sy: number) => {depth: number, px: number, scale: number, floor: number, ground: number}} menuPlace Where a menu target that touches the ground at design pixel (sx, sy) stands at true scale: 1.5-2 m away (`depth`), `px` metres per design pixel, `scale` relative to standing on the ground at `ground` m, and its own contact plane at height `floor` (screens project it onto the real ground; in VR it floats in front of it).
 * @property {(name: string, parent?: unknown) => unknown} entity Creates an entity (under the scene root by default).
 * @property {(entity: unknown, mesh: unknown, material: unknown, order?: number) => unknown} addRender Adds one mesh instance on the world layer with a draw order.
 * @property {(positions: number[], normals: number[], uvs: number[], indices: number[]) => unknown} mesh Builds a mesh.
 * @property {unknown} quad Unit XY quad mesh facing +Z.
 * @property {(source: unknown, options?: {repeat?: boolean, mips?: boolean}) => unknown} texture RGBA8 texture from an image or canvas.
 * @property {(url: string) => Promise<unknown>} loadImage Loads an image; resolves null on failure.
 * @property {(entity: unknown, options: {radius: number, onPop: (hit: {point: unknown}) => void}) => {enabled: boolean, remove: () => void}} [addPoppable] Registers an ambient bubble (entity world position = centre, radius in metres) that the athlete can pop: the runtime calls onPop once on a click or tap, a webcam wrist passing over it, or a VR trigger/pinch press aimed at it, then disables it until the theme sets enabled = true. Input stays in the runtime; the theme only draws the pop.
 */

/**
 * One timed step of the show/hide motion.
 * @typedef {Object} MenuMotionStep
 * @property {number} duration Seconds.
 * @property {(k: number) => number} ease Easing of 0..1 progress (may overshoot).
 */

/**
 * The theme's one show/hide motion. The runtime schedules it; the theme renders the
 * resulting `MenuTargetState.show` (0 hidden .. 1 shown).
 * @typedef {Object} MenuThemeMotion
 * @property {MenuMotionStep} hide Show 1 -> 0 for targets that leave.
 * @property {MenuMotionStep} show Show 0 -> 1 for targets that arrive.
 * @property {number} showDelay Seconds after a screen change before arrivals start when something hides.
 * @property {number} hideStagger Seconds between successive leaving targets.
 * @property {number} showStagger Seconds between successive arriving targets.
 * @property {{delay: number, duration: number}} glide The hero moving between home and centre when it keeps its playlist.
 * @property {{out: number, in: number}} swap Seconds for the hero's content to leave and return when it changes in place.
 */

/**
 * Content for the hero/centre object (home hero, playlist preview, placeholder screens).
 * @typedef {Object} MenuInfoArt
 * @property {readonly unknown[] | null} art Loaded cover images (1 cover, or up to 4 member covers), or null for text-only.
 * @property {string} title Playlist or screen name.
 * @property {readonly string[]} lines Information lines under the title.
 * @property {number} cue Index of a line to draw as an emphasised cue ("Keep holding", "Starting"), or -1.
 * @property {string} [owner] Playlist owner (playlist screens only).
 * @property {number} [songCount] Number of songs (playlist screens only).
 * @property {readonly {art: unknown, title: string}[]} [songs] The first songs (cover image or null, title), the same ones the song items show (playlist screens only).
 */

/**
 * @typedef {Object} MenuThemeArt
 * @property {(spec: MenuInfoArt) => unknown} info Draws the hero/centre content; returns a canvas or image.
 * @property {(spec: {art: readonly unknown[], title: string, songCount?: number}) => unknown} recommendation Draws a recommended playlist.
 * @property {(spec: {art: unknown, title: string}) => unknown} song Draws one song (its cover image may be null).
 * @property {(spec: {title: string, sub: string | null}) => unknown} label Draws a text-only item ("+17 / more songs", "Settings").
 * @property {(spec: {id: "library" | "more" | "back" | "play", title: string, sub: string | null, icon: "back" | "play" | null}) => unknown} action Draws a secondary or primary action label.
 */

/**
 * Where a target sits, returned by `MenuTargetVisual.build`. The runtime places the
 * target root at `position` (camera-facing) and adds one flat hit plane of `hit` size as a
 * child of the root, so the hit area follows the visual.
 * @typedef {Object} MenuTargetPlacement
 * @property {number} depth Camera-space depth of the target in metres.
 * @property {readonly [number, number]} position Design-pixel position of the root (the hero's home position).
 * @property {readonly [number, number]} [center] Hero only: design-pixel position on non-home screens.
 * @property {{width: number, height: number, x?: number, y?: number}} hit Hit rectangle in design pixels; x/y offset it from the root (y up).
 */

/**
 * Runtime-owned state of one target, passed to its theme visual every frame.
 * The theme reads it and may store its own entities under `view`.
 * @typedef {Object} MenuTargetState
 * @property {string} name Stable target name (see `menuTargetNames`).
 * @property {MenuTargetRole} role Target role.
 * @property {number} index Index within its role.
 * @property {unknown} root Root entity; the theme parents its visuals here and positions it (base + its own offsets).
 * @property {unknown} base World position the runtime wants the root at (moves while gliding).
 * @property {number} px World size of one design pixel at the target's depth.
 * @property {boolean} visible Whether the current screen shows this target.
 * @property {number} show Show/hide progress: 0 hidden .. 1 shown (can overshoot).
 * @property {boolean} enabled Whether anything of the target should render.
 * @property {boolean} live Accepts input (shown and nothing moving).
 * @property {boolean} hover At least one wrist overlaps the target.
 * @property {number} hoverAmt Smoothed hover 0..1 (only while live).
 * @property {number} arm Raw two-wrist hold progress 0..1.
 * @property {number} armSm Smoothed hold/lift amount 0..1 (1 during the hero reward beat).
 * @property {number} progress Progress shown on the target 0..1 (the hold, or 1 during beats).
 * @property {number} head 0..1 position of a bright lap head during the hero reward beat and Play confirmation, else 0.
 * @property {number} band 0..1 strength of the progress band (fades while the hero glides away).
 * @property {number} flash 0..1 selection flash.
 * @property {number} dipT Seconds since the target was selected in place (song items, Play), or -1.
 * @property {boolean} beat Hero only: the reward beat or its glide is running.
 * @property {"home" | "center" | null} at Hero only: where it stands.
 * @property {unknown} content The content texture currently shown.
 * @property {{phase: "out" | "in", k: number} | null} swap Hero only: content swap in progress.
 * @property {Record<string, unknown>} view Theme-owned data for this target.
 */

/**
 * The visual for one target role.
 * @typedef {Object} MenuTargetVisual
 * @property {(ctx: MenuThemeContext, target: MenuTargetState) => MenuTargetPlacement} build Builds the visual once; returns its placement.
 * @property {(ctx: MenuThemeContext, target: MenuTargetState, dt: number) => void} update Renders hover, arming, selected and show states each frame.
 * @property {(ctx: MenuThemeContext, target: MenuTargetState, texture: unknown) => void} setContent Shows a content texture.
 * @property {(ctx: MenuThemeContext, target: MenuTargetState) => void} [select] Optional feedback when the target fires (splash, burst).
 */

/**
 * The sky: covers every direction around the viewer. The runtime draws it on its own sky layer,
 * before everything else, centred on the viewer (depth test and depth write off), so it always
 * looks infinitely far away.
 * - `equirect`: one 2:1 equirectangular image; its centre column faces north (-Z), east is to the right.
 * - `cubemap`: six images in PlayCanvas cubemap order +X, -X, +Y, -Y, +Z, -Z.
 * - `shader`: `material(ctx)` returns a material for the sky sphere; compute the view direction as
 *   `normalize(vWorld - view_position)` so it is right for both eyes in VR.
 * @typedef {{kind: "equirect", url: string} | {kind: "cubemap", urls: readonly [string, string, string, string, string, string]} | {kind: "shader", material: (ctx: MenuThemeContext) => unknown}} MenuThemeSky
 */

/**
 * The 360-degree place around the athlete. Layers by distance: the sky (and far world baked into
 * it), near geometry built in world space (ground, water surface), and motion animated on top.
 * @typedef {Object} MenuThemeEnvironment
 * @property {MenuThemeSky} sky Sky in every direction.
 * @property {(ctx: MenuThemeContext) => void} [build] Builds near geometry in world space (create entities with `ctx.entity`); runs once after `load`.
 * @property {(ctx: MenuThemeContext, dt: number) => void} [update] Per-frame motion of the environment; runs every frame.
 */

/**
 * The wrist marker visual. The runtime places its entity on the camera ray through the
 * wrist, scaled so that a circle of radius `rim` (in quad half-size units) is exactly
 * the wrist's hit disc.
 * @typedef {Object} MenuThemeWrist
 * @property {(ctx: MenuThemeContext, index: number) => {entity: unknown, rim: number}} build Creates marker `index` (0 left, 1 right) on a unit quad.
 * @property {(ctx: MenuThemeContext, marker: {entity: unknown, rim: number}, state: {active: boolean, x: number, y: number, dir: unknown, forward: unknown, dt: number, xr: boolean}) => void} update Per-frame styling (active = a hold is running); dir/forward are world vectors from the design camera. In VR (`xr`) the marker is the cursor where a controller or hand ray meets the menu band, and x/y are its position on the design frame scaled to the canvas.
 */

/**
 * @typedef {Object} MenuTheme
 * @property {"aerobeat/menu_theme"} schema Schema ID.
 * @property {2} version Contract version.
 * @property {string} id Stable kebab-case theme ID.
 * @property {string} name Human name.
 * @property {string} themeVersion Theme version.
 * @property {Readonly<Record<string, string>>} palette Named `#RRGGBB` colours (descriptive; used by theme pickers and docs).
 * @property {string} typeface Primary font family name.
 * @property {MenuThemeView} view Camera framing.
 * @property {MenuThemeMotion} motion The one show/hide motion.
 * @property {(ctx: MenuThemeContext) => Promise<void>} load Loads fonts and textures and builds shared pools (effects).
 * @property {MenuThemeEnvironment} environment The 360-degree place around the athlete.
 * @property {MenuThemeArt} art Content drawings.
 * @property {Readonly<Record<MenuTargetRole, MenuTargetVisual>>} targets One visual per role.
 * @property {MenuThemeWrist} wrist Wrist marker (also the VR ray cursor).
 * @property {(ctx: MenuThemeContext, dt: number, ready: boolean) => void} update Per-frame global work (uniforms, effects); runs every frame.
 * @property {(ctx: MenuThemeContext, scene: {targets: readonly MenuTargetState[], wrists: readonly {entity: unknown, rim: number}[]}, on: boolean) => void} warmUp Draws every material once, invisibly, before the menu is ready (on), then restores (off).
 */

const themeKeys = /** @type {const} */ (["schema", "version", "id", "name", "themeVersion", "palette", "typeface", "view", "motion", "load", "environment", "art", "targets", "wrist", "update", "warmUp"]);
const visualRequired = /** @type {const} */ (["build", "update", "setContent"]);

/**
 * @param {unknown} value
 * @returns {boolean}
 */
const isHexColor = (value) => typeof value === "string" && /^#[0-9A-Fa-f]{6}$/u.test(value);
/**
 * @param {unknown} value
 * @returns {boolean}
 */
const isPositive = (value) => isFiniteNumber(value) && value > 0;

/**
 * Lists every problem with a menu theme object, so theme authors get all of them at once.
 * An empty list means the theme satisfies the contract.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
export function menuThemeProblems(value) {
  /** @type {string[]} */
  const problems = [];
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return ["theme must be an object"];
  }
  const theme = /** @type {Record<string, unknown>} */ (value);
  for (const key of Object.keys(theme)) {
    if (key !== "backdrop" && !themeKeys.includes(/** @type {typeof themeKeys[number]} */ (key))) problems.push(`unknown key ${key}`);
  }
  if (theme.schema !== menuThemeSchema) problems.push(`schema must be "${menuThemeSchema}"`);
  if (theme.version === 1) problems.push(`version 1 themes are no longer supported: contract v${menuThemeVersion} replaced the camera-pinned backdrop with a 360-degree environment (see environment)`);
  else if (theme.version !== menuThemeVersion) problems.push(`version must be ${menuThemeVersion}`);
  if (!(typeof theme.id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(theme.id))) problems.push("id must be kebab-case");
  if (!isNonEmptyString(theme.name)) problems.push("name must be a non-empty string");
  if (!isNonEmptyString(theme.themeVersion)) problems.push("themeVersion must be a non-empty string");
  if (!isNonEmptyString(theme.typeface)) problems.push("typeface must be a non-empty string");

  if (!isRecord(theme.palette)) {
    problems.push("palette must be a record of #RRGGBB colours");
  } else {
    for (const [name, color] of Object.entries(theme.palette)) {
      if (!isHexColor(color)) problems.push(`palette.${name} must be #RRGGBB`);
    }
    if (Object.keys(theme.palette).length === 0) problems.push("palette must name at least one colour");
  }

  const view = theme.view;
  if (!isRecord(view)) {
    problems.push("view must be an object");
  } else {
    if (!isPositive(view.eyeHeight)) problems.push("view.eyeHeight must be a positive number");
    if (!(isFiniteNumber(view.horizonY) && view.horizonY > 0 && view.horizonY < menuDesignFrame.height)) problems.push("view.horizonY must be inside the design frame");
    if (!isHexColor(view.clearColor)) problems.push("view.clearColor must be #RRGGBB");
    if (!isPositive(view.farClip)) problems.push("view.farClip must be a positive number");
  }

  const motion = theme.motion;
  if (!isRecord(motion)) {
    problems.push("motion must be an object");
  } else {
    for (const step of ["hide", "show"]) {
      const s = motion[step];
      if (!isRecord(s) || !isPositive(s.duration) || typeof s.ease !== "function") problems.push(`motion.${step} must be {duration > 0, ease()}`);
    }
    for (const n of ["showDelay", "hideStagger", "showStagger"]) {
      if (!(isFiniteNumber(motion[n]) && Number(motion[n]) >= 0)) problems.push(`motion.${n} must be a number >= 0`);
    }
    const glide = motion.glide;
    if (!isRecord(glide) || !(isFiniteNumber(glide.delay) && glide.delay >= 0) || !isPositive(glide.duration)) problems.push("motion.glide must be {delay >= 0, duration > 0}");
    const swap = motion.swap;
    if (!isRecord(swap) || !isPositive(swap.out) || !isPositive(swap.in)) problems.push("motion.swap must be {out > 0, in > 0}");
  }

  for (const fn of ["load", "update", "warmUp"]) {
    if (typeof theme[fn] !== "function") problems.push(`${fn} must be a function`);
  }

  if (theme.backdrop !== undefined) problems.push("backdrop was removed in contract v2: draw the sky with environment.sky and scenery with environment.build");
  problems.push(...menuEnvironmentProblems(theme.environment));

  const art = theme.art;
  if (!isRecord(art)) {
    problems.push("art must be an object");
  } else {
    for (const kind of menuArtKinds) if (typeof art[kind] !== "function") problems.push(`art.${kind} must be a function`);
  }

  const targets = theme.targets;
  if (!isRecord(targets)) {
    problems.push("targets must be an object with one visual per role");
  } else {
    for (const key of Object.keys(targets)) {
      if (!menuTargetRoles.includes(/** @type {MenuTargetRole} */ (key))) problems.push(`targets.${key} is not a target role`);
    }
    for (const role of menuTargetRoles) {
      const visual = targets[role];
      if (!isRecord(visual)) { problems.push(`targets.${role} is required`); continue; }
      for (const fn of visualRequired) if (typeof visual[fn] !== "function") problems.push(`targets.${role}.${fn} must be a function`);
      if (visual.select !== undefined && typeof visual.select !== "function") problems.push(`targets.${role}.select must be a function when present`);
    }
  }

  const wrist = theme.wrist;
  if (!isRecord(wrist) || typeof wrist.build !== "function" || typeof wrist.update !== "function") problems.push("wrist must be {build(), update()}");

  return problems;
}

/**
 * Lists every problem with a theme's `environment` slot.
 * @param {unknown} value
 * @returns {string[]}
 */
export function menuEnvironmentProblems(value) {
  if (!isRecord(value)) return ["environment must be an object with a sky"];
  /** @type {string[]} */
  const problems = [];
  for (const key of Object.keys(value)) {
    if (!["sky", "build", "update"].includes(key)) problems.push(`unknown key environment.${key}`);
  }
  const sky = value.sky;
  if (!isRecord(sky) || !menuSkyKinds.includes(/** @type {"shader"} */ (sky.kind))) {
    problems.push(`environment.sky must be {kind: ${menuSkyKinds.map((k) => `"${k}"`).join(" | ")}, ...}`);
  } else if (sky.kind === "equirect") {
    if (!isNonEmptyString(sky.url)) problems.push("environment.sky.url must be the equirectangular image URL");
  } else if (sky.kind === "cubemap") {
    if (!Array.isArray(sky.urls) || sky.urls.length !== 6 || !sky.urls.every(isNonEmptyString)) problems.push("environment.sky.urls must be six image URLs (+X, -X, +Y, -Y, +Z, -Z)");
  } else if (typeof sky.material !== "function") {
    problems.push("environment.sky.material must be a function returning the sky material");
  }
  for (const fn of ["build", "update"]) {
    if (value[fn] !== undefined && typeof value[fn] !== "function") problems.push(`environment.${fn} must be a function when present`);
  }
  return problems;
}

/**
 * @param {unknown} value
 * @returns {value is MenuTheme}
 */
export function isMenuTheme(value) {
  return menuThemeProblems(value).length === 0;
}

/**
 * Throws a TypeError listing every problem when `value` is not a valid menu theme.
 * @param {unknown} value
 * @returns {MenuTheme}
 */
export function assertMenuTheme(value) {
  const problems = menuThemeProblems(value);
  if (problems.length > 0) throw new TypeError(`invalid menu theme: ${problems.join("; ")}`);
  return /** @type {MenuTheme} */ (value);
}

/**
 * Validates the placement a theme visual returns from `build`.
 * @param {unknown} value
 * @param {boolean} hero Whether the target is the hero (which also needs `center`).
 * @returns {string[]}
 */
export function menuPlacementProblems(value, hero) {
  if (!isRecord(value)) return ["placement must be an object"];
  /** @type {string[]} */
  const problems = [];
  /**
   * @param {unknown} p
   * @returns {boolean}
   */
  const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(isFiniteNumber);
  if (!isPositive(value.depth)) problems.push("placement.depth must be a positive number");
  if (!isPoint(value.position)) problems.push("placement.position must be [x, y] design pixels");
  if (hero && !isPoint(value.center)) problems.push("hero placement.center must be [x, y] design pixels");
  const hit = value.hit;
  if (!isRecord(hit) || !isPositive(hit.width) || !isPositive(hit.height) ||
    (hit.x !== undefined && !isFiniteNumber(hit.x)) || (hit.y !== undefined && !isFiniteNumber(hit.y))) {
    problems.push("placement.hit must be {width > 0, height > 0, x?, y?} design pixels");
  }
  return problems;
}
