// @ts-check
/**
 * Realistic VR Boxing glove motions for a standing athlete (metres, WebXR local-floor,
 * facing -Z, body centre at the origin). Pure functions; used by the node harness
 * (scripts/vr-boxing-harness.mjs), the unit tests and the browser E2E driver.
 *
 * Body proportions (fractions of stature H), Drillis & Contini (1966) via Winter,
 * "Biomechanics and Motor Control of Human Movement": eyes 0.936 H, chin 0.870 H,
 * shoulder 0.818 H, chest 0.720 H. Arm span ~= H (fingertip to fingertip). Shoulder
 * joint half-width 0.103 H (0.18 m at 1.75 m). Shoulder-to-wrist 0.289 H split
 * 0.166 H upper arm / 0.123 H forearm; the controller grip (centroid of the fist)
 * sits 0.04 H past the wrist. That gives a T-pose grip span of 0.864 H (1.51 m at 1.75 m).
 *
 * Punch speeds (peak glove speed, m/s): in-air jabs/crosses 5.7-8.1 (Kimm & Thiel 2015,
 * https://doi.org/10.1016/j.proeng.2015.07.232); experienced boxers jab 7.9, cross 7.9,
 * hook 6.9, uppercut 6.8 (Baitel & Deliu 2021, MDPI Sensors); peak 8-21 ms before
 * contact (Whiting et al. 1988, PubMed 3377096). VR fitness athletes punch lighter;
 * the harness sweeps 2.5-7 m/s.
 *
 * Shapes: straights travel in a line from the guard toward the target, ending at 95%
 * arm extension with ~10-20 deg of torso rotation. Hooks keep the elbow ~90 deg with
 * the upper arm near horizontal; the glove arcs across the body at shoulder height as
 * the torso rotates (-15 to +50 deg). Uppercuts dip to the lower chest and rise with the
 * elbow ~90 deg as the shoulder flexes (upper arm 10 -> 75 deg from vertical).
 */

/** @typedef {{x:number,y:number,z:number}} Vec3 */
/** @typedef {{x:number,y:number,z:number,w:number}} Quat */
/** @typedef {{position:Vec3, orientation:Quat}} Grip */
/** @typedef {"straight"|"hook"|"uppercut"} Family */
/** @typedef {"left"|"right"} Hand */
/** @typedef {Readonly<{heightM:number, shoulderM:number, chinM:number, eyesM:number, chestM:number, halfShoulderM:number, upperArmM:number, forearmM:number, gripPastWristM:number, reachM:number}>} Athlete */
/** @typedef {Readonly<{right:number, up:number, forward:number}>} BodyPoint Body-frame metres: right of centre, height above floor, ahead of the shoulder line. */
/** @typedef {Readonly<{t:number, p:BodyPoint, thumb:BodyPoint}>} PathSample */

/** @param {number} heightM @returns {Athlete} */
export function athlete(heightM) {
  const H = heightM;
  return Object.freeze({ heightM: H, shoulderM: 0.818 * H, chinM: 0.870 * H, eyesM: 0.936 * H, chestM: 0.720 * H, halfShoulderM: 0.103 * H, upperArmM: 0.166 * H, forearmM: 0.123 * H, gripPastWristM: 0.04 * H, reachM: 0.329 * H });
}

/**
 * T-pose controller grips, body centre at the origin facing -Z. A strict T-pose holds the arms level at
 * the shoulders; real athletes often hold them a little forward (`forwardDeg`, arms swung toward the
 * front) and/or raised (`raiseM`, hands above the shoulders).
 * @param {Athlete} a @param {Readonly<{forwardDeg?:number, raiseM?:number}>} [sloppy] @returns {{left:Grip,right:Grip}}
 */
export function tposeGrips(a, sloppy = {}) {
  const f = (sloppy.forwardDeg ?? 0) * Math.PI / 180, up = sloppy.raiseM ?? 0;
  const x = a.halfShoulderM + a.reachM * Math.cos(f), z = -a.reachM * Math.sin(f);
  return { left: { position: { x: -x, y: a.shoulderM + up, z }, orientation: IDENTITY }, right: { position: { x, y: a.shoulderM + up, z }, orientation: IDENTITY } };
}

/** Headset pose: eyes 8 cm ahead of the shoulder line. @param {Athlete} a @returns {Grip} */
export function headPose(a) { return { position: { x: 0, y: a.eyesM, z: -0.08 }, orientation: IDENTITY }; }

const IDENTITY = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });

/** Guard: gloves at the chin, a hand-width either side of the centre line, ~0.15 H ahead. @param {Athlete} a @param {Hand} hand @returns {BodyPoint} */
export function guardPoint(a, hand) { const s = hand === "left" ? -1 : 1; return { right: s * 0.065 * a.heightM, up: a.chinM - 0.01 * a.heightM, forward: 0.15 * a.heightM }; }

/** @param {number} deg */ const rad = (deg) => deg * Math.PI / 180;
/** Rotate a body-frame point about the vertical body axis (positive turns the left side forward). @param {{right:number,forward:number}} p @param {number} theta */
const turn = (p, theta) => ({ right: p.right * Math.cos(theta) + p.forward * Math.sin(theta), forward: p.forward * Math.cos(theta) - p.right * Math.sin(theta) });

/**
 * The stroke (main punching motion) as a dense polyline of body points with the thumb direction,
 * from the stroke start to the follow-through end, plus the guard it starts from.
 * @param {Athlete} a @param {Family} family @param {Hand} hand
 * @param {Readonly<{right:number, up:number}>} target Target centre (body metres).
 * @param {Readonly<{hookOutDeg?:number, uppercutEndDeg?:number}>} [style] Hook: upper arm angle out from straight ahead
 *   (30 = long hook, 60 = tight hook close to the body). Uppercut: final upper-arm angle off vertical (75 = long, 50 = short).
 * @returns {{points: BodyPoint[], thumbs: BodyPoint[]}}
 */
export function strokePolyline(a, family, hand, target, style = {}) {
  const s = hand === "left" ? -1 : 1; // lateral sign of this hand
  /** @type {BodyPoint[]} */ const points = []; /** @type {BodyPoint[]} */ const thumbs = [];
  const N = 40;
  if (family === "straight") {
    // Torso turns the punching shoulder forward ~15 deg; the glove travels in a line to 95% extension aimed at the target.
    const theta = rad(15) * -s; // left punch: left side forward (positive theta)
    const sh = turn({ right: s * a.halfShoulderM, forward: 0 }, theta);
    const aim = { right: target.right - sh.right, up: target.up - a.shoulderM, forward: 0.5 };
    const len = Math.hypot(aim.right, aim.up, aim.forward);
    const ext = 0.95 * a.reachM;
    const end = { right: sh.right + ext * aim.right / len, up: a.shoulderM + ext * aim.up / len, forward: sh.forward + ext * aim.forward / len };
    const start = guardPoint(a, hand);
    for (let i = 0; i <= N; i += 1) { const u = i / N; points.push({ right: start.right + (end.right - start.right) * u, up: start.up + (end.up - start.up) * u, forward: start.forward + (end.forward - start.forward) * u }); thumbs.push({ right: -s, up: 0, forward: 0 }); } // palm down: thumb points to the centre line
    return { points, thumbs };
  }
  if (family === "hook") {
    // Elbow 90 deg, upper arm horizontal 30 deg out from straight ahead; the torso turns from -15 to +50 deg toward the other side.
    const phi = rad(style.hookOutDeg ?? 30), up = a.shoulderM + 0.01 * a.heightM, fore = a.forearmM + a.gripPastWristM;
    for (let i = 0; i <= N; i += 1) {
      const th = rad(-15 + 65 * i / N);
      const elbow = { right: s * a.halfShoulderM + s * a.upperArmM * Math.sin(phi), forward: a.upperArmM * Math.cos(phi) };
      const glove = { right: elbow.right - s * fore * Math.cos(phi), forward: elbow.forward + fore * Math.sin(phi) };
      const g = turn(glove, th * -s);
      points.push({ right: g.right, up, forward: g.forward }); thumbs.push({ right: 0, up: 1, forward: 0 }); // vertical fist
    }
    return { points, thumbs };
  }
  // Uppercut: elbow 90 deg in the sagittal plane, the upper arm swinging from 10 to 75 deg off vertical, torso turning ~20 deg; the glove drifts to the centre line.
  const fore = a.forearmM + a.gripPastWristM;
  for (let i = 0; i <= N; i += 1) {
    const u = i / N, alpha = rad(10 + ((style.uppercutEndDeg ?? 75) - 10) * u), th = rad(20 * u) * -s;
    const sh = turn({ right: s * a.halfShoulderM, forward: 0 }, th);
    const dy = -a.upperArmM * Math.cos(alpha) + fore * Math.sin(alpha), df = a.upperArmM * Math.sin(alpha) + fore * Math.cos(alpha);
    points.push({ right: sh.right - s * 0.06 * u, up: a.shoulderM + dy, forward: sh.forward + df }); thumbs.push({ right: s, up: 0, forward: 0 }); // palm to the face: thumb points out
  }
  return { points, thumbs };
}

/** Minimum-jerk position fraction. @param {number} tau */
const minJerk = (tau) => { const t = Math.max(0, Math.min(1, tau)); return t * t * t * (10 - 15 * t + 6 * t * t); };

/** @param {BodyPoint[]} pts */
function cumulative(pts) { const out = [0]; for (let i = 1; i < pts.length; i += 1) out.push(out[i - 1] + Math.hypot(pts[i].right - pts[i - 1].right, pts[i].up - pts[i - 1].up, pts[i].forward - pts[i - 1].forward)); return out; }
/** @param {BodyPoint[]} pts @param {number[]} cum @param {number} d */
function along(pts, cum, d) {
  if (d <= 0) return { p: pts[0], i: 0, f: 0 };
  for (let i = 1; i < pts.length; i += 1) if (d <= cum[i]) { const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = pts[i - 1], b = pts[i]; return { p: { right: a.right + (b.right - a.right) * f, up: a.up + (b.up - a.up) * f, forward: a.forward + (b.forward - a.forward) * f }, i, f }; }
  return { p: pts[pts.length - 1], i: pts.length - 1, f: 1 };
}

/**
 * A full punch as a time function: guard -> (wind-up to the stroke start) -> stroke with a
 * minimum-jerk speed profile whose peak is `peakSpeed` m/s -> 20 ms hold -> retract to the guard.
 * Time 0 is the moment the glove passes closest to `aimPoint` (the athlete's aim: the target
 * centre on the hit plane); the caller shifts it onto the beat plus the athlete's timing error.
 * @param {Athlete} a @param {Family} family @param {Hand} hand
 * @param {Readonly<{right:number, up:number}>} target @param {number} hitPlaneM @param {number} peakSpeed
 * @param {Readonly<{hookOutDeg?:number, uppercutEndDeg?:number}>} [style]
 * @returns {{at:(tMs:number)=>{p:BodyPoint, thumb:BodyPoint}, strokeMs:number, startMs:number, endMs:number, strokeLengthM:number, aimDistanceM:number, aimPoint:BodyPoint}}
 */
export function punchMotion(a, family, hand, target, hitPlaneM, peakSpeed, style = {}) {
  const { points, thumbs } = strokePolyline(a, family, hand, target, style);
  const cum = cumulative(points), D = cum[cum.length - 1];
  const strokeMs = 1000 * 1.875 * D / peakSpeed;
  const aimPoint = { right: target.right, up: target.up, forward: hitPlaneM };
  // Closest stroke point to the aim point (by arc length), then the stroke time at which it is reached.
  let best = 0, bestD = Infinity;
  for (let k = 0; k <= 400; k += 1) { const d = D * k / 400, p = along(points, cum, d).p, dist = Math.hypot(p.right - aimPoint.right, p.up - aimPoint.up, p.forward - aimPoint.forward); if (dist < bestD) { bestD = dist; best = d; } }
  let lo = 0, hi = 1; for (let k = 0; k < 40; k += 1) { const mid = (lo + hi) / 2; if (minJerk(mid) * D < best) lo = mid; else hi = mid; }
  const aimTau = (lo + hi) / 2;
  const guard = guardPoint(a, hand), start = points[0], end = points[points.length - 1];
  const windMs = Math.max(60, 1000 * 1.875 * Math.hypot(start.right - guard.right, start.up - guard.up, start.forward - guard.forward) / 2.0);
  const t0 = -aimTau * strokeMs; // stroke start relative to the aim moment
  const holdMs = 20, retractMs = Math.max(150, 1000 * 1.875 * Math.hypot(end.right - guard.right, end.up - guard.up, end.forward - guard.forward) / 2.5);
  /** @param {BodyPoint} p @param {BodyPoint} q @param {number} f */
  const mix = (p, q, f) => ({ right: p.right + (q.right - p.right) * f, up: p.up + (q.up - p.up) * f, forward: p.forward + (q.forward - p.forward) * f });
  const at = (/** @type {number} */ tMs) => {
    if (tMs < t0 - windMs) return { p: guard, thumb: thumbs[0] };
    if (tMs < t0) return { p: mix(guard, start, minJerk((tMs - (t0 - windMs)) / windMs)), thumb: thumbs[0] };
    if (tMs < t0 + strokeMs) { const r = along(points, cum, minJerk((tMs - t0) / strokeMs) * D); return { p: r.p, thumb: thumbs[Math.min(thumbs.length - 1, r.i)] }; }
    if (tMs < t0 + strokeMs + holdMs) return { p: end, thumb: thumbs[thumbs.length - 1] };
    return { p: mix(end, guard, minJerk((tMs - t0 - strokeMs - holdMs) / retractMs)), thumb: thumbs[thumbs.length - 1] };
  };
  return { at, strokeMs, startMs: t0 - windMs, endMs: t0 + strokeMs + holdMs + retractMs, strokeLengthM: D, aimDistanceM: bestD, aimPoint };
}

/**
 * WebXR grip orientation for a fist: the grip's -Z (along the controller handle, toward the thumb)
 * leans 30 deg from the thumb direction toward the forearm direction (shoulder -> glove).
 * @param {BodyPoint} thumb @param {BodyPoint} forearm @returns {Quat}
 */
export function gripOrientation(thumb, forearm) {
  const n = (/** @type {Vec3} */ v) => { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; };
  const toXr = (/** @type {BodyPoint} */ b) => ({ x: b.right, y: b.up, z: -b.forward });
  const th = n(toXr(thumb)), fa = n(toXr(forearm));
  const minusZ = n({ x: 0.87 * th.x + 0.5 * fa.x, y: 0.87 * th.y + 0.5 * fa.y, z: 0.87 * th.z + 0.5 * fa.z });
  const Z = { x: -minusZ.x, y: -minusZ.y, z: -minusZ.z };
  const ref = Math.abs(Z.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const X = n({ x: ref.y * Z.z - ref.z * Z.y, y: ref.z * Z.x - ref.x * Z.z, z: ref.x * Z.y - ref.y * Z.x });
  const Y = { x: Z.y * X.z - Z.z * X.y, y: Z.z * X.x - Z.x * X.z, z: Z.x * X.y - Z.y * X.x };
  // Rotation matrix columns X, Y, Z -> quaternion.
  const m00 = X.x, m11 = Y.y, m22 = Z.z, tr = m00 + m11 + m22;
  let q;
  if (tr > 0) { const S = Math.sqrt(tr + 1) * 2; q = { w: 0.25 * S, x: (Y.z - Z.y) / S, y: (Z.x - X.z) / S, z: (X.y - Y.x) / S }; }
  else if (m00 > m11 && m00 > m22) { const S = Math.sqrt(1 + m00 - m11 - m22) * 2; q = { w: (Y.z - Z.y) / S, x: 0.25 * S, y: (Y.x + X.y) / S, z: (Z.x + X.z) / S }; }
  else if (m11 > m22) { const S = Math.sqrt(1 + m11 - m00 - m22) * 2; q = { w: (Z.x - X.z) / S, x: (Y.x + X.y) / S, y: 0.25 * S, z: (Z.y + Y.z) / S }; }
  else { const S = Math.sqrt(1 + m22 - m00 - m11) * 2; q = { w: (X.y - Y.x) / S, x: (Z.x + X.z) / S, y: (Z.y + Y.z) / S, z: 0.25 * S }; }
  const l = Math.hypot(q.x, q.y, q.z, q.w); return { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l };
}

/**
 * The XR grip pose (local-floor metres, body centre at the origin facing -Z) for a body point.
 * @param {Athlete} a @param {Hand} hand @param {{p:BodyPoint, thumb:BodyPoint}} sample @returns {Grip}
 */
export function bodyToGrip(a, hand, sample) {
  const s = hand === "left" ? -1 : 1;
  const forearm = { right: sample.p.right - s * a.halfShoulderM, up: sample.p.up - a.shoulderM, forward: sample.p.forward };
  return { position: { x: sample.p.right, y: sample.p.up, z: -sample.p.forward }, orientation: gripOrientation(sample.thumb, forearm) };
}
