// new-years: New Year's Eve on a rooftop terrace over a harbour at night. A midnight-blue sky with
// stars, a generic dark skyline across the water with a few lit windows and a warm city glow,
// fireworks looping overhead, gold and champagne balloons floating around. Implements the AeroBeat
// menu theme contract (@aerobeat/web-contracts/menu-theme-contracts) and fills the theme kit
// manifest (theme.json, aerobeat/theme_kit v1). The shared menu runtime owns screens, targets,
// input rules and alignment; this module only draws and animates.
//
// Menu: frutiger-aqua's bubble system (glass ring hero, glass spheres, glass domes; what leaves
// sinks into the water, what arrives bubbles up out of it), recoloured midnight blue, gold and
// champagne. Content sits on champagne mats with midnight ink; the domes' labels get champagne pill
// mats so no text sits straight on night glass.
//
// Placement rule (theme kit): anything that moves is not in the skybox. The sky is the generated
// panorama (PANORAMA: the terrace and its parapet, the harbour, the skyline and clock tower, the
// quays and rooftops), with the procedural night sky only if it fails to load. Below the horizon the
// painting is ray-cast onto y = 0 from the design eye, so the painted terrace stays put in VR. Real
// geometry: the terrace floor under the athlete, the fireworks, the balloons, and the string-light
// twinkle over the painted east quay.
// Verbs (both feature-detected, fallback off): pop (balloons; ctx.verbs.pop or ctx.addPoppable) and
// launch (the athlete's own firework at the pointed sky; ctx.verbs.launch, through the fireworks
// component). The background fireworks loop on their own either way.
import { C, FONT } from './palette.js';
import { VS, FS_BG, FS_GLASS, FS_REFL, FS_TEX, FS_RIPPLE, FS_DROP, FS_WRIST, FS_FLOOR, VS_TWINKLE, FS_TWINKLE } from './shaders.js';
import { quadXZ, torusMesh, sphereMesh, makeNoiseTexture, waterDisc, latheMesh } from './geometry.js';
import * as balloons from './balloons.js';
import { buildFireworks } from './kit/fireworks.js';
import { makeCanvas, infoCanvas, recCanvas, songCanvas, labelCanvas, domeLabelCanvas, probeOn } from './art.js';

const asset = (path) => new URL('../' + path, import.meta.url).href;
/**
 * The 360-degree place: one equirectangular panorama (2:1, north at the image centre, east to the
 * right), painted from the athlete's eye (1.6 m) on a rooftop terrace: NY6s6 (FLUX.2 klein + the
 * 360 ERP outpaint LoRA, its wrap joint re-outpainted, rolled so the clock tower is due north;
 * design/panorama/). Encoded by tools/pano-encode.py. If it fails to load, the procedural night sky
 * and ray-cast harbour stand in (no quay twinkle).
 */
export const PANORAMA = 'assets/sky/new-years-360-4k.webp';
/**
 * The festoon bulbs painted along the east quay ([bearing, elevation] in degrees, clockwise from
 * north, at the 1.6 m eye; found as warm local maxima in the master, about +-0.2 deg; the upper
 * string on the quay and the lower string along its waterside rail). QUAY_LIGHTS.dist metres out
 * along those directions, so each glow sits on its bulb.
 */
const QUAY_LIGHTS = {
  dist: 150, size: 0.55,
  bulbs: [
    [88.4, 4.26], [88.7, 4.26], [89.1, 4.17], [89.4, 4.17], [89.8, 4.17], [90.1, 4.17], [90.5, 4.09], [90.9, 4.09], [91.4, 4.09], [91.7, 4.00],
    [92.1, 3.21], [92.2, 4.00], [92.6, 3.91], [92.9, 3.03], [92.9, 3.91], [93.3, 3.82], [93.4, 2.94], [93.4, 3.91], [93.8, 2.86], [94.1, 3.82],
    [94.4, 2.77], [94.7, 3.82], [95.1, 2.59], [95.1, 3.74], [95.4, 3.65], [95.5, 2.59], [95.8, 3.65], [95.9, 2.59], [96.2, 3.56],
    [96.7, 2.24], [96.8, 3.47], [97.2, 3.47], [97.6, 1.98], [97.9, 3.30], [98.0, 1.89], [98.6, 3.21], [98.7, 1.80], [99.1, 1.89], [99.1, 3.12],
    [99.9, 1.71], [99.9, 2.94], [100.3, 1.71], [100.4, 3.03], [100.6, 1.63], [100.9, 1.63], [101.0, 3.21], [101.4, 3.38], [102.0, 2.68],
    [102.5, 2.77], [102.9, 2.86], [103.8, 2.86], [104.5, 2.86], [104.9, 2.68], [105.6, 2.42], [106.2, 2.24], [106.7, 2.15], [107.2, 2.33],
    [107.7, 2.33], [108.2, 2.15], [108.8, 2.07], [109.5, 1.89], [110.0, 1.98], [110.7, 1.98], [111.2, 2.07], [111.6, 2.24], [113.0, 1.80],
    [113.5, 1.89], [114.0, 1.71], [114.6, 1.80], [115.3, 1.80], [115.7, 1.63], [116.1, 1.71], [116.5, 2.07], [117.2, 1.89], [117.7, 1.98],
    [118.5, 1.98], [119.0, 1.98], [119.4, 1.98], [119.8, 2.33], [120.3, 2.42], [120.9, 2.42], [121.4, 2.42], [122.0, 2.59], [122.7, 2.77],
  ],
};
/**
 * The floor under the athlete (theme.json floor): a round slab of pavers, top at y = 0, gold rim.
 * Over the panorama its pavers take the colour of the painted terrace paving around it (the painted
 * nadir has a swirl the slab covers); with the procedural sky it draws its own grey-blue pavers.
 */
export const FLOOR = { radius: 1.0, top: 0, thickness: 0.14, rim: 0.97 };
/** Background burst centres: degrees above the horizon (the component's default is 18-38). */
const FIREWORK_ELEVATION = [8, 26];
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const DEG = Math.PI / 180;
/** Unit direction at bearing (deg, clockwise from north = -Z) and elevation (deg). */
const dirAt = (bearing, elev = 0) => [Math.sin(bearing * DEG) * Math.cos(elev * DEG), Math.sin(elev * DEG), -Math.cos(bearing * DEG) * Math.cos(elev * DEG)];
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIn = (x) => Math.pow(clamp01(x), 3);
const easeOutBack = (x) => { x = clamp01(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, k) => a + (b - a) * k;

// Layout (design px on the 1600x1000 frame): frutiger-aqua's, unchanged.
const RING = { R: 250, tube: 34, water: 615, discD: 350, home: [470, 430], center: [800, 430] };
const REC = [928, 1194, 1460].map((cx) => ({ cx, cy: 380, R: 100, water: 620 }));
const SLOTS = [[290, 262], [290, 535], [1310, 262], [1310, 535]].map(([cx, cy]) => ({ cx, cy, R: 100, water: 660 }));
const DOME_L = { cx: 330, water: 930, R: 200 }, DOME_R = { cx: 1370, water: 930, R: 180 };
const DISC_D = 172;
// Draw order (manual sort): near water < floor < fireworks < ripples < reflections < balloons < rec spheres < ring < domes < bubbles < bursts < drops < wrists
const ORDER = { water: 1, floor: 3, quay: 4, fireworks: 5, ripple: 10, refl: 15, rec: 30, ring: 40, dome: 50, bubble: 60, drop: 120, wrist: 200 };
const SECONDARY = [{ spec: DOME_L, order: ORDER.dome }, { spec: DOME_R, order: ORDER.dome + 2 }, { spec: DOME_L, order: ORDER.dome }];

let fontsReady = null;
const S = { noiseTex: null, uTime: null, ripples: [], drops: [], rippleNext: 0, dropNext: 0, SPHERE: null, RIPPLE_QUAD: null, tmp: null,
  fireworks: null, probe: null, targets: [], ctx: null, hasPano: false, quay: null };

function material(ctx, name, fs, { blend = true, depthTest = true, depthWrite = false, cull = ctx.pc.CULLFACE_NONE, params = {} } = {}) {
  const { pc } = ctx;
  const m = new pc.ShaderMaterial({ uniqueName: 'ny-' + name, vertexGLSL: VS, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  if (blend) m.blendType = pc.BLEND_PREMULTIPLIED;
  m.depthTest = depthTest; m.depthWrite = depthWrite; m.cull = cull;
  m.setParameter('uWob', 0);
  m.setParameter('uAlpha', 1);
  m.setParameter('uSink', 1000);
  m.setParameter('uFloor', 0);
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}
const frozen = () => Boolean(S.probe?.frozen);

// ---------------------------------------------------------------------------
// Effects: ripples on the water and droplets (frutiger-aqua's, recoloured champagne)
// ---------------------------------------------------------------------------
function ripple(x, z, r0, r1, life = 1.2, s = 1, w = 0.05, y = 0) {
  if (frozen()) return;
  const r = S.ripples[S.rippleNext]; S.rippleNext = (S.rippleNext + 1) % S.ripples.length;
  Object.assign(r, { age: 0, life, r0, r1, s, x, z, w });
  r.e.enabled = true;
  r.e.setPosition(x, y + 0.004, z);
}
function drop(p, v, size, rippleOnLand = true, floor = 0, g = 7.84) {
  if (frozen()) return;
  const dr = S.drops[S.dropNext]; S.dropNext = (S.dropNext + 1) % S.drops.length;
  dr.p.copy(p); dr.v.copy(v); dr.size = size; dr.life = 1.6; dr.ripple = rippleOnLand; dr.floor = floor; dr.g = g;
  dr.e.enabled = true;
}
/** Splash where a target meets the water: droplets thrown up plus two ripple rings. */
function splash(ctx, o, n, heightPx) {
  const { pc } = ctx;
  const v = o.view, c = o.root.getPosition(), px = o.px * v.k, f = v.f, g = 7.84 * v.scale * v.k;
  const power = Math.sqrt(2 * g * heightPx * px);
  const halfW = (v.kind === 'ring' ? v.R * 0.75 : v.R * 0.8) * px;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const p = new pc.Vec3(c.x + Math.cos(a) * halfW * Math.random(), f + px, c.z + Math.sin(a) * halfW * 0.3);
    const sp = power * (0.5 + Math.random() * 0.7);
    drop(p, new pc.Vec3(Math.cos(a) * sp * 0.6, sp * (1.2 + Math.random()), Math.sin(a) * sp * 0.4 + sp * 0.2),
      (7 + Math.random() * 9) * px, i % 4 === 0, f, g);
  }
  ripple(c.x, c.z, halfW * 0.4, halfW * 2.2, 1.1, 1.2, 0.06, f);
  ripple(c.x, c.z, halfW * 0.2, halfW * 1.5, 0.9, 1.0, 0.05, f);
}

// ---------------------------------------------------------------------------
// Target visuals (frutiger-aqua's bubble system): a glass ring (hero), glass spheres
// (recommendations, song items), glass domes (secondary actions and Play)
// ---------------------------------------------------------------------------
function glassMat(ctx, mode, base, px, floor, extra = {}) {
  if (extra.refl) return material(ctx, 'refl', FS_REFL, { params: { uProg: 0, uHover: 0, uMode: mode, uWob: px * 3.5, uFade: px * (extra.fade ?? 90), uFloor: floor } });
  return material(ctx, 'glass', FS_GLASS, {
    depthWrite: true, cull: ctx.pc.CULLFACE_BACK,
    params: { uTube: extra.tube ?? 1, uBand: 1, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: mode, uRefl: 0, uBase: base, uPx: px, uSink: extra.sink, uAlpha: 1, uFloor: floor },
  });
}
/** A camera-facing textured plate of w x h design px. */
function plate(ctx, name, w, h, px, order, parent, { depthWrite = false, depthTest = true, sink = 1000, floor = 0 } = {}) {
  const e = ctx.entity(name, parent);
  const m = material(ctx, 'tex', FS_TEX, { depthWrite, depthTest, params: { uTex: null, uSink: sink, uFloor: floor } });
  ctx.addRender(e, ctx.quad, m, order);
  e.setLocalScale(w * px, h * px, 1);
  return { e, m };
}
function view(o, kind, R, extra) {
  Object.assign(o.view, { kind, R, rippleT: 0, dripT: 0, phase: Math.random() * 6.28, wet: true, xr: null, k: 1, f: extra.floor, tex: null }, extra);
  S.targets.push(o);
}

// Screens vs VR (frutiger-aqua): on a screen each target stands 1.5-2 m away at its menuPlace size,
// its own water line (height `floor`) projecting onto the harbour behind it. In VR that line would
// float, so the target is scaled about the design eye by k = 1 / scale: pushed back to where its
// water line meets the harbour (y = 0) and enlarged by the same factor, so it keeps its angular
// size, its design pixels and its hit area.
function applyMode(ctx, o) {
  const v = o.view;
  if (v.xr === ctx.xr) return;
  v.xr = ctx.xr;
  v.k = ctx.xr ? 1 / v.scale : 1;
  v.f = ctx.xr ? 0 : v.floor;
  o.root.setLocalScale(v.k, v.k, v.k);
  const px = o.px * v.k;
  v.glass.setParameter('uFloor', v.f); v.glass.setParameter('uPx', px); v.glass.setParameter('uSink', v.sinkW * v.k);
  if (v.kind === 'ring') v.glass.setParameter('uTube', RING.tube * px);
  v.reflMat.setParameter('uFloor', v.f); v.reflMat.setParameter('uWob', px * 3.5); v.reflMat.setParameter('uFade', px * v.fade);
  v.disc.m.setParameter('uFloor', v.f); v.disc.m.setParameter('uSink', v.discSink * v.k);
}
const EYE_TMP = { x: 0, y: 0, z: 0 };
function placeRoot(ctx, o, offY) {
  const E = ctx.cameraPosition, k = o.view.k, b = o.base;
  EYE_TMP.x = E.x + (b.x - E.x) * k; EYE_TMP.y = E.y + (b.y + offY - E.y) * k; EYE_TMP.z = E.z + (b.z - E.z) * k;
  o.root.setPosition(EYE_TMP.x, EYE_TMP.y, EYE_TMP.z);
}

function buildRing(ctx, o) {
  const { depth: d, px, floor, scale } = ctx.menuPlace(RING.home[0], RING.water);
  const torus = torusMesh(ctx.mesh, (RING.R - RING.tube) * px, RING.tube * px);
  const ring = ctx.entity('ring', o.root);
  ring.setLocalRotation(new ctx.pc.Quat().setFromEulerAngles(0, 14, 0));
  const gm = glassMat(ctx, 0, 0.45, px, floor, { tube: RING.tube * px, sink: RING.R * 0.8 * px });
  ctx.addRender(ring, torus, gm, ORDER.ring + 2);
  const refl = ctx.entity('ring-refl');
  const rm = glassMat(ctx, 0, 0.62, px, floor, { refl: true, fade: 110 });
  ctx.addRender(refl, torus, rm, ORDER.refl);
  const disc = plate(ctx, 'ring-disc', RING.discD, RING.discD, px, ORDER.ring, o.root, { depthWrite: true, sink: RING.R * 0.12 * px, floor });
  const top = RING.home[1] - RING.R, topAbove = RING.water - top;
  view(o, 'ring', RING.R, { ring, glass: gm, refl, reflMat: rm, disc, topAbove, sinkPx: topAbove + RING.R * 0.8, floor, scale,
    sinkW: RING.R * 0.8 * px, fade: 110, discSink: RING.R * 0.12 * px, plateW: RING.discD, plateH: RING.discD });
  return { depth: d, position: RING.home, center: RING.center, hit: { width: RING.R * 2, height: topAbove, y: RING.home[1] - (top + RING.water) / 2 } };
}

function buildSphere(ctx, o, s, order) {
  const { depth: d, px, floor, scale } = ctx.menuPlace(s.cx, s.water);
  const ball = ctx.entity('ball', o.root);
  ball.setLocalScale(s.R * px, s.R * px, s.R * px);
  const sink = s.R * 0.9 * px;
  const gm = glassMat(ctx, 1, 0.10, px, floor, { sink });
  ctx.addRender(ball, S.SPHERE, gm, order + 1);
  const refl = ctx.entity(o.name + '-refl');
  const rm = glassMat(ctx, 1, 0.07, px, floor, { refl: true, fade: 70 });
  ctx.addRender(refl, S.SPHERE, rm, ORDER.refl);
  const disc = plate(ctx, o.name + '-disc', DISC_D, DISC_D, px, order, o.root, { depthWrite: true, sink, floor });
  disc.e.setLocalPosition(0, 0, 0.1 * s.R * px);
  const topAbove = s.water - (s.cy - s.R);
  view(o, 'sphere', s.R, { ball, glass: gm, refl, reflMat: rm, disc, ballScale: s.R * px, topAbove, sinkPx: topAbove + s.R * 1.0, floor, scale,
    sinkW: sink, fade: 70, discSink: sink, plateW: DISC_D, plateH: DISC_D });
  return { depth: d, position: [s.cx, s.cy], hit: { width: s.R * 2, height: s.R * 2 } };
}

function buildDome(ctx, o, spec, order) {
  const { depth: d, px, floor, scale } = ctx.menuPlace(spec.cx, spec.water);
  const ball = ctx.entity('dome', o.root);
  ball.setLocalScale(spec.R * px, spec.R * px, spec.R * px);
  const sink = spec.R * 0.6 * px;
  const gm = glassMat(ctx, 2, 0.22, px, floor, { sink });
  ctx.addRender(ball, S.SPHERE, gm, order + 1);
  const refl = ctx.entity(o.name + '-refl');
  const rm = glassMat(ctx, 2, 0.10, px, floor, { refl: true, fade: 60 });
  ctx.addRender(refl, S.SPHERE, rm, ORDER.refl);
  const lw = spec.R * 1.8, lh = spec.R * 0.9;
  // the label's champagne mat draws after the dome's glass, not depth-tested against it (it sits inside
  // the sphere), so it is crisp and readable; the rim and gold band show round it
  const label = plate(ctx, o.name + '-label', lw, lh, px, order + 1.5, o.root, { sink, floor, depthTest: false });
  label.e.setLocalPosition(0, lh / 2 * px + 6 * px, 0.25 * spec.R * px);
  view(o, 'dome', spec.R, { ball, glass: gm, refl, reflMat: rm, disc: label, ballScale: spec.R * px, topAbove: spec.R, sinkPx: spec.R * 1.8, floor, scale,
    sinkW: sink, fade: 60, discSink: sink, plateW: lw, plateH: lh });
  return { depth: d, position: [spec.cx, spec.water], hit: { width: spec.R * 2, height: spec.R, y: spec.R / 2 } };
}

function placeReflection(ctx, o) {
  const v = o.view, p = o.root.getPosition(), k = v.k;
  v.refl.enabled = o.enabled;
  v.refl.setPosition(p.x, 2 * v.f - p.y, p.z);
  if (v.kind === 'ring') { v.refl.setRotation(v.ring.getRotation()); v.refl.setLocalScale(k, -k, k); }
  else { const s = v.ballScale * k; v.refl.setRotation(ctx.cameraRotation); v.refl.setLocalScale(s, -s, s); }
}

/** Per-frame: sink/rise, bob, hover lift and ripples, arming lift and drips, gold band, reflections. */
function updateTarget(ctx, o, dt) {
  const v = o.view, s = o.show, time = ctx.time, { pc } = ctx;
  applyMode(ctx, o);
  const pin = S.probe?.pins[o.name];
  const hoverAmt = pin ? pin.hover ?? 0 : o.hoverAmt;
  const wpx = o.px * v.k;
  const bob = v.kind === 'sphere' && !ctx.reduced && !frozen() ? Math.sin(time * 1.3 + v.phase) * 4 : 0;
  const dip = o.dipT >= 0 && !pin ? -Math.sin(clamp01(o.dipT / 0.7) * Math.PI) * 20 * Math.exp(-o.dipT * 1.5) : 0;
  const liftMax = v.kind === 'ring' ? 34 : v.kind === 'dome' ? 40 : 26;
  const off = (s - 1) * v.sinkPx + bob + hoverAmt * 12 + (pin ? 0 : o.armSm) * liftMax + dip;
  placeRoot(ctx, o, off * o.px);

  const wet = off < -v.topAbove;
  if (wet !== v.wet) {
    const p = o.root.getPosition();
    ripple(p.x, p.z, v.R * 0.3 * wpx, v.R * 1.9 * wpx, 1.2, 1, 0.05, v.f);
    if (!wet && time - ctx.readyAt > 0.1) splash(ctx, o, v.kind === 'ring' ? 26 : 10, v.kind === 'ring' ? 120 : 70);
  }
  v.wet = wet;

  v.rippleT -= dt;
  if (((o.hover && o.live) || o.arm > 0) && v.rippleT <= 0) {
    const p = o.root.getPosition();
    if (v.kind === 'dome') ripple(p.x, p.z, v.R * 1.0 * wpx, v.R * 1.7 * wpx, 1.2, 1, 0.035, v.f);
    else if (v.kind === 'ring') ripple(p.x, p.z, v.R * 0.7 * wpx, v.R * 1.35 * wpx, 1.4, 1, 0.04, v.f);
    else ripple(p.x, p.z, v.R * 0.3 * wpx, v.R * 1.8 * wpx, 1.3, 0.9, 0.045, v.f);
    v.rippleT = o.arm > 0 ? 0.28 : 0.55;
  }
  v.dripT -= dt;
  if ((o.arm > 0 || o.beat) && v.dripT <= 0) {
    const p = o.root.getPosition(), px = wpx, g = 7.84 * v.scale * v.k;
    for (let k = 0; k < 2; k++) {
      let x = p.x, y = p.y;
      if (v.kind === 'ring') { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6; x += Math.cos(a) * (v.R - 34) * px; y += Math.sin(a) * (v.R - 34) * px; }
      else if (v.kind === 'sphere') { x += (Math.random() - 0.5) * v.R * 0.6 * px; y -= v.R * 0.95 * px; }
      else { const a = Math.random() < 0.5 ? -1 : 1; x += a * v.R * (0.82 + Math.random() * 0.15) * px; y += v.R * 0.12 * px; }
      if (y > v.f + 5 * px) drop(new pc.Vec3(x, y, p.z + 5 * px), new pc.Vec3(0, -0.1 * v.scale * v.k, 0), (9 + Math.random() * 6) * px, true, v.f, g);
    }
    v.dripT = 0.07;
  }

  const prog = pin ? pin.progress ?? 0 : o.progress, flash = pin ? pin.glow ?? 0 : o.flash;
  v.glass.setParameter('uBand', pin ? 1 : o.band);
  for (const m of [v.glass, v.reflMat]) { m.setParameter('uProg', prog); m.setParameter('uHover', hoverAmt); }
  v.glass.setParameter('uHead', pin ? 0 : o.head);
  v.glass.setParameter('uFlash', flash);
  v.reflMat.setParameter('uAlpha', clamp01(s));
  placeReflection(ctx, o);

  if (v.kind === 'ring') {
    const depth = RING.discD + 60;
    let discOff = 0;
    if (S.probe?.locks[o.name]) { /* probe: content held still */ } else if (o.swap?.phase === 'out') discOff = -easeIn(o.swap.k) * depth;
    else if (o.swap?.phase === 'in') discOff = -(1 - easeOutBack(o.swap.k)) * depth;
    v.disc.e.setLocalPosition(0, discOff * o.px, 0);
  }
}
function setContent(ctx, o, tex) {
  if (S.probe?.locks[o.name] && tex !== o.view.tex) return;
  o.view.tex = tex;
  o.view.disc.m.setParameter('uTex', S.probe?.bg ? S.probe.bgFor(ctx, tex) : tex);
}
const visual = (build, splashN, splashH) => ({ build, update: updateTarget, setContent, select: (ctx, o) => splash(ctx, o, splashN, splashH) });

// ---------------------------------------------------------------------------
// The 360-degree place
// ---------------------------------------------------------------------------
/** The terrace floor: a round slab of pavers, top at y = 0, a subtle gold rim; it never rotates. */
function buildFloor(ctx) {
  const { radius: R, thickness: T } = FLOOR;
  const profile = [[0, 0, 0, 1], [R, 0, 0, 1], [R, 0, 1, 0], [R, -T, 1, 0], [R, -T, 0, -1], [0, -T, 0, -1]];
  const e = ctx.entity('ny-floor');
  e.setPosition(0, FLOOR.top, 0);
  const m = material(ctx, 'floor', FS_FLOOR, { depthWrite: true, params: { uRadius: R, uRim: R * FLOOR.rim } });
  ctx.addRender(e, latheMesh(ctx.mesh, profile, 96), m, ORDER.floor);
  return e;
}

/**
 * The string-light twinkle over the painted east quay (QUAY_LIGHTS): one merged mesh of warm additive
 * glows, one over each painted bulb, facing the design eye (one draw call; FS_TWINKLE). Only over the
 * panorama: the procedural sky has no quay.
 */
function buildQuayLights(ctx) {
  if (!S.hasPano) return;
  const Q = QUAY_LIGHTS, R = Q.dist, eye = ctx.cameraPosition, r = Q.size * 0.5 * R * DEG;
  const P = [], N = [], U = [], I = [];
  Q.bulbs.forEach(([b, e], k) => {
    const [x, y, z] = dirAt(b, e), [dx, , dz] = dirAt(b, 0), c = [eye.x + x * R, eye.y + y * R, eye.z + z * R];
    const i0 = P.length / 3;
    for (const [cx, cy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      P.push(c[0] - dz * cx * r, c[1] + cy * r, c[2] + dx * cx * r); N.push(0, 0, (k * 0.618) % 1); U.push(u, v);
    }
    I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  });
  const { pc } = ctx;
  const m = new pc.ShaderMaterial({ uniqueName: 'ny-quay', vertexGLSL: VS_TWINKLE, fragmentGLSL: FS_TWINKLE,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  m.blendType = pc.BLEND_ADDITIVE; m.depthTest = false; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
  m.setParameter('uAlpha', 1); m.update();
  const e = ctx.entity('quay-lights');
  const mi = ctx.addRender(e, ctx.mesh(P, N, U, I), m, ORDER.quay); mi.cull = false;
  S.quay = { e, m, glows: Q.bulbs.length };
}

function buildEnvironment(ctx) {
  // the near ground: an 80 m disc with the sky's shader (the painted terrace and harbour, or the
  // procedural harbour), so the ground has real depth in VR
  const e = ctx.entity('near-water');
  ctx.addRender(e, waterDisc(ctx.mesh), material(ctx, 'water', FS_BG, { blend: false, depthTest: false, depthWrite: false, params: { uNoise: S.noiseTex } }), ORDER.water);
  buildFloor(ctx);
  buildQuayLights(ctx);
  balloons.build(ctx, { material });
  // Fireworks (the theme kit component, src/kit/fireworks.js, one draw call): background bursts loop
  // by themselves over N/NE/NW, their centres FIREWORK_ELEVATION degrees up, so the flat 40-degree
  // view (top edge about 18.7 degrees up) sees them above the menu and VR sees them all over the
  // northern sky. The athlete's own launch (ctx.verbs.launch) is on when the client offers it (the
  // component feature-detects it; without it, launch is off and the loop still runs).
  S.fireworks = buildFireworks(ctx, { palette: 'new-years', order: ORDER.fireworks, state: 'loop+launch', elevation: FIREWORK_ELEVATION });
  if (S.probe?.frozen) S.fireworks.root.enabled = false;
}
function updateEnvironment(ctx, dt) {
  balloons.update(ctx, frozen() ? 0 : dt);
}

// ---------------------------------------------------------------------------
// Probe (?probe=1; tools/contrast.mjs, tools/goldens.mjs, tools/states.mjs): window.__themeProbe can
// pin a target's hover / hold / glow, freeze the idle motion (balloons to their seeded start, the
// water still, fireworks hidden), swap every content plate for the same drawing without its text,
// list every text line's box on screen with its colour, and turn or lower the sky.
// ---------------------------------------------------------------------------
function installProbe(ctx) {
  const bgCache = new Map();
  S.probe = {
    pins: {}, locks: {}, frozen: false, bg: false,
    bgFor(c, tex) {
      if (!bgCache.has(tex)) { const src = tex.getSource?.(); bgCache.set(tex, src?.__bg ? c.texture(src.__bg, { mips: false }) : tex); }
      return bgCache.get(tex);
    },
  };
  const P = S.probe, pc = ctx.pc;
  const clip = new pc.Vec4();
  function toScreen(p, out) {
    const xr = ctx.app.xr, vw = xr?.active ? xr.views?.list?.[0] : null;
    if (!vw) return ctx.camera.camera.worldToScreen(p, out);
    vw.projViewOffMat.transformVec4(clip.set(p.x, p.y, p.z, 1), clip);
    const c = ctx.device.canvas, vp = vw.viewport;
    const fw = Math.max(...xr.views.list.map((v) => v.viewport.x + v.viewport.z)), fh = vp.y + vp.w;
    const nx = clip.x / clip.w * 0.5 + 0.5, ny = clip.y / clip.w * 0.5 + 0.5;
    return out.set((vp.x + nx * vp.z) / fw * c.clientWidth, (1 - (vp.y + ny * vp.w) / fh) * c.clientHeight, clip.w);
  }
  globalThis.__themeProbe = {
    pin(name, state) { if (state) P.pins[name] = state; else delete P.pins[name]; },
    freeze(on) {
      P.frozen = on;
      balloons.freeze(ctx, on);
      if (S.fireworks) S.fireworks.root.enabled = !on;
      if (on) { for (const r of S.ripples) r.e.enabled = false; for (const d of S.drops) { d.life = 0; d.e.enabled = false; } }
    },
    /** Shows the fireworks while frozen, the sky full of bursts at staggered ages (the picker preview). */
    fireworks(on) { if (!S.fireworks) return; S.fireworks.root.enabled = on; if (on) S.fireworks.burstAll(); },
    lock(name, on) { if (on) P.locks[name] = true; else delete P.locks[name]; },
    /** Turns the sky by deg and lowers it by tilt deg, so the contrast probe can put any part of it behind the menu. */
    skyYaw(deg, tilt = 0) { ctx.device.scope.resolve('uPanoYaw').setValue(deg / 360); ctx.device.scope.resolve('uPanoTilt').setValue(tilt / 180); },
    background(on) { P.bg = on; for (const o of S.targets) if (o.view.tex) setContent(ctx, o, o.view.tex); },
    texts() {
      const out = [], w = new pc.Vec3(), sp = new pc.Vec3();
      for (const o of S.targets) {
        if (!o.visible || o.show < 0.99 || !o.view.tex) continue;
        const src = o.view.tex.getSource?.(), v = o.view;
        const [W, H] = src?.__size ?? [v.plateW, v.plateH];
        const M = v.disc.e.getWorldTransform();
        for (const t of src?.__texts ?? []) {
          let l = Infinity, r = -Infinity, tp = Infinity, b = -Infinity;
          for (const [x, y] of [[t.x, t.y], [t.x + t.w, t.y], [t.x, t.y + t.h], [t.x + t.w, t.y + t.h]]) {
            M.transformPoint(w.set(x / W - 0.5, 0.5 - y / H, 0), w);
            toScreen(w, sp);
            l = Math.min(l, sp.x); r = Math.max(r, sp.x); tp = Math.min(tp, sp.y); b = Math.max(b, sp.y);
          }
          out.push({ target: o.name, label: t.label, text: t.text, color: t.color, size: t.size, weight: t.weight, rect: { left: l, top: tp, right: r, bottom: b } });
        }
      }
      return out;
    },
    /** The sky: panorama or procedural fallback, and the quay twinkle on it. */
    sky: () => ({ panorama: S.hasPano ? PANORAMA : null, glows: S.quay?.glows ?? 0 }),
    /** Bubbles have no panel outline to measure (the glass rim is the boundary): no edges. */
    edges() { return []; },
  };
}

// ---------------------------------------------------------------------------
// The theme
// ---------------------------------------------------------------------------
/** @type {import('@aerobeat/web-contracts/menu-theme-contracts').MenuTheme} */
export const newYears = {
  schema: 'aerobeat/menu_theme',
  version: 2,
  id: 'new-years',
  name: "New Year's",
  themeVersion: '0.1.0',
  palette: { zenith: C.zenith, horizon: C.horizon, harbour: C.harbour, champagne: C.champagne, gold: C.gold, ink: C.ink, accent: C.gold },
  typeface: FONT,
  // farClip: the fireworks burst 150-400 m out and the athlete's own 220 m out (the component needs >= 650 m)
  view: { eyeHeight: 1.6, horizonY: 470, clearColor: '#040A22', farClip: 900 },
  motion: {
    hide: { duration: 0.42, ease: easeIn },          // sink into the harbour
    show: { duration: 0.62, ease: easeOutBack },     // bubble up with a slight overshoot
    showDelay: 0.5, hideStagger: 0.05, showStagger: 0.06,
    glide: { delay: 0.38, duration: 0.85 },
    swap: { out: 0.24, in: 0.40 },
  },

  async load(ctx) {
    const { pc, device } = ctx;
    // A theme can be loaded again into a new menu (runtime theme switching): start clean.
    S.rippleNext = 0; S.dropNext = 0; S.targets = []; S.probe = null; S.fireworks = null; S.quay = null; S.ctx = ctx;
    // the panorama; if it fails to load, the procedural night sky and harbour stand in (no quay twinkle)
    const pano = PANORAMA ? await ctx.loadImage(asset(PANORAMA)) : null;
    if (PANORAMA && !pano) console.warn('new-years: sky panorama did not load (' + PANORAMA + '); using the procedural sky');
    S.hasPano = Boolean(pano);
    S.uTime = device.scope.resolve('uTime');
    const blank = makeCanvas(4, 4, () => {}, 1);
    device.scope.resolve('uHasPano').setValue(pano ? 1 : 0);
    device.scope.resolve('uPano').setValue(ctx.texture(pano ?? blank, { repeat: true, mips: false }));
    device.scope.resolve('uPanoYaw').setValue(0);       // probe only: turn and lower the sky (contrast sweep)
    device.scope.resolve('uPanoTilt').setValue(0);
    S.tmp = new pc.Vec3();
    if (probeOn()) installProbe(ctx);
    fontsReady ??= (async () => {   // once per page, however many menus load this theme
      for (const [file, weight] of [['aqua-sans-regular.otf', '400'], ['aqua-sans-bold.otf', '700']]) {
        const buf = await (await fetch(asset('fonts/' + file))).arrayBuffer();
        const f = new FontFace(FONT, buf, { weight });
        await f.load();
        document.fonts.add(f);
      }
    })().catch((e) => { fontsReady = null; throw e; });
    await fontsReady;
    S.noiseTex = makeNoiseTexture(pc, device);
    S.SPHERE = sphereMesh(ctx.mesh);
    S.RIPPLE_QUAD = quadXZ(ctx.mesh, 1);
    S.ripples = Array.from({ length: 36 }, () => {
      const e = ctx.entity('ripple');
      const m = material(ctx, 'ripple', FS_RIPPLE, { params: { uW: 0.04 } });
      ctx.addRender(e, S.RIPPLE_QUAD, m, ORDER.ripple);
      e.enabled = false;
      return { e, m, age: 1, life: 1, r0: 0, r1: 0, s: 1, x: 0, z: 0 };
    });
    S.drops = Array.from({ length: 80 }, () => {
      const e = ctx.entity('drop');
      const m = material(ctx, 'drop', FS_DROP, {});
      ctx.addRender(e, ctx.quad, m, ORDER.drop);
      e.enabled = false;
      return { e, m, life: 0, p: new pc.Vec3(), v: new pc.Vec3(), size: 0.05, ripple: true, floor: 0, g: 7.84 };
    });
  },

  environment: {
    sky: { kind: 'shader', material: (ctx) => material(ctx, 'bg', FS_BG, { blend: false, depthTest: false, depthWrite: false, params: { uNoise: S.noiseTex } }) },
    build: buildEnvironment,
    update: updateEnvironment,
  },

  art: {
    info: ({ art, title, lines, cue }) => infoCanvas(art, title, lines, cue),
    recommendation: ({ art, title }) => recCanvas(art, title),
    song: ({ art, title }) => songCanvas(art, title),
    label: ({ title, sub }) => labelCanvas(title, sub),
    action: ({ id, title, sub, icon }) => domeLabelCanvas(id === 'library' || id === 'back' ? DOME_L.R : DOME_R.R, title, id === 'more' ? null : sub, icon),
  },

  targets: {
    hero: visual(buildRing, 30, 140),
    recommendation: visual((ctx, o) => buildSphere(ctx, o, REC[o.index], ORDER.rec + o.index * 2), 14, 90),
    songItem: visual((ctx, o) => buildSphere(ctx, o, SLOTS[o.index], ORDER.bubble + o.index * 2), 14, 90),
    secondary: visual((ctx, o) => buildDome(ctx, o, SECONDARY[o.index].spec, SECONDARY[o.index].order), 14, 90),
    primaryAction: visual((ctx, o) => buildDome(ctx, o, DOME_R, ORDER.dome + 2), 18, 110),
  },

  // The wrist marker is a round champagne droplet; its ink rim (radius 0.62 of the quad) is the hit disc.
  // Over the water it casts expanding ripple rings onto the surface beneath it; the rim turns gold while a hold runs.
  wrist: {
    build(ctx) {
      const entity = ctx.entity('wrist');
      const m = material(ctx, 'wrist', FS_WRIST, { depthTest: false, params: { uActive: 0, uRim: 0.62 } });
      ctx.addRender(entity, ctx.quad, m, ORDER.wrist);
      return { entity, rim: 0.62, m, rippleT: 0 };
    },
    update(ctx, mk, { active, dir, forward, dt }) {
      mk.m.setParameter('uActive', active ? 1 : 0);
      mk.rippleT -= dt;
      if (dir.y < -0.004 && mk.rippleT <= 0) {
        const P = ctx.cameraPosition, eye = P.y;
        const tt = -eye / dir.y, gpx = ctx.pxAt(tt * dir.dot(forward));
        ripple(P.x + dir.x * tt, P.z + dir.z * tt, 6 * gpx, 60 * gpx, 1.1, 0.9, 0.06);
        mk.rippleT = 0.42;
      }
    },
  },

  update(ctx, dt, ready) {
    if (!S.uTime) return;              // frames can run before load() has finished
    S.uTime.setValue(ctx.reduced || frozen() ? 0 : ctx.time);   // reduced motion or the probe: the water stays still
    if (!ready) return;
    const tmp = S.tmp;
    for (const dr of S.drops) {
      if (dr.life <= 0) continue;
      dr.life -= dt;
      dr.v.y -= dr.g * dt;
      dr.p.add(tmp.copy(dr.v).mulScalar(dt));
      if (dr.p.y <= dr.floor || dr.life <= 0) {
        if (dr.ripple && dr.p.y <= dr.floor) ripple(dr.p.x, dr.p.z, dr.size * 0.5, dr.size * 6, 0.7, 0.7, 0.07, dr.floor);
        dr.life = 0; dr.e.enabled = false; continue;
      }
      dr.e.setPosition(dr.p); dr.e.setRotation(ctx.cameraRotation);
      dr.e.setLocalScale(dr.size, dr.size * 1.15, 1);
      dr.m.setParameter('uAlpha', clamp01(dr.life * 3));
    }
    for (const r of S.ripples) {
      if (!r.e.enabled) continue;
      r.age += dt;
      const k = r.age / r.life;
      if (k >= 1) { r.e.enabled = false; continue; }
      const rad = lerp(r.r0, r.r1, easeOut(k)) / 0.78;
      r.e.setLocalScale(rad, 1, rad);
      r.m.setParameter('uAlpha', r.s * Math.sin(Math.min(1, k * 6) * Math.PI / 2) * (1 - k));
      r.m.setParameter('uW', r.w);
    }
  },

  // Draw every material once (submerged, so invisible) so no shader compiles mid-hold.
  warmUp(ctx, { targets, wrists }, on) {
    balloons.warmUp(ctx, on);
    const warm = [...S.ripples.slice(0, 2), ...S.drops.slice(0, 2), ...wrists.map((w) => ({ e: w.entity, m: w.m }))];
    if (on) {
      for (const o of targets) { placeRoot(ctx, o, -o.view.sinkPx * o.px * 0.3); o.view.glass.setParameter('uProg', 0.5); }
      for (const w of warm) { w.e.enabled = true; w.e.setPosition(ctx.worldAt(800, 700, 5)); w.e.setRotation(ctx.cameraRotation); w.e.setLocalScale(0.1, 0.1, 0.1); w.m.setParameter('uAlpha', 0); }
    } else {
      for (const w of warm) { w.e.enabled = false; w.m.setParameter('uAlpha', 1); }
      for (const o of targets) o.view.glass.setParameter('uProg', 0);
    }
  },
};

export default newYears;
/** Probe hooks for tools: the balloons (positions, a pop without input) and the fireworks (launches, bursts). */
export const balloonsProbe = balloons.probe;
export const fireworksProbe = {
  get on() { return Boolean(S.fireworks); },
  get launchEnabled() { return Boolean(S.fireworks?.launchEnabled); },
  /** Bursts so far (loop and launch), the athlete's launches, bursts in the air now. */
  get spawned() { return S.fireworks?.spawned ?? 0; },
  get launched() { return S.fireworks?.launched ?? 0; },
  get live() { return S.fireworks?.live ?? 0; },
  cost: () => S.fireworks?.cost() ?? null,
};
