// Concept prototypes: what could stand around the athlete in the helvetica-aqua 360° menu theme.
// IDEAS ONLY. This page runs the real theme (the review copy in ../../theme-demo/aqua-360) in the
// shared menu runtime, then adds extra glass objects through menu.context. The glass is the
// theme's own shader (VS + FS_GLASS from theme/src/shaders.js: sky-photo refraction, fresnel rim,
// sun glint), lit by the theme's own sky textures; reflections use the theme's FS_REFL.
//
//   index.html?concept=a|b|c|d     (&clean hides the on-screen buttons, for screenshots)
//
// Rules for every concept: nothing low in the menu band in front (north ±50°, below ~25°
// elevation), slow spin (one turn per 20-60 s), gentle bob.
import * as pc from 'playcanvas';
import { createMenu, mountVrButton } from '@aerobeat/menu';
import theme from '@aerobeat/theme-helvetica-aqua';
import { VS, FS_GLASS, FS_REFL } from '@aerobeat/theme-helvetica-aqua/shaders.js';
import { torusMesh, sphereMesh } from '@aerobeat/theme-helvetica-aqua/geometry.js';

export const CONCEPTS = {
  a: { title: 'A · Glass cubes', text: 'Rounded clear-glass cubes of mixed sizes float 8–30 m away all round and slowly tumble; a few rest half-sunk in the sea, a few drift overhead.' },
  b: { title: 'B · Trapper Keeper', text: 'An early-CGI mix: cubes, tetrahedra, pyramids, octahedra and tori in clear glass, some pastel-tinted, some with bright neon edges.' },
  c: { title: 'C · Monoliths & arches', text: 'Tall glass slabs and giant half-sunk glass arches (the hero ring’s big cousins) stand in the sea on the horizon behind and to the sides.' },
  d: { title: 'D · Orbits', text: 'Glass bubbles and rings orbit slowly at varied heights; a gyroscope of glass rings turns overhead. Low ones sink into the sea as they pass in front and bubble up again.' },
};

const params = new URLSearchParams(location.search);
const concept = CONCEPTS[params.get('concept')] ? params.get('concept') : 'a';
if (params.has('clean')) document.body.classList.add('clean');

// ---------------------------------------------------------------------------
// The real menu with the real theme (same setup as theme-demo/aqua-360)
// ---------------------------------------------------------------------------
const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const menu = await createMenu({
  pc, canvas: document.getElementById('c'), theme, content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path, coversBase).href,
  nativePixelRatio: location.search.includes('dpr=native'),
});
mountVrButton(menu);
const ctx = menu.context;

// The theme keeps its sky textures private; its sky material (on the runtime's sky sphere) holds them.
const skyMat = menu.app.root.findByName('sky').render.meshInstances[0].material;
const SKY = skyMat.getParameter('uSky')?.data, SKY_LO = skyMat.getParameter('uSkyLo')?.data;

// ---------------------------------------------------------------------------
// Materials: the theme's glass, a tinted variant, its reflection, and a neon edge
// ---------------------------------------------------------------------------
const FS_GLASS_TINT = FS_GLASS.replace('void main(){', 'uniform vec3 uTint;\nvoid main(){')
  .replace('a *= uAlpha;', 'col *= uTint; a = min(1.0, a * mix(1.0, 1.6, step(dot(uTint, vec3(1.0)), 2.95))); a *= uAlpha;');
const FS_EDGE = `
uniform vec3 view_position; uniform vec3 uColor; uniform float uRefl; uniform float uAlpha;
varying vec3 vWorld; varying vec3 vNormal;
void main(){
  float wy = vWorld.y;
  if (uRefl > 0.5 && wy > 0.0) discard;
  vec3 V = normalize(view_position - vWorld);
  float ndv = abs(dot(normalize(vNormal), V));
  vec3 col = mix(uColor, vec3(1.0), 0.35 * pow(ndv, 4.0));   // saturated tube, a hot white core facing you
  float a = uAlpha;
  if (uRefl > 0.5) a *= 0.45 * exp(wy / 3.0);
  else if (wy < 0.0) a *= 0.35 * exp(wy * 1.5);   // under the sea
  gl_FragColor = vec4(col * a, a);
}`;
function shader(name, fs, { blend = 'premul', cull = pc.CULLFACE_BACK, depthWrite = false, params: p = {} } = {}) {
  const m = new pc.ShaderMaterial({ uniqueName: 'aqs-' + name, vertexGLSL: VS, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  m.blendType = blend === 'add' ? pc.BLEND_ADDITIVEALPHA : pc.BLEND_PREMULTIPLIED;
  m.depthTest = true; m.depthWrite = depthWrite; m.cull = cull;
  m.setParameter('uWob', 0); m.setParameter('uAlpha', 1); m.setParameter('uFloor', 0); m.setParameter('uSink', 1);
  if (SKY) { m.setParameter('uSky', SKY); m.setParameter('uSkyLo', SKY_LO ?? SKY); }
  for (const [k, v] of Object.entries(p)) m.setParameter(k, v);
  m.update();
  return m;
}
/** The theme's glass (FS_GLASS, sphere mode, no progress band). base = opacity facing you (ring 0.45, bubbles 0.07). */
const glass = ({ base = 0.3, size = 1, tint = null }) => shader(tint ? 'glass-tint' : 'glass', tint ? FS_GLASS_TINT : FS_GLASS, {
  depthWrite: true,
  params: { uTube: 1, uBand: 0, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: 1, uRefl: 0, uBase: base,
    uPx: 0.03 * Math.max(1, size), uSink: size * 2.2, ...(tint ? { uTint: tint } : {}) },
});
const refl = ({ size = 1 }) => shader('refl', FS_REFL, { cull: pc.CULLFACE_NONE,
  params: { uProg: 0, uMode: 1, uHover: 0, uFade: size * 2.5 } });
const edge = (color, r = false) => shader('edge', FS_EDGE, { cull: pc.CULLFACE_NONE, params: { uColor: color, uRefl: r ? 1 : 0, uAlpha: r ? 0.8 : 1 } });

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
/** A box with rounded edges (so the glass gets the same fresnel rim as the ring), half extents h, edge radius r. */
function roundedBox(hx, hy, hz, r, k = 6) {
  const p = [], n = [], uv = [], idx = [];
  const H = [hx, hy, hz];
  const coords = (h) => {   // dense across the rounded edge, sparse across the flat middle
    const c = [];
    for (let i = 0; i <= k; i++) c.push(-h + r * (1 - Math.cos(i / k * Math.PI / 2)));
    const flat = Math.max(1, Math.round((h - r) / r));
    for (let i = 1; i < 2 * flat; i++) c.push(-(h - r) + (2 * (h - r)) * i / (2 * flat));
    for (let i = k; i >= 0; i--) c.push(h - r * (1 - Math.cos(i / k * Math.PI / 2)));
    return c;
  };
  // faces: [normal axis, sign, u axis, v axis] with u x v = normal
  for (const [a, s, ua, va] of [[0, 1, 1, 2], [0, -1, 2, 1], [1, 1, 2, 0], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 1, 0]]) {
    const cu = coords(H[ua]), cv = coords(H[va]), base = p.length / 3;
    for (let j = 0; j < cv.length; j++) for (let i = 0; i < cu.length; i++) {
      const v = [0, 0, 0]; v[a] = s * H[a]; v[ua] = cu[i]; v[va] = cv[j];
      const inner = v.map((x, ax) => Math.max(-(H[ax] - r), Math.min(H[ax] - r, x)));
      let d = v.map((x, ax) => x - inner[ax]); const L = Math.hypot(...d) || 1; d = d.map((x) => x / L);
      p.push(...inner.map((x, ax) => x + d[ax] * r)); n.push(...d); uv.push(i / (cu.length - 1), j / (cv.length - 1));
    }
    const W = cu.length;
    for (let j = 0; j < cv.length - 1; j++) for (let i = 0; i < W - 1; i++) {
      const q = base + j * W + i;
      idx.push(q, q + 1, q + W + 1, q, q + W + 1, q + W);
    }
  }
  return { mesh: ctx.mesh(p, n, uv, idx), edges: null };
}
/** A flat-faced polyhedron (per-face normals) and its edge list. */
function polyhedron(verts, faces) {
  const p = [], n = [], uv = [], idx = [], edges = new Map();
  const c = verts.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]).map((x) => x / verts.length);
  for (let f of faces) {
    const [A, B, C] = f.map((i) => verts[i]);
    const e1 = B.map((x, i) => x - A[i]), e2 = C.map((x, i) => x - A[i]);
    let N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (N[0] * (A[0] - c[0]) + N[1] * (A[1] - c[1]) + N[2] * (A[2] - c[2]) < 0) { f = [...f].reverse(); N = N.map((x) => -x); }
    const L = Math.hypot(...N); N = N.map((x) => x / L);
    const base = p.length / 3;
    f.forEach((i) => { p.push(...verts[i]); n.push(...N); uv.push(0, 0); });
    for (let i = 1; i < f.length - 1; i++) idx.push(base, base + i, base + i + 1);
    f.forEach((a, i) => { const b = f[(i + 1) % f.length]; edges.set(Math.min(a, b) + ':' + Math.max(a, b), [verts[a], verts[b]]); });
  }
  return { mesh: ctx.mesh(p, n, uv, idx), edges: [...edges.values()] };
}
const SHAPES = {
  cube: () => { const v = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
    return polyhedron(v, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); },
  tetra: () => polyhedron([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => v.map((x) => x * 0.95)), [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]]),
  octa: () => polyhedron([[1.25, 0, 0], [-1.25, 0, 0], [0, 1.25, 0], [0, -1.25, 0], [0, 0, 1.25], [0, 0, -1.25]],
    [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [0, 4, 3], [4, 1, 3], [1, 5, 3], [5, 0, 3]]),
  pyramid: () => polyhedron([[-1, -0.8, -1], [1, -0.8, -1], [1, -0.8, 1], [-1, -0.8, 1], [0, 1.2, 0]],
    [[0, 1, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]]),
};
/** Thin square rods along every edge, one mesh. */
function edgeMesh(edges, w) {
  const p = [], n = [], uv = [], idx = [];
  for (const [a, b] of edges) {
    const d = b.map((x, i) => x - a[i]); const L = Math.hypot(...d); const t = d.map((x) => x / L);
    const ref = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let u = [t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]];
    const uL = Math.hypot(...u); u = u.map((x) => x / uL);
    const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let k = 0; k < 4; k++) {
      const [s1, s2] = corners[k], [r1, r2] = corners[(k + 1) % 4];
      const nn = [0, 1, 2].map((i) => (u[i] * (s1 + r1) + v[i] * (s2 + r2)) / 2);
      const base = p.length / 3;
      for (const [P, S] of [[a, [s1, s2]], [b, [s1, s2]], [b, [r1, r2]], [a, [r1, r2]]]) {
        // extend each rod by w past its ends so corners close
        const ext = P === a ? -w : w;
        p.push(...[0, 1, 2].map((i) => P[i] + t[i] * ext + (u[i] * S[0] + v[i] * S[1]) * w));
        n.push(...nn); uv.push(0, 0);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return ctx.mesh(p, n, uv, idx);
}

// ---------------------------------------------------------------------------
// Objects: placement, spin, bob, reflection in the sea
// ---------------------------------------------------------------------------
let seed = 7 + concept.charCodeAt(0);
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + (b - a) * rnd();
const DEG = Math.PI / 180;
const EYE = 1.6;
/** World position from azimuth (degrees clockwise from north, east = 90), horizontal distance and height. */
const at = (az, dist, y) => new pc.Vec3(Math.sin(az * DEG) * dist, y, -Math.cos(az * DEG) * dist);
const randomAxis = () => new pc.Vec3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize();
const objects = [];
const unit = { sphere: null };
/** Out of the menu band in front: north ±50° below 25° elevation is reserved for the menu. */
function clearOfMenu(p) {
  const az = Math.atan2(p.x, -p.z) / DEG, el = Math.atan2(p.y - EYE, Math.hypot(p.x, p.z)) / DEG;
  return Math.abs(az) > 50 || el > 25;
}
/**
 * Adds one glass object. shape: {mesh, edges}; s: uniform scale; pos: world position (or a function
 * of time for orbits); spin: {axis, period} (s per turn); bob: metres.
 */
function add({ shape, s = 1, scale = null, pos, spin = null, bob = 0.2, base = 0.3, tint = null, neon = null, glint = false, rot = null, reflect = true }) {
  const sc = scale ?? new pc.Vec3(s, s, s);
  const size = Math.max(sc.x, sc.y, sc.z);
  const p0 = typeof pos === 'function' ? pos(0) : pos;
  // only objects near the water get a reflection (high ones would mirror far down in a wavy sea)
  const root = ctx.entity('aqs-obj'), mirror = reflect && p0.y < size * 2.2 + 0.5 ? ctx.entity('aqs-refl') : null;
  const dist = Math.hypot(p0.x, p0.y - EYE, p0.z);
  const order = 20 + 9 * (1 - Math.min(dist, 120) / 120);       // far first, all before the menu targets (30+)
  const g = ctx.entity('glass', root); g.setLocalScale(sc);
  ctx.addRender(g, shape.mesh, glass({ base, size, tint }), order);
  if (mirror) { const gr = ctx.entity('glass', mirror); gr.setLocalScale(sc); ctx.addRender(gr, shape.mesh, refl({ size }), 16 + order / 10); }
  const lineColor = neon ?? (glint ? [0.75, 0.9, 1.0] : null);
  if (lineColor && shape.edges) {
    const w = (neon ? 0.06 : 0.012);
    const em = edgeMesh(shape.edges, w);
    const ln = ctx.entity('edges', root); ln.setLocalScale(sc);
    const m = edge(lineColor); if (!neon) { m.setParameter('uAlpha', 0.4); }
    ctx.addRender(ln, em, m, order + 0.001);
    if (mirror) { const lr = ctx.entity('edges', mirror); lr.setLocalScale(sc); ctx.addRender(lr, em, edge(lineColor, true), 16 + order / 10 + 0.001); }
  }
  const o = { root, mirror, pos, spin, bob, phase: rr(0, 6.283), rot: rot ?? new pc.Quat().setFromEulerAngles(rr(0, 360), rr(0, 360), rr(0, 360)), q: new pc.Quat(), p: new pc.Vec3() };
  objects.push(o);
  return o;
}
const spinQ = new pc.Quat(), mq = new pc.Quat();
function animate(t) {
  for (const o of objects) {
    const p = typeof o.pos === 'function' ? o.pos(t) : o.pos;
    o.p.set(p.x, p.y + Math.sin(t * 0.55 + o.phase) * o.bob, p.z);
    if (o.spin) { spinQ.setFromAxisAngle(o.spin.axis, o.spin.sway ? Math.sin(t / o.spin.period * 6.283 + o.phase) * o.spin.sway : (t / o.spin.period) * 360 + o.phase * 57.3); o.q.mul2(spinQ, o.rot); }
    else o.q.copy(o.rot);
    o.root.setPosition(o.p); o.root.setRotation(o.q);
    if (o.mirror) {   // mirrored in the sea plane y = 0: (x, -y, z), rotation (-x, y, -z, w), y scale -1
      o.mirror.setPosition(o.p.x, -o.p.y, o.p.z);
      mq.set(-o.q.x, o.q.y, -o.q.z, o.q.w); o.mirror.setRotation(mq);
      o.mirror.setLocalScale(1, -1, 1);
    }
  }
}
const slowSpin = () => ({ axis: randomAxis(), period: rr(20, 60) });

// ---------------------------------------------------------------------------
// The concepts
// ---------------------------------------------------------------------------
const BUILD = {
  // A: rounded glass cubes all round, mixed sizes, tumbling.
  a() {
    const cube = roundedBox(1, 1, 1, 0.22);
    const n = 20;
    for (let i = 0; i < n; i++) {
      const az = 60 + (240 * (i + rr(0.15, 0.85))) / n;
      const dist = rr(8, 30), s = 0.35 + (dist - 8) / 22 * 1.4 + rr(-0.15, 0.4);
      const sunk = i % 5 === 2;
      const y = sunk ? s * 0.35 : rr(Math.max(1.2, s * 1.6), 2.5 + dist * 0.3);
      add({ shape: cube, s, pos: at(az, dist, y), spin: sunk ? { axis: new pc.Vec3(0, 1, 0), period: rr(40, 60) } : slowSpin(), bob: sunk ? 0.08 : rr(0.15, 0.4), base: 0.32 });
    }
    // a few overhead (allowed in front too: they sit well above 25 degrees)
    for (const [az, dist, y, s] of [[-20, 9, 16, 1.1], [35, 12, 20, 1.6], [150, 5, 14, 0.8], [250, 7, 18, 1.2], [90, 3, 22, 1.4]])
      add({ shape: cube, s, pos: at(az, dist, y), spin: slowSpin(), bob: 0.3, base: 0.32 });
  },
  // B: Trapper Keeper mix, some pastel glass, some neon-edged.
  b() {
    const shapes = { cube: SHAPES.cube(), tetra: SHAPES.tetra(), octa: SHAPES.octa(), pyramid: SHAPES.pyramid(), rcube: roundedBox(1, 1, 1, 0.2) };
    const torus = { mesh: torusMesh(ctx.mesh, 1, 0.32, 64, 20), edges: null };
    const kinds = ['cube', 'tetra', 'torus', 'octa', 'pyramid', 'rcube'];
    const PASTEL = [[1.0, 0.72, 0.88], [0.82, 0.74, 1.0], [0.70, 1.0, 0.86], [1.0, 0.95, 0.66], [1.0, 0.80, 0.66]];
    const NEON = [[1.0, 0.25, 0.85], [0.2, 0.95, 1.0], [1.0, 0.9, 0.2], [0.55, 1.0, 0.25], [0.65, 0.4, 1.0]];
    const n = 22;
    for (let i = 0; i < n; i++) {
      const kind = kinds[i % kinds.length];
      const az = 60 + (240 * (i + rr(0.15, 0.85))) / n;
      const dist = rr(8, 28), s = 0.45 + (dist - 8) / 20 * 1.3 + rr(-0.1, 0.35);
      const y = i % 7 === 3 ? s * 0.4 : rr(Math.max(1.3, s * 1.7), 2.5 + dist * 0.32);
      const style = i % 3;   // 0 clear, 1 pastel, 2 neon edge
      const shape = kind === 'torus' ? torus : shapes[kind];
      add({ shape, s, pos: at(az, dist, y), spin: slowSpin(), bob: rr(0.15, 0.4), base: kind === 'torus' ? 0.4 : style === 2 ? 0.16 : 0.28,
        tint: style === 1 || (style === 2 && kind === 'torus') ? PASTEL[i % PASTEL.length] : null,
        neon: style === 2 ? NEON[i % NEON.length] : null, glint: style !== 2 });
    }
    const over = [['octa', -15, 8, 17, 1.3, 2], ['torus', 40, 10, 21, 1.8, 1], ['tetra', 170, 6, 15, 1.0, 2], ['cube', 260, 8, 19, 1.2, 1], ['pyramid', 100, 4, 23, 1.5, 2]];
    over.forEach(([kind, az, dist, y, s, style], i) => add({ shape: kind === 'torus' ? torus : shapes[kind], s, pos: at(az, dist, y), spin: slowSpin(), bob: 0.3,
      base: 0.3, tint: style === 1 ? PASTEL[i] : null, neon: style === 2 ? NEON[i] : null, glint: style !== 2 }));
  },
  // C: monolith slabs and big half-sunk arches on the horizon behind and to the sides.
  c() {
    const slabs = [[100, 40, 3.2, 9.0], [126, 34, 2.6, 6.5], [150, 44, 4.0, 12.5], [180, 38, 3.4, 10.0], [208, 46, 4.2, 13.5], [234, 35, 2.8, 7.0], [258, 41, 3.2, 9.5]];
    for (const [az, dist, hw, hh] of slabs) {
      const shape = roundedBox(hw, hh, 0.7, 0.5, 5);
      // facing the athlete, swaying slowly on its vertical axis so the sun glint sweeps across
      add({ shape, s: 1, pos: at(az, dist, hh - 1.2), spin: { axis: new pc.Vec3(0, 1, 0), period: rr(40, 60), sway: 35 }, bob: 0,
        rot: new pc.Quat().setFromEulerAngles(0, -az, 0), base: 0.36 });
    }
    // arches: tori standing in the sea, centre on the water line, so half shows (the hero ring's cousins)
    for (const [az, dist, R, tube] of [[78, 55, 11, 1.1], [165, 70, 18, 1.6], [285, 55, 11, 1.1], [222, 30, 6, 0.6], [128, 26, 4.5, 0.5]]) {
      const shape = { mesh: torusMesh(ctx.mesh, R, tube, 160, 24), edges: null };
      add({ shape, s: 1, pos: at(az, dist, -R * 0.12), spin: null, bob: 0, rot: new pc.Quat().setFromEulerAngles(0, -az, 0), base: 0.45 });
    }
    // and a few small cubes bobbing at their feet, for scale
    const cube = roundedBox(1, 1, 1, 0.22);
    for (const [az, dist, s] of [[140, 22, 0.7], [195, 18, 0.5], [245, 25, 0.9], [110, 16, 0.45]])
      add({ shape: cube, s, pos: at(az, dist, s * 0.4), spin: { axis: new pc.Vec3(0, 1, 0), period: rr(30, 50) }, bob: 0.08, base: 0.32 });
  },
  // D: orbiting bubbles and rings, a gyroscope of rings overhead.
  d() {
    unit.sphere = { mesh: sphereMesh(ctx.mesh), edges: null };
    const ring = (R, tube) => ({ mesh: torusMesh(ctx.mesh, R, tube, 128, 18), edges: null });
    const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    // An orbit around the athlete. Low ones (in the menu band when in front) sink into the sea
    // as they come round to the front and bubble up again behind.
    const orbit = (az0, dist, y, period, size) => {
      const low = Math.atan2(y - EYE, dist) / DEG < 28;
      return (t) => {
        const az = az0 + (t / period) * 360;
        const a = (((az + 180) % 360) + 360) % 360 - 180;
        const k = low ? smooth(70, 52, Math.abs(a)) : 0;
        return at(az, dist, y * (1 - k) - size * 2.6 * k);
      };
    };
    const n = 20;
    for (let i = 0; i < n; i++) {
      const dist = rr(9, 24), y = i % 3 === 0 ? rr(9, 18) : rr(1.8, 6.5), s = rr(0.8, 2.2);
      const period = rr(80, 140) * (i % 2 ? 1 : -1);
      add({ shape: unit.sphere, s, pos: orbit(60 + i * (240 / n) + rr(0, 10), dist, y, period, s), bob: rr(0.2, 0.5), base: 0.12 });
    }
    for (let i = 0; i < 7; i++) {
      const dist = rr(11, 20), y = rr(3, 12), R = rr(1.6, 2.8);
      add({ shape: ring(1, 0.16), s: R, pos: orbit(70 + i * 37, dist, y, rr(90, 150), R), spin: slowSpin(), bob: 0.3, base: 0.45 });
    }
    // gyroscope overhead: three nested rings turning on different axes
    const top = at(0, 0, 20);
    [[6, 0.32, [1, 0, 0], 40], [4.8, 0.28, [0, 0, 1], 30], [3.7, 0.24, [1, 0, 1], 24]].forEach(([R, tube, ax, period]) =>
      add({ shape: ring(R, tube), s: 1, pos: top, spin: { axis: new pc.Vec3(...ax).normalize(), period }, bob: 0.4, base: 0.45, rot: new pc.Quat() }));
    add({ shape: unit.sphere, s: 1.6, pos: top, bob: 0.4, base: 0.07 });
    // a slow halo ring, high behind
    add({ shape: ring(9, 0.4), s: 1, pos: at(180, 16, 26), spin: { axis: new pc.Vec3(0, 1, 0), period: 60 }, bob: 0.5, base: 0.45,
      rot: new pc.Quat().setFromEulerAngles(70, 0, 0) });
  },
};
BUILD[concept]();
// sanity: every static placement stays out of the menu band
for (const o of objects) if (typeof o.pos !== 'function' && !clearOfMenu(o.pos)) console.warn('aqua-surroundings: object in the menu band', o.pos.toString());
menu.app.on('update', () => animate(ctx.time));
animate(ctx.time);

// ---------------------------------------------------------------------------
// Page UI: concept buttons, look buttons (screens only; in VR just turn your head)
// ---------------------------------------------------------------------------
const row = document.getElementById('concepts');
for (const id of Object.keys(CONCEPTS)) {
  const b = document.createElement('button'); b.textContent = id.toUpperCase(); b.title = CONCEPTS[id].title;
  if (id === concept) b.className = 'on';
  b.onclick = (e) => { e.stopPropagation(); const q = new URLSearchParams(location.search); q.set('concept', id); location.search = q.toString(); };
  row.appendChild(b);
}
const cam = ctx.camera, home = cam.getLocalEulerAngles().clone();
const lookRow = document.getElementById('look');
for (const [label, pitch, yaw] of [['Front', home.x, 0], ['Right (E)', 0, -90], ['Behind (S)', 0, 180], ['Left (W)', 0, 90], ['Up', 80, 0]]) {
  const b = document.createElement('button'); b.textContent = label;
  b.onclick = (e) => { e.stopPropagation(); if (!menu.xr.active) cam.setLocalEulerAngles(pitch, yaw, 0); };
  lookRow.appendChild(b);
}
document.getElementById('blurb').innerHTML = `<b>${CONCEPTS[concept].title}</b>${CONCEPTS[concept].text}`;

window.__menu = menu;
window.__concept = concept;
window.__compReady = true;
