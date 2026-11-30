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
