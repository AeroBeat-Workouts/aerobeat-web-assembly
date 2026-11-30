// frutiger-aero: a bright eco-utopia seen from a sunny grassy shore, with a turquoise lagoon,
// white organic architecture and a cobalt sky. Implements the AeroBeat menu theme contract
// (@aerobeat/web-contracts/menu-theme-contracts). The shared menu runtime owns screens,
// targets, input rules and alignment; this module only draws and animates.
//
// Ported from aerobeat-web-assembly design/style-comps/frutiger-aero (see DESIGN.md there),
// with its current procedural art. The one motion: what leaves lifts off into the sky, what
// arrives drifts down and lands with a sparkle burst.
import { C, FONT } from './palette.js';
import { makeShaders } from './shaders.js';
import { quadXZ, sphereMesh, makeNoiseTexture } from './geometry.js';
import { makeCanvas, infoCanvas, recCanvas, songCanvas, labelCanvas, podLabelCanvas } from './art.js';
import {
  sceneCanvas, reseed, rnd, shoreY, PANO, PANO_SHORE, paintPano, MID, paintMid, paintTrain, deckRow, deckTh,
  CLIFF, paintCliff, paintCloud, paintBalloon, LEAVES_L, LEAVES_R, paintLeavesL, paintLeavesR, BLADES, paintBlades,
  plantsCanvas, glassGlowCanvas, atlasCanvas, placeOf, LEAVES_CARD_L, LEAVES_CARD_R, paintLeavesCard,
} from './scenery.js';
import { loadSplat, buildSplat, splatStatus } from './splat.js';
import { buildMonorail, meshMode } from './monorail.js';

const asset = (path) => new URL('../' + path, import.meta.url).href;
const DEG = Math.PI / 180;
const DW = 1600, DH = 1000, FOCAL = DH / 2 / Math.tan(20 * DEG);   // the contract's design frame (40 deg FOV)
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
const easeIn = (x) => Math.pow(clamp01(x), 2.4);
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeOutBack = (x) => { x = clamp01(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// Layout (design px on the 1600x1000 frame). Every screen uses the same pieces: the orb (hero /
// centre object), recommendation bubbles, four content bubbles, and four pods.
const ORB = { R: 245, ground: 645, discD: 336, discLift: 22, home: [430, 400], center: [800, 400] };
const REC = [[930, 330], [1195, 300], [1460, 330]].map(([cx, cy]) => ({ cx, cy, R: 100, ground: 600 }));
const SLOTS = [[290, 262], [290, 535], [1310, 262], [1310, 535]].map(([cx, cy]) => ({ cx, cy, R: 100, ground: 660 }));
const POD_L = { cx: 330, cy: 860, rx: 200, ry: 100, ground: 962 }, POD_R = { cx: 1370, cy: 868, rx: 180, ry: 92, ground: 962 };
const DISC_D = 172;   // the white content disc inside every bubble (0.86 of a 200 px bubble)
const SUN_S = [640, 46];
// Manual draw order, back to front.
const ORDER = { cloud: 2, balloon: 3, pano: 5, cliff: 6, fall: 7, mid: 8, train: 9, fish: 11, ripple: 12, refl: 13,
  shadow: 14, decor: 16, bgBubble: 18, rec: 30, orb: 40, pod: 50, bubble: 60, star: 110, leaves: 150, wrist: 200 };
// secondary targets by index: library, more, back
const SECONDARY = [{ spec: POD_L, order: ORDER.pod }, { spec: POD_R, order: ORDER.pod + 2 }, { spec: POD_L, order: ORDER.pod }];
const RIM = 0.62;     // the wrist drop's ink rim, in quad half-size units: the real hit disc

// Theme-wide state, created in load().
const S = { SH: null, noiseTex: null, cards: {}, splat: null, uTime: null, uCamPos: null, SPHERE: null, FLAT: null,
  RIGHT: null, UP: null, FWD: null, stars: [], starNext: 0, ripples: [], rippleNext: 0,
  decor: { clouds: [], balloons: [], fish: [], bgBubbles: [], train: null, monorail: null }, tmp: null, tmpV: null, tmpW: null };

let fontsReady = null;

/**
 * Which scenery cards to use (written by tools/make-cards.mjs).
 * Page query ?cards=... or <meta name="aerobeat-cards" content="...">:
 *   approved (default)  assets/cards/manifest.json, unless it is marked provisional
 *   provisional         assets/cards/ even when provisional (placeholder review)
 *   recommended         assets/cards-recommended/: a recommended set pending Derrick's approval
 *   off                 no cards: everything procedural
 */
function cardMode() {
  const q = globalThis.location ? new URLSearchParams(globalThis.location.search).get('cards') : null;
  return q ?? globalThis.document?.querySelector('meta[name="aerobeat-cards"]')?.content ?? 'approved';
}
/** Loads the cards for this page: { [item]: { img, width, height, anchor } }; {} when none apply. */
async function loadCards() {
  const mode = cardMode();
  if (mode === 'off') return {};
  const dir = mode === 'recommended' ? 'assets/cards-recommended/' : 'assets/cards/';
  const res = await fetch(asset(dir + 'manifest.json'));
  if (!res.ok) return {};
  const manifest = await res.json();
  if (manifest.provisional && mode !== 'provisional') return {};
  const out = {};
  await Promise.all(Object.entries(manifest.cards).map(async ([id, c]) => {
    const img = new Image();
    img.src = asset(dir + c.file);
    await img.decode();
    out[id] = { img, width: c.width, height: c.height, anchor: c.anchor, variant: c.variant };
  }));
  return out;
}

function material(ctx, name, fs, { blend = true, depthTest = true, depthWrite = false, cull = ctx.pc.CULLFACE_NONE, params = {} } = {}) {
  const { pc } = ctx;
  const m = new pc.ShaderMaterial({ uniqueName: 'fa-' + name, vertexGLSL: S.SH.VS, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  if (blend) m.blendType = pc.BLEND_PREMULTIPLIED;
  m.depthTest = depthTest; m.depthWrite = depthWrite; m.cull = cull;
  m.setParameter('uWob', 0);
  m.setParameter('uAlpha', 1);
  m.setParameter('uNoise', S.noiseTex);
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}
/** Texture with the comp's trilinear filtering (scenery and terrarium plants). */
function texFrom(ctx, source) {
  const { pc } = ctx;
  const t = new pc.Texture(ctx.device, {
    format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
    minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR, magFilter: pc.FILTER_LINEAR,
    addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE,
  });
  t.setSource(source);
  return t;
}
/** A camera-facing textured plate of w x h design px at camera depth d. */
function plate(ctx, name, canvasEl, w, h, d, order, parent, fs = S.SH.FS_TEX, key = 'tex', params = {}) {
  const e = ctx.entity(name, parent);
  const m = material(ctx, key, fs, { params: { uTex: canvasEl ? texFrom(ctx, canvasEl) : null, ...params } });
  ctx.addRender(e, ctx.quad, m, order);
  const px = ctx.pxAt(d);
  e.setLocalScale(w * px, h * px, 1);
  return { e, m };
}
/** A camera-facing plate for a card: its anchor at design (x, base), h design px tall, at camera depth d. */
function cardPlate(ctx, name, card, x, base, h, d, order, fs = S.SH.FS_TEX, key = 'tex', params = {}) {
  const w = h * card.width / card.height;
  const p = plate(ctx, name, card.img, w, h, d, order, undefined, fs, key, params);
  p.e.setPosition(ctx.worldAt(x + (0.5 - card.anchor[0]) * w, base + (0.5 - card.anchor[1]) * h, d));
  p.e.setRotation(ctx.cameraRotation);
  return { ...p, w };
}
/** A scenery plate covering design rect [x0, y0, x1, y1] at camera depth d. */
function scenePlate(ctx, name, rect, canvasEl, d, order, fs, key, params) {
  const [x0, y0, x1, y1] = rect;
  const p = plate(ctx, name, canvasEl, x1 - x0, y1 - y0, d, order, undefined, fs, key, params);
  p.e.setPosition(ctx.worldAt((x0 + x1) / 2, (y0 + y1) / 2, d));
  p.e.setRotation(ctx.cameraRotation);
  return p;
}

// ---------------------------------------------------------------------------
// Effects: sparkles and ripples
// ---------------------------------------------------------------------------
function star(p, v, size, life = 0.9, warm = 0) {
  const s = S.stars[S.starNext]; S.starNext = (S.starNext + 1) % S.stars.length;
  s.p.copy(p); s.v.copy(v); s.size = size; s.life = life; s.max = life;
  s.m.setParameter('uWarm', warm);
  s.e.enabled = true;
}
/** World point on a target's silhouette at angle a (0 = right, counter-clockwise), pulled toward the camera. */
function rimPoint(ctx, o, a, k = 1) {
  const v = o.view, p = o.root.getPosition(), sc = v.vis.getLocalScale().x;
  const out = new ctx.pc.Vec3().copy(p);
  out.add(S.tmpV.copy(S.RIGHT).mulScalar(Math.cos(a) * v.rx * o.px * sc * k));
  out.add(S.tmpV.copy(S.UP).mulScalar(Math.sin(a) * v.ry * o.px * sc * k));
  out.add(S.tmpV.copy(S.FWD).mulScalar(-v.R * o.px));
  return out;
}
/** A burst of sparkles around a target's silhouette. */
function burst(ctx, o, n, warm = 0) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const p = rimPoint(ctx, o, a, 0.95 + Math.random() * 0.15);
    const sp = o.px * (60 + Math.random() * 120);
    const v = new ctx.pc.Vec3().copy(S.RIGHT).mulScalar(Math.cos(a) * sp).add(S.tmpW.copy(S.UP).mulScalar(Math.sin(a) * sp + o.px * 40));
    star(p, v, o.px * (22 + Math.random() * 30), 0.6 + Math.random() * 0.5, warm);
  }
}
function ripple(x, z, r0, r1, life = 1.2, s = 1, w = 0.05) {
  const r = S.ripples[S.rippleNext]; S.rippleNext = (S.rippleNext + 1) % S.ripples.length;
  Object.assign(r, { age: 0, life, r0, r1, s, w });
  r.e.enabled = true;
  r.e.setPosition(x, 0.004, z);
}

// ---------------------------------------------------------------------------
// Target visuals: the terrarium orb (hero), iridescent soap bubbles (recommendations and
// song items), glass pods on the meadow (secondary) and the cobalt gel pod (Play)
// ---------------------------------------------------------------------------
function glassMat(ctx, look, base) {
  return material(ctx, 'glass', S.SH.FS_GLASS, {
    depthWrite: true, cull: ctx.pc.CULLFACE_BACK,
    params: { uBand: 1, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uLook: look, uBase: base, uAlpha: 1 },
  });
}
function reflMat(ctx, look, px, fade) {
  return material(ctx, 'refl', S.SH.FS_REFL, { params: { uProg: 0, uHover: 0, uLook: look, uWob: px * 3.0, uFade: px * fade } });
}
function shadowFor(ctx, name, rx, rz) {
  const e = ctx.entity(name + '-shadow');
  const m = material(ctx, 'shadow', S.SH.FS_SHADOW, {});
  ctx.addRender(e, S.FLAT, m, ORDER.shadow);
  return { e, m, rx, rz };
}
function view(o, kind, extra) {
  Object.assign(o.view, { kind, starT: 0, phase: Math.random() * 6.28, low: true, discAlpha: 1 }, extra);
}

function buildOrb(ctx, o) {
  const d = ctx.groundDepth(ORB.home[0], ORB.ground), px = ctx.pxAt(d);
  const vis = ctx.entity('vis', o.root);
  const plants = plate(ctx, 'orb-plants', plantsCanvas(ORB.R * 2, S.cards[12]), ORB.R * 2, ORB.R * 2, d, ORDER.orb, vis);
  plants.e.setLocalPosition(0, 0, -0.25 * ORB.R * px);
  const disc = plate(ctx, 'orb-disc', null, ORB.discD, ORB.discD, d, ORDER.orb + 1, vis);
  disc.e.setLocalPosition(0, ORB.discLift * px, 0.05 * ORB.R * px);
  const ball = ctx.entity('ball', vis);
  ball.setLocalScale(ORB.R * px, ORB.R * px, ORB.R * px);
  const gm = glassMat(ctx, 0, 0.06);
  ctx.addRender(ball, S.SPHERE, gm, ORDER.orb + 2);
  const refl = ctx.entity('orb-refl');
  const rm = reflMat(ctx, 0, px, 120);
  ctx.addRender(refl, S.SPHERE, rm, ORDER.refl);
  // the live splat interior: stands between the interior plate and the content disc; once it has
  // loaded, the plate keeps only the soft glow on the inside of the glass
  const splat = buildSplat(ctx, S.splat, vis, ORB.R * px, ORDER.orb + 0.5, () => {
    plants.m.setParameter('uTex', texFrom(ctx, glassGlowCanvas(ORB.R * 2)));
  });
  view(o, 'orb', { vis, glass: gm, refl, reflMat: rm, disc, plants, splat, R: ORB.R, rx: ORB.R, ry: ORB.R,
    sx: ORB.R * px, sy: ORB.R * px, liftPx: 260, groundPx: ORB.ground - ORB.home[1],
    shadow: shadowFor(ctx, 'orb', ORB.R * px * 0.80, ORB.R * px * 0.55) });
  // hit: the orb's sphere bounds (plants, halo, shadow and reflection are not part of it)
  return { depth: d, position: ORB.home, center: ORB.center, hit: { width: ORB.R * 2, height: ORB.R * 2 } };
}

function buildBubble(ctx, o, s, order) {
  const d = ctx.groundDepth(s.cx, s.ground), px = ctx.pxAt(d);
  const vis = ctx.entity('vis', o.root);
  const disc = plate(ctx, o.name + '-disc', null, DISC_D, DISC_D, d, order, vis);
  disc.e.setLocalPosition(0, 0, 0.1 * s.R * px);
  const ball = ctx.entity('ball', vis);
  ball.setLocalScale(s.R * px, s.R * px, s.R * px);
  const gm = glassMat(ctx, 1, 0.03);
  ctx.addRender(ball, S.SPHERE, gm, order + 1);
  const refl = ctx.entity(o.name + '-refl');
  const rm = reflMat(ctx, 1, px, 80);
  ctx.addRender(refl, S.SPHERE, rm, ORDER.refl);
  view(o, 'bubble', { vis, glass: gm, refl, reflMat: rm, disc, R: s.R, rx: s.R, ry: s.R, sx: s.R * px, sy: s.R * px, liftPx: 210 });
  return { depth: d, position: [s.cx, s.cy], hit: { width: s.R * 2, height: s.R * 2 } };
}

function buildPod(ctx, o, spec, order, gel = false) {
  const d = ctx.groundDepth(spec.cx, spec.ground), px = ctx.pxAt(d);
  const vis = ctx.entity('vis', o.root);
  const label = plate(ctx, o.name + '-label', null, spec.rx * 2, spec.ry * 2, d, gel ? order + 1 : order, vis);
  label.e.setLocalPosition(0, 0, (gel ? 1.02 : 0.2) * spec.ry * px);
  const ball = ctx.entity('pod', vis);
  ball.setLocalScale(spec.rx * px, spec.ry * px, spec.ry * px);
  const gm = glassMat(ctx, gel ? 2 : 0, 0.16);
  ctx.addRender(ball, S.SPHERE, gm, gel ? order : order + 1);
  view(o, 'pod', { vis, glass: gm, disc: label, R: spec.ry, rx: spec.rx, ry: spec.ry, sx: spec.rx * px, sy: spec.ry * px,
    liftPx: 150, groundPx: spec.ground - spec.cy, shadow: shadowFor(ctx, o.name, spec.rx * px * 1.0, spec.ry * px * 0.6) });
  return { depth: d, position: [spec.cx, spec.cy], hit: { width: spec.rx * 2, height: spec.ry * 2 } };
}

/** Per-frame: lift-off / landing, bob, hover and arming lift, sparkles, light band, reflection, shadow. */
function updateTarget(ctx, o, dt) {
  const v = o.view, s = o.show, time = ctx.time, { pc } = ctx;
  if (v.refl) v.refl.enabled = o.enabled;
  if (v.shadow) v.shadow.e.enabled = o.enabled;
  let bob = 0;
  if (!ctx.reduced) {
    if (v.kind === 'bubble') bob = Math.sin(time * 1.2 + v.phase) * 5;
    else if (v.kind === 'orb' && o.at === 'center') bob = Math.sin(time * 0.9 + v.phase) * 3;
  }
  const dip = o.dipT >= 0 ? -Math.sin(clamp01(o.dipT / 0.6) * Math.PI) * 16 * Math.exp(-o.dipT * 1.5) : 0;
  const liftMax = v.kind === 'orb' ? 30 : v.kind === 'pod' ? 26 : 22;
  // lift-off: up and away (show -> 0); landing overshoots below rest (show > 1) and settles
  const off = (1 - s) * v.liftPx + bob + o.hoverAmt * 10 + o.armSm * liftMax + dip;
  o.root.setPosition(o.base.x, o.base.y + off * o.px, o.base.z);
  const k = lerp(0.84, 1, clamp01(s));
  v.vis.setLocalScale(k, k, k);
  const alpha = clamp01(s / 0.7);

  // land: a burst of sparkles when it settles
  if (s < 0.4) v.low = true;
  if (v.low && s > 0.97 && o.visible) { v.low = false; if (time - ctx.readyAt > 0.2) burst(ctx, o, v.kind === 'orb' ? 22 : 12); }

  // hover and arming: sparkles lift off the rim
  v.starT -= dt;
  if (((o.hover && o.live) || o.arm > 0 || o.beat) && v.starT <= 0) {
    const a = Math.random() * Math.PI * 2;
    star(rimPoint(ctx, o, a, 1.0), new pc.Vec3().copy(S.UP).mulScalar(o.px * (50 + Math.random() * 50)), o.px * (18 + Math.random() * 22), 0.8, o.arm > 0 ? 1 : 0);
    v.starT = o.arm > 0 || o.beat ? 0.06 : 0.22;
  }

  // glass: a band of sunlight travelling around the silhouette as progress, hover rim, flash
  v.glass.setParameter('uBand', o.band);
  v.glass.setParameter('uProg', o.progress); v.glass.setParameter('uHover', o.hoverAmt);
  v.glass.setParameter('uHead', o.head);
  v.glass.setParameter('uFlash', o.flash);
  v.glass.setParameter('uAlpha', alpha);
  if (v.plants) v.plants.m.setParameter('uAlpha', alpha);
  if (v.splat) v.splat.update(alpha, dt, ctx.reduced);
  if (v.refl) {
    v.reflMat.setParameter('uProg', o.progress); v.reflMat.setParameter('uHover', o.hoverAmt);
    v.reflMat.setParameter('uAlpha', alpha);
    const p = o.root.getPosition();
    v.refl.setPosition(p.x, -p.y, p.z);
    v.refl.setRotation(ctx.cameraRotation);
    v.refl.setLocalScale(v.sx * k, -v.sy * k, v.sy * k);
  }
  if (v.shadow) {
    // contact shadow at the target's resting foot (the point on the ground under its silhouette)
    const foot = S.tmp.copy(o.base).sub(S.tmpW.copy(S.UP).mulScalar(v.groundPx * o.px));
    const lift = Math.max(0, o.root.getPosition().y - o.base.y) / o.px;
    v.shadow.e.setPosition(foot.x, 0.006, foot.z);
    const sk = 1 + lift / 600;
    v.shadow.e.setLocalScale(v.shadow.rx * sk * k, 1, v.shadow.rz * sk * k);
    v.shadow.m.setParameter('uAlpha', alpha * clamp01(1 - lift / 220));
  }

  // orb only: the disc lifts up inside the glass and fades; the new content drifts down into place
  if (v.kind === 'orb') {
    let discOff = 0; v.discAlpha = 1;
    if (o.swap?.phase === 'out') { discOff = easeIn(o.swap.k) * 70; v.discAlpha = 1 - o.swap.k; }
    else if (o.swap?.phase === 'in') { discOff = (1 - easeOutBack(o.swap.k)) * 70; v.discAlpha = clamp01(o.swap.k * 2.5); }
    v.disc.e.setLocalPosition(0, (ORB.discLift + discOff) * o.px, 0.05 * ORB.R * o.px);
  }
  v.disc.m.setParameter('uAlpha', alpha * v.discAlpha);
}
const setContent = (ctx, o, tex) => o.view.disc.m.setParameter('uTex', tex);
const visual = (build, n) => ({ build, update: updateTarget, setContent, select: (ctx, o) => burst(ctx, o, n, 1) });

// ---------------------------------------------------------------------------
// Scenery (built once by backdrop) and its ambient life
// ---------------------------------------------------------------------------
function buildScenery(ctx) {
  const SH = S.SH, d = S.decor, cards = S.cards;
  const dPano = ctx.groundDepth(800, PANO_SHORE);
  scenePlate(ctx, 'pano', PANO, sceneCanvas(PANO, (c) => paintPano(c, cards)), dPano, ORDER.pano, SH.FS_PANO, 'pano',
    { uShoreV: (PANO_SHORE - PANO[1]) / (PANO[3] - PANO[1]), uRefLen: 0.22 });
  for (const [x, y, w, h, seed, depth] of [[1130, 112, 560, 150, 4, 300], [470, 52, 300, 90, 8, 320], [1530, 168, 240, 80, 12, 310], [250, 440, 420, 90, 15, 220]]) {
    const p = plate(ctx, 'cloud', paintCloud(w, h, seed), w, h, depth, ORDER.cloud);
    p.e.setRotation(ctx.cameraRotation);
    d.clouds.push({ e: p.e, x0: x, y, d: depth, ph: seed });
  }
  for (const [x, y, s, depth, ph] of [[1268, 70, 1, 120, 0], [772, 214, 0.5, 160, 2]]) {
    const bh = cards[9] && placeOf(9, cards[9]).h * s;
    const p = cards[9]
      ? plate(ctx, 'balloon', cards[9].img, bh * cards[9].width / cards[9].height, bh, depth, ORDER.balloon)
      : plate(ctx, 'balloon', paintBalloon(), 54 * s, 76 * s, depth, ORDER.balloon);
    p.e.setRotation(ctx.cameraRotation);
    d.balloons.push({ e: p.e, x, y, d: depth, ph });
  }
  const dCliff = ctx.groundDepth(120, 600);
  // The waterfall: an animated water strip over the cliff's falls and a mist billow at its foot.
  // On the cliff card it lies over the painted falls, a little translucent so the painting shows.
  const fall = (rect, topW, body) => {
    scenePlate(ctx, 'fall', rect, null, dCliff * 0.99, ORDER.fall, SH.FS_FALL, 'fall', { uTop: topW, uBody: body });
    const [x0, , x1, y1] = rect, mw = (x1 - x0) * 3.2 + 40;
    scenePlate(ctx, 'mist', [(x0 + x1 - mw) / 2, y1 - mw * 0.55, (x0 + x1 + mw) / 2, y1 + mw * 0.2], null, dCliff * 0.985, ORDER.fall + 0.5, SH.FS_MIST, 'mist');
  };
  if (cards[7]) {
    const P = placeOf(7, cards[7]), F = P.fall, w = P.h * cards[7].width / cards[7].height;
    const left = P.x - cards[7].anchor[0] * w, top = P.base - cards[7].anchor[1] * P.h;
    cardPlate(ctx, 'cliff', cards[7], P.x, P.base, P.h, dCliff, ORDER.cliff);
    const cx = left + F.u * w, hw = F.w * w / 2;
    fall([cx - hw, top + F.top * P.h, cx + hw, top + F.foot * P.h], F.topW, 0.8);
  } else {
    scenePlate(ctx, 'cliff', CLIFF, sceneCanvas(CLIFF, paintCliff), dCliff, ORDER.cliff);
    fall([100, 334, 152, 600], 0.8, 1);
  }
  const dMid = ctx.groundDepth(1100, 600);
  if (meshMode() !== 'off') {     // the low-poly mesh monorail (src/monorail.js); ?mesh=off keeps the card or painting
    d.monorail = buildMonorail(ctx, {
      FS: SH.FS_SOLID, order: { refl: ORDER.mid - 1, deck: ORDER.mid, train: ORDER.train },
      mat: (key, fs, params, opts) => material(ctx, key, fs, { ...opts, params }),
    });
  } else if (cards[6]) {         // bridge and train in one card, with a faint reflection in the lagoon
    const P = placeOf(6, cards[6]);
    cardPlate(ctx, 'monorail', cards[6], P.x, P.base, P.h, dMid, ORDER.mid, SH.FS_TEXSHORE, 'texshore');
    const r = cardPlate(ctx, 'monorail-refl', cards[6], P.x, P.base, P.h, dMid, ORDER.mid - 1, SH.FS_TEXSHORE, 'texshore', { uAlpha: 0.26 });
    r.e.setPosition(ctx.worldAt(P.x + (0.5 - cards[6].anchor[0]) * r.w, P.base + (cards[6].anchor[1] - 0.5) * P.h, dMid));
    const sc = r.e.getLocalScale();
    r.e.setLocalScale(sc.x, -sc.y, 1);
  } else {
    scenePlate(ctx, 'monorail', MID, sceneCanvas(MID, paintMid), dMid, ORDER.mid, SH.FS_TEXSHORE, 'texshore');
    const train = plate(ctx, 'train', makeCanvas(120, 22, paintTrain, 2), 120, 22, dMid * 0.995, ORDER.train);
    train.e.setRotation(ctx.cameraRotation);
    d.train = { e: train.e, m: train.m, d: dMid * 0.995, px: ctx.pxAt(dMid * 0.995) };
  }
  const dNear = 1.2;
  if (cards[10]) {
    scenePlate(ctx, 'leaves-l', LEAVES_CARD_L, sceneCanvas(LEAVES_CARD_L, (c) => { c.filter = 'blur(1px)'; paintLeavesCard(c, cards[10], false); }, 1.5), dNear, ORDER.leaves);
    scenePlate(ctx, 'leaves-r', LEAVES_CARD_R, sceneCanvas(LEAVES_CARD_R, (c) => { c.filter = 'blur(1px)'; paintLeavesCard(c, cards[10], true); }, 1.5), dNear, ORDER.leaves + 1);
  } else {
    scenePlate(ctx, 'leaves-l', LEAVES_L, sceneCanvas(LEAVES_L, paintLeavesL, 1.5), dNear, ORDER.leaves);
    scenePlate(ctx, 'leaves-r', LEAVES_R, sceneCanvas(LEAVES_R, paintLeavesR, 1.5), dNear, ORDER.leaves + 1);
  }
  scenePlate(ctx, 'blades', BLADES, sceneCanvas(BLADES, paintBlades, 1), dNear, ORDER.leaves + 2);
  for (const [sx, sy, r, w, a] of [[930, 770, 1.0, 0.35, 0], [1060, 800, 0.8, -0.28, 2], [1120, 720, 1.3, 0.22, 4], [980, 700, 1.6, -0.18, 1], [860, 760, 0.7, 0.4, 3]]) {
    const p = ctx.worldAt(sx, sy, ctx.groundDepth(sx, sy));
    const e = ctx.entity('fish');
    const m = cards[18]
      ? material(ctx, 'fishtex', SH.FS_FISHTEX, { params: { uWig: 0, uTex: texFrom(ctx, cards[18].img) } })
      : material(ctx, 'fish', SH.FS_FISH, { params: { uWig: 0 } });
    ctx.addRender(e, S.FLAT, m, ORDER.fish);
    const fl = cards[18] ? placeOf(18, cards[18]).len : 0.2;
    e.setLocalScale(fl, 1, cards[18] ? fl * cards[18].height / cards[18].width : 0.2);
    d.fish.push({ e, m, cx: p.x, cz: p.z, r, w, a });
  }
  for (const [x0, y0, size, depth, period, ph] of [[760, 640, 34, 30, 16, 0], [1560, 560, 26, 40, 19, 1], [640, 520, 18, 60, 22, 2], [1100, 640, 22, 34, 14, 3], [120, 700, 30, 14, 18, 4], [1590, 760, 20, 12, 21, 5]]) {
    const e = ctx.entity('bg-bubble');
    const m = material(ctx, 'decob', SH.FS_DECOB, { params: { uSeed: ph * 0.37 } });
    ctx.addRender(e, ctx.quad, m, ORDER.bgBubble);
    e.setRotation(ctx.cameraRotation);
    const px = ctx.pxAt(depth);
    e.setLocalScale(size * px, size * px, 1);
    d.bgBubbles.push({ e, m, x0, y0, d: depth, period, ph, t: ph * period / 6, rise: 520 });
  }
  // daisies, buttercups and tufts: one merged billboard mesh on the meadow, kept clear of the targets
  const keep = [[185, 155, 675, 645], [130, 760, 530, 960], [1190, 776, 1550, 960]];
  const inKeep = (x, y, m) => keep.some(([a, b, c, dd]) => x > a - m && x < c + m && y > b - m && y < dd + m);
  const P = [], N = [], U = [], I = [];
  const add = (sx, sy, cell, wM, hM) => {
    const base = ctx.worldAt(sx, sy, ctx.groundDepth(sx, sy));
    const i0 = P.length / 3, u0 = cell / 4, u1 = (cell + 1) / 4;
    for (const [cx, cy, u, vv] of [[-0.5, 0, u0, 1], [0.5, 0, u1, 1], [0.5, 1, u1, 0], [-0.5, 1, u0, 0]]) {
      const q = base.clone().add(S.tmpV.copy(S.RIGHT).mulScalar(cx * wM)).add(S.tmpW.copy(S.UP).mulScalar(cy * hM));
      P.push(q.x, q.y, q.z); N.push(0, 0, 1); U.push(u, 1 - vv);
    }
    I.push(i0, i0 + 1, i0 + 2, i0 + 0, i0 + 2, i0 + 3);
  };
  reseed(77);
  const items = [];
  for (let n = 0; n < 2400 && items.length < 150; n++) {
    const sx = -40 + rnd() * 1680, sy = 560 + Math.pow(rnd(), 0.8) * 450;
    if (sy < shoreY(sx) + 12 || sy > 1000 || inKeep(sx, sy, 16)) continue;
    const r = rnd();
    items.push([sx, sy, r < 0.62 ? 0 : r < 0.80 ? 1 : 3]);
  }
  items.sort((a, b) => a[1] - b[1]);             // far to near
  for (const [sx, sy, cell] of items) {
    const s = cell === 3 ? 0.30 : 0.13 + rnd() * 0.05;
    add(sx, sy, cell, s, s * (cell === 3 ? 0.9 : 1.15));
  }
  const de = ctx.entity('meadow-decor');
  ctx.addRender(de, ctx.mesh(P, N, U, I), material(ctx, 'tex', SH.FS_TEX, { params: { uTex: texFrom(ctx, atlasCanvas(cards[11])) } }), ORDER.decor);
}

/** Ambient life: drifting clouds and balloons, the monorail train, fish, rising soap bubbles. */
function updateDecor(ctx, dt) {
  const amb = ctx.reduced ? 0 : 1, time = ctx.time, d = S.decor;
  for (const c of d.clouds) c.e.setPosition(ctx.worldAt(c.x0 + Math.sin(time * 0.02 + c.ph) * 40 * amb, c.y, c.d));
  for (const b of d.balloons) b.e.setPosition(ctx.worldAt(b.x + Math.sin(time * 0.05 + b.ph) * 30 * amb, b.y + Math.sin(time * 0.31 + b.ph) * 6 * amb, b.d));
  if (d.monorail) d.monorail(time, amb);
  const tr = d.train;
  if (tr) {
    const u = ((time * amb + 6) % 30) / 30;
    const x = 540 + u * 1180, th = deckTh(Math.max(x, 600));
    const h = 22 * th / 13, w = 120 * th / 13;
    tr.e.setPosition(ctx.worldAt(x, deckRow(Math.max(x, 600)) - h * 0.42, tr.d));
    tr.e.setLocalScale(w * tr.px, h * tr.px, 1);
    tr.m.setParameter('uAlpha', clamp01((x - 600) / 40) * clamp01((1680 - x) / 40));
  }
  for (const f of d.fish) {
    f.a += dt * f.w * amb;
    const x = f.cx + Math.cos(f.a) * f.r, z = f.cz + Math.sin(f.a) * f.r * 0.7;
    f.e.setPosition(x, -0.03, z);
    const hx = -Math.sin(f.a) * f.w, hz = Math.cos(f.a) * f.r * 0.7 * f.w / f.r;
    f.e.setEulerAngles(0, Math.atan2(-hz, hx) / DEG, 0);
    f.m.setParameter('uWig', time * 7 + f.a * 3);
  }
  for (const b of d.bgBubbles) {
    b.t += dt * amb;
    const k = (b.t % b.period) / b.period;
    b.e.setPosition(ctx.worldAt(b.x0 + Math.sin(b.t * 0.7 + b.ph) * 18, b.y0 - k * b.rise, b.d));
    b.m.setParameter('uAlpha', Math.sin(k * Math.PI) * 0.9);
  }
}

// ---------------------------------------------------------------------------
// The theme
// ---------------------------------------------------------------------------
/** @type {import('@aerobeat/web-contracts/menu-theme-contracts').MenuTheme} */
export const frutigerAero = {
  schema: 'aerobeat/menu_theme',
  version: 2,
  id: 'frutiger-aero',
  name: 'Frutiger aero',
  themeVersion: '0.1.0',
  palette: { cobalt: C.cobalt, lagoon: C.lagoon, meadow: C.meadow, cloud: C.cloud, ink: C.ink, accent: C.sun },
  typeface: 'Selawik',
  // The comp labels its horizon row 520, but its pitch formula has the opposite sign to the
  // contract's, so the camera it actually renders puts the horizon at row 480.
  view: { eyeHeight: 1.6, horizonY: 480, clearColor: '#4F9BF0', farClip: 800 },
  motion: {
    hide: { duration: 0.5, ease: easeIn },           // lift off into the sky
    show: { duration: 0.7, ease: easeOutBack },      // drift down and land with a slight overshoot
    showDelay: 0.55, hideStagger: 0.05, showStagger: 0.07,
    glide: { delay: 0.38, duration: 0.9 },
    swap: { out: 0.22, in: 0.40 },
  },

  async load(ctx) {
    const { pc, device } = ctx;
    // A theme can be loaded again into a new menu (runtime theme switching): start clean.
    S.decor = { clouds: [], balloons: [], fish: [], bgBubbles: [], train: null, monorail: null };
    S.starNext = 0; S.rippleNext = 0;
    S.cards = await loadCards();
    S.splat = loadSplat(ctx);       // not awaited: the painted interior shows until it arrives
    const rot = ctx.cameraRotation;
    S.FWD = rot.transformVector(new pc.Vec3(0, 0, -1), new pc.Vec3());
    S.RIGHT = rot.transformVector(new pc.Vec3(1, 0, 0), new pc.Vec3());
    S.UP = rot.transformVector(new pc.Vec3(0, 1, 0), new pc.Vec3());
    S.SH = makeShaders({ SUNDIR: ctx.rayAt(SUN_S[0], SUN_S[1]).normalize(), FWD: S.FWD, RIGHT: S.RIGHT, UP: S.UP, FOCAL, SUN_S });
    S.uTime = device.scope.resolve('uTime');
    S.uCamPos = device.scope.resolve('uCamPos');
    S.tmp = new pc.Vec3(); S.tmpV = new pc.Vec3(); S.tmpW = new pc.Vec3();
    S.noiseTex = makeNoiseTexture(pc, device);
    S.SPHERE = sphereMesh(ctx.mesh);
    S.FLAT = quadXZ(ctx.mesh, 1);
    S.stars = Array.from({ length: 90 }, () => {
      const e = ctx.entity('star');
      const m = material(ctx, 'star', S.SH.FS_STAR, { depthTest: false, params: { uWarm: 0 } });
      ctx.addRender(e, ctx.quad, m, ORDER.star);
      e.enabled = false;
      return { e, m, life: 0, max: 1, p: new pc.Vec3(), v: new pc.Vec3(), size: 0.1 };
    });
    S.ripples = Array.from({ length: 24 }, () => {
      const e = ctx.entity('ripple');
      const m = material(ctx, 'ripple', S.SH.FS_RIPPLE, { params: { uW: 0.05 } });
      ctx.addRender(e, S.FLAT, m, ORDER.ripple);
      e.enabled = false;
      return { e, m, age: 1, life: 1, r0: 0, r1: 0, s: 1, w: 0.05 };
    });
    fontsReady ??= (async () => {   // once per page, however many menus load this theme
      for (const [file, weight] of [['selawk.woff2', '400'], ['selawksb.woff2', '600'], ['selawkb.woff2', '700']]) {
        const buf = await (await fetch(asset('fonts/' + file))).arrayBuffer();
        const f = new FontFace(FONT, buf, { weight });
        await f.load();
        document.fonts.add(f);
      }
    })().catch((e) => { fontsReady = null; throw e; });
    await fontsReady;
  },

  // Contract v2 compatibility shim (plan slice 6.3 replaces it with a real 360-degree place):
  // the comp's flat scene is kept. Its sky/lagoon/meadow shader, which used to fill a quad pinned
  // to the camera, now fills the runtime's sky sphere; it is computed from the design camera, so it
  // looks as before in front, and behind the athlete it shows a mirrored copy of the front scene.
  // The scenery plates are built as near geometry; past 16:10 their edges can show at the sides.
  environment: {
    sky: { kind: 'shader', material: (ctx) => material(ctx, 'bg', S.SH.FS_BG, { blend: false, depthTest: false, depthWrite: false }) },
    build: (ctx) => buildScenery(ctx),
  },

  art: {
    info: ({ art, title, lines, cue }) => infoCanvas(art, title, lines, cue),
    recommendation: ({ art, title }) => recCanvas(art, title),
    song: ({ art, title }) => songCanvas(art, title),
    label: ({ title, sub }) => labelCanvas(title, sub),
    action: ({ id, title, sub, icon }) => {
      const pod = id === 'library' || id === 'back' ? POD_L : POD_R;
      return podLabelCanvas(pod.rx * 2, pod.ry * 2, title, sub, icon, id === 'play');
    },
  },

  targets: {
    hero: visual(buildOrb, 30),
    recommendation: visual((ctx, o) => buildBubble(ctx, o, REC[o.index], ORDER.rec + o.index * 2), 18),
    songItem: visual((ctx, o) => buildBubble(ctx, o, SLOTS[o.index], ORDER.bubble + o.index * 2), 18),
    secondary: visual((ctx, o) => buildPod(ctx, o, SECONDARY[o.index].spec, SECONDARY[o.index].order), 18),
    primaryAction: visual((ctx, o) => buildPod(ctx, o, POD_R, ORDER.pod + 2, true), 18),
  },

  // The wrist marker is a round dew drop; its ink rim (radius 0.62 of the quad) is the hit disc.
  // It turns sun gold while a hold runs, and leaves small ripples over the lagoon.
  wrist: {
    build(ctx) {
      const entity = ctx.entity('wrist');
      const m = material(ctx, 'wrist', S.SH.FS_WRIST, { depthTest: false, params: { uActive: 0, uRim: RIM } });
      ctx.addRender(entity, ctx.quad, m, ORDER.wrist);
      return { entity, rim: RIM, m, rippleT: 0 };
    },
    update(ctx, mk, { active, x, y, dir, forward, dt }) {
      mk.m.setParameter('uActive', active ? 1 : 0);
      mk.rippleT -= dt;
      if (dir.y < -0.004 && mk.rippleT <= 0) {
        const P = ctx.cameraPosition, tt = -P.y / dir.y;
        // design-space column/row of the ground point, to test the shoreline
        const rect = ctx.device.clientRect, cw = rect.width || DW, ch = rect.height || DH;
        const sxd = DW / 2 + (x - cw / 2) * DH / ch, syd = y * DH / ch;
        if (syd < shoreY(sxd) - 4) {
          const gpx = ctx.pxAt(tt * dir.dot(forward));
          ripple(P.x + dir.x * tt, P.z + dir.z * tt, 6 * gpx, 60 * gpx, 1.1, 0.9, 0.06);
        }
        mk.rippleT = 0.42;
      }
    },
  },

  update(ctx, dt, ready) {
    if (!S.uTime) return;              // frames can run before load() has finished
    const P = ctx.cameraPosition, tmp = S.tmp;
    S.uTime.setValue(ctx.time);
    S.uCamPos.setValue([P.x, P.y, P.z]);
    if (!ready) return;
    for (const s of S.stars) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) { s.e.enabled = false; continue; }
      s.v.mulScalar(Math.pow(0.15, dt));
      s.p.add(tmp.copy(s.v).mulScalar(dt));
      const k = s.life / s.max;
      s.e.setPosition(s.p); s.e.setRotation(ctx.cameraRotation);
      const sz = s.size * (0.4 + 0.6 * Math.sin(k * Math.PI));
      s.e.setLocalScale(sz, sz, 1);
      s.m.setParameter('uAlpha', Math.sin(k * Math.PI));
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
    updateDecor(ctx, dt);
  },

  // Draw every material once (nearly transparent) so no shader compiles mid-hold.
  warmUp(ctx, { targets, wrists }, on) {
    const warm = [...S.ripples.slice(0, 2), ...S.stars.slice(0, 2), ...wrists.map((w) => ({ e: w.entity, m: w.m }))];
    if (on) {
      for (const o of targets) { o.view.glass.setParameter('uProg', 0.5); o.view.glass.setParameter('uAlpha', 0.001); }
      for (const w of warm) { w.e.enabled = true; w.e.setPosition(ctx.worldAt(800, 700, 5)); w.e.setRotation(ctx.cameraRotation); w.e.setLocalScale(0.1, 0.1, 0.1); w.m.setParameter('uAlpha', 0); }
    } else {
      for (const w of warm) { w.e.enabled = false; w.m.setParameter('uAlpha', 1); }
      for (const o of targets) o.view.glass.setParameter('uProg', 0);
    }
  },
};

export { splatStatus };
export default frutigerAero;
