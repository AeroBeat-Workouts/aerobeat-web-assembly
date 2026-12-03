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
    const measuredAt = input?.latestEvidence?.measurementTimestampMs ?? head.measurementTimestampMs;
    const poseTime = Number.isFinite(measuredAt) ? time - Math.max(0, tick[0] - measuredAt) : time;
    return { time: poseTime, binding: `${tick[7]}:${tick[8]}`, frame: { mode: poses[0].mode,
      // Same calibrated top-left athlete grid as the existing equipment projection. Depth is unknown.
      head: { x: head.x * 4 - 0.5, y: 2.5 - head.y * 3, z: 0 }, equipmentPoses: poses } };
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
