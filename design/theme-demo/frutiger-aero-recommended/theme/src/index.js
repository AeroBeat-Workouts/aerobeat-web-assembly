// frutiger-aero: a bright eco-utopia seen from a sunny grassy shore, with a turquoise lagoon,
// white organic architecture and a cobalt sky. Implements the AeroBeat menu theme contract
// (@aerobeat/web-contracts/menu-theme-contracts). The shared menu runtime owns screens,
// targets, input rules and alignment; this module only draws and animates.
//
// First ported from aerobeat-web-assembly design/style-comps/frutiger-aero (see DESIGN.md there).
// It is a 360-degree place (contract v2 environment): a generated equirect panorama is the sky
// and far world, the meadow and lagoon are ray-cast on a near ground disc that matches the
// panorama at the horizon, and grass, daisies, fish, a waterfall, balloons and bubbles are real
// geometry around the athlete. The one motion: what leaves lifts off into the sky, what arrives
// drifts down and lands with a sparkle burst.
import { C, FONT } from './palette.js';
import { makeShaders } from './shaders.js';
import { quadXZ, sphereMesh, groundDisc, makeNoiseTexture } from './geometry.js';
import { makeCanvas, infoCanvas, recCanvas, songCanvas, labelCanvas, podLabelCanvas } from './art.js';
import { reseed, rnd, paintBalloon, plantsCanvas, glassGlowCanvas, atlasCanvas, placeOf, CARD_IDS } from './scenery.js';
import { loadSplat, buildSplat, splatStatus } from './splat.js';

const asset = (path) => new URL('../' + path, import.meta.url).href;
/**
 * The 360-degree sky: one equirectangular panorama (2:1, north at the image centre, east to the
 * right). Candidate A is recommended, pending Derrick's pick among A-F (assets/sky/README.md);
 * swap the picture by changing this one path.
 */
const PANORAMA = 'assets/sky/frutiger-aero-360-A.jpg';
/** The panorama's sun: bearing (degrees clockwise from north) and elevation, measured on the image. */
const SUN = { bearing: 7, elev: 48 };
const DEG = Math.PI / 180;
/** The pool at the cliff's foot, joined to the lagoon: centre x, z and radii x, z in metres (floor water the panorama hides). */
const POOL = [-33, 12, 7, 9];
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
// Manual draw order, back to front.
const ORDER = { ground: 1, balloon: 3, cliff: 6, fall: 7, mist: 8, fish: 11, ripple: 12, refl: 13,
  shadow: 14, decor: 16, bgBubble: 18, rec: 30, orb: 40, pod: 50, bubble: 60, star: 110, wrist: 200 };
// secondary targets by index: library, more, back
const SECONDARY = [{ spec: POD_L, order: ORDER.pod }, { spec: POD_R, order: ORDER.pod + 2 }, { spec: POD_L, order: ORDER.pod }];
const RIM = 0.62;     // the wrist drop's ink rim, in quad half-size units: the real hit disc

// Theme-wide state, created in load().
const S = { SH: null, noiseTex: null, cards: {}, splat: null, uTime: null, SPHERE: null, FLAT: null,
  RIGHT: null, UP: null, FWD: null, camInv: null, pano: null, mask: null, stars: [], starNext: 0, ripples: [], rippleNext: 0,
  decor: { balloons: [], fish: [], bgBubbles: [], mist: [] }, tmp: null, tmpV: null, tmpW: null };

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
  await Promise.all(Object.entries(manifest.cards).filter(([id]) => CARD_IDS.includes(id)).map(async ([id, c]) => {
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
// `floor` is the target's own ground height (ctx.menuPlace): where its reflection and shadow lie.
function reflMat(ctx, look, px, fade, floor) {
  return material(ctx, 'refl', S.SH.FS_REFL, { params: { uProg: 0, uHover: 0, uLook: look, uWob: px * 3.0, uFade: px * fade, uFloor: floor } });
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
  const { depth: d, px, floor } = ctx.menuPlace(ORB.home[0], ORB.ground);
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
  const rm = reflMat(ctx, 0, px, 120, floor);
  ctx.addRender(refl, S.SPHERE, rm, ORDER.refl);
  // the live splat interior: stands between the interior plate and the content disc; once it has
  // loaded, the plate keeps only the soft glow on the inside of the glass
  const splat = buildSplat(ctx, S.splat, vis, ORB.R * px, ORDER.orb + 0.5, () => {
    plants.m.setParameter('uTex', texFrom(ctx, glassGlowCanvas(ORB.R * 2)));
  });
  view(o, 'orb', { vis, glass: gm, refl, reflMat: rm, disc, plants, splat, R: ORB.R, rx: ORB.R, ry: ORB.R,
    sx: ORB.R * px, sy: ORB.R * px, liftPx: 260, groundPx: ORB.ground - ORB.home[1],
    shadow: shadowFor(ctx, 'orb', ORB.R * px * 0.80, ORB.R * px * 0.55), floor });
  // hit: the orb's sphere bounds (plants, halo, shadow and reflection are not part of it)
  return { depth: d, position: ORB.home, center: ORB.center, hit: { width: ORB.R * 2, height: ORB.R * 2 } };
}

function buildBubble(ctx, o, s, order) {
  const { depth: d, px, floor } = ctx.menuPlace(s.cx, s.ground);
  const vis = ctx.entity('vis', o.root);
  const disc = plate(ctx, o.name + '-disc', null, DISC_D, DISC_D, d, order, vis);
  disc.e.setLocalPosition(0, 0, 0.1 * s.R * px);
  const ball = ctx.entity('ball', vis);
  ball.setLocalScale(s.R * px, s.R * px, s.R * px);
  const gm = glassMat(ctx, 1, 0.03);
  ctx.addRender(ball, S.SPHERE, gm, order + 1);
  const refl = ctx.entity(o.name + '-refl');
  const rm = reflMat(ctx, 1, px, 80, floor);
  ctx.addRender(refl, S.SPHERE, rm, ORDER.refl);
  view(o, 'bubble', { vis, glass: gm, refl, reflMat: rm, disc, R: s.R, rx: s.R, ry: s.R, sx: s.R * px, sy: s.R * px, liftPx: 210, floor });
  return { depth: d, position: [s.cx, s.cy], hit: { width: s.R * 2, height: s.R * 2 } };
}

function buildPod(ctx, o, spec, order, gel = false) {
  const { depth: d, px, floor } = ctx.menuPlace(spec.cx, spec.ground);
  const vis = ctx.entity('vis', o.root);
  const label = plate(ctx, o.name + '-label', null, spec.rx * 2, spec.ry * 2, d, gel ? order + 1 : order, vis);
  label.e.setLocalPosition(0, 0, (gel ? 1.02 : 0.2) * spec.ry * px);
  const ball = ctx.entity('pod', vis);
  ball.setLocalScale(spec.rx * px, spec.ry * px, spec.ry * px);
  const gm = glassMat(ctx, gel ? 2 : 0, 0.16);
  ctx.addRender(ball, S.SPHERE, gm, gel ? order : order + 1);
  view(o, 'pod', { vis, glass: gm, disc: label, R: spec.ry, rx: spec.rx, ry: spec.ry, sx: spec.rx * px, sy: spec.ry * px,
    liftPx: 150, groundPx: spec.ground - spec.cy, shadow: shadowFor(ctx, o.name, spec.rx * px * 1.0, spec.ry * px * 0.6), floor });
  return { depth: d, position: [spec.cx, spec.cy], hit: { width: spec.rx * 2, height: spec.ry * 2 } };
}

/** Per-frame: lift-off / landing, bob, hover and arming lift, sparkles, light band, reflection, shadow. */
function updateTarget(ctx, o, dt) {
  const v = o.view, s = o.show, time = ctx.time, { pc } = ctx;
  // On screens a target's own ground line (menuPlace floor) projects exactly onto the real ground
  // behind it, so its reflection and shadow read as lying there. In VR (true scale, stereo) that line
  // floats in front of the ground, so they are not drawn.
  if (v.refl) v.refl.enabled = o.enabled && !ctx.xr;
  if (v.shadow) v.shadow.e.enabled = o.enabled && !ctx.xr;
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
    v.refl.setPosition(p.x, 2 * v.floor - p.y, p.z);
    v.refl.setRotation(ctx.cameraRotation);
    v.refl.setLocalScale(v.sx * k, -v.sy * k, v.sy * k);
  }
  if (v.shadow) {
    // contact shadow at the target's resting foot (the point on the ground under its silhouette)
    const foot = S.tmp.copy(o.base).sub(S.tmpW.copy(S.UP).mulScalar(v.groundPx * o.px));
    const lift = Math.max(0, o.root.getPosition().y - o.base.y) / o.px;
    v.shadow.e.setPosition(foot.x, v.floor + 0.6 * o.px, foot.z);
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
// The 360-degree place: the panorama sky (far world), the ray-cast meadow and lagoon on a near
// ground disc, and real things near the athlete (grass and daisies, fish, a waterfall over the
// panorama's cliff, balloons, rising soap bubbles)
// ---------------------------------------------------------------------------
// Bearings are degrees clockwise from north (the athlete faces north, -Z); elevation is degrees up.
const dirAt = (bearing, elev = 0) => [Math.sin(bearing * DEG) * Math.cos(elev * DEG), Math.sin(elev * DEG), -Math.cos(bearing * DEG) * Math.cos(elev * DEG)];
/** World point at bearing/elevation, d metres from the design eye. */
function placeAt(ctx, bearing, elev, d) {
  const [x, y, z] = dirAt(bearing, elev), P = ctx.cameraPosition;
  return new ctx.pc.Vec3(P.x + x * d, P.y + y * d, P.z + z * d);
}
/**
 * The floor mask: 1 where the floor is lagoon water, 0 where it is grass (1024x512, softened), for
 * the ground below the horizon. Each panorama pixel is classified by colour: turquoise/blue is
 * water, green is grass, and anything else (rock, sand, bridge piers, buildings) takes the class of
 * the nearest classified ground just below it in the picture (nearer the athlete), so a pier
 * standing in the lagoon stays water and a beach or cliff foot on the meadow becomes grass.
 * Uploaded for the shaders (uMask) and kept for CPU lookups (wetAt).
 */
function waterMask(img) {
  const W = 1024, H = 512;
  const raw = makeCanvas(W, H, (c) => c.drawImage(img, 0, 0, W, H), 1);
  const src = raw.getContext('2d').getImageData(0, 0, W, H);
  const d = src.data, cls = new Uint8Array(W * H);    // 0 sky, 1 water, 2 grass, 3 other
  for (let i = W * H / 2; i < W * H; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    cls[i] = b > r + 50 && g > r + 30 && b > 120 ? 1 : g > r + 10 && g > b + 10 ? 2 : 3;
  }
  for (let x = 0; x < W; x++) {
    let below = 2;
    for (let y = H - 1; y >= H / 2; y--) {
      const i = y * W + x;
      if (cls[i] === 3) cls[i] = below; else below = cls[i];
    }
  }
  for (let i = 0; i < W * H; i++) {
    const v = cls[i] === 1 ? 255 : 0;
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
  }
  raw.getContext('2d').putImageData(src, 0, 0);
  const soft = makeCanvas(W, H, (c) => { c.filter = 'blur(1.5px)'; c.drawImage(raw, 0, 0); }, 1);
  return { canvas: soft, data: soft.getContext('2d').getImageData(0, 0, W, H).data, W, H };
}
/** 0..1 water in the pool at the cliff's foot (as poolAt in the shaders). */
const poolAt = (x, z) => 1 - Math.min(1, Math.max(0, (Math.hypot((x - POOL[0]) / POOL[2], (z - POOL[1]) / POOL[3]) - 0.75) / 0.25));
/** 0..1 water at ground point (x, z), as the panorama shows it from the design eye. */
function wetAt(ctx, x, z) {
  const M = S.mask, P = ctx.cameraPosition;
  const dx = x - P.x, dz = z - P.z, dy = -P.y, r = Math.hypot(dx, dy, dz);
  const u = Math.atan2(dx, -dz) / (2 * Math.PI) + 0.5, v = Math.acos(dy / r) / Math.PI;
  const i = Math.min(M.W - 1, Math.floor(u * M.W)), j = Math.min(M.H - 1, Math.floor(v * M.H));
  return Math.max(M.data[(j * M.W + i) * 4] / 255, poolAt(x, z));
}
/** Design-frame position of a world point (to keep near decor clear of the targets). */
function toDesign(ctx, p) {
  const q = S.camInv.transformVector(S.tmp.copy(p).sub(ctx.cameraPosition), S.tmpV);
  return q.z >= -1e-3 ? null : [DW / 2 + q.x / -q.z * FOCAL, DH / 2 - q.y / -q.z * FOCAL];
}
/** A world-space billboard quad, w x h metres; turned to face the viewer each frame (face()). */
function billboard(ctx, name, m, w, h, order) {
  const e = ctx.entity(name);
  ctx.addRender(e, ctx.quad, m, order);
  e.setLocalScale(w, h, 1);
  return e;
}
const face = (ctx, e) => e.lookAt(ctx.headPosition);

/**
 * The panorama's cliff and waterfall (west), measured on A in panorama pixels (4096x2048): the
 * window that holds the cliff, and the painted falls from its lip to its foot. Re-measure for a
 * different panorama.
 */
const CLIFF = { x0: 560, x1: 1010, y0: 640, y1: 1050, edge: 0.08, R: 40, fallTop: [782, 745], fallFoot: [808, 1034], fallW: 1.8 };
const pxBearing = (x) => (x / 4096 - 0.5) * 360, pxElev = (y) => 90 - y / 2048 * 180;
/** The cliff's distance (horizontal metres from the design eye) at window point s (0 left .. 1 right), t (0 foot .. 1 top). */
function cliffR(s, t) {
  return CLIFF.R + 7 * Math.pow(t, 1.4) - 6 * Math.sin(Math.PI * s) * (1 - 0.5 * t)
    + 1.2 * Math.sin(s * 23 + t * 7) * Math.sin(t * 17 + 1.3) + 0.8 * Math.sin(s * 41 - t * 13);
}
/** A point on the cliff: on the ray from the design eye through panorama pixel (x, y) at horizontal distance R; the foot row sits on the ground. */
function cliffPoint(ctx, x, y, R, foot) {
  const P = ctx.cameraPosition, b = pxBearing(x) * DEG;
  const e = foot ? -Math.atan(P.y / R) : pxElev(y) * DEG;
  return [P.x + Math.sin(b) * R, foot ? 0 : P.y + Math.tan(e) * R, P.z - Math.cos(b) * R];
}
/**
 * The cliff texture: the panorama window with its sky cut away (blue or pale pixels connected to
 * the window's top and sides), so the painted falls inside the rock stay.
 */
function cliffCanvas(img) {
  const k = img.naturalWidth / 4096, W = Math.round((CLIFF.x1 - CLIFF.x0) * k), H = Math.round((CLIFF.y1 - CLIFF.y0) * k);
  const c = makeCanvas(W, H, (g) => g.drawImage(img, CLIFF.x0 * k, CLIFF.y0 * k, W, H, 0, 0, W, H), 1);
  const g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
  const isSky = (i) => { const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    return (b > r + 35 && b > gg - 5 && b > 110) || (r > 165 && gg > 175 && b > 185 && mx - mn < 60); };
  const seen = new Uint8Array(W * H), stack = [];   // sky; turned into the rock mask below
  const push = (x, y) => { const i = y * W + x; if (!seen[i] && isSky(i)) { seen[i] = 1; stack.push(i); } };
  for (let x = 0; x < W; x++) push(x, 0);
  for (let y = 0; y < H * 0.85; y++) { push(0, y); push(W - 1, y); }
  while (stack.length) {
    const i = stack.pop(), x = i % W, y = (i - x) / W;
    if (x > 0) push(x - 1, y); if (x < W - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < H - 1) push(x, y + 1);
  }
  const mask = makeCanvas(W, H, () => {}, 1), mg = mask.getContext('2d'), mi = mg.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { mi.data[i * 4 + 3] = seen[i] ? 0 : 255; seen[i] = seen[i] ? 0 : 1; }
  mg.putImageData(mi, 0, 0);
  g.globalCompositeOperation = 'destination-in'; g.filter = 'blur(1px)'; g.drawImage(mask, 0, 0); g.filter = 'none';
  return { canvas: c, rock: seen, W, H };
}
/**
 * The panorama with its painted cliff taken out, so only the 3D cliff stands there. The rock
 * pixels (grown by 4 px) are filled smoothly from the sky and land around them ("push-pull": the
 * holed picture, shrunk and scaled back up at coarser and coarser sizes, is drawn under itself).
 */
function panoWithoutCliff(img, cut) {
  const k = img.naturalWidth / 4096, X0 = Math.round(CLIFF.x0 * k), Y0 = Math.round(CLIFF.y0 * k), M = 64;
  const { W, H, rock } = cut, w = W + 2 * M, h = H + 2 * M;
  const holed = makeCanvas(w, h, (g) => g.drawImage(img, X0 - M, Y0 - M, w, h, 0, 0, w, h), 1);
  const hg = holed.getContext('2d'), im = hg.getImageData(0, 0, w, h);
  const grow = 4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!rock[y * W + x]) continue;
    for (let dy = -grow; dy <= grow; dy++) for (let dx = -grow; dx <= grow; dx++) im.data[((y + M + dy) * w + x + M + dx) * 4 + 3] = 0;
  }
  hg.putImageData(im, 0, 0);
  const fill = makeCanvas(w, h, (g) => {
    g.drawImage(holed, 0, 0);
    g.globalCompositeOperation = 'destination-over';
    for (let s = 2; s <= 128; s *= 2) {
      const small = makeCanvas(Math.ceil(w / s), Math.ceil(h / s), (sg) => { sg.imageSmoothingQuality = 'high'; sg.drawImage(holed, 0, 0, w / s, h / s); }, 1);
      g.imageSmoothingQuality = 'high';
      g.drawImage(small, 0, 0, small.width, small.height, 0, 0, small.width * s, small.height * s);
    }
  }, 1);
  // cross-fade at the window's left and right ends, as the 3D cliff fades there (FS_CLIFF uEdge)
  const ramp = makeCanvas(W, H, (g) => {
    g.drawImage(fill, M, M, W, H, 0, 0, W, H);
    const lg = g.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(CLIFF.edge, 'rgba(0,0,0,1)');
    lg.addColorStop(1 - CLIFF.edge, 'rgba(0,0,0,1)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = lg; g.fillRect(0, 0, W, H);
  }, 1);
  return makeCanvas(img.naturalWidth, img.naturalHeight, (g) => {
    g.drawImage(img, 0, 0);
    g.drawImage(ramp, X0, Y0);
  }, 1);
}
/**
 * The cliff as real 3D rock (about 40 m west, low-poly: 24x12 quads): a curved, bulging sheet whose
 * every vertex lies on the ray from the design eye through its panorama pixel, so from where the
 * athlete stands it covers the painted cliff exactly (no double cliff), and in VR it has depth.
 * The waterfall shader runs down its face and mist rises at its foot in the pool.
 */
function buildCliff(ctx) {
  const SH = S.SH, NX = 24, NY = 12, P = [], U = [], I = [];
  const u0 = CLIFF.x0 / 4096, du = (CLIFF.x1 - CLIFF.x0) / 4096, v0 = CLIFF.y0 / 2048, dv = (CLIFF.y1 - CLIFF.y0) / 2048, E = ctx.cameraPosition;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const s = i / NX, t = j / NY, R = cliffR(s, t);
    const p = cliffPoint(ctx, lerp(CLIFF.x0, CLIFF.x1, s), lerp(CLIFF.y1, CLIFF.y0, t), R, j === 0);
    P.push(...p);
    // texture coordinates: where the design eye sees this vertex in the panorama window
    const dx = p[0] - E.x, dy = p[1] - E.y, dz = p[2] - E.z, r = Math.hypot(dx, dy, dz);
    U.push((Math.atan2(dx, -dz) / (2 * Math.PI) + 0.5 - u0) / du, (Math.acos(dy / r) / Math.PI - v0) / dv);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + NX + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const N = new Array(P.length).fill(0);
  for (let f = 0; f < I.length; f += 3) {
    const [a, b, c] = [I[f] * 3, I[f + 1] * 3, I[f + 2] * 3];
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    for (const v of [a, b, c]) { N[v] += n[0]; N[v + 1] += n[1]; N[v + 2] += n[2]; }
  }
  for (let v = 0; v < N.length; v += 3) {
    // face the athlete: flip normals that point away from the design eye
    const toE = [E.x - P[v], E.y - P[v + 1], E.z - P[v + 2]], sg = Math.sign(N[v] * toE[0] + N[v + 1] * toE[1] + N[v + 2] * toE[2]) || 1, l = Math.hypot(N[v], N[v + 1], N[v + 2]) * sg || 1;
    N[v] /= l; N[v + 1] /= l; N[v + 2] /= l;
  }
  ctx.addRender(ctx.entity('cliff'), ctx.mesh(P, N, U, I), material(ctx, 'cliff', SH.FS_CLIFF, { depthWrite: true, params: { uEdge: CLIFF.edge, uCliff: texFrom(ctx, S.cliffCut.canvas) } }), ORDER.cliff);

  // the waterfall: a strip just in front of the cliff face, from the painted lip to the pool
  const fs = (x) => (x - CLIFF.x0) / (CLIFF.x1 - CLIFF.x0), ft = (y) => (CLIFF.y1 - y) / (CLIFF.y1 - CLIFF.y0);
  const top = cliffPoint(ctx, CLIFF.fallTop[0], CLIFF.fallTop[1], cliffR(fs(CLIFF.fallTop[0]), ft(CLIFF.fallTop[1])) - 0.8, false);
  const footR = cliffR(fs(CLIFF.fallFoot[0]), 0) - 0.8, foot = cliffPoint(ctx, CLIFF.fallFoot[0], CLIFF.fallFoot[1], footR, true);
  // a straight strip from the lip to the pool, leaning back with the cliff face (the lip is further away)
  const h = top[1] - foot[1], run = Math.hypot(top[0] - foot[0], top[2] - foot[2]);
  const fall = billboard(ctx, 'fall', material(ctx, 'fall', SH.FS_FALL, { params: { uTop: 0.45, uBody: 0.85 } }), CLIFF.fallW, Math.hypot(h, run), ORDER.fall);
  fall.setPosition((top[0] + foot[0]) / 2, h / 2, (top[2] + foot[2]) / 2);
  fall.lookAt(E.x, h / 2, E.z);
  fall.rotateLocal(Math.atan2(run, h) / DEG, 0, 0);

  // mist at the foot, in the pool
  reseed(53);
  for (let i = 0; i < 4; i++) {
    const m = material(ctx, 'mist', SH.FS_MIST, { params: { uSeed: i * 0.29, uAlpha: 0.5 } });
    const size = 3 + rnd() * 2.5;
    const e = billboard(ctx, 'mist', m, size, size * 0.7, ORDER.mist + i * 0.1);
    const [x, , z] = cliffPoint(ctx, CLIFF.fallFoot[0] + (rnd() - 0.5) * 30, 0, footR - 1.5 - rnd() * 2.5, true);
    d_mist(e, m, x, size * 0.25 + rnd() * 0.8, z, i);
  }
}
const d_mist = (e, m, x, y, z, i) => S.decor.mist.push({ e, m, x, y, z, ph: i * 1.7 });

function buildEnvironment(ctx) {
  const SH = S.SH, d = S.decor, cards = S.cards;
  // the near ground: an 80 m disc with the sky's shader, so meadow and lagoon have real depth in VR
  ctx.addRender(ctx.entity('ground'), groundDisc(ctx.mesh), material(ctx, 'bg', SH.FS_BG, { blend: false, depthTest: false }), ORDER.ground);

  buildCliff(ctx);

  // hot-air balloons drifting in the sky (bearing, elevation, distance m, height m)
  for (const [bearing, elev, dist, h, ph] of [[34, 13, 170, 15, 0], [118, 9, 210, 13, 2], [-58, 19, 190, 11, 4]]) {
    const card = cards[9];
    const w = card ? h * card.width / card.height * placeOf(9, card).h / 76 : h * 54 / 76;
    const m = material(ctx, 'tex', SH.FS_TEX, { params: { uTex: texFrom(ctx, card ? card.img : paintBalloon()) } });
    d.balloons.push({ e: billboard(ctx, 'balloon', m, w, h * (card ? placeOf(9, card).h / 76 : 1), ORDER.balloon), bearing, elev, dist, ph });
  }

  // fish in the lagoon close to the athlete (north-west and north-east water)
  const fishAt = [[-72, 7.5, 1.0, 0.35, 0], [-62, 8.5, 0.8, -0.28, 2], [-80, 6.8, 0.9, 0.22, 4], [62, 13, 1.4, -0.18, 1], [74, 15, 1.2, 0.30, 3]];
  for (const [bearing, dist, r, w, a] of fishAt) {
    const [x, , z] = dirAt(bearing);
    const e = ctx.entity('fish');
    const m = cards[18]
      ? material(ctx, 'fishtex', SH.FS_FISHTEX, { params: { uWig: 0, uTex: texFrom(ctx, cards[18].img) } })
      : material(ctx, 'fish', SH.FS_FISH, { params: { uWig: 0 } });
    ctx.addRender(e, S.FLAT, m, ORDER.fish);
    const fl = cards[18] ? placeOf(18, cards[18]).len : 0.2;
    e.setLocalScale(fl, 1, cards[18] ? fl * cards[18].height / cards[18].width : 0.2);
    d.fish.push({ e, m, cx: x * dist, cz: z * dist, r, w, a });
  }

  // small soap bubbles rising all around (bearing, distance m, size m, period s)
  reseed(31);
  for (let i = 0; i < 14; i++) {
    const bearing = i * 360 / 14 + rnd() * 18, dist = 3 + rnd() * 12, size = 0.12 + rnd() * 0.22;
    const m = material(ctx, 'decob', SH.FS_DECOB, { params: { uSeed: i * 0.37 } });
    const e = billboard(ctx, 'bg-bubble', m, size, size, ORDER.bgBubble);
    d.bgBubbles.push({ e, m, bearing, dist, period: 14 + rnd() * 9, ph: i, t: rnd() * 20, rise: 5 + rnd() * 4 });
  }

  // Daisies, buttercups and grass tufts on the meadow all round, and bigger grass clumps close by:
  // one merged mesh of quads that face the athlete, kept off the water and clear of the targets.
  const keep = [[185, 155, 675, 675], [130, 760, 530, 1000], [1190, 776, 1550, 1000], [830, 200, 1560, 720]];
  const inKeep = (s, m) => s && keep.some(([a, b, c, dd]) => s[0] > a - m && s[0] < c + m && s[1] > b - m && s[1] < dd + m);
  const P = [], N = [], U = [], I = [], items = [];
  reseed(77);
  for (let n = 0; n < 6000 && items.length < 360; n++) {
    const near = n % 7 === 0;
    const bearing = rnd() * 360, dist = near ? 1.6 + rnd() * 4 : 2 + Math.pow(rnd(), 1.6) * 26;
    const [x, , z] = dirAt(bearing), gx = x * dist, gz = z * dist;
    if (wetAt(ctx, gx, gz) > 0.02 || wetAt(ctx, gx * 1.08, gz * 1.08) > 0.02) continue;
    if (inKeep(toDesign(ctx, new ctx.pc.Vec3(gx, 0, gz)), 30) || inKeep(toDesign(ctx, new ctx.pc.Vec3(gx, 0.5, gz)), 30)) continue;
    const r = rnd();
    const cell = near ? 3 : r < 0.58 ? 0 : r < 0.76 ? 1 : 3;
    const sz = near ? 0.30 + rnd() * 0.25 : cell === 3 ? 0.24 + rnd() * 0.1 : 0.13 + rnd() * 0.05;
    items.push({ bearing, dist, cell, w: sz, h: sz * (cell === 3 ? 0.9 : 1.15) });
  }
  items.sort((a, b) => b.dist - a.dist);             // far to near
  for (const it of items) {
    const [x, , z] = dirAt(it.bearing), rx = Math.cos(it.bearing * DEG), rz = Math.sin(it.bearing * DEG);
    const i0 = P.length / 3, u0 = it.cell / 4, u1 = (it.cell + 1) / 4;
    for (const [cx, cy, u, vv] of [[-0.5, 0, u0, 1], [0.5, 0, u1, 1], [0.5, 1, u1, 0], [-0.5, 1, u0, 0]]) {
      P.push(x * it.dist + rx * cx * it.w, cy * it.h, z * it.dist + rz * cx * it.w); N.push(-x, 0, -z); U.push(u, 1 - vv);
    }
    I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
  ctx.addRender(ctx.entity('meadow-decor'), ctx.mesh(P, N, U, I), material(ctx, 'tex', SH.FS_TEX, { params: { uTex: texFrom(ctx, atlasCanvas(cards[11])) } }), ORDER.decor);
}

/** Ambient life: balloons drift, fish swim, soap bubbles rise. */
function updateEnvironment(ctx, dt) {
  const amb = ctx.reduced ? 0 : 1, time = ctx.time, d = S.decor;
  for (const b of d.balloons) {
    b.e.setPosition(placeAt(ctx, b.bearing + Math.sin(time * 0.02 + b.ph) * 3 * amb, b.elev + Math.sin(time * 0.31 + b.ph) * 0.4 * amb, b.dist));
    face(ctx, b.e);
  }
  for (const f of d.fish) {
    f.a += dt * f.w * amb;
    const x = f.cx + Math.cos(f.a) * f.r, z = f.cz + Math.sin(f.a) * f.r * 0.7;
    f.e.setPosition(x, -0.03, z);
    const hx = -Math.sin(f.a) * f.w, hz = Math.cos(f.a) * f.r * 0.7 * f.w / f.r;
    f.e.setEulerAngles(0, Math.atan2(-hz, hx) / DEG, 0);
    f.m.setParameter('uWig', time * 7 + f.a * 3);
  }
  for (const m of d.mist) {
    const k = Math.sin(time * 0.7 + m.ph) * amb;
    m.e.setPosition(m.x, m.y + k * 0.25, m.z);
    face(ctx, m.e);
    m.m.setParameter('uAlpha', 0.42 + 0.12 * k);
  }
  for (const b of d.bgBubbles) {
    b.t += dt * amb;
    const k = (b.t % b.period) / b.period;
    const [x, , z] = dirAt(b.bearing + Math.sin(b.t * 0.13 + b.ph) * 4);
    b.e.setPosition(x * b.dist, 0.3 + k * b.rise, z * b.dist);
    face(ctx, b.e);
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
    S.decor = { balloons: [], fish: [], bgBubbles: [], mist: [] };
    S.starNext = 0; S.rippleNext = 0;
    const [cards, pano] = await Promise.all([loadCards(), ctx.loadImage(asset(PANORAMA))]);
    S.cards = cards;
    if (!pano) throw new Error('frutiger-aero: sky panorama failed to load: ' + PANORAMA);
    S.splat = loadSplat(ctx);       // not awaited: the painted interior shows until it arrives
    const rot = ctx.cameraRotation;
    S.FWD = rot.transformVector(new pc.Vec3(0, 0, -1), new pc.Vec3());
    S.RIGHT = rot.transformVector(new pc.Vec3(1, 0, 0), new pc.Vec3());
    S.UP = rot.transformVector(new pc.Vec3(0, 1, 0), new pc.Vec3());
    S.camInv = rot.clone().invert();
    const [sx, sy, sz] = dirAt(SUN.bearing, SUN.elev);
    S.SH = makeShaders({ SUNDIR: { x: sx, y: sy, z: sz } });
    S.uTime = device.scope.resolve('uTime');
    // the panorama and its water mask, for every shader (sky, ground, reflections, fish, shadows)
    S.mask = waterMask(pano);
    const P = ctx.cameraPosition;
    // the painted cliff is cut out of the panorama: it stands as 3D rock (buildCliff)
    S.cliffCut = cliffCanvas(pano);
    device.scope.resolve('uPano').setValue(ctx.texture(panoWithoutCliff(pano, S.cliffCut), { repeat: true, mips: false }));
    device.scope.resolve('uMask').setValue(ctx.texture(S.mask.canvas, { repeat: true, mips: false }));
    device.scope.resolve('uEye0').setValue([P.x, P.y, P.z]);
    device.scope.resolve('uPool').setValue(POOL);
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

  environment: {
    sky: { kind: 'shader', material: (ctx) => material(ctx, 'bg', S.SH.FS_BG, { blend: false, depthTest: false, depthWrite: false }) },
    build: buildEnvironment,
    update: updateEnvironment,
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
    update(ctx, mk, { active, dir, forward, dt }) {
      mk.m.setParameter('uActive', active ? 1 : 0);
      mk.rippleT -= dt;
      if (dir.y < -0.004 && mk.rippleT <= 0) {
        const P = ctx.cameraPosition, tt = -P.y / dir.y;
        if (wetAt(ctx, P.x + dir.x * tt, P.z + dir.z * tt) > 0.5) {
          const gpx = ctx.pxAt(tt * dir.dot(forward));
          ripple(P.x + dir.x * tt, P.z + dir.z * tt, 6 * gpx, 60 * gpx, 1.1, 0.9, 0.06);
        }
        mk.rippleT = 0.42;
      }
    },
  },

  update(ctx, dt, ready) {
    if (!S.uTime) return;              // frames can run before load() has finished
    const tmp = S.tmp;
    S.uTime.setValue(ctx.time);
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
