// Balloons (verb pop): abstract gold, champagne and pale-gold foil spheres floating around the
// athlete, slowly rising, bobbing and drifting, then fading out high up and starting again low.
// No faces, no markings, no strings: plain spheres. Built from frutiger-aqua's ambient bubbles.
//
// The runtime owns the input (ctx.verbs.pop, or the older ctx.addPoppable: a click or tap, a webcam
// wrist passing over it, a VR trigger/pinch aimed at it; menu targets always win). This module only
// draws the pop: the skin flashes and is gone (0.09 s), a burst of gold, champagne and white paper
// flecks drifts out and falls, with a faint champagne ring. The balloon comes back after 2.5-5 s.
//
// No balloon enters the menu area in front (north +-50 degrees, below 25 degrees up) except FRONT
// small ones low in the open water right of the hero, between the domes, so flat screens have something to pop.
// Light for Quest 2: one shared sphere mesh, one material per balloon, the burst animated in its
// vertex shader (one draw call per live burst), placement seeded, no per-frame allocation.
import { FS_BALLOON, VS_BURST, FS_BURST } from './shaders.js';
import { sphereMesh } from './geometry.js';
import { hex, C } from './palette.js';

const DEG = Math.PI / 180;
const EYE = 1.6;
export const BALLOONS = 14, FRONT = 2;
const BURSTS = 4, FLECKS = 40;
const POP_FLASH = 0.09, BURST_LIFE = 1.0;
const ORDER_BALLOON = 29, ORDER_BURST = 110;
const COLOURS = [C.gold, C.champagne, C.paleGold, '#D9A43A', '#FFF3D6'].map(hex);

/** The runtime's pop hook, feature-detected: ctx.verbs.pop (current), else ctx.addPoppable (older). Missing: verb off. */
export const popVerb = (ctx) => (typeof ctx.verbs?.pop === 'function' ? ctx.verbs.pop : typeof ctx.addPoppable === 'function' ? ctx.addPoppable : null);

/** True when a point is clear of the menu area in front (north +-50 deg, below 25 deg elevation). */
export function clearOfMenu(x, y, z) {
  const az = Math.atan2(x, -z) / DEG, el = Math.atan2(y - EYE, Math.hypot(x, z)) / DEG;
  return Math.abs(az) > 50 || el > 25;
}

let S = null;   // rebuilt by build() (a theme can load into a new menu)

/** Builds the balloons and the burst pool. `material(ctx, name, fs, opts)` is the theme's material helper. */
export function build(ctx, { material }) {
  const { pc } = ctx;
  let seed = 2027;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();
  S = { balloons: [], bursts: [], rnd, rr, seed0: 2027, frozen: false, pops: 0, v: new pc.Vec3(), v2: new pc.Vec3(), pop: popVerb(ctx) };
  const sphere = sphereMesh(ctx.mesh, 14, 22);
  for (let i = 0; i < BALLOONS; i++) {
    const e = ctx.entity('ny-balloon');
    const col = COLOURS[i % COLOURS.length];
    const m = material(ctx, 'balloon', FS_BALLOON, { cull: pc.CULLFACE_BACK, params: { uPopT: -1, uColor: col } });
    const mi = ctx.addRender(e, sphere, m, ORDER_BALLOON);
    const front = i < FRONT;
    const b = { e, m, mi, handle: null, front, p: new pc.Vec3(), R: front ? rr(0.1, 0.13) : rr(0.18, 0.3), speed: 0.1, base: 0, top: 3, y: 0, sway: 0, popT: -1, wait: 0 };
    place(b, rr(0, 1));
    if (S.pop) b.handle = S.pop(e, { radius: b.R * 1.1, onPop: (hit) => { S.pops++; pop(ctx, b, hit?.point ?? null); } });
    S.balloons.push(b);
  }
  // Pop bursts: one static mesh (paper flecks on a unit ring and the faint expanding ring), placed in
  // the vertex shader from the time since the pop; a few pooled entities.
  const p = [], nn = [], uv = [], idx = [];
  const quad = (pos, nrm) => { const b = p.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push(...pos); nn.push(...nrm); uv.push(u, v); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let k = 0; k < FLECKS; k++) quad([(k / FLECKS) * Math.PI * 2 + rnd() * 0.3, 0.6 + rnd() * 0.5, 0.05 + rnd() * 0.05], [k % 4, 0.6 + rnd() * 0.35, 0]);
  quad([0, 0, 0], [0, 1, 1]);
  const burstMesh = ctx.mesh(p, nn, uv, idx);
  for (let i = 0; i < BURSTS; i++) {
    const e = ctx.entity('ny-burst');
    const m = new pc.ShaderMaterial({ uniqueName: 'ny-burst', vertexGLSL: VS_BURST, fragmentGLSL: FS_BURST,
      attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
    m.blendType = pc.BLEND_PREMULTIPLIED; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
    const c = new Float32Array(3), r = new Float32Array(3), u = new Float32Array(3);
    m.setParameter('uCentre', c); m.setParameter('uRight', r); m.setParameter('uUp', u); m.setParameter('uR', 0.2); m.setParameter('uT', 10);
    m.update();
    const mi = ctx.addRender(e, burstMesh, m, ORDER_BURST);
    mi.cull = false;               // the mesh's own positions are not where it draws
    e.enabled = false;
    S.bursts.push({ e, m, c, r, u, t: 10 });
  }
  update(ctx, 0);
}

/** A balloon (re)starts at a new seeded spot, low; `k` is how far along its rise it begins. */
function place(b, k = 0) {
  const { rr } = S;
  // most float all round outside the menu area; FRONT small ones in the open water right of the hero (bearing 4-11 deg)
  const az = (b.front ? rr(4, 11) : rr(55, 305)) * DEG, dist = b.front ? rr(6, 8) : rr(3, 11);
  b.p.set(Math.sin(az) * dist, 0, -Math.cos(az) * dist);
  b.speed = b.front ? rr(0.03, 0.05) : rr(0.08, 0.16);
  b.base = b.front ? rr(0.4, 0.6) : rr(0.6, 1.8);
  b.top = b.front ? b.base + rr(0.25, 0.4) : b.base + rr(2.5, 5);
  b.sway = rr(0, 6.283);
  b.y = b.base + k * (b.top - b.base);
  b.popT = -1; b.wait = 0;
  b.m.setParameter('uPopT', -1);
  b.e.setLocalScale(b.R, b.R * 1.12, b.R);
  b.e.enabled = true;
  if (b.handle) b.handle.enabled = true;
}

/** The runtime's onPop: flash the skin, then the paper burst. */
function pop(ctx, b, point) {
  if (b.popT >= 0 || !b.e.enabled) return;
  if (b.handle) b.handle.enabled = false;
  const c = b.e.getPosition(), f = S.v;
  f.sub2(c, ctx.headPosition).normalize();
  const burst = S.bursts.find((x) => x.t >= BURST_LIFE) ?? S.bursts[0];
  // the plane facing the athlete: right = normalize(f x worldUp), up = right x f
  const right = burst.r, up = burst.u;
  let rx = -f.z, rz = f.x; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
  right[0] = rx; right[1] = 0; right[2] = rz;
  up[0] = -rz * f.y; up[1] = rz * f.x - rx * f.z; up[2] = rx * f.y;
  b.popT = 0;
  burst.c[0] = c.x; burst.c[1] = c.y; burst.c[2] = c.z;
  burst.t = 0; burst.e.enabled = true;
  burst.m.setParameter('uR', b.R); burst.m.setParameter('uT', 0);
  burst.m.setParameter('uCentre', burst.c); burst.m.setParameter('uRight', right); burst.m.setParameter('uUp', up);
  void point;
}

/** Per frame: rise, bob and sway the balloons; run pops and bursts. Reduced motion: they hold still. */
export function update(ctx, dt) {
  if (!S) return;
  const still = ctx.reduced || S.frozen, t = S.frozen ? 0 : ctx.time;
  for (const b of S.balloons) {
    if (b.popT >= 0) {
      b.popT += dt;
      b.m.setParameter('uPopT', b.popT);
      if (b.popT > POP_FLASH) { b.popT = -1; b.e.enabled = false; b.wait = S.rr(2.5, 5); b.m.setParameter('uPopT', -1); continue; }
    } else if (!b.e.enabled) {
      b.wait -= dt;
      if (b.wait <= 0) place(b, 0);
      continue;
    }
    if (!still) b.y += b.speed * dt;
    const fade = b.front ? 0.2 : 0.8;
    if (b.y > b.top + fade) { place(b, 0); continue; }
    const w = b.front ? 0.03 : 0.15;
    const sx = still ? 0 : Math.sin(t * 0.35 + b.sway) * w, sz = still ? 0 : Math.cos(t * 0.29 + b.sway) * w;
    const bob = still ? 0 : Math.sin(t * 0.9 + b.sway * 2) * 0.03;
    b.e.setPosition(b.p.x + sx, b.y + bob, b.p.z + sz);
    const rise = Math.min(1, (b.y - b.base) / 0.25 + (b.front ? 1 : 0));    // fade in at the bottom of its rise
    const a = Math.min(rise, 1 - Math.min(1, Math.max(0, (b.y - b.top) / fade)));
    b.m.setParameter('uAlpha', Math.max(0, a));
    if (b.handle) b.handle.enabled = b.popT < 0 && a > 0.5;
  }
  for (const u of S.bursts) {
    if (u.t >= BURST_LIFE) continue;
    u.t += dt;
    u.m.setParameter('uT', u.t);
    if (u.t >= BURST_LIFE) u.e.enabled = false;
  }
}

/** Probe: freeze (balloons back to their seeded start, motion stopped) so frames repeat run to run. */
export function freeze(ctx, on) {
  if (!S) return;
  S.frozen = on;
  if (!on) return;
  let seed = S.seed0;
  S.rr = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * ((seed - 1) / 2147483646); };
  for (const b of S.balloons) place(b, 0.3);
  for (const u of S.bursts) { u.t = 10; u.e.enabled = false; }
  update(ctx, 0);
}

/** Draws each material once, invisibly, during the runtime's warm-up (no shader compile mid-hold). */
export function warmUp(ctx, on) {
  if (!S) return;
  const b = S.balloons[0], u = S.bursts[0];
  if (on) {
    S.warm = b.e.getPosition().clone();
    b.e.setPosition(ctx.worldAt(800, 700, 5)); b.m.setParameter('uAlpha', 0);
    u.e.enabled = true; u.m.setParameter('uT', 5);
  } else {
    if (S.warm) b.e.setPosition(S.warm);
    u.e.enabled = false; u.t = 10;
    update(ctx, 0);
  }
}

/** Probe hooks: the balloons' world centres and radii, and a pop without input. */
export const probe = {
  balloons: () => (S?.balloons ?? []).map((b) => { const p = b.e.getPosition(); return { x: p.x, y: p.y, z: p.z, r: b.R, front: b.front, enabled: b.e.enabled && b.popT < 0, poppable: Boolean(b.handle?.enabled) }; }),
  pops: () => S?.pops ?? 0,
  on: () => Boolean(S?.pop),
  pop: (ctx, i) => { const b = S?.balloons[i]; if (b) pop(ctx, b, null); },
};
