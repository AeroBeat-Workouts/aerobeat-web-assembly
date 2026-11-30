// The monorail as a low-poly mesh built in code: a white sweeping deck on forked pylons,
// receding across the lagoon, and a glossy white/aqua three-car train gliding along it, each
// with a faint mirror image in the water. The deck follows the same screen curve as the painted
// bridge it replaces (scenery.js deckRow / waterRow), lifted into the world through the camera,
// so the composition is unchanged. A few thousand triangles, one unlit shader (FS_SOLID).
// Fallback: ?mesh=off (or <meta name="aerobeat-mesh" content="off">) keeps the monorail card
// or the painting.
import { deckRow, deckTh, pierH, waterRow, railU } from './scenery.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** 'on' (default) or 'off', from ?mesh=... or <meta name="aerobeat-mesh">. */
export function meshMode() {
  const q = globalThis.location ? new URLSearchParams(globalThis.location.search).get('mesh') : null;
  return q ?? globalThis.document?.querySelector('meta[name="aerobeat-mesh"]')?.content ?? 'on';
}

/** Smooth vertex normals from the triangles. */
function normals(p, idx) {
  const n = new Array(p.length).fill(0);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
  }
  for (let k = 0; k < n.length; k += 3) {
    const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
    n[k] /= l; n[k + 1] /= l; n[k + 2] /= l;
  }
  return n;
}
/** Rings of equal vertex count joined into a closed tube (each ring a list of [x, y, z]); uv.y per vertex from vOf. */
function loft(G, rings, vOf = () => 0) {
  const i0 = G.p.length / 3, m = rings[0].length;
  rings.forEach((ring, r) => ring.forEach((q, j) => { G.p.push(...q); G.uv.push(r / (rings.length - 1), vOf(j)); }));
  for (let r = 0; r < rings.length - 1; r++) for (let j = 0; j < m; j++) {
    const a = i0 + r * m + j, b = i0 + r * m + (j + 1) % m, c = a + m, d = b + m;
    G.idx.push(a, c, b, b, c, d);
  }
}
/** A tapered six-sided tube from a to b (world [x, y, z]), radii ra and rb. */
function tube(G, a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz);
  const t = [dx / l, dy / l, dz / l];
  const s = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
  const ring = (c, r) => Array.from({ length: 6 }, (_, k) => {
    const an = k / 6 * Math.PI * 2, cs = Math.cos(an) * r, sn = Math.sin(an) * r;
    return [c[0] + u[0] * cs + v[0] * sn, c[1] + u[1] * cs + v[1] * sn, c[2] + u[2] * cs + v[2] * sn];
  });
  loft(G, [ring(a, ra), ring(b, rb)], () => 0);
}

/**
 * The track: world points under the painted deck curve, from screen x0 to x1.
 * Returns { pts: [{x, z, h, s}], len } where h is the deck top above the water and s the distance along.
 */
function trackPath(ctx, x0 = 560, x1 = 1760, step = 8) {
  const pts = [];
  for (let sx = x0; sx <= x1; sx += step) {
    const wr = waterRow(sx), d = ctx.groundDepth(sx, wr), w = ctx.worldAt(sx, wr, d);
    pts.push({ x: w.x, z: w.z, h: (wr - deckRow(sx)) * ctx.pxAt(d), sx, d });
  }
  let s = 0;
  pts.forEach((q, i) => { if (i) s += Math.hypot(q.x - pts[i - 1].x, q.z - pts[i - 1].z); q.s = s; });
  return { pts, len: s };
}
/** Position, height and unit heading at distance s along the track. */
function at(path, s) {
  const P = path.pts;
  let i = 1;
  while (i < P.length - 1 && P[i].s < s) i++;
  const a = P[i - 1], b = P[i], k = clamp01((s - a.s) / Math.max(1e-6, b.s - a.s));
  const tx = b.x - a.x, tz = b.z - a.z, tl = Math.hypot(tx, tz) || 1;
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, h: a.h + (b.h - a.h) * k, tx: tx / tl, tz: tz / tl };
}

const DECK_W = 0.19, DECK_T = 0.11;
/** Deck cross-section [lateral, vertical] from the top surface: a flat top, a side band, a tapered keel. */
const PROFILE = [[-0.5, -0.12], [-0.42, 0], [0.42, 0], [0.5, -0.12], [0.44, -0.6], [0.16, -1], [-0.16, -1], [-0.44, -0.6]];

function deckGeometry(path) {
  const G = { p: [], uv: [], idx: [] };
  const rings = path.pts.map((q, i) => {
    const a = path.pts[Math.max(0, i - 1)], b = path.pts[Math.min(path.pts.length - 1, i + 1)];
    const tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, lx = -(b.z - a.z) / tl, lz = (b.x - a.x) / tl;
    return PROFILE.map(([l, v]) => [q.x + lx * l * DECK_W, q.h + v * DECK_T, q.z + lz * l * DECK_W]);
  });
  loft(G, rings, (j) => 1 + PROFILE[j][1]);
  // forked pylons, spaced like the painted piers (closer together near the viewer)
  for (let u = 0.02; u < 1; u += 0.075 * (1 - 0.55 * u)) {
    const sx = 600 + u * 1080, s = sAtScreenX(path, sx), q = at(path, s);
    const ph = pierH(sx) * metresPerPx(path, sx), fork = q.h - DECK_T - ph * 0.58, spread = ph * 0.34;
    const r = 0.022 + 0.008 * (1 - railU(sx));
    tube(G, [q.x, -0.02, q.z], [q.x, fork, q.z], r * 1.15, r);
    for (const sg of [-1, 1]) {
      tube(G, [q.x, fork, q.z], [q.x + q.tx * spread * sg, q.h - DECK_T * 0.9, q.z + q.tz * spread * sg], r, r * 0.8);
    }
  }
  return { ...G, n: normals(G.p, G.idx) };
}
const sAtScreenX = (path, sx) => {
  const P = path.pts; let i = 1;
  while (i < P.length - 1 && P[i].sx < sx) i++;
  const a = P[i - 1], b = P[i], k = clamp01((sx - a.sx) / (b.sx - a.sx));
  return a.s + (b.s - a.s) * k;
};
const metresPerPx = (path, sx) => {
  const P = path.pts; let i = 1;
  while (i < P.length - 1 && P[i].sx < sx) i++;
  return P[i].h / (waterRow(P[i].sx) - deckRow(P[i].sx));   // metres per design px at that depth
};

const CAR_L = 0.40, CAR_GAP = 0.025, CAR_H = 0.15, CAR_W = 0.15, NOSE = 0.15;
/** One car along local +x, bottom at y 0, centred on x 0. nose: 1 front, -1 back, 2 both, 0 none. */
function carGeometry(nose) {
  const G = { p: [], uv: [], idx: [] }, a = CAR_W / 2, b = CAR_H / 2, M = 16;
  const sect = (x, s) => {
    const yc = b * s + 0.3 * b * (1 - s);
    return Array.from({ length: M }, (_, k) => {
      const an = k / M * Math.PI * 2, c = Math.cos(an), sn = Math.sin(an);
      const sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.5);   // superellipse, rounded box
      return [x, yc + b * s * sp(sn), a * s * sp(c)];
    });
  };
  const rings = [], N = 18;
  for (let i = 0; i <= N; i++) {
    const x = -CAR_L / 2 + CAR_L * i / N;
    const front = (nose === 1 || nose === 2) ? clamp01((x - (CAR_L / 2 - NOSE)) / NOSE) : 0;
    const back = (nose === -1 || nose === 2) ? clamp01((-CAR_L / 2 + NOSE - x) / NOSE) : 0;
    const e = Math.max(front, back);
    const s = Math.max(0.04, Math.sqrt(1 - e * e * 0.97));
    rings.push(sect(x, nose === 0 ? Math.min(1, 0.92 + 0.08 * Math.sqrt(1 - Math.abs(2 * x / CAR_L) ** 8)) : s));
  }
  loft(G, rings, () => 0);
  // close both ends with a fan
  for (const [r, flip] of [[0, true], [N, false]]) {
    const c = G.p.length / 3, ring = rings[r];
    const cx = ring.reduce((t, q) => t + q[0], 0) / M, cy = ring.reduce((t, q) => t + q[1], 0) / M;
    G.p.push(cx, cy, 0); G.uv.push(r / N, 0);
    for (let k = 0; k < M; k++) {
      const i0 = r * M + k, i1 = r * M + (k + 1) % M;
      if (flip) G.idx.push(c, i0, i1); else G.idx.push(c, i1, i0);
    }
  }
  return { ...G, n: normals(G.p, G.idx) };
}

/**
 * Builds the monorail. mat(name, fs, params, opts) makes a theme material; order: { refl, deck, train }.
 * Returns update(ctx, time, amb).
 */
export function buildMonorail(ctx, { mat, FS, order }) {
  const { pc } = ctx;
  const path = trackPath(ctx);
  const mk = (G) => ctx.mesh(G.p, G.n, G.uv, G.idx);
  const solid = (params, refl) => mat(refl ? 'solid-refl' : 'solid', FS, { uColor: [0.97, 0.985, 1.0], uGloss: 0.5, uRefl: refl ? 1 : 0, uTrain: 0, uStripe: 0, ...params },
    { depthWrite: true, cull: pc.CULLFACE_NONE });
  const deck = mk(deckGeometry(path));
  const de = ctx.entity('monorail-deck');
  ctx.addRender(de, deck, solid({ uStripe: 1 }, false), order.deck);
  const dr = ctx.entity('monorail-deck-refl');
  ctx.addRender(dr, deck, solid({ uStripe: 1, uWob: 0.004 }, true), order.refl);
  dr.setLocalScale(1, -1, 1);
  const cars = [1, 0, -1].map((nose, i) => {
    const G = mk(carGeometry(nose));
    const e = ctx.entity('train-car'), r = ctx.entity('train-car-refl');
    const m = solid({ uTrain: 1, uGloss: 0.9 }, false), mr = solid({ uTrain: 1, uGloss: 0.9, uWob: 0.004 }, true);
    ctx.addRender(e, G, m, order.train);
    ctx.addRender(r, G, mr, order.refl + 0.1);
    return { e, r, m, mr, off: -i * (CAR_L + CAR_GAP) };
  });
  const trainLen = 3 * CAR_L + 2 * CAR_GAP;
  const sFade = sAtScreenX(path, 600), sFade1 = sAtScreenX(path, 660);
  const DEG = 180 / Math.PI;
  return function update(time, amb) {
    const s0 = (((time * amb + 6) % 30) / 30) * (path.len + trainLen);
    for (const c of cars) {
      const s = s0 + c.off - CAR_L / 2, q = at(path, Math.max(0, s));
      const yaw = Math.atan2(-q.tz, q.tx) * DEG, y = q.h - 0.022;
      c.e.setPosition(q.x, y, q.z); c.e.setEulerAngles(0, yaw, 0);
      c.r.setPosition(q.x, -y, q.z); c.r.setEulerAngles(0, yaw, 0); c.r.setLocalScale(1, -1, 1);
      const a = clamp01((s - sFade) / (sFade1 - sFade)) * clamp01((path.len - s) / 0.5);
      c.e.enabled = c.r.enabled = a > 0;
      c.m.setParameter('uAlpha', a); c.mr.setParameter('uAlpha', a);
    }
  };
}
