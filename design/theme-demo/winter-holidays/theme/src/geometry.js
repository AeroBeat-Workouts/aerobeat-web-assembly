// Meshes and the water noise texture, copied from the comp. `mesh` is the runtime's ctx.mesh.

/** A flat XZ quad of half-size s (ripples, shadows, fish). */
export function quadXZ(mesh, s) {
  return mesh([-s, 0, s, s, 0, s, s, 0, -s, -s, 0, -s], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
}
/** Tileable data: RG wave slope, B caustic web, A sparkle flecks. Built once from periodic sines. */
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
  for (let k = 0; k < N * N * 0.018; k++) {
    const x = Math.floor(rnd() * N), y = Math.floor(rnd() * N), v = 160 + rnd() * 95;
    data[(y * N + x) * 4 + 3] = v;
    data[(y * N + ((x + 1) % N)) * 4 + 3] = Math.max(data[(y * N + ((x + 1) % N)) * 4 + 3], v * 0.5);
  }
  t.unlock();
  return t;
}

/**
 * The floor under the athlete, one mesh (one draw call): a packed-snow disc of radius R, flush with
 * the ground (top at y = 0), and a low timber rim ring round it (rimW wide, rimH high, its outer edge at
 * R). The rim leaves a gap of +-gapDeg degrees around north (-z), where the playfield track ramps onto
 * the disc, so the north edge is plain snow. Nothing goes below y = 0: the ray-cast ground writes no
 * depth, so anything under it would show through. uv.x is the material (0 snow, 1 timber); uv.y is the
 * rim's bearing in degrees (for the planks) or 0 on the snow.
 */
export function floorMesh(mesh, { R = 1.0, rimW = 0.07, rimH = 0.04, gapDeg = 42, segs = 96, rings = 6 } = {}) {
  const p = [], n = [], uv = [], idx = [], DEG = Math.PI / 180;
  const v = (x, y, z, nx, ny, nz, u, w) => { p.push(x, y, z); n.push(nx, ny, nz); uv.push(u, w); return p.length / 3 - 1; };
  const at = (bearing, r) => [Math.sin(bearing * DEG) * r, -Math.cos(bearing * DEG) * r];
  // the snow: a centre vertex and `rings` rings out to R
  const c = v(0, 0, 0, 0, 1, 0, 0, 0);
  for (let i = 1; i <= rings; i++) for (let j = 0; j < segs; j++) { const [x, z] = at(j / segs * 360, R * i / rings); v(x, 0, z, 0, 1, 0, 0, 0); }
  const ring = (i, j) => (i === 0 ? c : c + 1 + (i - 1) * segs + (j % segs));
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    if (i === 0) { idx.push(c, ring(1, j + 1), ring(1, j)); continue; }
    idx.push(ring(i, j), ring(i, j + 1), ring(i + 1, j + 1), ring(i, j), ring(i + 1, j + 1), ring(i + 1, j));
  }
  // the timber rim from bearing gapDeg to 360 - gapDeg: inner wall, top, outer wall, two end caps
  const ri = R - rimW, b0 = gapDeg, b1 = 360 - gapDeg, steps = Math.round(segs * (b1 - b0) / 360);
  const faces = [[[ri, 0], [ri, rimH], -1, 0], [[ri, rimH], [R, rimH], 0, 1], [[R, rimH], [R, 0], 1, 0]];
  for (const [[ra, ya], [rb, yb], nr, ny] of faces) {
    const base = p.length / 3;
    for (let k = 0; k <= steps; k++) {
      const b = b0 + (b1 - b0) * k / steps, [sx, sz] = at(b, 1);
      v(sx * ra, ya, sz * ra, sx * nr, ny, sz * nr, 1, b);
      v(sx * rb, yb, sz * rb, sx * nr, ny, sz * nr, 1, b);
    }
    for (let k = 0; k < steps; k++) { const a = base + k * 2; idx.push(a, a + 3, a + 1, a, a + 2, a + 3); }
  }
  for (const [b, s] of [[b0, -1], [b1, 1]]) {
    const [sx, sz] = at(b, 1), nx = -sz * s, nz = sx * s;   // the cap faces along the ring, out of the rim
    const q = [[ri, 0], [ri, rimH], [R, rimH], [R, 0]].map(([r, y]) => v(sx * r, y, sz * r, nx, 0, nz, 1, b));
    if (s < 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  return mesh(p, n, uv, idx);
}

/** The near ground: a flat disc of radius R metres around the athlete, rings denser near the centre. */
export function groundDisc(mesh, R = 80, rings = 48, segs = 96) {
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
