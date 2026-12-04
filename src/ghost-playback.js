// @ts-check
// Render-only recording views: no coordinator, leases, media, or input subscription.
import { recordedEquipmentPair } from "./play-movement-recording.js";
import { movementRows } from "./recorded-test-source.js";
import { xrCaptureFramePoses, xrCaptureEquipmentFrame } from "./xr-capture-replay.js";
import { createXrCalibration, xrPointToJudge, xrOrientationToJudge, xrRenderEquipmentPoses } from "./xr-equipment-source.js";

/** Strict per-chart key. A best from another mode/input/rules configuration is never selected. */
export function ghostBestKey(content, inputKind, setup) {
  const v = content?.selectedVariant;
  if (!content?.packageId || !v?.mapHash?.value || !v?.scoreIdentityHash?.value || !["camera", "xr"].includes(inputKind)) return null;
  // setup includes scorer-affecting options (also separates differing presentation setups).
  return JSON.stringify([content.packageId, v.variantId, v.chartId, v.mode, v.rulesetId, v.recipeId,
    v.mapHash.value, v.scoreIdentityHash.value, [...(v.modifierIds ?? [])].sort(), inputKind, setup]);
}

const vector = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });

/** Cosmetic face orientation from original camera landmarks, not tracked headset rotation.
 * Eyes give roll (and relative yaw when recorded z exists); eyes/mouth give pitch.
 * Missing face landmarks leave the head neutral, never synthesize motion from time.
 * @param {{mirrored?:boolean,landmarks?:Array<{name:string,x:number,y:number,z?:number,confidence:number}>}|null} raw
 */
export function recordedCameraHeadOrientation(raw) {
  const point = (...names) => raw?.landmarks?.find(p => names.includes(p.name) && p.confidence >= .5 && [p.x, p.y].every(Number.isFinite));
  const left = point("left_eye"), right = point("right_eye");
  if (!left || !right) return undefined;
  const xyz = p => [raw.mirrored ? 1 - p.x : p.x, -p.y, Number.isFinite(p.z) ? p.z : 0];
  const a = xyz(left), b = xyz(right), subtract = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const unit = a => { const n = Math.hypot(...a); return n > 1e-6 ? a.map(v => v / n) : null; };
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  let r = subtract(b, a); if (r[0] < 0) r = r.map(v => -v); r = unit(r);
  if (!r) return undefined;
  const ml = point("mouth_left", "left_mouth"), mr = point("mouth_right", "right_mouth");
  const up = ml && mr ? subtract(a.map((v, i) => (v + b[i]) / 2), xyz(ml).map((v, i) => (v + xyz(mr)[i]) / 2)) : [0, 1, 0];
  const projection = dot(up, r), u = unit(up.map((v, i) => v - projection * r[i]));
  if (!u) return undefined;
  const back = cross(r, u), m = [r[0],u[0],back[0],r[1],u[1],back[1],r[2],u[2],back[2]];
  const q = [0, 0, 0, 0], trace = m[0] + m[4] + m[8];
  if (trace > 0) {
    const s = 2 * Math.sqrt(trace + 1); q[3] = s / 4;
    q[0] = (m[7] - m[5]) / s; q[1] = (m[2] - m[6]) / s; q[2] = (m[3] - m[1]) / s;
  } else {
    const i = m[0] > m[4] && m[0] > m[8] ? 0 : m[4] > m[8] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3;
    const s = 2 * Math.sqrt(1 + m[i*3+i] - m[j*3+j] - m[k*3+k]);
    q[i] = s / 4; q[3] = (m[k*3+j] - m[j*3+k]) / s;
    q[j] = (m[j*3+i] + m[i*3+j]) / s; q[k] = (m[k*3+i] + m[i*3+k]) / s;
  }
  const n = Math.hypot(...q); return { x:q[0]/n, y:q[1]/n, z:q[2]/n, w:q[3]/n };
}
/** Shortest-arc normalized quaternion interpolation over nearby render samples. */
function rotation(a, b, t) {
  const sign = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1;
  const q = { x: a.x + (sign * b.x - a.x) * t, y: a.y + (sign * b.y - a.y) * t, z: a.z + (sign * b.z - a.z) * t, w: a.w + (sign * b.w - a.w) * t };
  const n = Math.hypot(q.x, q.y, q.z, q.w);
  return { x: q.x / n, y: q.y / n, z: q.z / n, w: q.w / n };
}

/** Pure visual sampling. Gaps >250ms do not interpolate fabricated motion; held poses fade by 500ms. */
export function interpolateGhost(a, b, songMs) {
  if (!a?.frame || !Number.isFinite(songMs) || songMs < a.time) return null;
  const age = songMs - a.time, gap = b ? b.time - a.time : Infinity;
  const opacity = age <= 250 ? 0.65 : 0.65 * Math.max(0, 1 - (age - 250) / 250);
  if (opacity <= 0) return null;
  if (!b?.frame || gap <= 0 || gap > 250 || a.binding !== b.binding || a.frame.mode !== b.frame.mode) return { ...a.frame, opacity };
  const t = Math.max(0, Math.min(1, age / gap));
  return { mode: a.frame.mode, opacity: 0.65,
    head: { ...vector(a.frame.head, b.frame.head, t), ...(a.frame.head.orientation && b.frame.head.orientation ? { orientation: rotation(a.frame.head.orientation, b.frame.head.orientation, t) } : {}) },
    equipmentPoses: a.frame.equipmentPoses.map((pose, i) => ({ ...pose,
      anchor: vector(pose.anchor, b.frame.equipmentPoses[i].anchor, t),
      scale: pose.scale + (b.frame.equipmentPoses[i].scale - pose.scale) * t,
      orientation: rotation(pose.orientation, b.frame.equipmentPoses[i].orientation, t) })) };
}

/** Binary seek and a bounded endpoint cache; no replayed judgements or wall-clock stepping. */
function source(count, timeAt, frameAt) {
  const cache = new Map();
  let left = -1, lastGood = null, previousSongMs = -Infinity;
  const get = async i => {
    if (i < 0 || i >= count) return null;
    if (!cache.has(i)) {
      const value = await frameAt(i);
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(i, value);
    }
    return cache.get(i);
  };
  return Object.freeze({
    async sample(songMs) {
      if (!Number.isFinite(songMs) || count === 0) return null;
      if (left < 0 || await timeAt(left) > songMs || left + 1 < count && await timeAt(left + 1) <= songMs) {
        let lo = 0, hi = count;
        while (lo < hi) { const mid = (lo + hi) >>> 1; if (await timeAt(mid) <= songMs) lo = mid + 1; else hi = mid; }
        left = lo - 1;
      }
      if (songMs < previousSongMs) lastGood = null;
      previousSongMs = songMs;
      const a = await get(left), b = await get(left + 1);
      if (a?.frame) lastGood = a;
      return interpolateGhost(a?.frame ? a : lastGood, b, songMs);
    }
  });
}

/** Existing calibrated webcam input and final resolved equipment are already in the right source space. */
export function createWebcamGhostSource(capture) {
  const rows = movementRows(capture);
  const timeAt = async i => (await rows.get("ticks", i))[2] * 1000;
  return source(rows.counts.ticks, timeAt, async i => {
    const tick = await rows.get("ticks", i), input = await rows.get("inputs", tick[4]);
    const equipment = await rows.get("equipment", tick[5]);
    const head = (input?.anchors ?? input?.latestEvidence?.anchors ?? []).find(p => p.anchor === "nose" && p.valid === true && p.confidence >= 0.5);
    const time = tick[2] * 1000;
    if (!head || !equipment || !Number.isFinite(head.x) || !Number.isFinite(head.y)) return { time, frame: null };
    const headers = await rows.get("equipmentHeaders", equipment[0]);
    const poses = recordedEquipmentPair({ equipment: [[0, ...equipment.slice(1)]], equipmentHeaders: [headers] }, 0);
    const orientation = recordedCameraHeadOrientation(await rows.get("rawPoses", tick[6]));
    const measuredAt = input?.latestEvidence?.measurementTimestampMs ?? head.measurementTimestampMs;
    const poseTime = Number.isFinite(measuredAt) ? time - Math.max(0, tick[0] - measuredAt) : time;
    return { time: poseTime, binding: `${tick[7]}:${tick[8]}`, frame: { mode: poses[0].mode,
      // Same calibrated top-left athlete grid as the existing equipment projection. Depth is unknown.
      head: { x: head.x * 4 - 0.5, y: 2.5 - head.y * 3, z: 0, ...(orientation ? { orientation } : {}) }, equipmentPoses: poses } };
  });
}

/** Reuse the existing XR frame decoder, recorded body calibration and source-side hand/controller choice. */
export function createXrGhostSource(capture) {
  return source(capture.header.tables.xr.rows, i => capture.xr(i, "songMs"), async i => {
    const poses = xrCaptureFramePoses(capture, i), time = poses.songMs;
    const frame = xrCaptureEquipmentFrame(capture, i);
    if (!poses.head || !frame) return { time, frame: null };
    const ref = capture.xr(i, "calibration"), calibration = ref >= 0 ? capture.header.objects[ref] : createXrCalibration();
    return { time, binding: `${ref}:${capture.xr(i, "configIdentity")}`, frame: { mode: frame.equipmentPoses[0].mode,
      head: { ...xrPointToJudge(calibration, poses.head.position), orientation: xrOrientationToJudge(calibration, poses.head.orientation) },
      equipmentPoses: xrRenderEquipmentPoses(frame) } };
  });
}
