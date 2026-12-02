// frutiger-aqua: a calm, bright, shallow sea under a big cumulus sky, and nothing in it
// but clear glass. Implements the AeroBeat menu theme contract
// (@aerobeat/web-contracts/menu-theme-contracts). The shared menu runtime owns screens,
// targets, input rules and alignment; this module only draws and animates.
//
// Ported from aerobeat-web-assembly design/style-comps/helvetica-aqua (see DESIGN.md there).
// The one motion: what leaves sinks into the sea, what arrives bubbles up out of it.
//
// 360 degrees (contract v2): the athlete stands in the shallow sea facing north. The sky photo
// wraps the full circle once (one sun, behind-left), the sea runs to the horizon in every
// direction, and the near water is a real disc of geometry around the athlete.
import { C, FONT } from './palette.js';
import { VS, FS_BG, FS_GLASS, FS_REFL, FS_TEX, FS_RIPPLE, FS_DROP, FS_WRIST } from './shaders.js';
import { quadXZ, torusMesh, sphereMesh, makeNoiseTexture, waterDisc } from './geometry.js';
import * as surroundings from './surroundings.js';
import * as floor from './floor.js';
import { makeCanvas, infoCanvas, recCanvas, songCanvas, labelCanvas, domeLabelCanvas } from './art.js';

const asset = (path) => new URL('../' + path, import.meta.url).href;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIn = (x) => Math.pow(clamp01(x), 3);
const easeOutBack = (x) => { x = clamp01(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, k) => a + (b - a) * k;

// Layout (design px on the 1600x1000 frame). Every screen uses the same pieces:
// the ring (hero / centre object), recommendation spheres, four content bubbles, four domes.
const RING = { R: 250, tube: 34, water: 615, discD: 350, home: [470, 430], center: [800, 430] };
const REC = [928, 1194, 1460].map((cx) => ({ cx, cy: 380, R: 100, water: 620 }));
const SLOTS = [[290, 262], [290, 535], [1310, 262], [1310, 535]].map(([cx, cy]) => ({ cx, cy, R: 100, water: 660 }));
const DOME_L = { cx: 330, water: 930, R: 200 }, DOME_R = { cx: 1370, water: 930, R: 180 };
const DISC_D = 172;   // the white content disc inside every bubble (0.86 of a 200 px sphere)
const SKY_YAW = 0.0046;   // turns the panorama so the photo's sun sits at SUNDIR (behind-left, 46 deg up)
// Draw order (manual sort): near water < ripples < reflections < rec spheres < ring < domes < preview bubbles < drops < wrists
const ORDER = { water: 1, ripple: 10, refl: 15, rec: 30, ring: 40, dome: 50, bubble: 60, drop: 120, wrist: 200 };
// secondary targets by index: library, more, back
const SECONDARY = [{ spec: DOME_L, order: ORDER.dome }, { spec: DOME_R, order: ORDER.dome + 2 }, { spec: DOME_L, order: ORDER.dome }];

// Theme-wide state, created in load().
let fontsReady = null;
const S = { skyTex: null, skyLoTex: null, noiseTex: null, uTime: null, uYaw: null, ripples: [], drops: [], rippleNext: 0, dropNext: 0, SPHERE: null, SPHERE_REFL: null, RIPPLE_QUAD: null, tmp: null };

// `vs` and `attributes`: a different vertex shader and extra vertex streams (the batched glass shapes,
// src/surroundings.js); by default every theme mesh uses VS with position, normal and uv0.
function material(ctx, name, fs, { blend = true, depthTest = true, depthWrite = false, cull = ctx.pc.CULLFACE_NONE, params = {}, vs = VS, attributes = {} } = {}) {
  const { pc } = ctx;
  const m = new pc.ShaderMaterial({ uniqueName: 'ha-' + name, vertexGLSL: vs, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0, ...attributes } });
  if (blend) m.blendType = pc.BLEND_PREMULTIPLIED;
  m.depthTest = depthTest; m.depthWrite = depthWrite; m.cull = cull;
  m.setParameter('uWob', 0);
  m.setParameter('uAlpha', 1);
  m.setParameter('uSink', 1000);
  m.setParameter('uFloor', 0);
  if (S.skyTex) { m.setParameter('uSky', S.skyTex); m.setParameter('uSkyLo', S.skyLoTex); }
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}

// ---------------------------------------------------------------------------
// Effects: ripples on the water and glass droplets
// ---------------------------------------------------------------------------
// `y` is the water height: 0 for the sea, a target's own floor for its splashes (see menuPlace).
function ripple(x, z, r0, r1, life = 1.2, s = 1, w = 0.05, y = 0) {
  const r = S.ripples[S.rippleNext]; S.rippleNext = (S.rippleNext + 1) % S.ripples.length;
  Object.assign(r, { age: 0, life, r0, r1, s, x, z, w });
  r.e.enabled = true;
  r.e.setPosition(x, y + 0.004, z);
}
// `g` is gravity scaled with the target (menuPlace scale), so splashes look the same as at full size.
function drop(p, v, size, rippleOnLand = true, floor = 0, g = 7.84) {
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
// Target visuals: a glass ring (hero), glass spheres (recommendations, song items),
// glass domes (secondary actions and Play)
// ---------------------------------------------------------------------------
// `floor` is the target's own water height (ctx.menuPlace): its sink line, meniscus and reflection.
function glassMat(ctx, mode, base, px, floor, extra = {}) {
  if (extra.refl) return material(ctx, 'refl', FS_REFL, { params: { uProg: 0, uHover: 0, uMode: mode, uWob: px * 3.5, uFade: px * (extra.fade ?? 90), uFloor: floor } });
  return material(ctx, 'glass', FS_GLASS, {
    depthWrite: true, cull: ctx.pc.CULLFACE_BACK,
    params: { uTube: extra.tube ?? 1, uBand: 1, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: mode, uRefl: 0, uBase: base, uPx: px, uSink: extra.sink, uAlpha: 1, uFloor: floor },
  });
}
/** A camera-facing textured plate of w x h design px. */
function plate(ctx, name, w, h, px, order, parent, { depthWrite = false, sink = 1000, floor = 0 } = {}) {
  const e = ctx.entity(name, parent);
  const m = material(ctx, 'tex', FS_TEX, { depthWrite, params: { uTex: null, uSink: sink, uFloor: floor } });
  ctx.addRender(e, ctx.quad, m, order);
  e.setLocalScale(w * px, h * px, 1);
  return { e, m };
}
function view(o, kind, R, extra) {
  Object.assign(o.view, { kind, R, rippleT: 0, dripT: 0, phase: Math.random() * 6.28, wet: true, xr: null, k: 1, f: extra.floor }, extra);
}

// Screens vs VR. On a screen each target stands 1.5-2 m away at its menuPlace size, and its own
// water line (height `floor`) projects exactly onto the sea behind it. In VR that line would float
// above the real sea, so there the target is scaled about the design eye by k = 1 / scale: pushed
// back to where its water line meets the sea (y = 0) and enlarged by the same factor, so it keeps
// its angular size, its design pixels and its hit area. `v.k` (world size factor) and `v.f`
// (its water height) are what the rest of the theme uses for world-space effects.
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
// World position of a target's root: its menu position on screens, scaled about the design eye in VR.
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
  // the reflection is a low-segment copy (rippled water hides the facets): 1,344 triangles, not 7,168
  ctx.addRender(refl, torusMesh(ctx.mesh, (RING.R - RING.tube) * px, RING.tube * px, 48, 14), rm, ORDER.refl);
  // the content disc; it swaps content by sinking into the water inside the ring and bubbling up again
  const disc = plate(ctx, 'ring-disc', RING.discD, RING.discD, px, ORDER.ring, o.root, { depthWrite: true, sink: RING.R * 0.12 * px, floor });
  const top = RING.home[1] - RING.R, topAbove = RING.water - top;
  view(o, 'ring', RING.R, { ring, glass: gm, refl, reflMat: rm, disc, topAbove, sinkPx: topAbove + RING.R * 0.8, floor, scale,
    sinkW: RING.R * 0.8 * px, fade: 110, discSink: RING.R * 0.12 * px });
  // hit: the ring above the waterline only
  return { depth: d, position: RING.home, center: RING.center, hit: { width: RING.R * 2, height: topAbove, y: RING.home[1] - (top + RING.water) / 2 } };
}

function buildSphere(ctx, o, s, order) {
  const { depth: d, px, floor, scale } = ctx.menuPlace(s.cx, s.water);
  const ball = ctx.entity('ball', o.root);
  ball.setLocalScale(s.R * px, s.R * px, s.R * px);
  const sink = s.R * 0.9 * px;
  const gm = glassMat(ctx, 1, 0.07, px, floor, { sink });
  ctx.addRender(ball, S.SPHERE, gm, order + 1);
  const refl = ctx.entity(o.name + '-refl');
  const rm = glassMat(ctx, 1, 0.07, px, floor, { refl: true, fade: 70 });
  ctx.addRender(refl, S.SPHERE_REFL, rm, ORDER.refl);
  const disc = plate(ctx, o.name + '-disc', DISC_D, DISC_D, px, order, o.root, { depthWrite: true, sink, floor });
  disc.e.setLocalPosition(0, 0, 0.1 * s.R * px);
  const topAbove = s.water - (s.cy - s.R);
  view(o, 'sphere', s.R, { ball, glass: gm, refl, reflMat: rm, disc, ballScale: s.R * px, topAbove, sinkPx: topAbove + s.R * 1.0, floor, scale,
    sinkW: sink, fade: 70, discSink: sink });
  return { depth: d, position: [s.cx, s.cy], hit: { width: s.R * 2, height: s.R * 2 } };
}

function buildDome(ctx, o, spec, order) {
  const { depth: d, px, floor, scale } = ctx.menuPlace(spec.cx, spec.water);
  const ball = ctx.entity('dome', o.root);
  ball.setLocalScale(spec.R * px, spec.R * px, spec.R * px);
  const sink = spec.R * 0.6 * px;
  const gm = glassMat(ctx, 2, 0.20, px, floor, { sink });
  ctx.addRender(ball, S.SPHERE, gm, order + 1);
  const refl = ctx.entity(o.name + '-refl');
  const rm = glassMat(ctx, 2, 0.10, px, floor, { refl: true, fade: 60 });
  ctx.addRender(refl, S.SPHERE_REFL, rm, ORDER.refl);
  const lw = spec.R * 1.8, lh = spec.R * 0.9;
  const label = plate(ctx, o.name + '-label', lw, lh, px, order, o.root, { sink, floor });
  label.e.setLocalPosition(0, lh / 2 * px + 6 * px, 0.25 * spec.R * px);
  view(o, 'dome', spec.R, { ball, glass: gm, refl, reflMat: rm, disc: label, ballScale: spec.R * px, topAbove: spec.R, sinkPx: spec.R * 1.8, floor, scale,
    sinkW: sink, fade: 60, discSink: sink });
  // hit: the dome's visible cap
  return { depth: d, position: [spec.cx, spec.water], hit: { width: spec.R * 2, height: spec.R, y: spec.R / 2 } };
}

// The target mirrored in its own water line: on screens that line lines up exactly with the sea
// behind it, and in VR it is the sea itself (see applyMode), so the reflection reads as the sea's.
function placeReflection(ctx, o) {
  const v = o.view, p = o.root.getPosition(), k = v.k;
  v.refl.enabled = o.enabled;
  v.refl.setPosition(p.x, 2 * v.f - p.y, p.z);
  if (v.kind === 'ring') { v.refl.setRotation(v.ring.getRotation()); v.refl.setLocalScale(k, -k, k); }
  else { const s = v.ballScale * k; v.refl.setRotation(ctx.cameraRotation); v.refl.setLocalScale(s, -s, s); }
}

/** Per-frame: sink/rise, bob, hover lift and ripples, arming lift and drips, light band, reflections. */
function updateTarget(ctx, o, dt) {
  const v = o.view, s = o.show, time = ctx.time, { pc } = ctx;
  applyMode(ctx, o);
  const wpx = o.px * v.k;            // world size of a design pixel (larger in VR, see applyMode)
  const bob = v.kind === 'sphere' && !ctx.reduced ? Math.sin(time * 1.3 + v.phase) * 4 : 0;
  const dip = o.dipT >= 0 ? -Math.sin(clamp01(o.dipT / 0.7) * Math.PI) * 20 * Math.exp(-o.dipT * 1.5) : 0;
  const liftMax = v.kind === 'ring' ? 34 : v.kind === 'dome' ? 40 : 26;
  const off = (s - 1) * v.sinkPx + bob + o.hoverAmt * 12 + o.armSm * liftMax + dip;
  placeRoot(ctx, o, off * o.px);

  // crossing the waterline: a ripple, and a splash when bubbling up
  const wet = off < -v.topAbove;
  if (wet !== v.wet) {
    const p = o.root.getPosition();
    ripple(p.x, p.z, v.R * 0.3 * wpx, v.R * 1.9 * wpx, 1.2, 1, 0.05, v.f);
    if (!wet && time - ctx.readyAt > 0.1) splash(ctx, o, v.kind === 'ring' ? 26 : 10, v.kind === 'ring' ? 120 : 70);
  }
  v.wet = wet;

  // hover ripples on the water
  v.rippleT -= dt;
  if (((o.hover && o.live) || o.arm > 0) && v.rippleT <= 0) {
    const p = o.root.getPosition();
    if (v.kind === 'dome') ripple(p.x, p.z, v.R * 1.0 * wpx, v.R * 1.7 * wpx, 1.2, 1, 0.035, v.f);
    else if (v.kind === 'ring') ripple(p.x, p.z, v.R * 0.7 * wpx, v.R * 1.35 * wpx, 1.4, 1, 0.04, v.f);
    else ripple(p.x, p.z, v.R * 0.3 * wpx, v.R * 1.8 * wpx, 1.3, 0.9, 0.045, v.f);
    v.rippleT = o.arm > 0 ? 0.28 : 0.55;
  }
  // drips while lifting out of the water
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

  // glass: a band of sunlight travelling around the glass as progress, hover rim, flash
  v.glass.setParameter('uBand', o.band);
  for (const m of [v.glass, v.reflMat]) { m.setParameter('uProg', o.progress); m.setParameter('uHover', o.hoverAmt); }
  v.glass.setParameter('uHead', o.head);
  v.glass.setParameter('uFlash', o.flash);
  v.reflMat.setParameter('uAlpha', clamp01(s));
  placeReflection(ctx, o);

  // ring only: the content disc sinks into the water inside the ring and bubbles up with new content
  if (v.kind === 'ring') {
    const depth = RING.discD + 60;
    let discOff = 0;
    if (o.swap?.phase === 'out') discOff = -easeIn(o.swap.k) * depth;
    else if (o.swap?.phase === 'in') discOff = -(1 - easeOutBack(o.swap.k)) * depth;
    v.disc.e.setLocalPosition(0, discOff * o.px, 0);
  }
}
const setContent = (ctx, o, tex) => o.view.disc.m.setParameter('uTex', tex);
const visual = (build, splashN, splashH) => ({ build, update: updateTarget, setContent, select: (ctx, o) => splash(ctx, o, splashN, splashH) });

// ---------------------------------------------------------------------------
// The theme
// ---------------------------------------------------------------------------
/** @type {import('@aerobeat/web-contracts/menu-theme-contracts').MenuTheme} */
export const frutigerAqua = {
  schema: 'aerobeat/menu_theme',
  version: 2,
  id: 'frutiger-aqua',
  name: 'Frutiger Aqua',
  themeVersion: '0.1.0',
  palette: { zenith: C.zenith, cloud: C.cloud, lagoon: C.lagoon, shallow: C.shallow, ink: C.ink, accent: C.sun },
  typeface: 'Aqua Sans',
  view: { eyeHeight: 1.6, horizonY: 470, clearColor: '#8DBDE6', farClip: 600 },
  motion: {
    hide: { duration: 0.42, ease: easeIn },          // sink into the sea
    show: { duration: 0.62, ease: easeOutBack },     // bubble up with a slight overshoot
    showDelay: 0.5, hideStagger: 0.05, showStagger: 0.06,
    glide: { delay: 0.38, duration: 0.85 },
    swap: { out: 0.24, in: 0.40 },
  },

  async load(ctx) {
    const { pc, device } = ctx;
    // A theme can be loaded again into a new menu (runtime theme switching): start clean.
    S.skyTex = null; S.skyLoTex = null; S.rippleNext = 0; S.dropNext = 0;
    S.uTime = device.scope.resolve('uTime');
    S.uYaw = device.scope.resolve('uYaw');
    S.uYaw.setValue(SKY_YAW);
    S.tmp = new pc.Vec3();
    fontsReady ??= (async () => {   // once per page, however many menus load this theme
      for (const [file, weight] of [['aqua-sans-regular.otf', '400'], ['aqua-sans-bold.otf', '700']]) {
        const buf = await (await fetch(asset('fonts/' + file))).arrayBuffer();
        const f = new FontFace(FONT, buf, { weight });
        await f.load();
        document.fonts.add(f);
      }
    })().catch((e) => { fontsReady = null; throw e; });
    const [skyImg] = await Promise.all([ctx.loadImage(asset('assets/sky-kloofendal48-upper.jpg')), fontsReady]);
    S.skyTex = ctx.texture(skyImg, { repeat: true, mips: false });
    S.noiseTex = makeNoiseTexture(pc, device);
    S.skyLoTex = ctx.texture(makeCanvas(512, 128, (c2) => c2.drawImage(skyImg, 0, 0, 512, 128), 1), { repeat: true, mips: false });
    // Quest 2 budget (theme kit meter: whole scene <= 100k triangles): balls and domes 30x46 (2,760
    // triangles; under half a pixel off a true sphere at their size), their reflections 20x30 (1,200)
    S.SPHERE = sphereMesh(ctx.mesh, 30, 46);
    S.SPHERE_REFL = sphereMesh(ctx.mesh, 20, 30);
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

  // The place: sky photo and sea in every direction (a procedural sky shader on the runtime's sky
  // sphere) and a real near-water disc around the athlete. The water's motion (waves, caustics,
  // glints) runs on uTime, set in update().
  environment: {
    sky: { kind: 'shader', material: (ctx) => material(ctx, 'bg', FS_BG, { blend: false, depthTest: false, depthWrite: false, params: { uNoise: S.noiseTex } }) },
    build(ctx) {
      const e = ctx.entity('near-water');
      ctx.addRender(e, waterDisc(ctx.mesh), material(ctx, 'water', FS_BG, { blend: false, depthTest: false, depthWrite: false, params: { uNoise: S.noiseTex } }), ORDER.water);
      // the clear-glass platform under the athlete (src/floor.js)
      floor.build(ctx, { material });
      // Trapper Keeper glass shapes all round, and bubbles rising out of the sea that pop (src/surroundings.js)
      surroundings.build(ctx, { material, ripple });
    },
    update: (ctx, dt) => surroundings.update(ctx, dt),
  },

  art: {
    info: ({ art, title, lines, cue }) => infoCanvas(art, title, lines, cue),
    recommendation: ({ art, title }) => recCanvas(art, title),
    song: ({ art, title }) => songCanvas(art, title),
    label: ({ title, sub }) => labelCanvas(title, sub),
    // `more` sits on the small dome, which has no room for a sub-line.
    action: ({ id, title, sub, icon }) => domeLabelCanvas(id === 'library' || id === 'back' ? DOME_L.R : DOME_R.R, title, id === 'more' ? null : sub, icon),
  },

  targets: {
    hero: visual(buildRing, 30, 140),
    recommendation: visual((ctx, o) => buildSphere(ctx, o, REC[o.index], ORDER.rec + o.index * 2), 14, 90),
    songItem: visual((ctx, o) => buildSphere(ctx, o, SLOTS[o.index], ORDER.bubble + o.index * 2), 14, 90),
    secondary: visual((ctx, o) => buildDome(ctx, o, SECONDARY[o.index].spec, SECONDARY[o.index].order), 14, 90),
    primaryAction: visual((ctx, o) => buildDome(ctx, o, DOME_R, ORDER.dome + 2), 18, 110),
  },

  // The wrist marker is a round water droplet; its ink rim (radius 0.62 of the quad) is the hit disc.
  // Over the water it casts expanding ripple rings onto the surface beneath it.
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
    S.uTime.setValue(ctx.reduced ? 0 : ctx.time);   // reduced motion: the sea and sky stay still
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
    surroundings.warmUp(ctx, on);
    floor.warmUp(ctx, on);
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

export default frutigerAqua;
// Gameplay colours, the floor's numbers, verbs and assets are in the theme kit manifest, theme.json
// (aerobeat/theme_kit v1); the menu theme contract v2 object above has no gameplay key.
/** Probe hook for tools (bubble positions, and a pop without input): see src/surroundings.js. */
export const surroundingsProbe = surroundings.probe;
/** Probe hook for tools (the floor: its style and size; `rebuild(ctx, style)` swaps it for screenshots). */
export const floorProbe = { ...floor.probe, rebuild: (ctx, style) => { floor.destroy(); floor.build(ctx, { material }, style); } };
