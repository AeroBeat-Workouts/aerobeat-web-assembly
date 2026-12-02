// The monorail train on the panorama's bridge (theme 0.3.0).
//
// The bridge itself is painted in the panorama (assets/sky/frutiger-aero-360-V4d.jpg). The train is a
// side-view picture (assets/train/train.png) drawn on a thin ribbon that follows the painted deck
// and turns about the track to face the viewer (a cylindrical billboard), so from any head position
// it shows its side. It crosses from the city (north) to the glass station (east) in 25 s, waits,
// and comes back. With reduced motion it stands at the station.
//
// Where the deck is, on V4b/V4d (2048x1024 pixels; the same below 22 degrees up), see
// aerobeat-web-assembly design/theme-concepts/frutiger-aero-360-v4/train/ (make-track.py, README.md).
//   DECK  the top edge of the painted deck, pixel (x, y), from the city end to the station: traced
//         every 8 px at sub-pixel precision (white deck over its green underside), guided by hand points
//         (where a railing post stands on the deck, x 1136-1250, the lower edge: the deck, not the post);
//   FEET  where pillars meet the water, pixel (x, y), read by hand: the depth of the deck at each x.
// The painting is seen from about 10 m above the lagoon (WATER_BELOW below the design eye's floor;
// README "Viewpoint"), so a pillar foot seen at depression angle a is 10 / tan(a) metres away,
// and the painted 70 px train is about 48 m long.
//
// Smooth, not exact: each traced point is good to a pixel or so, and at 120-500 m one pixel is
// 1-3 m. Joining the raw points made the track kink, so the train (a rigid 48 m picture) bent and
// changed proportions on screen as it ran: the "stretch and warp". So the deck line is a smooth
// fit (deckRow: a robust, Gaussian-weighted local quadratic through DECK, most points within
// 0.5 px), and the depth a least-squares fit of 1/distance through FEET as two harmonics of the
// bearing (within 1.6 px, one foot 2.8 px). The path is sampled every half metre of arc length, so
// the ribbon's 24 segments are equal lengths of track and the picture keeps its 48 m x 3.9 m in
// world units everywhere.
//
// Sitting on the deck: a depth-only strip along the traced deck edge itself (not the smooth fit: the
// painted edge has real jogs, such as the bend at x 1240-1256) hides everything of the train below
// the painted deck top, so the train's visible bottom edge is the painted deck however far away it
// is. The clip does not bend the picture: the train is laid rigidly on the smooth path, and the strip
// only decides where it is cut. The ribbon starts a metre below the path and stands a little behind it.

const DECK = [[936, 494.2], [944, 490.9], [952, 488.3], [960, 485.9], [968, 483.8], [976, 481.9], [984, 480.2],
  [992, 479.0], [1000, 476.9], [1008, 475.2], [1016, 473.9], [1024, 472.3], [1032, 471.5], [1040, 470.4],
  [1048, 469.9], [1056, 469.4], [1064, 469.6], [1072, 469.7], [1080, 470.4], [1088, 471.0], [1096, 471.6],
  [1104, 472.2], [1112, 473.0], [1120, 473.8], [1128, 474.7], [1136, 476.5], [1144, 476.9], [1152, 478.1],
  [1160, 478.6], [1168, 478.6], [1176, 481.2], [1184, 481.3], [1192, 482.3], [1200, 484.5], [1208, 485.3],
  [1216, 486.6], [1224, 487.2], [1232, 486.6], [1240, 487.7], [1248, 489.4], [1256, 492.6], [1264, 493.6],
  [1272, 495.0], [1280, 496.4], [1288, 497.8], [1296, 499.1], [1304, 500.2], [1312, 501.2], [1320, 502.0],
  [1328, 504.6], [1332, 506.3]];
const FEET = [[941, 524], [952, 525], [964, 526], [980, 528], [994, 530], [1007, 532], [1067, 540], [1122, 538],
  [1168, 535.5], [1206, 533], [1238, 531], [1264, 529.5], [1280, 527], [1293, 524], [1302, 522], [1340, 517]];
const PW = 2048, PH = 1024;
/** The lagoon's surface below the athlete's floor (m): the panorama's viewpoint is ~10 m above the water. */
export const WATER_BELOW = 8.4;
const TRAIN_LEN = 48;              // m (the painted train: 70 px on 2048)
const SPRITE = [1360, 110];        // assets/train/train.png size
const BACK = 2;                    // m: the track centre is this far behind the deck's near top edge
const SINK = 1;                    // m: the ribbon starts this far below the deck line (hidden by the strip)
export const TRAVEL = 25;          // s: one crossing
const DWELL = 4;                   // s: the stop at each end
const SEG = 24;                    // ribbon segments along the train

const lon = (x) => (x / PW - 0.5) * 2 * Math.PI, lat = (y) => (0.5 - y / PH) * Math.PI;
/** Least squares: coefficients c minimising sum (row . c - y)^2. */
function lsq(rows, ys) {
  const n = rows[0].length, A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
  rows.forEach((r, k) => { for (let i = 0; i < n; i++) { b[i] += r[i] * ys[k]; for (let j = 0; j < n; j++) A[i][j] += r[i] * r[j]; } });
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
  }
  const c = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let v = b[i]; for (let j = i + 1; j < n; j++) v -= A[i][j] * c[j]; c[i] = v / A[i][i]; }
  return c;
}
const X0 = DECK[0][0], X1 = DECK[DECK.length - 1][0];
const harm = (th) => [1, Math.cos(th), Math.sin(th), Math.cos(2 * th), Math.sin(2 * th)];
/** Smoothing width of the deck fit (panorama px): a local quadratic, Gaussian-weighted over the trace. */
const LSIG = 24;
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
/** Local quadratic at x through DECK, each point weighted by a Gaussian of its distance (LSIG px) times w[i]. */
function localFit(x, w) {
  const rows = [], ys = [];
  DECK.forEach(([px, py], i) => {
    const k = Math.exp(-(((px - x) / LSIG) ** 2) / 2) * w[i], u = (px - x) / LSIG, r = Math.sqrt(k);
    if (k > 1e-4) { rows.push([r, u * r, u * u * r]); ys.push(py * r); }
  });
  return lsq(rows, ys)[0];
}
// Robust weights: a few traced points sit on a railing post or pillar cap, 1-2 px off the edge.
// Down-weight points by their distance from the fit (Cauchy, 0.6 px), three rounds.
const DECK_W = DECK.map(() => 1);
for (let it = 0; it < 3; it++) {
  const r = DECK.map(([x, y]) => y - localFit(x, DECK_W));
  r.forEach((v, i) => { DECK_W[i] = 1 / (1 + (v / 0.6) ** 2); });
}
/**
 * The deck's top edge, panorama pixel row at pixel column x: a robust, Gaussian-weighted local
 * quadratic through DECK. Smooth (no kinks: the train stays rigid on screen) and on the painted
 * edge (most traced points within 0.5 px; the outliers are railing posts and pillar caps).
 */
export const deckRow = (x) => localFit(x, DECK_W);

/** The traced deck edge itself, panorama pixel row at column x (straight lines between DECK points). */
function deckRowExact(x) {
  for (let i = 1; i < DECK.length; i++) if (x <= DECK[i][0]) { const [a, ya] = DECK[i - 1], [b, yb] = DECK[i]; return ya + (yb - ya) * (x - a) / (b - a); }
  return DECK[DECK.length - 1][1];
}
/**
 * The deck-top line in world metres: N points on the rays from the design eye E through the deck,
 * smooth (deckRow, the train's path) or the traced edge itself (deckRowExact, the occluder's top).
 */
function deckLine(E, N = 400, row = deckRow) {
  const hw = E.y + WATER_BELOW;
  // 1 / ground distance of the pillar feet, as a smooth function of bearing
  const INV = lsq(FEET.map(([x]) => harm(lon(x))), FEET.map(([, y]) => Math.tan(-lat(y)) / hw));
  const out = [];
  for (let i = 0; i <= N; i++) {
    const x = X0 + (X1 - X0) * i / N, th = lon(x), d = 1 / dot(harm(th), INV);
    out.push([E.x + d * Math.sin(th), E.y + d * Math.tan(lat(row(x))), E.z - d * Math.cos(th)]);
  }
  return out;
}
/** The polyline resampled at equal arc length (every `step` metres); returns { pts, cum, len }. */
function resample(raw, step = 0.5) {
  const c0 = [0];
  for (let i = 1; i < raw.length; i++) c0.push(c0[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]));
  const len = c0[c0.length - 1], n = Math.ceil(len / step), pts = [], cum = [];
  for (let k = 0, j = 0; k <= n; k++) {
    const s = len * k / n;
    while (j < raw.length - 2 && c0[j + 1] < s) j++;
    const f = (s - c0[j]) / Math.max(1e-9, c0[j + 1] - c0[j]);
    pts.push([0, 1, 2].map((c) => raw[j][c] + (raw[j + 1][c] - raw[j][c]) * f)); cum.push(s);
  }
  return { pts, cum, len };
}
function at(path, s, out) {
  s = Math.min(path.len, Math.max(0, s));
  const { cum, pts } = path;
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const k = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
  out[0] = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * k; out[1] = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * k; out[2] = pts[lo][2] + (pts[hi][2] - pts[lo][2]) * k;
  return out;
}

// The train picture, a little desaturated and lifted toward the haze so it sits in the painting,
// and sampled one mip softer (the panorama is about 1 px per 0.18 degree).
const FS_TRAIN = `
  uniform vec3 view_position; uniform sampler2D uTex; uniform float uAlpha;
  varying vec2 vUv; varying vec3 vWorld;
  void main(){
    vec4 t = texture2D(uTex, vUv, 1.2);
    vec3 c = t.rgb;
    c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 0.8);
    c = mix(c, vec3(0.80, 0.90, 0.95), 0.22);
    c = mix(c, vec3(0.84, 0.90, 0.95), 1.0 - exp(-length(vWorld - view_position) / 1100.0));
    float a = t.a * uAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(c * a, a);
  }`;
const FS_DEPTH = `void main(){ gl_FragColor = vec4(0.0); }`;

/**
 * Builds the train. `material(ctx, name, fs, opts)` and `texFrom(ctx, img)` are the theme's helpers;
 * `order` its draw order (after the ground, before the menu). Returns the train state for update().
 */
export function buildMonorail(ctx, { material, texFrom, img, order }) {
  const E = ctx.cameraPosition;
  const line = deckLine(E);
  const deck = resample(deckLine(E, 800, deckRowExact));
  // the track centre: BACK m further from the design eye than the deck's near top edge
  const centre = resample(line.map(([x, y, z]) => { const h = Math.hypot(x - E.x, z - E.z); return [x + (x - E.x) / h * BACK, y, z + (z - E.z) / h * BACK]; }));

  // the depth-only strip along the deck line: from 4 m below up to the line
  const P = [], N = [], U = [], I = [];
  deck.pts.forEach(([x, y, z], i) => {
    P.push(x, y - 4, z, x, y, z); N.push(0, 0, 1, 0, 0, 1); U.push(0, 0, 0, 1);
    if (i > 0) { const a = (i - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const occ = material(ctx, 'train-occluder', FS_DEPTH, { blend: false, depthWrite: true });
  occ.redWrite = occ.greenWrite = occ.blueWrite = occ.alphaWrite = false; occ.update();
  const occE = ctx.entity('monorail-deck');
  const occMi = ctx.addRender(occE, ctx.mesh(P, N, U, I), occ, order - 1);
  occMi.cull = false;

  // the ribbon: SEG+1 pairs of vertices (bottom, top), rebuilt every frame
  const pos = new Float32Array((SEG + 1) * 6), uv = [], idx = [];
  for (let i = 0; i <= SEG; i++) uv.push(i / SEG, 1, i / SEG, 0);
  for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const mesh = ctx.mesh(Array.from(pos), new Array(pos.length).fill(0), uv, idx);
  const m = material(ctx, 'train', FS_TRAIN, { params: { uTex: texFrom(ctx, img) } });
  const e = ctx.entity('monorail');
  const mi = ctx.addRender(e, mesh, m, order);
  mi.cull = false;
  const s0 = TRAIN_LEN / 2 + 2, s1 = centre.len - TRAIN_LEN / 2 - 6;
  return { e, occE, mesh, pos, centre, deck, s0, s1, s: s1, h: TRAIN_LEN * SPRITE[1] / SPRITE[0], tmp: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] };
}

/** Arc position of the train's centre at time t (s): city end -> station -> back, easing in and out. */
export function trainAt(tr, t) {
  const cyc = 2 * (TRAVEL + DWELL), ease = (x) => x * x * (3 - 2 * x);
  let u = ((t % cyc) + cyc) % cyc;
  if (u < TRAVEL) return tr.s0 + (tr.s1 - tr.s0) * ease(u / TRAVEL);
  u -= TRAVEL; if (u < DWELL) return tr.s1;
  u -= DWELL; if (u < TRAVEL) return tr.s1 - (tr.s1 - tr.s0) * ease(u / TRAVEL);
  return tr.s0;
}

/** Moves the train to arc position s and turns the ribbon to face the head (H, a Vec3). */
export function updateMonorail(tr, s, H) {
  tr.s = s;
  const [p, a, b] = tr.tmp, pos = tr.pos, L = TRAIN_LEN;
  for (let i = 0; i <= SEG; i++) {
    const si = s - L / 2 + L * i / SEG;
    at(tr.centre, si, p); at(tr.centre, si - 2, a); at(tr.centre, si + 2, b);
    // t: along the track; n: toward the head, square to the track; u = n x t: the ribbon's up
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    let vx = H.x - p[0], vy = H.y - p[1], vz = H.z - p[2]; const vt = vx * tx + vy * ty + vz * tz;
    vx -= tx * vt; vy -= ty * vt; vz -= tz * vt;
    let ux = vy * tz - vz * ty, uy = vz * tx - vx * tz, uz = vx * ty - vy * tx; const ul = Math.hypot(ux, uy, uz) * (uy < 0 ? -1 : 1);
    ux /= ul; uy /= ul; uz /= ul;
    const o = i * 6, lo = -SINK, hi = tr.h - SINK;
    pos[o] = p[0] + ux * lo; pos[o + 1] = p[1] + uy * lo; pos[o + 2] = p[2] + uz * lo;
    pos[o + 3] = p[0] + ux * hi; pos[o + 4] = p[1] + uy * hi; pos[o + 5] = p[2] + uz * hi;
  }
  tr.mesh.setPositions(pos);
  tr.mesh.update(undefined, false);
}

/** For probes: the train's arc position, the track length, and where its centre and the deck line under it are (world). */
export function describeMonorail(tr) {
  const c = at(tr.centre, tr.s, [0, 0, 0]);
  // the deck line point on the same bearing as the train's centre
  const bearing = Math.atan2(c[0], -c[2]);
  let best = null, bd = Infinity;
  for (const q of tr.deck.pts) { const d = Math.abs(Math.atan2(q[0], -q[2]) - bearing); if (d < bd) { bd = d; best = q; } }
  return { s: tr.s, len: tr.centre.len, s0: tr.s0, s1: tr.s1, centre: c, deck: best, height: tr.h, sink: SINK,
    bottom: [tr.pos[(SEG / 2) * 6], tr.pos[(SEG / 2) * 6 + 1], tr.pos[(SEG / 2) * 6 + 2]], top: [tr.pos[(SEG / 2) * 6 + 3], tr.pos[(SEG / 2) * 6 + 4], tr.pos[(SEG / 2) * 6 + 5]],
    pixels: { deck: DECK, size: [PW, PH] },
    // the ribbon: [bottom, top] world points of its SEG + 1 vertex pairs (bottom = the track centre less SINK)
    ribbon: Array.from({ length: SEG + 1 }, (_, i) => [[tr.pos[i * 6], tr.pos[i * 6 + 1], tr.pos[i * 6 + 2]], [tr.pos[i * 6 + 3], tr.pos[i * 6 + 4], tr.pos[i * 6 + 5]]]) };
}
