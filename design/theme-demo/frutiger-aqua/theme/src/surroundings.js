// What surrounds the athlete (approved concept B, "Trapper Keeper"; prototype in aerobeat-web-assembly
// design/theme-concepts/aqua-surroundings): clear glass cubes, tetrahedra, pyramids, octahedra and
// tori float 8-30 m away all round, slowly tumbling and bobbing. About a third are pastel-tinted
// glass and a third have saturated neon edges; a few rest half-sunk in the sea, a few drift
// overhead. They use the theme's own glass shader, so they match the hero ring.
//
// And a few clear glass bubbles rise slowly out of the sea 3-12 m around the athlete. The athlete can
// pop them (the runtime owns the input: ctx.addPoppable calls onPop on a click or tap, a webcam wrist
// or a VR trigger/pinch press); this module only draws the pop: the film tears open from the hit
// point to a bright crescent (0.12 s), then a ring of droplets drifts outward and fades with a faint
// expanding ring (REFERENCE.md "Bubble pop" in design/theme-concepts/frutiger-aero-panels).
//
// The athlete can spin the shapes (Derrick's "spin" verb): each one within reach is registered with
// ctx.verbs.spin, and the runtime owns the input (mouse or touch flick, webcam wrist swipe, VR squeeze)
// and turns it with inertia. The runtime turns a child entity (`turn`) under the shape's root, so it
// composes with the scripted tumble on the root instead of fighting it; while a shape is held or still
// coasting, its tumble eases to a stop, and it eases back in once the spin has died down.
//
// No shape enters the menu area in front (north +-50 degrees below 25 degrees elevation), so the
// 16:10 design view keeps the menu as it was; very wide windows (32:9) and VR show the shapes at the
// sides. Two small bubbles rise in the open water between the domes in front, so flat screens (mouse,
// webcam wrists) have something to pop too; the rest rise all round outside the menu area.
// Light for Quest 2/3: 28 shapes and 12 bubbles, placement seeded (stable screenshots), no allocation
// per frame, sea reflections only for the shapes near the water. The shapes are batched: all their
// glass is one static mesh, their edges another, and their sea reflections two more (4 draw calls in
// all, not about 60). Each shape keeps its own entities (root: position, bob, tumble; turn: the
// runtime's spin), and the vertex shader places its part of the batch from their world transforms
// every frame (VS_SHAPES in shaders.js).
import { VS_SHAPES, FS_SHAPE_GLASS, FS_SHAPE_REFL, FS_SHAPE_EDGE, SHAPES_MAX, FS_BUBBLE, VS_BURST, FS_BURST } from './shaders.js';
import { SOLIDS, edgeMesh, sphereMesh } from './geometry.js';

const DEG = Math.PI / 180;
const EYE = 1.6;
const PASTEL = [[1.0, 0.72, 0.88], [0.82, 0.74, 1.0], [0.70, 1.0, 0.86], [1.0, 0.95, 0.66], [1.0, 0.80, 0.66]];
const NEON = [[1.0, 0.25, 0.85], [0.2, 0.95, 1.0], [1.0, 0.9, 0.2], [0.55, 1.0, 0.25], [0.65, 0.4, 1.0]];
const BUBBLES = 12, FRONT = 2, BURSTS = 4, DROPS = 32;
const POP_TEAR = 0.12, BURST_LIFE = 0.8;
const ORDER_BURST = 110;   // after the targets (30-70), before the theme's droplets (120)
// Spin: bounding radius of each solid (unit size, see SOLIDS in geometry.js), the slow-down after a
// flick (per second), the spin below which a shape counts as still again (rad/s), and how fast its own
// tumble eases out and back in (time constant, s).
const BOUND = { cube: 1.74, rcube: 1.66, tetra: 1.65, octa: 1.25, pyramid: 1.63, torus: 1.32 };
const SPIN_FRICTION = 1.5, SPIN_STILL = 0.05, TUMBLE_EASE = 0.6;

/** True when a point is clear of the menu area in front (north +-50 deg, below 25 deg elevation). */
export function clearOfMenu(x, y, z) {
  const az = Math.atan2(x, -z) / DEG, el = Math.atan2(y - EYE, Math.hypot(x, z)) / DEG;
  return Math.abs(az) > 50 || el > 25;
}

let S = null;   // this module's state, rebuilt by build() (a theme can load into a new menu)

/**
 * Builds the shapes and bubbles. `material(ctx, name, fs, opts)` is the theme's material helper
 * (sky textures bound); `ripple(x, z, r0, r1, life, strength, width)` draws a ring on the sea.
 */
export function build(ctx, { material, ripple }) {
  const { pc } = ctx;
  let seed = 7 + 'b'.charCodeAt(0);   // the prototype's concept-B seed
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();
  const at = (az, dist, y) => new pc.Vec3(Math.sin(az * DEG) * dist, y, -Math.cos(az * DEG) * dist);
  const randomAxis = () => new pc.Vec3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize();
  const slowSpin = () => ({ axis: randomAxis(), period: rr(20, 60) });   // the scripted tumble
  S = { shapes: [], bubbles: [], bursts: [], mats: [], ripple, rnd, rr, q: new pc.Quat(), v: new pc.Vec3(), v2: new pc.Vec3(), up: new pc.Vec3(0, 1, 0) };

  // Meshes, once: each solid, and its edge rods (neon, and thin glints on clear glass).
  // (raw geometry: they are batched below, see buildBatches)
  const raw = (p, n, uv, idx) => ({ p, n, uv, idx });
  const kinds = {};
  for (const k of Object.keys(SOLIDS)) {
    const s = SOLIDS[k](raw);
    kinds[k] = { mesh: s.mesh, neon: s.edges && edgeMesh(raw, s.edges, 0.06), glint: s.edges && edgeMesh(raw, s.edges, 0.012) };
  }

  /**
   * One shape: root (position, bob and the scripted tumble) > turn (the runtime's spin, when
   * `spinnable`). It has no render of its own: its glass and edges (and, near the water, their sea
   * reflection) are parts of the batched meshes, placed from turn's world transform each frame.
   */
  const add = ({ kind, s, pos, spin, bob, base, tint = null, neon = null, glint = false, spinnable = true }) => {
    const root = ctx.entity('aqs-shape');
    const turn = ctx.entity('aqs-spin', root);
    const mirror = pos.y < s * 2.2 + 0.5;    // near the water: it has a reflection in the sea
    const lines = neon ? 'neon' : glint ? 'glint' : null;
    const part = { kind, s, base, tint: tint ?? [1, 1, 1], lines, edgeColor: neon ?? [0.75, 0.9, 1.0], edgeAlpha: neon ? 1 : 0.4,
      dist: Math.hypot(pos.x, pos.y - EYE, pos.z) };
    const o = { root, turn, mirror, part, pos, tumble: spin, bob, phase: rr(0, 6.283), radius: BOUND[kind] * s,
      rot: new pc.Quat().setFromEulerAngles(rr(0, 360), rr(0, 360), rr(0, 360)), tumbleQ: new pc.Quat(), p: new pc.Vec3(),
      clock: 0, rate: 1, held: false, coastUntil: -1, handle: null, peak: 0 };
    // Spin (runtime input and inertia): its own tumble pauses while it is held or coasting (see update).
    if (spinnable && typeof ctx.verbs?.spin === 'function') {
      o.handle = ctx.verbs.spin(turn, { radius: o.radius, axis: 'free', friction: SPIN_FRICTION,
        onSpin: ({ angularVelocity: w }) => { o.held = true; o.peak = Math.max(o.peak, Math.hypot(w.x, w.y, w.z)); },
        onRelease: ({ angularVelocity: w }) => {
          o.held = false;
          const k = Math.hypot(w.x, w.y, w.z);   // it slows as k * exp(-friction * t): still after this long
          o.coastUntil = ctx.time + (k > SPIN_STILL ? Math.log(k / SPIN_STILL) / SPIN_FRICTION : 0);
          S.spins = (S.spins ?? 0) + 1;
        } });
    }
    S.shapes.push(o);
  };

  // All round, behind and to the sides (azimuth 60-300); every seventh rests half-sunk in the sea.
  const ring = ['cube', 'tetra', 'torus', 'octa', 'pyramid', 'rcube'];
  const n = 21;
  for (let i = 0; i < n; i++) {
    const kind = ring[i % ring.length];
    const az = 60 + (240 * (i + rr(0.15, 0.85))) / n;
    const dist = rr(8, 28), s = 0.45 + (dist - 8) / 20 * 1.3 + rr(-0.1, 0.35);
    const y = i % 7 === 3 ? s * 0.4 : rr(Math.max(1.3, s * 1.7), 2.5 + dist * 0.32);
    const style = i % 3;   // 0 clear, 1 pastel, 2 neon edges
    add({ kind, s, pos: at(az, dist, y), spin: slowSpin(), bob: rr(0.15, 0.4), base: kind === 'torus' ? 0.4 : style === 2 ? 0.16 : 0.28,
      tint: style === 1 || (style === 2 && kind === 'torus') ? PASTEL[i % PASTEL.length] : null,
      neon: style === 2 ? NEON[i % NEON.length] : null, glint: style !== 2 });
  }
  // Two just outside the menu area, so very wide windows (32:9) see glass at their edges.
  add({ kind: 'octa', s: 1.2, pos: at(51, 15, 2.6), spin: slowSpin(), bob: 0.25, base: 0.28, tint: PASTEL[1], glint: true });
  add({ kind: 'cube', s: 0.95, pos: at(-51, 16, 3.0), spin: slowSpin(), bob: 0.3, base: 0.16, neon: NEON[1] });
  // A few overhead (allowed in front too: they are well above 25 degrees). Out of reach (15-23 m up),
  // so they are not spinnable.
  for (const [kind, az, dist, y, s, style] of [['octa', -15, 8, 17, 1.3, 2], ['torus', 40, 10, 21, 1.8, 1], ['tetra', 170, 6, 15, 1.0, 2], ['cube', 260, 8, 19, 1.2, 1], ['pyramid', 100, 4, 23, 1.5, 2]]) {
    const i = S.shapes.length % 5;
    add({ kind, s, pos: at(az, dist, y), spin: slowSpin(), bob: 0.3, base: 0.3, spinnable: false,
      tint: style === 1 ? PASTEL[i] : null, neon: style === 2 ? NEON[i] : null, glint: style !== 2 });
  }

  buildBatches(ctx, material, kinds);

  // Bubbles: one low-poly sphere, each with its own film material (pop state) and a runtime poppable.
  const sphere = sphereMesh(ctx.mesh, 14, 22);
  for (let i = 0; i < BUBBLES; i++) {
    const e = ctx.entity('aqs-bubble');
    const m = material(ctx, 'bubble', FS_BUBBLE, { cull: pc.CULLFACE_BACK, params: { uPopT: -1, uPopDir: [1, 0, 0], uSeed: rnd() } });
    ctx.addRender(e, sphere, m, 29);
    const front = i < FRONT;
    const b = { e, m, handle: null, front, p: new pc.Vec3(), R: front ? rr(0.09, 0.12) : rr(0.22, 0.42), speed: 0.2, top: 3, y: 0, sway: 0, popT: -1, wait: 0, wet: true, popDir: new Float32Array(3) };
    place(b, rr(0, 1));
    b.handle = typeof ctx.addPoppable === 'function' ? ctx.addPoppable(e, { radius: b.R, onPop: (hit) => { S.pops = (S.pops ?? 0) + 1; pop(ctx, b, hit?.point ?? null); } }) : null;
    S.bubbles.push(b);
  }
  // Pop bursts: one static mesh (32 droplets on a unit ring and the faint expanding ring), placed in the
  // vertex shader from the time since the pop; a few pooled entities.
  const p = [], nn = [], uv = [], idx = [];
  const quad = (pos, nrm) => { const b = p.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push(...pos); nn.push(...nrm); uv.push(u, v); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let k = 0; k < DROPS; k++) {
    const big = rnd() < 0.15 ? 0.04 : 0;
    quad([(k / DROPS) * Math.PI * 2 + rnd() * 0.2, 1 + (rnd() - 0.5) * 0.12, 0.03 + rnd() * 0.05 + big], [k % 4, 0.42 + rnd() * 0.22, 0]);
  }
  quad([0, 0, 0], [0, 1, 1]);
  const burstMesh = ctx.mesh(p, nn, uv, idx);
  for (let i = 0; i < BURSTS; i++) {
    const e = ctx.entity('aqs-burst');
    const m = new pc.ShaderMaterial({ uniqueName: 'ha-burst', vertexGLSL: VS_BURST, fragmentGLSL: FS_BURST,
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

/**
 * The batched shapes: one static mesh per material (glass; edges; and for the shapes near the water,
 * their glass and edges again as the sea reflection). Shapes go far to near in each mesh, so the
 * nearer glass draws over the farther, as with one draw per shape. Every vertex carries its shape's
 * index and per-shape values (aShape, aExtra; see VS_SHAPES).
 */
function buildBatches(ctx, material, kinds) {
  const { pc, device } = ctx;
  if (S.shapes.length > SHAPES_MAX) throw new Error(`surroundings: ${S.shapes.length} shapes, the batch holds ${SHAPES_MAX}`);
  S.shapePos = new Float32Array(SHAPES_MAX * 4);
  S.shapeRot = new Float32Array(SHAPES_MAX * 4);
  const order = S.shapes.map((o, i) => i).sort((a, b) => S.shapes[b].part.dist - S.shapes[a].part.dist);
  // geom(o) -> raw geometry; shape(o, i) -> [aShape (4), aExtra (4)] for its vertices
  const batch = (pick, geom, values) => {
    const p = [], n = [], uv = [], idx = [], a = [], e = [];
    for (const i of order) {
      const o = S.shapes[i];
      if (!pick(o)) continue;
      const g = geom(o), base = p.length / 3, [va, ve] = values(o, i);
      p.push(...g.p); n.push(...g.n); uv.push(...g.uv);
      for (const k of g.idx) idx.push(base + k);
      for (let v = 0; v < g.p.length / 3; v++) { a.push(...va); e.push(...ve); }
    }
    if (!idx.length) return null;
    const m = new pc.Mesh(device);
    m.setPositions(p); m.setNormals(n); m.setUvs(0, uv);
    m.setVertexStream(pc.SEMANTIC_ATTR8, a, 4); m.setVertexStream(pc.SEMANTIC_ATTR9, e, 4);
    m.setIndices(idx); m.update();
    return m;
  };
  const attributes = { aShape: pc.SEMANTIC_ATTR8, aExtra: pc.SEMANTIC_ATTR9 };
  const shapeParams = { 'uShapePos[0]': S.shapePos, 'uShapeRot[0]': S.shapeRot };
  const add = (name, mesh, fs, drawOrder, params, opts = {}) => {
    if (!mesh) return;
    const m = material(ctx, name, fs, { vs: VS_SHAPES, attributes, params: { ...shapeParams, ...params }, ...opts });
    S.mats.push([m, 1]);
    const e = ctx.entity(name);
    const mi = ctx.addRender(e, mesh, m, drawOrder);
    mi.cull = false;     // the shader places it: the mesh's own bounds are not where it draws
  };
  const glassVals = (o, i) => { const q = o.part; return [[i, q.base, 0.03 * Math.max(1, q.s), q.s * 2.2], [...q.tint, 1]]; };
  const reflVals = (o, i) => [[i, o.part.s * 2.5, 0, 0], [0, 0, 0, 0]];
  const edgeVals = (alpha) => (o, i) => [[i, 0, 0, 0], [...o.part.edgeColor, alpha ?? o.part.edgeAlpha]];
  const glassGeom = (o) => kinds[o.part.kind].mesh, edgeGeom = (o) => kinds[o.part.kind][o.part.lines];
  const hasLines = (o) => Boolean(o.part.lines && kinds[o.part.kind][o.part.lines]);
  // far first, all before the menu targets (30+); reflections after the sea's own (15)
  add('aqs-glass', batch(() => true, glassGeom, glassVals), FS_SHAPE_GLASS, 20,
    { uTube: 1, uBand: 0, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: 1, uRefl: 0, uFloor: 0, uMirror: 0 },
    { depthWrite: true, cull: pc.CULLFACE_BACK });
  add('aqs-edges', batch(hasLines, edgeGeom, edgeVals()), FS_SHAPE_EDGE, 28.9, { uRefl: 0, uMirror: 0 });   // before the bubbles (29)
  // the reflection flips y, so its faces turn inside out: draw both sides (as the mirror entity with -1 y scale did)
  add('aqs-refl', batch((o) => o.mirror, glassGeom, reflVals), FS_SHAPE_REFL, 16, { uProg: 0, uMode: 1, uHover: 0, uFloor: 0, uMirror: 1 });
  add('aqs-edges-refl', batch((o) => o.mirror && hasLines(o), edgeGeom, edgeVals(0.8)), FS_SHAPE_EDGE, 16.5, { uRefl: 1, uMirror: 1 });
}

/** Copies every shape's world transform (its spin entity: tumble and the runtime's spin) into the batch uniforms. */
function writeShapes() {
  const P = S.shapePos, R = S.shapeRot;
  S.shapes.forEach((o, i) => {
    const p = o.turn.getPosition(), r = o.turn.getRotation(), j = i * 4;
    P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; P[j + 3] = o.part.s;
    R[j] = r.x; R[j + 1] = r.y; R[j + 2] = r.z; R[j + 3] = r.w;
  });
}

/** A bubble (re)starts at a new seeded spot, rising out of the sea; `k` is how far along its rise it begins. */
function place(b, k = 0) {
  const { rr } = S;
  // most rise all round outside the menu area; FRONT small ones rise in the open water between the
  // domes in front (flat views see them there) and fade out low, well below the targets
  const az = (b.front ? rr(1, 9) : rr(55, 305)) * DEG, dist = b.front ? rr(5.5, 8) : rr(3, 12);
  b.p.set(Math.sin(az) * dist, 0, -Math.cos(az) * dist);
  b.speed = b.front ? rr(0.07, 0.11) : rr(0.14, 0.26); b.top = b.front ? rr(0.35, 0.55) : rr(2.2, 4.8); b.sway = rr(0, 6.283);
  b.y = -b.R * 1.2 + k * (b.top + b.R * 1.2);
  b.wet = b.y < 0; b.popT = -1; b.wait = 0;
  b.m.setParameter('uPopT', -1);
  b.e.setLocalScale(b.R, b.R, b.R);
  b.e.enabled = true;
  if (b.handle) b.handle.enabled = true;
}

/** The runtime's onPop: tear the film from the hit side, then the droplet burst. */
function pop(ctx, b, point) {
  if (b.popT >= 0 || !b.e.enabled) return;
  if (b.handle) b.handle.enabled = false;
  const c = b.e.getPosition(), f = S.v, d = S.v2;
  f.sub2(c, ctx.headPosition).normalize();
  const burst = S.bursts.find((x) => x.t >= BURST_LIFE) ?? S.bursts[0];
  // the plane facing the athlete: right = normalize(f x worldUp), up = right x f
  const right = burst.r, up = burst.u;
  let rx = -f.z, rz = f.x; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
  right[0] = rx; right[1] = 0; right[2] = rz;
  up[0] = -rz * f.y; up[1] = rz * f.x - rx * f.z; up[2] = rx * f.y;
  // the hit direction across that plane, from the centre to where it was struck (default: up-left)
  if (point) { d.sub2(point, c); const a = d.dot(f); d.set(d.x - f.x * a, d.y - f.y * a, d.z - f.z * a); } else d.set(0, 0, 0);
  if (d.length() < b.R * 0.1) d.set(-0.6 * rx + 0.4 * up[0], 0.4 * up[1], -0.6 * rz + 0.4 * up[2]);
  d.normalize();
  b.popDir[0] = d.x; b.popDir[1] = d.y; b.popDir[2] = d.z;
  b.m.setParameter('uPopDir', b.popDir);
  b.popT = 0;
  burst.c[0] = c.x; burst.c[1] = c.y; burst.c[2] = c.z;
  burst.t = 0; burst.e.enabled = true;
  burst.m.setParameter('uR', b.R); burst.m.setParameter('uT', 0);
  burst.m.setParameter('uCentre', burst.c); burst.m.setParameter('uRight', right); burst.m.setParameter('uUp', up);
  // popped just above the sea, it splashes a ripple onto the water
  if (c.y < b.R * 3) S.ripple(c.x, c.z, b.R * 0.4, b.R * 3.2, 1.0, 0.9, 0.06);
}

/**
 * Per frame: tumble and bob the shapes (and their reflections), rise and pop the bubbles.
 * The tumble runs on its own clock, which slows to a stop while the athlete holds a shape or it is
 * still coasting from a spin, and speeds up again (eased, TUMBLE_EASE) once the spin has died down.
 * The runtime's spin lives on the child `turn` and is left alone here.
 */
export function update(ctx, dt) {
  if (!S) return;
  const t = ctx.time, still = ctx.reduced, { q } = S, ease = 1 - Math.exp(-dt / TUMBLE_EASE);
  for (const o of S.shapes) {
    o.rate += ((o.held || t < o.coastUntil ? 0 : 1) - o.rate) * ease;
    o.clock += dt * o.rate;
    o.p.set(o.pos.x, o.pos.y + (still ? 0 : Math.sin(t * 0.55 + o.phase) * o.bob), o.pos.z);
    o.tumbleQ.setFromAxisAngle(o.tumble.axis, still ? o.phase * 57.3 : (o.clock / o.tumble.period) * 360 + o.phase * 57.3);
    q.mul2(o.tumbleQ, o.rot);
    o.root.setPosition(o.p); o.root.setRotation(q);
  }
  writeShapes();
  for (const b of S.bubbles) {
    if (b.popT >= 0) {
      b.popT += dt;
      b.m.setParameter('uPopT', b.popT);
      if (b.popT > POP_TEAR) { b.popT = -1; b.e.enabled = false; b.wait = S.rr(2.5, 5); b.m.setParameter('uPopT', -1); continue; }
    } else if (!b.e.enabled) {
      b.wait -= dt;
      if (b.wait <= 0) place(b, 0);
      continue;
    }
    if (!still) b.y += b.speed * dt;
    const fade = b.front ? 0.3 : 0.9;
    if (b.y > b.top + fade) { place(b, 0); continue; }   // faded out at the top: start again out of the sea
    const w = b.front ? 0.04 : 0.12;
    const sx = still ? 0 : Math.sin(t * 0.45 + b.sway) * w, sz = still ? 0 : Math.cos(t * 0.37 + b.sway) * w;
    b.e.setPosition(b.p.x + sx, b.y, b.p.z + sz);
    b.m.setParameter('uAlpha', 1 - Math.min(1, Math.max(0, (b.y - b.top) / fade)));
    const wet = b.y < 0;
    if (wet !== b.wet && ctx.readyAt >= 0) S.ripple(b.p.x + sx, b.p.z + sz, b.R * 0.3, b.R * 2.6, 1.2, 0.8, 0.05);
    b.wet = wet;
    if (b.handle) b.handle.enabled = b.popT < 0 && b.y > -b.R * 0.3 && b.y < b.top + fade * 0.5;
  }
  for (const u of S.bursts) {
    if (u.t >= BURST_LIFE) continue;
    u.t += dt;
    u.m.setParameter('uT', u.t);
    if (u.t >= BURST_LIFE) u.e.enabled = false;
  }
}

/**
 * Draws each surroundings material once, invisibly, during the runtime's warm-up, so no shader
 * compiles when the athlete first turns round in VR (the shapes at the sides are off screen on flat views).
 */
export function warmUp(ctx, on) {
  if (!S) return;
  const pos = S.v.copy(ctx.worldAt(800, 700, 5));
  if (on) {
    S.warm = [];
    // the batched shapes are always drawn (one mesh each, never culled): alpha 0 is enough
    const b = S.bubbles[0]; S.warm.push([b.e, b.e.getPosition().clone()]); b.e.setPosition(pos);
    for (const [m] of S.mats) m.setParameter('uAlpha', 0);
    b.m.setParameter('uAlpha', 0);
    const u = S.bursts[0]; u.e.enabled = true; u.c[0] = pos.x; u.c[1] = pos.y; u.c[2] = pos.z; u.m.setParameter('uT', 5);
  } else {
    for (const [e, p] of S.warm ?? []) e.setPosition(p);
    for (const [m, a] of S.mats) m.setParameter('uAlpha', a);
    S.warm = null;
    const u = S.bursts[0]; u.e.enabled = false; u.t = 10;
    update(ctx, 0);
  }
}

/**
 * Probe hooks (tools/env-shots.mjs, pop.mjs, spin.mjs): the bubbles' world centres and radii, a pop
 * without input, and the shapes: centre, grab radius, whether spinnable, the spin entity's world and
 * local rotation [x, y, z, w], the tumble (rate 0..1: paused while held or coasting), and the fastest
 * spin the runtime reported for it (onSpin, rad/s).
 */
export const probe = {
  shapes: () => (S?.shapes ?? []).map((o) => {
    const p = o.turn.getPosition(), w = o.turn.getRotation(), l = o.turn.getLocalRotation();
    return { x: p.x, y: p.y, z: p.z, r: o.radius, spinnable: Boolean(o.handle), held: o.held, rate: o.rate, peak: o.peak,
      q: [w.x, w.y, w.z, w.w], local: [l.x, l.y, l.z, l.w], mirror: Boolean(o.mirror) };
  }),
  spins: () => S?.spins ?? 0,
  bubbles: () => (S?.bubbles ?? []).map((b) => { const p = b.e.getPosition(); return { x: p.x, y: p.y, z: p.z, r: b.R, enabled: b.e.enabled && b.popT < 0 }; }),
  pop: (ctx, i, point = null) => { const b = S?.bubbles[i]; if (b) pop(ctx, b, point); },
};
