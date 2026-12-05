// Procedural meshes and the water noise texture, copied from the comp (the PlayCanvas
// module, device and mesh builder now arrive as arguments).

export function quadXZ(mesh, s) {
  return mesh([-s, 0, s, s, 0, s, s, 0, -s, -s, 0, -s], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
}
/** Torus standing in the XY plane (axis = z), ring radius R, tube radius r. */
export function torusMesh(mesh, R, r, su = 128, sv = 28) {
  const p = [], n = [], uv = [], idx = [];
  for (let i = 0; i <= su; i++) {
    const u = i / su * Math.PI * 2, cu = Math.cos(u), snu = Math.sin(u);
    for (let j = 0; j <= sv; j++) {
      const v = j / sv * Math.PI * 2, cv = Math.cos(v), sv2 = Math.sin(v);
      p.push((R + r * cv) * cu, (R + r * cv) * snu, r * sv2);
      n.push(cv * cu, cv * snu, sv2);
      uv.push(i / su, j / sv);
    }
  }
  for (let i = 0; i < su; i++) for (let j = 0; j < sv; j++) {
    const a = i * (sv + 1) + j, b = (i + 1) * (sv + 1) + j;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return mesh(p, n, uv, idx);
}
export function sphereMesh(mesh, lat = 40, lon = 60) {
  const p = [], n = [], uv = [], idx = [];
  for (let i = 0; i <= lat; i++) {
    const th = i / lat * Math.PI, st = Math.sin(th), ct = Math.cos(th);
    for (let j = 0; j <= lon; j++) {
      const ph = j / lon * Math.PI * 2;
      const x = st * Math.cos(ph), y = ct, z = st * Math.sin(ph);
      p.push(x, y, z); n.push(x, y, z); uv.push(j / lon, i / lat);
    }
  }
  for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
    const a = i * (lon + 1) + j, b = a + lon + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return mesh(p, n, uv, idx);
}

/** Tileable water data: RG wave slope, B caustic web, A sparkle flecks. Built once from periodic sines. */
export function makeNoiseTexture(pc, device) {
  const N = 256;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const waves = [];
  for (let i = 0; i < 22; i++) {
    const ang = rnd() * Math.PI * 2, f = 2 + Math.floor(rnd() * (4 + i));
    waves.push({ kx: Math.round(Math.cos(ang) * f), ky: Math.round(Math.sin(ang) * f), a: 1 / (1 + 0.45 * f), ph: rnd() * 6.283 });
  }
  const web = [];
  for (let i = 0; i < 3; i++) {
    const ang = rnd() * Math.PI * 2, f = 5 + Math.floor(rnd() * 4);
    web.push({ kx: Math.round(Math.cos(ang) * f), ky: Math.round(Math.sin(ang) * f), ph: rnd() * 6.283 });
  }
  const dx = new Float32Array(N * N), dy = new Float32Array(N * N), cw = new Float32Array(N * N);
  let mx = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let sx = 0, sy = 0, s = 0;
    for (const w of waves) {
      const ph = 2 * Math.PI * (w.kx * x + w.ky * y) / N + w.ph, c = Math.cos(ph) * w.a;
      sx += c * w.kx; sy += c * w.ky;
    }
    for (const w of web) s += Math.sin(2 * Math.PI * (w.kx * x + w.ky * y) / N + w.ph + Math.sin(2 * Math.PI * (x + 2 * y) / N) * 1.3);
    const i = y * N + x;
    dx[i] = sx; dy[i] = sy; cw[i] = Math.exp(-s * s * 2.2);
    mx = Math.max(mx, Math.abs(sx), Math.abs(sy));
  }
  const t = new pc.Texture(device, {
    width: N, height: N, format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
    minFilter: pc.FILTER_LINEAR_MIPMAP_NEAREST, magFilter: pc.FILTER_LINEAR,
    addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_REPEAT,
  });
  const data = t.lock();
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = 127.5 + 127 * dx[i] / mx;
    data[i * 4 + 1] = 127.5 + 127 * dy[i] / mx;
    data[i * 4 + 2] = 255 * cw[i];
    data[i * 4 + 3] = 0;
  }
  for (let k = 0; k < N * N * 0.018; k++) {          // sparse flecks, 1-2 texels
    const x = Math.floor(rnd() * N), y = Math.floor(rnd() * N), v = 160 + rnd() * 95;
    data[(y * N + x) * 4 + 3] = v;
    data[(y * N + ((x + 1) % N)) * 4 + 3] = Math.max(data[(y * N + ((x + 1) % N)) * 4 + 3], v * 0.5);
  }
  t.unlock();
  return t;
}

/** Flat disc at y = 0 around the origin (the near water), radius R metres, finer near the centre. */
export function waterDisc(mesh, R = 80, rings = 48, segs = 96) {
  const p = [0, 0, 0], n = [0, 1, 0], uv = [0.5, 0.5], idx = [];
  for (let i = 1; i <= rings; i++) {
    const r = R * Math.pow(i / rings, 2);
    for (let j = 0; j < segs; j++) {
      const a = j / segs * Math.PI * 2;
      p.push(Math.sin(a) * r, 0, -Math.cos(a) * r); n.push(0, 1, 0); uv.push(0.5 + Math.sin(a) * r / R / 2, 0.5 - Math.cos(a) * r / R / 2);
    }
  }
  const at = (i, j) => (i === 0 ? 0 : 1 + (i - 1) * segs + (j % segs));
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    if (i === 0) { idx.push(0, at(1, j + 1), at(1, j)); continue; }
    idx.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
  }
  return mesh(p, n, uv, idx);
}

// ---------------------------------------------------------------------------
// The glass shapes floating around the athlete (src/surroundings.js), built once and shared.
// ---------------------------------------------------------------------------
/** A box with rounded edges (so the glass gets a fresnel rim), half extents hx, hy, hz, edge radius r. */
export function roundedBox(mesh, hx, hy, hz, r, k = 5) {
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
  return { mesh: mesh(p, n, uv, idx), edges: null };
}
/** A flat-faced polyhedron (per-face normals) and its list of edges ([a, b] vertex pairs). */
export function polyhedron(mesh, verts, faces) {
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
  return { mesh: mesh(p, n, uv, idx), edges: [...edges.values()] };
}
/** The Trapper Keeper solids, about 2 units across. */
export const SOLIDS = {
  cube: (mesh) => { const v = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
    return polyhedron(mesh, v, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); },
  tetra: (mesh) => polyhedron(mesh, [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => v.map((x) => x * 0.95)), [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]]),
  octa: (mesh) => polyhedron(mesh, [[1.25, 0, 0], [-1.25, 0, 0], [0, 1.25, 0], [0, -1.25, 0], [0, 0, 1.25], [0, 0, -1.25]],
    [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [0, 4, 3], [4, 1, 3], [1, 5, 3], [5, 0, 3]]),
  pyramid: (mesh) => polyhedron(mesh, [[-1, -0.8, -1], [1, -0.8, -1], [1, -0.8, 1], [-1, -0.8, 1], [0, 1.2, 0]],
    [[0, 1, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]]),
  rcube: (mesh) => roundedBox(mesh, 1, 1, 1, 0.2, 3),   // 3 segments per rounded edge (2,352 triangles): smooth at 8 m and more
  torus: (mesh) => ({ mesh: torusMesh(mesh, 1, 0.32, 48, 16), edges: null }),
};
/** Thin square rods along every edge (half width w), as one mesh. */
export function edgeMesh(mesh, edges, w) {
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
      for (const [P, S, ext] of [[a, [s1, s2], -w], [b, [s1, s2], w], [b, [r1, r2], w], [a, [r1, r2], -w]]) {
        // each rod runs w past its ends so the corners close
        p.push(...[0, 1, 2].map((i) => P[i] + t[i] * ext + (u[i] * S[0] + v[i] * S[1]) * w));
        n.push(...nn); uv.push(0, 0);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return mesh(p, n, uv, idx);
}

/**
 * A solid of revolution about the y axis. `profile` is a list of [r, y, nr, ny] (radius, height and
 * the outward normal in the r-y plane), from the axis outward; repeat a point with a new normal for a
 * sharp edge. u runs round, v along the profile.
 */
export function latheMesh(mesh, profile, segs = 96) {
  const p = [], n = [], uv = [], idx = [], P = profile.length;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    profile.forEach(([r, y, nr, ny], j) => { p.push(r * c, y, r * s); n.push(nr * c, ny, nr * s); uv.push(i / segs, j / (P - 1)); });
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < P - 1; j++) {
    const a = i * P + j, b = (i + 1) * P + j;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return mesh(p, n, uv, idx);
}
