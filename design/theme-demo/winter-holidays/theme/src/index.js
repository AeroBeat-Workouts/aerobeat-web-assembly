// winter-holidays: a snowy clearing at blue hour, ringed by a dark spruce forest, with a faint
// aurora low in the north sky and light snow falling. Implements the AeroBeat menu theme contract
// (@aerobeat/web-contracts/menu-theme-contracts) and fills the theme kit manifest (theme.json,
// aerobeat/theme_kit v1). The shared menu runtime owns screens, targets, input rules and
// alignment; this module only draws and animates.
//
// Placement rule (theme kit): anything that moves is not in the skybox. The sky (PANORAMA, or a
// procedural blue-hour sky until the generated panorama lands) holds only still, far things.
// Real geometry: the snow ground at y = 0 (ray-cast, so it stays put in VR), the aurora band (its
// own layer in front of the sky), the snowfall around the athlete, and the snowflake ornaments.
// The menu is frutiger-aero's frosted-panel system (theme 0.2.0), recoloured deep blue, white and
// warm gold. Verbs: pop (snowflake ornaments) and draw (grooves in the snow in front of the
// athlete; on when the client's runtime offers ctx.verbs.draw, else off).
import { C } from './palette.js';
import { makeShaders } from './shaders.js';
import { quadXZ, groundDisc, floorMesh } from './geometry.js';
import { makeCanvas, infoCanvas, recCanvas, songCanvas, labelCanvas, actionCanvas, PANEL, probeOn } from './art.js';

const asset = (path) => new URL('../' + path, import.meta.url).href;
/**
 * The 360-degree sky: one equirectangular panorama (2:1, north at the image centre, east to the
 * right): the generated Winter Holidays 360 (W4s16 v2, design/panorama/ in this repo; from
 * aerobeat-web-assembly design/theme-concepts/winter-holidays-360/), 4096x2048, lossy WebP q90 for Quest 2. If it fails
 * to load, the theme falls back to its procedural blue-hour sky (stars, a dark spruce treeline, the
 * last of the afterglow in the west-south-west), so the menu still runs.
 */
export const PANORAMA = 'assets/sky/winter-holidays-360-4k.webp';
const DEG = Math.PI / 180;
const DW = 1600, DH = 1000, FOCAL = DH / 2 / Math.tan(20 * DEG);   // the contract's design frame (40 deg FOV)
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
const easeIn = (x) => Math.pow(clamp01(x), 2.4);
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeOutBack = (x) => { x = clamp01(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
let rseed = 7;
const reseed = (s) => { rseed = s; };
const rnd = () => { rseed = (rseed * 16807) % 2147483647; return rseed / 2147483647; };

// Manual draw order, back to front. Panels sort among themselves by distance (far first) each frame.
const ORDER = { ground: 1, floor: 2, aurora: 4, windows: 5, smoke: 6, snow: 10, bgOrn: 18, panel: 30, fgOrn: 90, pop: 95, wrist: 200 };
const RIM = 0.62;     // the wrist drop's ink rim, in quad half-size units: the real hit disc

/**
 * The draw area (verb draw): the snow from 1 to 6 m in front of the athlete, 4 m wide, centred on
 * north, below the menu band (the runtime never starts a stroke inside the band). In VR the athlete
 * looks down at the 1-4 m part; the flat 40-degree view only reaches the ground from about 4.2 m
 * out (its bottom edge), so the area runs on to 6 m to give desktop and phones a strip below the
 * menu. The stroke texture covers it at about 1.6 cm per texel; grooves fade over STROKE_FADE s.
 */
const DRAW = { cx: 0, cz: -3.5, w: 4, d: 5, W: 256, H: 320, groove: 0.035 };
const STROKE_FADE = 60, STROKE_FADE_REDUCED = 20;
/**
 * Moving overlays on things painted in the panorama (anything that moves is not in the skybox), at
 * the bearings and elevations measured in W4s16 v2 (degrees; bearing clockwise from north, elevation at
 * the 1.6 m eye; about +-0.3 deg; design/panorama/README.md, "Overlay anchors"). They are drawn
 * PANO_EFFECTS.dist metres out along those directions from the design eye, so they sit on the
 * painting.
 *   chimneys: [bearing, top elevation]: smoke puffs rise from each top.
 *   windows: [bearing, elevation, size (deg)]: a warm glow over each painted window that breathes
 *   and flickers: the village (NW and NE houses, their doors). The v2 panorama has no cabins in the
 *   west or south-west forest (plain forest with lanterns), so there are no glows there.
 */
const PANO_EFFECTS = {
  dist: 150, puffsPerChimney: 8,
  chimneys: [[-11.4, 1.2], [-10.3, 1.9], [13.8, 2.0]],
  windows: [
    [-21.0, 0.1, 1.5], [-20.8, -1.5, 1.5], [-17.9, -1.9, 1.0], [-13.9, 0.0, 1.5], [-13.8, -1.6, 1.5],
    [9.5, -0.2, 1.5], [9.5, -1.9, 1.5], [12.3, -2.2, 1.0], [18.0, 0.0, 1.5], [17.9, -1.7, 1.5], [21.3, -1.5, 1.2],
  ],
};
/**
 * The floor under the athlete (theme.json floor, element snow-timber-floor): a still packed-snow disc,
 * radius 1.0 m, its top at y = 0, with a low timber rim (7 cm wide, 4 cm high) that leaves the north
 * edge clear (+-42 degrees) for the playfield track, which the gameplay renderer ramps onto that edge
 * 1.2 m wide. One mesh, one draw call. It stays inside 1 m, so it never covers the draw area (1-6 m
 * north) and is not a verb target. Flat views never see it (the ground only shows from about 4 m out);
 * VR sees it underfoot.
 */
export const FLOOR = Object.freeze({ radius: 1.0, top: 0, rimW: 0.07, rimH: 0.04, gapDeg: 42, trackJoin: Object.freeze({ bearing: 0, width: 1.2 }) });
/** The aurora band: bearings (deg), elevation range (deg above the horizon), distance (m), brightness. */
const AURORA = { b0: -60, b1: 60, e0: 3.5, e1: 15, R: 180, alpha: 0.32 };

// Theme-wide state, created in load().
const S = { SH: null, uTime: null, FLAT: null, camInv: null, blank: null, panels: [], orns: [], drops: [], rings: [],
  probe: null, ctx: null, floor: null, hasPano: false, pano: null, aurora: null, snow: null, draw: null, tmp: null, tmpV: null, tmpW: null };

let fontsReady = null;

function material(ctx, name, fs, { vs = S.SH.VS, blend = true, depthTest = true, depthWrite = false, cull = ctx.pc.CULLFACE_NONE, params = {} } = {}) {
  const { pc } = ctx;
  const m = new pc.ShaderMaterial({ uniqueName: 'wh-' + name, vertexGLSL: vs, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  if (blend) m.blendType = pc.BLEND_PREMULTIPLIED;
  m.depthTest = depthTest; m.depthWrite = depthWrite; m.cull = cull;
  m.setParameter('uAlpha', 1);
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}

// ---------------------------------------------------------------------------
// Target visuals: floating frosted panels (frutiger-aero 0.2.0's system, recoloured). Every target
// is one quad with FS_PANEL: the hero (playlist of the day / playlist info), portrait
// recommendation cards, landscape song cards, pill bars for Library, More and Back, and the warm
// gold Play bar. The hit rectangle is the panel itself; the panel floats at its ctx.menuPlace depth.
// ---------------------------------------------------------------------------
/** Quad margin around a panel (design px), for its contact shadow and select glow. */
const MARGIN = 60;
/** How far a panel turns toward the eye: 35% sideways, 20% up/down (1 = fully). */
const TURN_YAW = 0.35, TURN_PITCH = 0.2;

function panelMat(ctx, spec, accent) {
  const short = Math.min(spec.w, spec.h);
  return material(ctx, 'panel', S.SH.FS_PANEL, {
    params: {
      uTex: S.blank, uSize: [spec.w, spec.h], uMargin: MARGIN, uRadius: short * (spec.bar ? 0.27 : 0.13),
      uAlpha: 1, uHover: 0, uProg: 0, uHead: 0, uBand: 1, uGlow: 0, uAccent: accent ? 1 : 0, uCAlpha: 1, uCOff: 0,
    },
  });
}
/** Builds one panel target: spec { cx, cy, w, h, ground, bar?, center? } in design px. */
function buildPanel(ctx, o, spec, order, accent = false) {
  const { depth: d, px } = ctx.menuPlace(spec.cx, spec.ground);
  const vis = ctx.entity('panel', o.root);
  const m = panelMat(ctx, spec, accent);
  ctx.addRender(vis, ctx.quad, m, order);
  vis.setLocalScale((spec.w + 2 * MARGIN) * px, (spec.h + 2 * MARGIN) * px, 1);
  Object.assign(o.view, { vis, m, spec, px, order, phase: (o.index * 1.7 + spec.cx * 0.013) % 6.283, selT: -1, tex: null });
  S.panels.push(o);
  return { depth: d, position: [spec.cx, spec.cy], center: spec.center, hit: { width: spec.w, height: spec.h } };
}

/** Per-frame: arrive / leave, idle bob, hover lift, press, hold band, select glow, content swap. */
function updatePanel(ctx, o, dt) {
  const v = o.view, s = o.show, time = ctx.time, P = ctx.cameraPosition;
  const pin = S.probe?.pins[o.name];
  if (v.selT >= 0) { v.selT += dt; if (v.selT > 1.2) v.selT = -1; }
  const sel = v.selT >= 0 ? v.selT : o.dipT >= 0 ? o.dipT : -1;
  const press = sel >= 0 ? Math.sin(Math.min(1, sel / 0.22) * Math.PI) * Math.max(0, 1 - sel * 0.5) : 0;
  const glow = pin ? pin.glow ?? 0 : Math.max(o.flash, v.selT >= 0 ? Math.exp(-v.selT * 2.2) * Math.min(1, v.selT / 0.06) : 0);
  const hover = pin ? pin.hover ?? 0 : Math.max(o.hoverAmt, o.armSm);
  const frozen = ctx.reduced || S.probe?.frozen;
  o.root.setPosition(o.base);
  const bob = frozen ? 0 : Math.sin(time * 2 * Math.PI * 0.2 + v.phase) * 0.015;
  const back = o.visible ? (1 - Math.min(1, s)) * 0.25 : 0;
  const rise = o.visible ? -(1 - Math.min(1, s)) * 0.06 : (1 - s) * 0.12;
  const lift = hover * 0.06 - press * 0.035 - back;
  const toEye = S.tmpV.copy(P).sub(o.base);
  const dist = toEye.length(); toEye.mulScalar(1 / dist);
  const pos = S.tmp.copy(o.base).add(S.tmpW.copy(toEye).mulScalar(lift));
  pos.y += bob + rise + hover * 0.01;
  v.vis.setPosition(pos);
  const n = S.tmpW.set(toEye.x * TURN_YAW, toEye.y * TURN_PITCH, toEye.z).normalize();
  v.vis.lookAt(S.tmpV.copy(pos).sub(n));
  const k = (1 - press * 0.03) * lerp(0.92, 1, clamp01(s));
  v.vis.setLocalScale((v.spec.w + 2 * MARGIN) * v.px * k, (v.spec.h + 2 * MARGIN) * v.px * k, 1);
  let cAlpha = 1, cOff = 0;
  if (S.probe?.locks[o.name]) { /* probe: content held still */ } else if (o.swap?.phase === 'out') { cAlpha = 1 - easeIn(o.swap.k); cOff = easeIn(o.swap.k) * 40; }
  else if (o.swap?.phase === 'in') { cAlpha = easeOut(o.swap.k); cOff = -(1 - easeOut(o.swap.k)) * 30; }
  const m = v.m;
  m.setParameter('uAlpha', clamp01(s / 0.6));
  m.setParameter('uHover', hover + glow * 0.5);
  m.setParameter('uProg', pin ? pin.progress ?? 0 : o.progress);
  m.setParameter('uHead', pin ? 0 : o.head);
  m.setParameter('uBand', pin ? 1 : o.band);
  m.setParameter('uGlow', glow);
  m.setParameter('uCAlpha', cAlpha);
  m.setParameter('uCOff', cOff);
}
function setPanelContent(ctx, o, tex) {
  if (S.probe?.locks[o.name] && tex !== o.view.tex) return;
  o.view.tex = tex;
  o.view.m.setParameter('uTex', S.probe?.bg ? S.probe.bgFor(ctx, tex) : tex);
}
const selectPanel = (ctx, o) => { o.view.selT = 0; };
const panelVisual = (build) => ({ build, update: updatePanel, setContent: setPanelContent, select: selectPanel });

// Layout on the 1600x1000 design frame (frutiger-aero's spots; hit sizes and gaps pass tools/shots.mjs).
const HERO = { cx: 430, cy: 400, ...PANEL.info, ground: 700, center: [800, 400] };
const RECS = [920, 1180, 1440].map((cx) => ({ cx, cy: 330, ...PANEL.recommendation, ground: 600 }));
const SONGS = [[290, 262], [290, 535], [1310, 262], [1310, 535]].map(([cx, cy]) => ({ cx, cy, ...PANEL.song, ground: 610 }));
const BAR_L = { cx: 340, cy: 856, ...PANEL.action, ground: 940, bar: true }, BAR_R = { ...BAR_L, cx: 1340 };

// ---------------------------------------------------------------------------
// Snowflake ornaments that pop (verb pop). Six-armed white-and-gold crystals float and turn slowly:
// most behind the panels, a few in front near the menu's sides (they fade away while they would
// cover a panel, so they never hide text), more all round the athlete. The runtime owns the input
// (ctx.verbs.pop, or ctx.addPoppable on an older runtime); the theme draws the pop: the arms
// shatter, ice and gold shards spread and fall, a faint gold ring expands. It grows back after 2.5 s.
// ---------------------------------------------------------------------------
const POP = { shatter: 0.12, regrow: 2.5 };
const SHARD_COLOURS = [[1, 1, 1], [0.75, 0.89, 1], [0.95, 0.71, 0.26], [0.93, 0.96, 1]];
const N_ORN = 22;
/**
 * The runtime's verb hooks, feature-detected: ctx.verbs.pop / ctx.verbs.draw (aerobeat-web-assembly
 * 5622f21; the theme-kit-verbs branch first called them addPoppable / addDrawSurface, still
 * accepted); ctx.addPoppable is the older pop-only hook. A missing hook turns that verb off.
 */
const popVerb = (ctx) => ctx.verbs?.addPoppable ?? ctx.verbs?.pop ?? ctx.addPoppable;
const drawVerb = (ctx) => ctx.verbs?.addDrawSurface ?? ctx.verbs?.draw;
const dirAt = (bearing, elev = 0) => [Math.sin(bearing * DEG) * Math.cos(elev * DEG), Math.sin(elev * DEG), -Math.cos(bearing * DEG) * Math.cos(elev * DEG)];

function placeOrnament(ctx, b) {
  if (b.around) {
    const [x, , z] = dirAt(b.bearing);
    b.x = x * b.dist; b.z = z * b.dist; b.y = b.h;
  } else {
    const p = ctx.worldAt(b.sx, b.sy, b.depth);
    b.x = p.x; b.y = p.y; b.z = p.z;
  }
  b.home = { x: b.x, y: b.y, z: b.z };
}
function buildOrnaments(ctx) {
  reseed(11);
  const list = [];
  for (let i = 0; i < N_ORN; i++) {
    const front = i < 4, around = i >= 14;
    const b = { front, around, depth: front ? 1.15 + rnd() * 0.25 : 2.2 + rnd() * 2.6,
      sx: front ? (i % 2 ? 1555 : 50) + (rnd() - 0.5) * 30 : rnd() * DW, sy: front ? 150 + rnd() * 600 : 60 + rnd() * 620,
      bearing: rnd() * 360, dist: 2.5 + rnd() * 4.5, h: 0.7 + rnd() * 2.4,
      R: front ? 0.026 + rnd() * 0.016 : around ? 0.07 + rnd() * 0.06 : 0.045 + rnd() * 0.05,
      spin: (rnd() - 0.5) * 0.5, ph: rnd() * 6.28, popT: -1, alive: true, respawn: 0, fade: 1, cover: 0, x: 0, y: 0, z: 0 };
    // one ornament sits behind the More bar, so the flow script can check that a click on a panel
    // never pops the ornament behind it
    if (i === 4) { b.sx = 1290; b.sy = 860; b.depth = 2.6; b.R = 0.06; }
    placeOrnament(ctx, b);
    b.m = material(ctx, 'orn', S.SH.FS_ORN, { params: { uSeed: rnd(), uPopT: -1, uSpin: 0 } });
    b.e = ctx.entity('ornament');
    b.mi = ctx.addRender(b.e, ctx.quad, b.m, front ? ORDER.fgOrn : ORDER.bgOrn);
    const add = popVerb(ctx);
    if (typeof add === 'function') b.handle = add(b.e, { radius: b.R * 1.15, onPop: ({ point }) => popOrnament(ctx, b, point) });
    list.push(b);
  }
  S.orns = list;
  S.drops = Array.from({ length: 120 }, () => {
    const m = material(ctx, 'drop', S.SH.FS_DROP, { depthTest: false, params: { uColor: [1, 1, 1] } });
    const e = ctx.entity('shard'); const mi = ctx.addRender(e, ctx.quad, m, ORDER.pop); e.enabled = false;
    return { e, m, mi, age: 1, life: 1, p: new ctx.pc.Vec3(), v: new ctx.pc.Vec3(), size: 0.01 };
  });
  S.rings = Array.from({ length: 6 }, () => {
    const m = material(ctx, 'ring', S.SH.FS_RING, { depthTest: false });
    const e = ctx.entity('pop-ring'); const mi = ctx.addRender(e, ctx.quad, m, ORDER.pop); e.enabled = false;
    return { e, m, mi, age: 1, R: 0.1, p: new ctx.pc.Vec3() };
  });
}
/** The pop: the arms start shattering, a faint gold ring expands; shards follow at the end of the shatter. */
function popOrnament(ctx, b) {
  if (b.popT >= 0 || !b.alive) return;
  b.popT = 0;
  if (b.handle) b.handle.enabled = false;
  const c = b.e.getPosition();
  const ring = S.rings.find((r) => r.age >= 1);
  if (ring) { ring.age = 0; ring.R = b.R; ring.p.copy(c); ring.e.enabled = true; ring.mi.drawOrder = b.mi.drawOrder + 0.5; }
}
function spawnShards(ctx, b) {
  const c = b.e.getPosition(), right = b.e.right, up = b.e.up, n = 24;
  let k = 0;
  for (const d of S.drops) {
    if (d.age < 1) continue;
    const a = (k / n) * Math.PI * 2 + Math.random() * 0.2, r = b.R * (0.4 + Math.random() * 0.6);
    d.p.copy(c).add(S.tmpV.copy(right).mulScalar(Math.cos(a) * r)).add(S.tmpW.copy(up).mulScalar(Math.sin(a) * r));
    d.v.copy(right).mulScalar(Math.cos(a)).add(S.tmpW.copy(up).mulScalar(Math.sin(a))).mulScalar(b.R * (0.6 + Math.random() * 0.6));
    d.size = b.R * 2 * (0.04 + Math.random() * 0.05);
    d.age = 0; d.life = (ctx.reduced ? 0.25 : 0.45) + Math.random() * 0.2; d.e.enabled = true;
    d.mi.drawOrder = b.mi.drawOrder + 0.5;
    d.m.setParameter('uColor', SHARD_COLOURS[k % SHARD_COLOURS.length]);
    if (++k >= n) break;
  }
}
/** Design-frame rectangles of the panels on screen now (front ornaments fade while over one). */
function panelRects() {
  const out = [];
  for (const o of S.panels) if (o.visible && o.show > 0.3) {
    const sp = o.view.spec, c = toDesign(S.ctx, o.base);
    if (c) out.push([c[0] - sp.w / 2, c[1] - sp.h / 2, c[0] + sp.w / 2, c[1] + sp.h / 2]);
  }
  return out;
}
function updateOrnaments(ctx, frameDt, step = 0) {
  const dt = S.probe?.frozen ? step : frameDt;
  const amb = ctx.reduced || S.probe?.frozen ? 0 : 1, t = S.probe?.frozen ? 0 : ctx.time, rects = panelRects();
  for (const b of S.orns) {
    if (b.popT >= 0) {
      const prev = b.popT; b.popT += dt;
      if (prev < POP.shatter * 0.5 && b.popT >= POP.shatter * 0.5) spawnShards(ctx, b);
      b.m.setParameter('uPopT', b.popT);
      if (b.popT > POP.shatter) { b.alive = false; b.popT = -1; b.respawn = POP.regrow; b.fade = 0; b.m.setParameter('uPopT', -1); }
    }
    if (!b.alive) { b.respawn -= dt; if (b.respawn <= 0) b.alive = true; }
    // float in place: a slow bob and sway, turning gently
    b.x = b.home.x + Math.sin(t * 0.31 + b.ph) * 0.03 * amb;
    b.y = b.home.y + Math.sin(t * 0.47 + b.ph * 1.3) * 0.04 * amb;
    b.z = b.home.z;
    b.fade = Math.min(1, b.fade + dt * 0.8);
    b.e.enabled = b.alive;
    b.e.setPosition(b.x, b.y, b.z);
    face(ctx, b.e);
    const s = b.R * 2;
    b.e.setLocalScale(s, s, 1);
    b.m.setParameter('uSpin', b.ph + t * b.spin);
    let over = false;
    if (b.front) {
      const q = toDesign(ctx, b.e.getPosition()), r = b.R / ctx.pxAt(b.depth);
      over = Boolean(q) && rects.some(([l, tp, rt, bt]) => q[0] > l - r && q[0] < rt + r && q[1] > tp - r && q[1] < bt + r);
    }
    b.cover = b.front ? clamp01(b.cover + (over ? 1 : -1) * dt * 4) : 0;
    const alpha = b.fade * (1 - b.cover);
    b.m.setParameter('uAlpha', alpha);
    // poppable whenever it is visible (the runtime ignores clicks and wrists on a menu target itself)
    if (b.handle && b.popT < 0) b.handle.enabled = b.alive && alpha > 0.5;
  }
  for (const d of S.drops) {
    if (d.age >= 1) continue;
    d.age += dt / d.life;
    if (d.age >= 1) { d.e.enabled = false; continue; }
    d.v.y -= 0.25 * dt;
    d.p.add(S.tmpV.copy(d.v).mulScalar(dt));
    const k = 1 - easeOut(d.age), sz = d.size * (0.4 + 0.6 * k) * 2;
    d.e.setPosition(d.p); face(ctx, d.e); d.e.setLocalScale(sz, sz, 1);
    d.m.setParameter('uAlpha', k);
  }
  for (const r of S.rings) {
    if (r.age >= 1) continue;
    r.age += dt / 0.25;
    if (r.age >= 1) { r.e.enabled = false; continue; }
    const s = r.R * 2 * lerp(1.0, 1.5, easeOut(r.age)) / 0.9;
    r.e.setPosition(r.p); face(ctx, r.e); r.e.setLocalScale(s, s, 1);
    r.m.setParameter('uAlpha', 0.35 * (1 - r.age));
  }
}

// ---------------------------------------------------------------------------
// Drawing in the snow (verb draw). The runtime turns a press-and-drag (mouse, touch, VR trigger or
// pinch, a webcam wrist held still) on the draw area into strokes; each stroke point presses a
// groove into a depth texture (uStroke) that the snow shader shades as a furrow. Grooves fade out
// over STROKE_FADE seconds. Without ctx.verbs.draw (an older runtime) the verb is off.
// ---------------------------------------------------------------------------
function buildDraw(ctx) {
  const { pc, device } = ctx;
  const tex = new pc.Texture(device, { width: DRAW.W, height: DRAW.H, format: pc.PIXELFORMAT_L8, mipmaps: false,
    minFilter: pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR, addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE });
  const D = { tex, depth: new Float32Array(DRAW.W * DRAW.H), dirty: true, ink: 0, last: null, strokes: 0, fadeT: 0, handle: null, on: false };
  S.draw = D;
  device.scope.resolve('uStroke').setValue(tex);
  device.scope.resolve('uDraw').setValue([DRAW.cx, DRAW.cz, DRAW.w, DRAW.d]);
  device.scope.resolve('uStrokeTexel').setValue([1 / DRAW.W, 1 / DRAW.H]);
  uploadStroke();
  const addDrawSurface = drawVerb(ctx);
  if (typeof addDrawSurface !== 'function') return;     // verb draw: fallback off
  const e = ctx.entity('snow-draw');
  e.setPosition(DRAW.cx, 0, DRAW.cz);
  D.handle = addDrawSurface(e, {
    plane: { point: [DRAW.cx, 0, DRAW.cz], normal: [0, 1, 0] },
    extent: [DRAW.w, DRAW.d],
    onStroke: ({ phase, uv }) => {
      if (phase === 'start') { D.strokes++; D.last = null; }
      stampTo(uv);
      if (phase === 'end') D.last = null;
    },
  });
  D.on = true;
}
/** Presses the groove from the last stroke point to uv (surface 0..1; v points north). */
function stampTo(uv) {
  const D = S.draw, x = uv[0] * DRAW.W, y = uv[1] * DRAW.H;
  const from = D.last ?? [x, y];
  const rad = DRAW.groove / DRAW.w * DRAW.W;               // groove radius in texels
  const steps = Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / (rad * 0.4)));
  for (let s = 1; s <= steps; s++) {
    const k = s / steps, cx = lerp(from[0], x, k), cy = lerp(from[1], y, k);
    const x0 = Math.max(0, Math.floor(cx - rad - 1)), x1 = Math.min(DRAW.W - 1, Math.ceil(cx + rad + 1));
    const y0 = Math.max(0, Math.floor(cy - rad - 1)), y1 = Math.min(DRAW.H - 1, Math.ceil(cy + rad + 1));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const r = Math.hypot(i + 0.5 - cx, j + 0.5 - cy) / rad;
      if (r >= 1) continue;
      const v = 1 - (r < 0.35 ? 0 : (r - 0.35) / 0.65) ** 2;
      const idx = j * DRAW.W + i;
      if (v > D.depth[idx]) D.depth[idx] = v;
    }
  }
  D.last = [x, y];
  D.dirty = true;
}
function uploadStroke() {
  const D = S.draw, data = D.tex.lock();
  let ink = 0;
  for (let i = 0; i < D.depth.length; i++) { data[i] = Math.round(D.depth[i] * 255); ink += D.depth[i]; }
  D.tex.unlock();
  D.ink = ink; D.dirty = false;
}
/** Grooves fade linearly over STROKE_FADE s (shorter with reduced motion), four steps a second. */
function updateDraw(ctx, dt) {
  const D = S.draw;
  if (!D) return;
  D.fadeT += dt;
  if (D.fadeT >= 0.25 && D.ink > 0) {
    const dec = D.fadeT / (ctx.reduced ? STROKE_FADE_REDUCED : STROKE_FADE);
    for (let i = 0; i < D.depth.length; i++) if (D.depth[i] > 0) D.depth[i] = Math.max(0, D.depth[i] - dec);
    D.fadeT = 0; D.dirty = true;
  } else if (D.ink <= 0) D.fadeT = 0;
  if (D.dirty) uploadStroke();
}

// ---------------------------------------------------------------------------
// The 360-degree place
// ---------------------------------------------------------------------------
/** Design-frame position of a world point. */
function toDesign(ctx, p) {
  const q = S.camInv.transformVector(S.tmp.copy(p).sub(ctx.cameraPosition), S.tmpV);
  return q.z >= -1e-3 ? null : [DW / 2 + q.x / -q.z * FOCAL, DH / 2 - q.y / -q.z * FOCAL];
}
const face = (ctx, e) => e.lookAt(ctx.headPosition);

/**
 * The aurora: a faint curved band low in the north sky (AURORA: bearings -60 to 60, 3.5 to 15
 * degrees up, just above the treeline, 180 m away), a separate additive layer in front of the sky, so it moves
 * whatever the panorama is. 32 x 1 quads.
 */
function buildAurora(ctx) {
  const P = [], N = [], U = [], I = [], NX = 32, { R, e0: E0, e1: E1 } = AURORA;
  for (let i = 0; i <= NX; i++) {
    const s = i / NX, b = lerp(AURORA.b0, AURORA.b1, s);
    for (const [e, v] of [[E0, 0], [E1, 1]]) {
      const [x, y, z] = dirAt(b, e);
      P.push(x * R, 1.6 + y * R, z * R); N.push(-x, -y, -z); U.push(s, v);
    }
  }
  for (let i = 0; i < NX; i++) { const a = i * 2; I.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  const m = material(ctx, 'aurora', S.SH.FS_AURORA, { params: { uAlpha: AURORA.alpha } });
  const e = ctx.entity('aurora');
  S.aurora = { e, m, mi: ctx.addRender(e, ctx.mesh(P, N, U, I), m, ORDER.aurora) };
}
/** The floor (FLOOR): drawn after the ray-cast ground, which writes no depth, so it sits on top of it. */
function buildFloor(ctx) {
  const m = material(ctx, 'floor', S.SH.FS_FLOOR, { cull: ctx.pc.CULLFACE_BACK });
  const e = ctx.entity('snow-timber-floor');
  e.setPosition(0, FLOOR.top, 0);
  S.floor = { e, m, mi: ctx.addRender(e, floorMesh(ctx.mesh, { R: FLOOR.radius, rimW: FLOOR.rimW, rimH: FLOOR.rimH, gapDeg: FLOOR.gapDeg }), m, ORDER.floor) };
}
/**
 * Falling snow around the athlete, one merged mesh (one draw call; 2 triangles a flake), animated
 * entirely in the vertex shader. Two sets of flakes crossfade, so the snowfall thins out with
 * distance instead of ending at a visible edge (Bead aerobeat-web-assembly-umps):
 * - near: N flakes 0.6-11 m out (denser close in), fading out over 7-11 m;
 * - far: N_FAR flakes spread evenly 6-18 m out, fading in over 6-8.5 m and out over 10-18 m.
 * Both are 0-8 m up. No flakes in the wedge between the athlete and the menu (they would cross the
 * text). A far flake carries seed + 10; the shader splits it off.
 */
function buildSnow(ctx) {
  const N_FLAKES = ctx.software ? 500 : 900, N_FAR = ctx.software ? 390 : 700;
  const P = [], Nn = [], U = [], I = [];
  const flake = (bearing, dist, y, seed) => {
    const [x, , z] = dirAt(bearing);
    const i0 = P.length / 3;
    for (const [cx, cy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      P.push(x * dist, y, z * dist); Nn.push(cx, cy, seed); U.push(u, v);
    }
    I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  };
  reseed(23);
  let n = 0;
  while (n < N_FLAKES) {
    const bearing = rnd() * 360, dist = 0.6 + Math.pow(rnd(), 0.7) * 10.4, y = rnd() * 8, seed = rnd();
    const ab = Math.abs(((bearing + 180) % 360) - 180);
    if (ab < 65 && dist < 2.4) continue;                 // keep the space in front of the menu clear
    flake(bearing, dist, y, seed);
    n++;
  }
  // drawn after the near set, so the near flakes keep their positions
  for (let k = 0; k < N_FAR; k++) flake(rnd() * 360, 6 + rnd() * 12, rnd() * 8, 10 + rnd());
  const m = material(ctx, 'snow', S.SH.FS_SNOW, { vs: S.SH.VS_SNOW });
  const e = ctx.entity('snowfall');
  const mi = ctx.addRender(e, ctx.mesh(P, Nn, U, I), m, ORDER.snow);
  mi.cull = false;
  S.snow = { e, m, mi, count: N_FLAKES + N_FAR, near: N_FLAKES, far: N_FAR };
}
/** The draw verb's state (probes and tests): on, strokes so far, total groove depth (texel sum). */
export const drawState = () => ({ on: Boolean(S.draw?.on), strokes: S.draw?.strokes ?? 0, ink: S.draw?.ink ?? 0, area: { ...DRAW } });
/**
 * The panorama's moving overlays (PANO_EFFECTS): chimney smoke as one merged mesh of puffs (one draw
 * call, animated in VS_SMOKE) and the window twinkle as one merged mesh of warm glows (one draw call,
 * FS_TWINKLE). Only over the panorama: the procedural sky has no houses.
 */
function buildPanoEffects(ctx) {
  if (!S.hasPano) return;
  const E = PANO_EFFECTS, R = E.dist, eye = ctx.cameraPosition, degM = R * DEG;
  const at = (b, e) => { const [x, y, z] = dirAt(b, e); return [eye.x + x * R, eye.y + y * R, eye.z + z * R]; };
  const corners = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]];
  // smoke: every puff a quad at its chimney top; the vertex shader rises, drifts and swells it
  let P = [], N = [], U = [], I = [];
  E.chimneys.forEach(([b, e], c) => {
    const top = at(b, e);
    for (let k = 0; k < E.puffsPerChimney; k++) {
      const i0 = P.length / 3, seed = (k + c * 0.37) / E.puffsPerChimney;
      for (const [cx, cy] of corners) { P.push(...top); N.push(cx, cy, seed); U.push(degM, 0); }
      I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    }
  });
  const sm = material(ctx, 'smoke', S.SH.FS_SMOKE, { vs: S.SH.VS_SMOKE, depthTest: false });
  const se = ctx.entity('chimney-smoke');
  const smi = ctx.addRender(se, ctx.mesh(P, N, U, I), sm, ORDER.smoke); smi.cull = false;
  // windows: a flat glow facing the eye over each painted window
  P = []; N = []; U = []; I = [];
  E.windows.forEach(([b, e, size], w) => {
    const c = at(b, e), [dx, , dz] = dirAt(b, 0), r = size * 0.5 * degM;
    const right = [-dz, 0, dx], up = [0, 1, 0], i0 = P.length / 3;
    for (const [cx, cy, u, v] of corners) {
      P.push(c[0] + (right[0] * cx + up[0] * cy * 0.8) * r, c[1] + cy * 0.8 * r, c[2] + (right[2] * cx) * r);
      N.push(0, 0, (w * 0.618) % 1); U.push(u, v);
    }
    I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  });
  const wm = material(ctx, 'windows', S.SH.FS_TWINKLE, { vs: S.SH.VS_TWINKLE, depthTest: false });
  const we = ctx.entity('window-lights');
  const wmi = ctx.addRender(we, ctx.mesh(P, N, U, I), wm, ORDER.windows); wmi.cull = false;
  S.pano = { smoke: { e: se, m: sm }, windows: { e: we, m: wm }, puffs: E.chimneys.length * E.puffsPerChimney, glows: E.windows.length };
}

function buildEnvironment(ctx) {
  // the near ground: an 80 m disc with the sky's shader, so the snowfield has real depth in VR
  ctx.addRender(ctx.entity('ground'), groundDisc(ctx.mesh), material(ctx, 'bg', S.SH.FS_BG, { blend: false, depthTest: false }), ORDER.ground);
  buildFloor(ctx);
  buildAurora(ctx);
  buildSnow(ctx);
  buildPanoEffects(ctx);
}
function updateEnvironment(ctx, dt) {
  // the aurora and snowfall animate in their shaders (uTime: halved with reduced motion, 0 when the probe freezes)
  updateDraw(ctx, S.probe?.frozen ? 0 : dt);
}

// ---------------------------------------------------------------------------
// Probe (?probe=1, used by tools/contrast.mjs, tools/goldens.mjs and tools/env-shots.mjs):
// window.__themeProbe can pin a panel's hover / hold / glow, freeze the idle motion and snowfall,
// swap every panel's content for the same drawing without its text, list every text line's box on
// screen with its colour, pop an ornament and step its pop, and press a groove into the snow.
// ---------------------------------------------------------------------------
function installProbe(ctx) {
  const bgCache = new Map();
  S.probe = {
    pins: {}, locks: {}, frozen: false, bg: false,
    bgFor(c, tex) {
      if (!bgCache.has(tex)) { const src = tex.getSource?.(); bgCache.set(tex, src?.__bg ? c.texture(src.__bg) : tex); }
      return bgCache.get(tex);
    },
  };
  const P = S.probe, pc = ctx.pc;
  globalThis.__themeProbe = {
    pin(name, state) { if (state) P.pins[name] = state; else delete P.pins[name]; },
    /** Freezes the idle motion; ornaments back to their homes, snowfall and aurora to time 0, so a frozen frame is the same every run. */
    freeze(on) {
      P.frozen = on;
      if (on) { for (const b of S.orns) { Object.assign(b, { alive: true, popT: -1, cover: 0, fade: 1 }); b.m.setParameter('uPopT', -1); } updateOrnaments(ctx, 0, 0); }
    },
    lock(name, on) { if (on) P.locks[name] = true; else delete P.locks[name]; },
    /** Ornament i's screen centre and radius (canvas CSS px). */
    ornament(i) {
      const b = S.orns[i], cam = ctx.camera.camera, c = cam.worldToScreen(b.e.getPosition()), e = cam.worldToScreen(b.e.getPosition().clone().add(b.e.right.clone().mulScalar(b.R)));
      const ahead = S.tmpV.copy(b.e.getPosition()).sub(ctx.camera.getPosition()).dot(ctx.camera.forward) > 0.3;
      return { x: c.x, y: c.y, r: Math.abs(e.x - c.x), front: b.front, alive: b.alive, ahead };
    },
    pop(i) { popOrnament(ctx, S.orns[i]); },
    step(dt, n = 1) { for (let k = 0; k < n; k++) updateOrnaments(ctx, 0, dt / n); },
    /** Turns the sky by deg and lowers it by tilt deg, so the contrast probe can put any part of it behind the panels. */
    skyYaw(deg, tilt = 0) { ctx.device.scope.resolve('uPanoYaw').setValue(deg / 360); ctx.device.scope.resolve('uPanoTilt').setValue(tilt / 180); },
    background(on) { P.bg = on; for (const o of S.panels) if (o.view.tex) setPanelContent(ctx, o, o.view.tex); },
    /** The sky: panorama or procedural fallback, and the overlays on it. */
    sky: () => ({ panorama: S.hasPano ? PANORAMA : null, puffs: S.pano?.puffs ?? 0, glows: S.pano?.glows ?? 0 }),
    /** The floor: its numbers and where its entity is (tools/floor-shots.mjs). */
    floor: () => { const p = S.floor?.e.getPosition(); return { ...FLOOR, enabled: Boolean(S.floor?.e.enabled), position: p ? [p.x, p.y, p.z] : null }; },
    /** The draw verb: whether it is on, strokes so far and the total groove depth (texel sum). */
    draw: drawState,
    /** Presses a stroke through the given surface points (uv 0..1), as the runtime's onStroke would (goldens of a drawing). */
    stroke(points) { S.draw.last = null; for (const p of points) stampTo(p); S.draw.last = null; uploadStroke(); },
    texts() {
      const out = [], w = new pc.Vec3(), sp = new pc.Vec3();
      for (const o of S.panels) {
        if (!o.visible || o.show < 0.99 || !o.view.tex) continue;
        const src = o.view.tex.getSource?.(), v = o.view, W = v.spec.w, H = v.spec.h;
        const M = v.vis.getWorldTransform();
        for (const t of src?.__texts ?? []) {
          let l = Infinity, r = -Infinity, tp = Infinity, b = -Infinity;
          for (const [x, y] of [[t.x, t.y], [t.x + t.w, t.y], [t.x, t.y + t.h], [t.x + t.w, t.y + t.h]]) {
            M.transformPoint(w.set((x - W / 2) / (W + 2 * MARGIN), (H / 2 - y) / (H + 2 * MARGIN), 0), w);
            toScreen(w, sp);
            l = Math.min(l, sp.x); r = Math.max(r, sp.x); tp = Math.min(tp, sp.y); b = Math.max(b, sp.y);
          }
          out.push({ target: o.name, label: t.label, text: t.text, color: t.color, size: t.size, weight: t.weight, rect: { left: l, top: tp, right: r, bottom: b } });
        }
      }
      return out;
    },
    /** The outline of every visible panel at the given offsets from its edge (design px), for the edge-contrast check. */
    edges(offsets = [-2, -4, -7, 4, 7, 10], n = 240) {
      const out = [], w = new pc.Vec3(), sp = new pc.Vec3();
      for (const o of S.panels) {
        if (!o.visible || o.show < 0.99) continue;
        const v = o.view, W = v.spec.w, H = v.spec.h, R = Math.min(W, H) * (v.spec.bar ? 0.27 : 0.13);
        const M = v.vis.getWorldTransform(), a = W / 2 - R, b = H / 2 - R;
        const L = 4 * (a + b) + 2 * Math.PI * R, pts = [];
        for (let i = 0; i < n; i++) {
          let s = (i + 0.5) / n * L, cx, cy, nx, ny;
          const seg = [2 * a, 0.5 * Math.PI * R, 2 * b, 0.5 * Math.PI * R, 2 * a, 0.5 * Math.PI * R, 2 * b, 0.5 * Math.PI * R];
          let k = 0; while (s > seg[k]) { s -= seg[k]; k++; }
          if (k === 0) { cx = -a + s; cy = b; nx = 0; ny = 1; }
          else if (k === 1) { cx = a; cy = b; [nx, ny] = [Math.sin(s / R), Math.cos(s / R)]; }
          else if (k === 2) { cx = a; cy = b - s; nx = 1; ny = 0; }
          else if (k === 3) { cx = a; cy = -b; [nx, ny] = [Math.cos(s / R), -Math.sin(s / R)]; }
          else if (k === 4) { cx = a - s; cy = -b; nx = 0; ny = -1; }
          else if (k === 5) { cx = -a; cy = -b; [nx, ny] = [-Math.sin(s / R), -Math.cos(s / R)]; }
          else if (k === 6) { cx = -a; cy = -b + s; nx = -1; ny = 0; }
          else { cx = -a; cy = b; [nx, ny] = [-Math.cos(s / R), Math.sin(s / R)]; }
          pts.push(offsets.map((d) => {
            const x = cx + nx * (R + d), y = cy + ny * (R + d);
            M.transformPoint(w.set(x / (W + 2 * MARGIN), y / (H + 2 * MARGIN), 0), w);
            toScreen(w, sp);
            return [sp.x, sp.y];
          }));
        }
        out.push({ target: o.name, w: W, h: H, pts });
      }
      return out;
    },
  };
  /** World point to canvas CSS px: the camera's projection, or in VR the (first) XR view's. */
  const clip = new pc.Vec4();
  function toScreen(p, out) {
    const xr = ctx.app.xr, view = xr?.active ? xr.views?.list?.[0] : null;
    if (!view) return ctx.camera.camera.worldToScreen(p, out);
    view.projViewOffMat.transformVec4(clip.set(p.x, p.y, p.z, 1), clip);
    const c = ctx.device.canvas, vp = view.viewport;
    const fw = Math.max(...xr.views.list.map((v) => v.viewport.x + v.viewport.z)), fh = vp.y + vp.w;
    const nx = clip.x / clip.w * 0.5 + 0.5, ny = clip.y / clip.w * 0.5 + 0.5;
    return out.set((vp.x + nx * vp.z) / fw * c.clientWidth, (1 - (vp.y + ny * vp.w) / fh) * c.clientHeight, clip.w);
  }
}

// ---------------------------------------------------------------------------
// The theme
// ---------------------------------------------------------------------------
/** @type {import('@aerobeat/web-contracts/menu-theme-contracts').MenuTheme} */
export const winterHolidays = {
  schema: 'aerobeat/menu_theme',
  version: 2,
  id: 'winter-holidays',
  name: 'Winter Holidays',
  themeVersion: '0.1.0',
  palette: { deep: C.deep, navy: C.navy, snow: C.snow, ice: C.ice, gold: C.gold, ink: C.ink, accent: C.gold },
  typeface: 'Selawik',
  view: { eyeHeight: 1.6, horizonY: 480, clearColor: '#112659', farClip: 800 },
  motion: {
    hide: { duration: 0.4, ease: easeIn },
    show: { duration: 0.6, ease: easeOutBack },
    showDelay: 0.45, hideStagger: 0.04, showStagger: 0.06,
    glide: { delay: 0.3, duration: 0.8 },
    swap: { out: 0.2, in: 0.35 },
  },

  async load(ctx) {
    const { pc, device } = ctx;
    // A theme can be loaded again into a new menu (runtime theme switching): start clean.
    S.panels = []; S.orns = []; S.drops = []; S.rings = []; S.probe = null; S.draw = null; S.pano = null; S.ctx = ctx;
    // the panorama; if it fails to load, the procedural blue-hour sky stands in (no overlays)
    const pano = PANORAMA ? await ctx.loadImage(asset(PANORAMA)) : null;
    if (PANORAMA && !pano) console.warn('winter-holidays: sky panorama did not load (' + PANORAMA + '); using the procedural sky');
    S.hasPano = Boolean(pano);
    S.camInv = ctx.cameraRotation.clone().invert();
    S.SH = makeShaders();
    S.uTime = device.scope.resolve('uTime');
    const P = ctx.cameraPosition;
    const blank = makeCanvas(4, 4, () => {}, 1);
    device.scope.resolve('uHasPano').setValue(pano ? 1 : 0);
    device.scope.resolve('uPano').setValue(ctx.texture(pano ?? blank, { repeat: true, mips: false }));
    // the frosted glass: the panorama blurred once (about 1.8 degrees), sampled along the view ray by
    // FS_PANEL (no screen-space blur); without a panorama the panel computes a soft procedural sky
    const blur = pano ? makeCanvas(1024, 512, (g) => { g.filter = 'blur(5px)'; for (const x of [-1024, 0, 1024]) g.drawImage(pano, x, 0, 1024, 512); }, 1) : blank;
    device.scope.resolve('uBlur').setValue(ctx.texture(blur, { repeat: true, mips: false }));
    device.scope.resolve('uEye0').setValue([P.x, P.y, P.z]);
    device.scope.resolve('uPanoYaw').setValue(0);      // probe only: turn and lower the sky (contrast sweep)
    device.scope.resolve('uPanoTilt').setValue(0);
    S.tmp = new pc.Vec3(); S.tmpV = new pc.Vec3(); S.tmpW = new pc.Vec3();
    S.FLAT = quadXZ(ctx.mesh, 1);
    S.blank = ctx.texture(blank, { mips: false });
    buildDraw(ctx);
    buildOrnaments(ctx);
    if (probeOn()) installProbe(ctx);
    fontsReady ??= (async () => {   // once per page, however many menus load this theme
      for (const [file, weight] of [['selawk.woff2', '400'], ['selawksb.woff2', '600'], ['selawkb.woff2', '700']]) {
        const buf = await (await fetch(asset('fonts/' + file))).arrayBuffer();
        const f = new FontFace('Selawik', buf, { weight });
        await f.load();
        document.fonts.add(f);
      }
    })().catch((e) => { fontsReady = null; throw e; });
    await fontsReady;
  },

  environment: {
    sky: { kind: 'shader', material: (ctx) => material(ctx, 'bg', S.SH.FS_BG, { blend: false, depthTest: false, depthWrite: false }) },
    build: buildEnvironment,
    update: updateEnvironment,
  },

  art: {
    info: (spec) => infoCanvas(spec),
    recommendation: (spec) => recCanvas(spec),
    song: (spec) => songCanvas(spec),
    label: (spec) => labelCanvas(spec),
    action: (spec) => actionCanvas(spec),
  },

  targets: {
    hero: panelVisual((ctx, o) => buildPanel(ctx, o, HERO, ORDER.panel)),
    recommendation: panelVisual((ctx, o) => buildPanel(ctx, o, RECS[o.index], ORDER.panel)),
    songItem: panelVisual((ctx, o) => buildPanel(ctx, o, SONGS[o.index], ORDER.panel)),
    secondary: panelVisual((ctx, o) => buildPanel(ctx, o, o.index === 1 ? BAR_R : BAR_L, ORDER.panel)),
    primaryAction: panelVisual((ctx, o) => buildPanel(ctx, o, BAR_R, ORDER.panel, true)),
  },

  // The wrist marker is a round ice drop; its navy rim (radius 0.62 of the quad) is the hit disc.
  // It turns warm gold while a hold runs.
  wrist: {
    build(ctx) {
      const entity = ctx.entity('wrist');
      const m = material(ctx, 'wrist', S.SH.FS_WRIST, { depthTest: false, params: { uActive: 0, uRim: RIM } });
      ctx.addRender(entity, ctx.quad, m, ORDER.wrist);
      return { entity, rim: RIM, m };
    },
    update(ctx, mk, { active }) {
      mk.m.setParameter('uActive', active ? 1 : 0);
    },
  },

  update(ctx, dt, ready) {
    if (!S.uTime) return;              // frames can run before load() has finished
    S.uTime.setValue(S.probe?.frozen ? 0 : ctx.reduced ? ctx.time * 0.5 : ctx.time);
    updateOrnaments(ctx, dt);
    if (!ready) return;
    // panels draw far to near, after the background ornaments and before the front ones
    const P = ctx.headPosition;
    const vis = S.panels.filter((o) => o.enabled).map((o) => [o, o.view.vis.getPosition().distance(P)]);
    vis.sort((a, b) => b[1] - a[1]).forEach(([o], i) => { o.view.vis.render.meshInstances[0].drawOrder = ORDER.panel + i; });
  },

  // Draw every material once (nearly transparent) so no shader compiles mid-hold.
  warmUp(ctx, { targets, wrists }, on) {
    const warm = [S.drops[0], S.rings[0], ...wrists.map((w) => ({ e: w.entity, m: w.m }))];
    // the floor is off screen on flat views: draw it once, invisibly, in front of the eye, then put it back
    if (S.floor) {
      const f = S.floor.e;
      if (on) { f.setPosition(ctx.worldAt(800, 700, 5)); f.setLocalScale(0.1, 0.1, 0.1); S.floor.m.setParameter('uAlpha', 0); }
      else { f.setPosition(0, FLOOR.top, 0); f.setLocalScale(1, 1, 1); S.floor.m.setParameter('uAlpha', 1); }
    }
    if (on) {
      for (const o of targets) { o.view.m.setParameter('uProg', 0.5); o.view.m.setParameter('uAlpha', 0.001); }
      for (const w of warm) { w.e.enabled = true; w.e.setPosition(ctx.worldAt(800, 700, 5)); w.e.setRotation(ctx.cameraRotation); w.e.setLocalScale(0.1, 0.1, 0.1); w.m.setParameter('uAlpha', 0); }
    } else {
      for (const w of warm) { w.e.enabled = false; w.m.setParameter('uAlpha', 1); }
      for (const o of targets) o.view.m.setParameter('uProg', 0);
    }
  },
};

export default winterHolidays;
