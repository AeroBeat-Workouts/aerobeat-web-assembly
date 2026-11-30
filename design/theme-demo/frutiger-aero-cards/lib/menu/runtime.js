// @ts-check
// Shared AeroBeat menu runtime (PlayCanvas 2.21.x).
//
// Owns everything every menu theme shares: screen flow (home, playlist preview,
// library, more, back, play), target registration with flat hit planes, the
// two-wrist overlap-and-hold rule (hands.js), the resting-wrist safety gate, input
// lockout while things move, wrist-to-screen alignment, resize/rotation fitting and
// content loading. A theme (see @aerobeat/web-contracts/menu-theme-contracts) only
// draws and animates; the runtime calls it through that contract and nothing else.
//
// Extracted from design/style-comps/helvetica-aqua (and frutiger-aero, which copied
// its interaction system). Not wired into the live game yet.

import { assertMenuTheme, menuDesignFrame, menuPlacementProblems } from "@aerobeat/web-contracts/menu-theme-contracts";
import { createHands, WRIST_DIAMETER } from "./hands.js";
import { prepareMenuContent } from "./content.js";

/** @typedef {import("@aerobeat/web-contracts/menu-theme-contracts").MenuTheme} MenuTheme */
/** @typedef {import("@aerobeat/web-contracts/menu-theme-contracts").MenuTargetRole} MenuTargetRole */
/** @typedef {import("@aerobeat/web-contracts/menu-theme-contracts").MenuThemeContext} MenuThemeContext */
/** @typedef {import("./content.js").MenuContentData} MenuContentData */

// Timing shared by every theme (seconds).
const BEAT = 0.30;            // hero only: the "keep holding" lap after the hold completes
const KEEP_HOLDING = 0.45;    // hero hold progress from which the cue content shows
const PLAY_RETURN = 1.6;      // Play confirmation: the hero returns to the preview content
const PLAY_END = 1.95;
const GLIDE_BAND_FADE = 0.6;  // the hero's progress band fades while it glides away
const GLIDE_SWAP = 0.5;       // a gliding hero changes content this long after the screen change
const GLIDE_RISE = 0.62;      // arrivals wait until the glide is this far along
const DIP_END = 1.2;          // in-place selection feedback window
const SETTLE = 0.05;
const WRIST_DEPTH = 0.6;      // camera-space depth of the wrist markers (m)

/** @param {string} h */
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
/** @param {number} x */
const clamp01 = (x) => Math.min(1, Math.max(0, x));
/** @param {number} x */
const easeInOut = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** @param {number} a @param {number} b @param {number} k */
const lerp = (a, b, k) => a + (b - a) * k;

/** Software rasterisers (SwiftShader) queue frames at 60 fps; there we drop MSAA and pace rendering. */
function detectSoftware() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl && gl.getExtension("WEBGL_debug_renderer_info");
    const name = gl && ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return false; }
}

/**
 * Creates the menu on a canvas and resolves once it is ready (warmed up, entrance started).
 *
 * @param {Object} options
 * @param {typeof import("playcanvas")} options.pc PlayCanvas 2.21.x module (shared with the theme as ctx.pc).
 * @param {HTMLCanvasElement} options.canvas Canvas that fills its window.
 * @param {MenuTheme} options.theme A theme satisfying the menu theme contract.
 * @param {MenuContentData} options.content Playlist data.
 * @param {(path: string) => string} options.coverUrl Resolves content cover paths.
 * @param {boolean} [options.nativePixelRatio] Keep the real devicePixelRatio under software rendering (alignment probe).
 */
export async function createMenu({ pc, canvas, theme, content, coverUrl, nativePixelRatio = false }) {
  assertMenuTheme(theme);
  if (!String(pc.version).startsWith("2.21.")) console.warn(`menu runtime expects PlayCanvas 2.21.x, got ${pc.version}`);
  const lists = prepareMenuContent(content, coverUrl);

  const SOFTWARE = detectSoftware();
  const app = new pc.Application(canvas, { graphicsDeviceOptions: { antialias: !SOFTWARE, alpha: false } });
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  const device = app.graphicsDevice;
  device.maxPixelRatio = (SOFTWARE && !nativePixelRatio) ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // -------------------------------------------------------------------------
  // Camera and design space: a 1600x1000 design frame, kept fully visible.
  // -------------------------------------------------------------------------
  const DEG = Math.PI / 180;
  const DW = menuDesignFrame.width, DH = menuDesignFrame.height, FOV = menuDesignFrame.fovDegrees;
  const TAN = Math.tan(FOV / 2 * DEG), FOCAL = DH / 2 / TAN;
  const { eyeHeight, horizonY, clearColor, farClip } = theme.view;
  const PITCH = -Math.atan((DH / 2 - horizonY) / FOCAL) / DEG;
  const CAM_POS = new pc.Vec3(0, eyeHeight, 0);

  const cam = new pc.Entity("camera");
  const [cr, cg, cb] = hex(clearColor);
  cam.addComponent("camera", {
    clearColor: new pc.Color(cr, cg, cb), fov: FOV, nearClip: 0.05, farClip,
    gammaCorrection: pc.GAMMA_NONE, toneMapping: pc.TONEMAP_LINEAR
  });
  cam.setPosition(CAM_POS);
  cam.setEulerAngles(PITCH, 0, 0);
  app.root.addChild(cam);
  const camera = /** @type {import("playcanvas").CameraComponent} */ (cam.camera);
  // Keep the whole design frame visible at any aspect ratio, and follow window resizes
  // and phone rotation (PlayCanvas does not resize the canvas on its own).
  function fitView() {
    app.resizeCanvas();
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const aspect = w / Math.max(1, h);
    camera.fov = aspect >= DW / DH ? FOV : 2 * Math.atan(TAN * (DW / DH) / aspect) / DEG;
  }
  let orientTimer = 0;
  const onOrientation = () => { clearTimeout(orientTimer); orientTimer = setTimeout(fitView, 150); };
  addEventListener("resize", fitView);
  addEventListener("orientationchange", onOrientation);
  visualViewport?.addEventListener("resize", fitView);
  fitView();
  const CAM_ROT = cam.getRotation().clone();

  /** @param {number} sx @param {number} sy */
  const rayAt = (sx, sy) => CAM_ROT.transformVector(new pc.Vec3((sx / DW * 2 - 1) * TAN * (DW / DH), (1 - sy / DH * 2) * TAN, -1), new pc.Vec3());
  /** @param {number} sx @param {number} sy @param {number} d */
  const worldAt = (sx, sy, d) => CAM_POS.clone().add(rayAt(sx, sy).mulScalar(d));
  /** @param {number} sx @param {number} sy */
  const groundDepth = (sx, sy) => -eyeHeight / rayAt(sx, sy).y;
  /** @param {number} d */
  const pxAt = (d) => 2 * d * TAN / DH;

  const worldLayer = /** @type {import("playcanvas").Layer} */ (app.scene.layers.getLayerByName("World"));
  worldLayer.transparentSortMode = pc.SORTMODE_MANUAL;
  // Hit planes live on a layer no camera renders: they exist only for hands.js.
  const hitLayer = new pc.Layer({ name: "Hit" });
  app.scene.layers.push(hitLayer);
  const hitMaterial = new pc.StandardMaterial();

  /** @param {number[]} p @param {number[]} n @param {number[]} uv @param {number[]} idx */
  function mesh(p, n, uv, idx) {
    const m = new pc.Mesh(device);
    m.setPositions(p); m.setNormals(n); m.setUvs(0, uv); m.setIndices(idx);
    m.update();
    return m;
  }
  const QUAD = mesh([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
    [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  /**
   * @param {import("playcanvas").Entity} e @param {import("playcanvas").Mesh} m
   * @param {import("playcanvas").Material} mat @param {number} [order] @param {import("playcanvas").Layer} [layer]
   */
  function addRender(e, m, mat, order = 0, layer = worldLayer) {
    e.addComponent("render", { castShadows: false, receiveShadows: false, layers: [layer.id] });
    const mi = new pc.MeshInstance(m, mat);
    mi.drawOrder = order;
    /** @type {import("playcanvas").RenderComponent} */ (e.render).meshInstances = [mi];
    return mi;
  }
  /** @param {string} name @param {import("playcanvas").Entity} [parent] */
  function entity(name, parent = app.root) { const e = new pc.Entity(name); parent.addChild(e); return e; }
  /** @param {HTMLImageElement | HTMLCanvasElement} source @param {{repeat?: boolean, mips?: boolean}} [o] */
  function texture(source, { repeat = false, mips = true } = {}) {
    const t = new pc.Texture(device, {
      format: pc.PIXELFORMAT_RGBA8, mipmaps: mips,
      minFilter: mips ? pc.FILTER_LINEAR_MIPMAP_NEAREST : pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR,
      addressU: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE
    });
    t.setSource(source);
    return t;
  }
  /** @param {string | null} url @returns {Promise<HTMLImageElement | null>} */
  function loadImage(url) {
    return new Promise((ok) => {
      if (!url) { ok(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => ok(img);
      img.onerror = () => { console.warn("image failed " + url); ok(null); };
      img.src = url;
    });
  }

  /** @type {MenuThemeContext & {time: number, readyAt: number}} */
  const ctx = {
    pc, app, device, camera: cam, cameraPosition: CAM_POS, cameraRotation: CAM_ROT, worldLayer,
    reduced: REDUCED, software: SOFTWARE, time: 0, readyAt: -1,
    rayAt, worldAt, groundDepth, pxAt,
    entity: /** @type {MenuThemeContext["entity"]} */ (entity),
    addRender: /** @type {MenuThemeContext["addRender"]} */ (addRender),
    mesh, quad: QUAD,
    texture: /** @type {MenuThemeContext["texture"]} */ (texture),
    loadImage: /** @type {MenuThemeContext["loadImage"]} */ (loadImage)
  };

  // -------------------------------------------------------------------------
  // Targets and screen state
  // -------------------------------------------------------------------------
  /**
   * @typedef {Object} Target
   * @property {string} name
   * @property {MenuTargetRole} role
   * @property {number} index
   * @property {import("playcanvas").Entity} root
   * @property {import("playcanvas").Vec3} base
   * @property {number} px
   * @property {boolean} visible
   * @property {number} show
   * @property {boolean} enabled
   * @property {boolean} live
   * @property {boolean} hover
   * @property {number} hoverAmt
   * @property {number} arm
   * @property {number} armSm
   * @property {number} progress
   * @property {number} head
   * @property {number} band
   * @property {number} flash
   * @property {number} dipT
   * @property {boolean} beat
   * @property {{phase: "out" | "in", k: number} | null} swap
   * @property {"home" | "center" | null} at
   * @property {unknown} content
   * @property {Record<string, unknown>} view
   * @property {number} show0 runtime: show value at the last screen change
   * @property {{t0: number, dur: number, from: number, to: number, ease: (k: number) => number}[]} segs runtime: show timeline
   * @property {string | null} key runtime: content key on the current screen
   * @property {{from: import("playcanvas").Vec3, to: import("playcanvas").Vec3, t0: number, dur: number} | null} glide runtime: hero glide
   * @property {boolean} blocked runtime: rose under a resting wrist; must be left once
   * @property {number} flashRaw runtime: decaying selection flash
   * @property {{disabled?: boolean}} handle runtime: hands.js target
   * @property {import("playcanvas").Entity} hit runtime: flat hit plane
   * @property {Record<"home" | "center", import("playcanvas").Vec3>} spots runtime: hero positions
   */
  /** @param {string} name @param {MenuTargetRole} role @param {number} index @returns {Target} */
  const makeTarget = (name, role, index) => /** @type {Target} */ ({
    name, role, index, root: entity(name), base: new pc.Vec3(), px: 1, visible: false, show: 0, enabled: true, live: false,
    hover: false, hoverAmt: 0, arm: 0, armSm: 0, progress: 0, head: 0, band: 1, flash: 0, dipT: -1, beat: false,
    swap: null, at: role === "hero" ? "home" : null, content: null, view: {},
    show0: 0, segs: [], key: null, glide: null, blocked: false, flashRaw: 0
  });

  const hands = createHands(pc, app, cam);
  /** @type {({x: number, y: number} | null)[]} */
  let wrists = [null, null];
  /** @type {string | null} */
  let armingName = null;
  hands.onState((s) => { wrists = s.wrists; armingName = s.arming?.target?.name ?? null; });
  let lastClick = -1e9;
  const onClickCapture = () => { lastClick = performance.now(); };
  window.addEventListener("click", onClickCapture, true);   // runs before hands.js's own click handler

  /** @type {Target} */ let hero;
  /** @type {Target[]} */ let recs = [];
  /** @type {Target[]} */ let bubbles = [];
  /** @type {Target} */ let library;
  /** @type {Target} */ let more;
  /** @type {Target} */ let back;
  /** @type {Target} */ let play;
  /** @type {Target[]} */ let objs = [];
  /** @typedef {{key: string, disc?: unknown, info: unknown, playCue?: unknown, bubbles: unknown[], play?: unknown}} ScreenContent */
  /** @type {ScreenContent[]} */
  const PL = [];                 // playlist content: [hero, rec-1, rec-2, rec-3]
  /** @type {Record<string, ScreenContent>} */
  const PLACE = {};              // placeholder screens: library, more
  /** @type {Record<string, unknown>} */
  const TEX = {};

  /** @typedef {{id: "boot" | "home" | "library" | "more"} | {id: "preview", index: number}} MenuScreen */
  /** @type {MenuScreen} */
  let screen = { id: "boot" };
  let busyUntil = 0;             // no selection while objects are moving
  let beatT = -1;                // hero only: the "keep holding" lap before it moves
  let playT = -1;                // Play confirmation
  let playCount = 0;
  let destroyed = false;
  /** @type {{tex: unknown, t0: number, swapped: boolean} | null} */
  let heroSwap = null;           // the hero's content leaves and comes back with new content
  /** @type {{t: number, fn: () => void}[]} */
  const calls = [];
  /**
   * Extra targets added by the host (for example a theme picker); see addTarget.
   * @typedef {{name: string, hover: boolean, arm: number, live: boolean, blocked: boolean}} ExtraTarget
   */
  /** @type {ExtraTarget[]} */
  const extras = [];
  /** @param {number} t @param {() => void} fn */
  const callAt = (t, fn) => calls.push({ t, fn });
  const busy = () => ctx.time < busyUntil || beatT >= 0;

  /** Show value 0 (hidden) .. 1 (shown) from the target's timeline segments. @param {Target} o */
  function showAt(o) {
    let v = o.show0;
    for (const s of o.segs) { if (ctx.time < s.t0) break; v = lerp(s.from, s.to, s.ease(clamp01((ctx.time - s.t0) / s.dur))); }
    return v;
  }
  /** @param {Target} o @param {unknown} tex */
  function setContent(o, tex) { o.content = tex; theme.targets[o.role].setContent(ctx, o, tex); }

  /**
   * What each target should be on a screen: visible, a content key, its texture and (hero) where.
   * @param {MenuScreen} s
   */
  function want(s) {
    /** @type {Map<Target, {visible: boolean, key?: string, at?: "home" | "center", tex?: unknown}>} */
    const m = new Map();
    /** @param {Target} o @param {{key: string, at?: "home" | "center", tex: unknown}} n */
    const set = (o, n) => m.set(o, { visible: true, ...n });
    if (s.id === "home") {
      set(hero, { key: "hero", at: "home", tex: TEX.heroHome });
      recs.forEach((r, i) => set(r, { key: r.name, tex: PL[i + 1].disc }));
      set(library, { key: "library", tex: TEX.library });
      set(more, { key: "more", tex: TEX.more });
    } else {
      const c = s.id === "preview" ? PL[s.index] : PLACE[s.id];
      set(hero, { key: c.key, at: "center", tex: c.info });
      bubbles.forEach((b, i) => set(b, { key: c.key + ":" + i, tex: c.bubbles[i] }));
      set(back, { key: "back", tex: TEX.back });
      if (s.id === "preview") set(play, { key: "play:" + c.key, tex: c.play });
      if (s.id === "library") set(more, { key: "more", tex: TEX.more });
    }
    return m;
  }

  /**
   * Changes screen with the theme's one show/hide motion: what leaves hides, what arrives
   * shows. The hero glides instead when it keeps its playlist (home <-> hero preview).
   * @param {MenuScreen} next
   */
  function goTo(next) {
    const M = theme.motion;
    const time = ctx.time;
    const w = want(next);
    let hides = 0;
    /** @type {[Target, {visible: boolean, key?: string, at?: "home" | "center", tex?: unknown}, boolean, boolean][]} */
    const plans = [];
    for (const o of objs) {
      o.show0 = showAt(o); o.segs = [];
      const n = w.get(o) ?? { visible: false };
      const glide = o.role === "hero" && o.visible && n.visible && n.key === o.key && n.at !== o.at;
      const change = o.visible && n.visible && !glide && (n.key !== o.key || Boolean(n.at && n.at !== o.at));
      if (o.visible && (!n.visible || change)) o.segs.push({ t0: time + M.hideStagger * hides++, dur: M.hide.duration, from: 1, to: 0, ease: M.hide.ease });
      plans.push([o, n, glide, change]);
    }
    let showStart = time + (hides ? M.showDelay : SETTLE);
    if (plans.some(([, , glide]) => glide)) showStart = Math.max(showStart, time + M.glide.delay + M.glide.duration * GLIDE_RISE);
    let shows = 0, end = time + (hides ? M.showDelay : 0);
    for (const [o, n, glide, change] of plans) {
      if (glide && n.at) {
        o.glide = { from: o.base.clone(), to: o.spots[n.at].clone(), t0: time + M.glide.delay, dur: M.glide.duration };
        if (n.tex !== o.content) heroSwap = { tex: n.tex, t0: time + GLIDE_SWAP, swapped: false };
        end = Math.max(end, time + M.glide.delay + M.glide.duration + 0.02);
      } else if (n.visible && (!o.visible || change)) {
        const t0 = showStart + M.showStagger * shows++;
        const at = n.at;
        callAt(t0, () => { setContent(o, n.tex); if (at) o.base.copy(o.spots[at]); });
        o.segs.push({ t0, dur: M.show.duration, from: 0, to: 1, ease: M.show.ease });
        end = Math.max(end, t0 + M.show.duration);
      }
      o.visible = n.visible;
      o.key = n.key ?? null;
      if (n.at) o.at = n.at;
    }
    busyUntil = end + SETTLE;
    screen = next;
  }

  /** @param {Target} o */
  function select(o) {
    if (!o.live || playT >= 0) return;
    // A target that rose under resting wrists must be left once before the two-wrist hold can fire it.
    if (o.blocked && performance.now() - lastClick > 80) return;
    theme.targets[o.role].select?.(ctx, o);
    if (o === hero) { beatT = 0; return; }
    const ri = recs.indexOf(o);
    if (ri >= 0) { goTo({ id: "preview", index: ri + 1 }); return; }
    if (o === library) { goTo({ id: "library" }); return; }
    if (o === more) { goTo({ id: "more" }); return; }
    if (o === back) { goTo({ id: "home" }); return; }
    if (o === play && screen.id === "preview") {
      playT = 0; o.dipT = 0; o.flashRaw = 1; playCount++;
      heroSwap = { tex: PL[screen.index].playCue, t0: ctx.time, swapped: false };
      return;
    }
    // song items: a song or placeholder entry whose screen does not exist yet
    o.dipT = 0; o.flashRaw = 1;
  }

  // -------------------------------------------------------------------------
  // Frame loop
  // -------------------------------------------------------------------------
  let last = performance.now() / 1000;
  /** @type {import("playcanvas").Entity | null} */
  let bg = null;
  /** @type {{entity: import("playcanvas").Entity, rim: number}[]} */
  let marks = [];

  app.on("update", () => {
    if (destroyed) return;
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - last); last = now;
    ctx.time += dt;
    const time = ctx.time;
    if (bg) {
      const a = (device.clientRect.width || DW) / (device.clientRect.height || DH);
      const t = Math.tan(camera.fov / 2 * DEG);   // follows fitView's widened FOV
      bg.setLocalScale(2 * t * a * 1.04, 2 * t * 1.04, 1);
    }
    if (ctx.readyAt < 0) { theme.update(ctx, dt, false); return; }

    for (let i = calls.length - 1; i >= 0; i--) if (time >= calls[i].t) { calls[i].fn(); calls.splice(i, 1); }

    // hero reward beat, then the hero glides to the centre
    if (beatT >= 0) {
      beatT += dt;
      if (beatT >= BEAT) { beatT = -1; goTo({ id: "preview", index: 0 }); }
    }
    if (playT >= 0) {
      playT += dt;
      if (playT > PLAY_RETURN && playT - dt <= PLAY_RETURN && screen.id === "preview") heroSwap = { tex: PL[screen.index].info, t0: time, swapped: false };
      if (playT > PLAY_END) playT = -1;
    }
    const moving = busy();

    for (const o of objs) {
      const s = showAt(o);
      o.show = s;
      o.enabled = s > 0.002 || o.visible;
      o.root.enabled = o.enabled;
      // Hit planes exist once a target is mostly shown; it accepts a hold only when shown and still.
      o.handle.disabled = !(o.visible && s > 0.9);
      const live = !o.handle.disabled && !moving;
      if (live && !o.live) o.blocked = o.hover;        // rose under a resting wrist: must be left once
      o.live = live;
      if (!live) o.arm = 0;

      if (o.glide) {
        const k = easeInOut((time - o.glide.t0) / o.glide.dur);
        o.base.lerp(o.glide.from, o.glide.to, k);
        if (k >= 1) o.glide = null;
      }
      const glide = o.glide;
      o.beat = o === hero && (beatT >= 0 || Boolean(glide && screen.id === "preview"));
      o.hoverAmt += ((o.hover && o.live ? 1 : 0) - o.hoverAmt) * Math.min(1, dt * 10);
      o.armSm += ((o.beat ? 1 : o.arm) - o.armSm) * Math.min(1, dt * 9);
      o.flashRaw = Math.max(0, o.flashRaw - dt * 2.5);
      if (o.dipT >= 0) o.dipT += dt;

      // progress shown on the target, the lap head, and the band strength
      let prog = o.arm, head = 0, band = 1;
      if (o === hero && beatT >= 0) { prog = 1; head = clamp01(beatT / BEAT); }
      else if (o === hero && o.beat && glide) band = 1 - easeInOut((time - glide.t0) / GLIDE_BAND_FADE);
      else if (o === hero && playT >= 0) { prog = 1; band = 1 - easeInOut((playT - 1.0) / 0.5); head = playT < 0.5 ? playT / 0.5 : 0; }
      if (band <= 0) prog = 0;
      o.progress = prog; o.head = head; o.band = Math.max(band, 0);
      o.flash = o.flashRaw + (o === hero && playT >= 0 ? Math.max(0, 1 - playT * 3) * 0.6 : 0);

    }

    // hero content: "Keep holding" while the hold is past the threshold; in-place content swaps
    if (screen.id === "home" && !heroSwap && !moving) {
      const cue = hero.arm >= KEEP_HOLDING ? TEX.heroCue : TEX.heroHome;
      if (hero.content !== cue) setContent(hero, cue);
    }
    if (beatT >= 0 && hero.content !== TEX.heroCue && !heroSwap) setContent(hero, TEX.heroCue);
    hero.swap = null;
    if (heroSwap && time >= heroSwap.t0) {
      const t = time - heroSwap.t0, { out, in: back_ } = theme.motion.swap;
      if (t < out) hero.swap = { phase: "out", k: t / out };
      else {
        if (!heroSwap.swapped) { heroSwap.swapped = true; setContent(hero, heroSwap.tex); }
        if (t >= out + back_) heroSwap = null;
        else hero.swap = { phase: "in", k: (t - out) / back_ };
      }
    }

    for (const o of objs) {
      theme.targets[o.role].update(ctx, o, dt);
      if (o.dipT > DIP_END) o.dipT = -1;
    }

    for (const x of extras) {
      if (!moving && !x.live) x.blocked = x.hover;         // became live under a resting wrist: must be left once
      x.live = !moving;
      if (!x.live) x.arm = 0;
    }

    theme.update(ctx, dt, true);
    placeWrists(dt);
  });

  const rayTmp = new pc.Vec3(), fwd = new pc.Vec3();
  /**
   * Wrist markers. hands.js reports wrists in canvas CSS pixels; the camera's own screenToWorld
   * works in the same CSS pixels (it reads device.clientRect), so each marker's centre lands
   * exactly on its wrist at any aspect ratio and any devicePixelRatio. The marker is scaled so
   * its theme-declared rim is the wrist's real hit disc (WRIST_DIAMETER CSS px).
   * @param {number} dt
   */
  function placeWrists(dt) {
    const ch = device.clientRect.height || DH;
    cam.getWorldTransform().getZ(fwd).mulScalar(-1);                    // camera forward
    const tanNow = Math.tan(camera.fov / 2 * DEG);                       // follows fitView on narrow screens
    wrists.forEach((w, i) => {
      const mk = marks[i];
      if (!w) { mk.entity.enabled = false; return; }
      mk.entity.enabled = true;
      camera.screenToWorld(w.x, w.y, 1, rayTmp);
      const dir = new pc.Vec3().sub2(rayTmp, CAM_POS).normalize();
      const dist = WRIST_DEPTH / dir.dot(fwd);                           // constant camera depth -> constant size
      const size = (WRIST_DIAMETER / mk.rim) * 2 * WRIST_DEPTH * tanNow / ch;
      mk.entity.setPosition(CAM_POS.x + dir.x * dist, CAM_POS.y + dir.y * dist, CAM_POS.z + dir.z * dist);
      mk.entity.setRotation(CAM_ROT);
      mk.entity.setLocalScale(size, size, 1);
      theme.wrist.update(ctx, mk, { active: Boolean(armingName), x: w.x, y: w.y, dir, forward: fwd, dt });
    });
  }

  // -------------------------------------------------------------------------
  // Boot
  // -------------------------------------------------------------------------
  app.start();
  if (SOFTWARE) {
    const FRAME_MS = 1000 / 20;
    let lastR = -1e9;
    app.autoRender = false;
    app.on("update", () => {
      const n = performance.now();
      if (n - lastR >= FRAME_MS) { lastR = n; app.renderNextFrame = true; }
    });
  }
  /** @param {number} n @returns {Promise<void>} */
  const frames = (n) => new Promise((ok) => { const step = () => { app.renderNextFrame = true; if (--n <= 0) ok(); else requestAnimationFrame(step); }; requestAnimationFrame(step); });

  const [, artImgs, songImgs] = await Promise.all([
    theme.load(ctx),
    Promise.all(lists.map((p) => Promise.all(p.artUrls.map(loadImage)))),
    Promise.all(lists.map((p) => Promise.all(p.songs.map((s) => loadImage(s.coverUrl)))))
  ]);
  marks = [0, 1].map((i) => /** @type {{entity: import("playcanvas").Entity, rim: number}} */ (theme.wrist.build(ctx, i)));
  for (const mk of marks) mk.entity.enabled = false;
  bg = entity("bg", cam);
  addRender(bg, QUAD, /** @type {import("playcanvas").Material} */ (theme.backdrop(ctx)), 0);
  bg.setLocalPosition(0, 0, -1);

  // content textures, drawn by the theme
  const { art } = theme;
  /** @param {unknown} c */
  const T = (c) => texture(/** @type {HTMLCanvasElement} */ (c));
  lists.forEach((p, i) => {
    const count = `${p.songCount} songs`;
    PL.push({
      key: i === 0 ? "hero" : "rec-" + i,
      disc: T(art.recommendation({ art: artImgs[i], title: p.name })),
      info: T(art.info({ art: artImgs[i], title: p.name, lines: i === 0 ? ["Today's playlist", count] : [count, `by ${p.owner}`], cue: -1 })),
      playCue: T(art.info({ art: artImgs[i], title: p.name, lines: ["Starting", count], cue: 0 })),
      bubbles: [...p.songs.map((s, j) => T(art.song({ art: songImgs[i][j], title: s.title }))),
        T(art.label({ title: `+${p.songCount - p.songs.length}`, sub: "more songs" }))],
      play: T(art.action({ id: "play", title: "Play", sub: p.name, icon: "play" }))
    });
  });
  TEX.heroHome = PL[0].info;
  TEX.heroCue = T(art.info({ art: artImgs[0], title: lists[0].name, lines: ["Keep holding", `${lists[0].songCount} songs`], cue: 0 }));
  TEX.library = T(art.action({ id: "library", title: "Library", sub: "Search and playlists", icon: null }));
  TEX.more = T(art.action({ id: "more", title: "More", sub: "Settings and help", icon: null }));
  TEX.back = T(art.action({ id: "back", title: "Back", sub: "Home", icon: "back" }));
  PLACE.library = { key: "library", info: T(art.info({ art: null, title: "Library", lines: ["Search and", "playlists"], cue: -1 })),
    bubbles: ["Search", "Your playlists", "Liked songs", "Recent"].map((t) => T(art.label({ title: t, sub: null }))) };
  PLACE.more = { key: "more", info: T(art.info({ art: null, title: "More", lines: ["Settings and", "help"], cue: -1 })),
    bubbles: ["Settings", "Camera", "Sound", "Help"].map((t) => T(art.label({ title: t, sub: null }))) };

  /** @param {Target} t */
  function build(t) {
    const placement = theme.targets[t.role].build(ctx, t);
    const problems = menuPlacementProblems(placement, t.role === "hero");
    if (problems.length) throw new TypeError(`theme ${theme.id} target ${t.name}: ${problems.join("; ")}`);
    const { depth, position, center, hit } = placement;
    t.px = pxAt(depth);
    const pos = worldAt(position[0], position[1], depth);
    t.root.setPosition(pos);
    t.root.setRotation(CAM_ROT);
    t.base = pos.clone();
    t.spots = { home: pos.clone(), center: center ? worldAt(center[0], center[1], depth) : pos.clone() };
    // the flat, camera-facing hit plane: a child of the root, so it follows the visual
    t.hit = entity("hit", t.root);
    addRender(t.hit, QUAD, hitMaterial, 0, hitLayer);
    t.hit.setLocalScale(hit.width * t.px, hit.height * t.px, 1);
    t.hit.setLocalPosition((hit.x ?? 0) * t.px, (hit.y ?? 0) * t.px, 0);
    return t;
  }
  hero = build(makeTarget("hero", "hero", 0));
  recs = [0, 1, 2].map((i) => build(makeTarget("rec-" + (i + 1), "recommendation", i)));
  bubbles = [0, 1, 2, 3].map((i) => build(makeTarget("bubble-" + (i + 1), "songItem", i)));
  library = build(makeTarget("library", "secondary", 0));
  back = build(makeTarget("back", "secondary", 2));
  more = build(makeTarget("more", "secondary", 1));
  play = build(makeTarget("play", "primaryAction", 0));
  objs = [hero, ...recs, ...bubbles, library, more, back, play];
  for (const o of objs) {
    o.handle = hands.register(o.name, o.hit, {
      onHover: (/** @type {boolean} */ on) => { o.hover = on; if (!on) o.blocked = false; },
      onArm: (/** @type {number} */ p) => { o.arm = o.live && !o.blocked ? p : 0; },
      onSelect: () => select(o)
    });
    o.handle.disabled = true;
  }

  // Warm-up: the theme draws every material once, invisibly, so no shader compiles mid-hold.
  setContent(hero, TEX.heroHome);
  recs.forEach((r, i) => setContent(r, PL[i + 1].disc));
  bubbles.forEach((b, i) => setContent(b, PL[0].bubbles[i]));
  setContent(library, TEX.library); setContent(more, TEX.more); setContent(back, TEX.back); setContent(play, PL[0].play);
  const scene = { targets: objs, wrists: marks };
  theme.warmUp(ctx, scene, true);
  await frames(4);
  theme.warmUp(ctx, scene, false);
  ctx.readyAt = ctx.time;
  goTo({ id: "home" });        // the entrance: everything arrives with the theme's show motion
  await frames(2);

  return {
    app, hands, theme, targets: objs, goTo,
    /** The theme context (design-space helpers such as worldAt, pxAt, entity, addRender). */
    context: ctx,
    /**
     * Registers a host-owned hand target outside the theme's roles (for example a theme picker).
     * It follows the same rules as menu targets: two-wrist hold or a click selects it, input is
     * locked while things move, and a target that appears under resting wrists must be left once.
     * The host builds and draws `entity`; every render component under it is the hit area.
     * @param {string} name Stable target name (must not clash with menu target names).
     * @param {import("playcanvas").Entity} entity Root entity of the visual.
     * @param {{onSelect?: () => void}} [options]
     * @returns {Readonly<ExtraTarget>} Live state (hover, arm 0..1, live, blocked) for drawing.
     */
    addTarget(name, entity, { onSelect } = {}) {
      if (objs.some((o) => o.name === name) || extras.some((x) => x.name === name)) throw new TypeError(`menu target ${name} already exists`);
      /** @type {ExtraTarget} */
      const x = { name, hover: false, arm: 0, live: false, blocked: false };
      hands.register(name, entity, {
        onHover: (/** @type {boolean} */ on) => { x.hover = on; if (!on) x.blocked = false; },
        onArm: (/** @type {number} */ p) => { x.arm = x.live && !x.blocked ? p : 0; },
        onSelect: () => {
          if (destroyed || !x.live || (x.blocked && performance.now() - lastClick > 80)) return;
          onSelect?.();
        }
      });
      extras.push(x);
      return x;
    },
    /**
     * Tears the menu down: removes its window, viewport and canvas listeners, destroys the
     * PlayCanvas app (every entity, material and texture) and releases the WebGL context.
     * The canvas cannot be reused afterwards; give the next menu a fresh one. Safe to call twice.
     */
    destroy() {
      if (destroyed) return;
      destroyed = true;
      removeEventListener("resize", fitView);
      removeEventListener("orientationchange", onOrientation);
      visualViewport?.removeEventListener("resize", fitView);
      window.removeEventListener("click", onClickCapture, true);
      clearTimeout(orientTimer);
      hands.destroy();
      calls.length = 0;
      extras.length = 0;
      const gl = /** @type {{gl?: WebGLRenderingContext}} */ (/** @type {unknown} */ (device)).gl;
      const release = () => gl?.getExtension("WEBGL_lose_context")?.loseContext();
      app.destroy();
      // Called from inside a frame (a wrist hold fires during update), PlayCanvas defers the
      // destroy to the end of that frame; release the context after it.
      if (app.root) setTimeout(release, 0); else release();
    },
    /** Whether destroy() has run. */
    get destroyed() { return destroyed; },
    /** The current screen: { id: "home" | "preview" | "library" | "more", index? }. */
    get screen() { return screen; },
    /** How many times Play has fired. */
    get playCount() { return playCount; },
    /** Whether a screen change, glide or reward beat is running (input is locked). */
    get moving() { return busy() || objs.some((o) => o.glide); },
    /** Screen position (canvas CSS px) of wrist marker i's centre, projected with the scene camera. */
    wristCentre(/** @type {number} */ i) { const p = camera.worldToScreen(marks[i].entity.getPosition()); return { x: p.x, y: p.y }; }
  };
}
