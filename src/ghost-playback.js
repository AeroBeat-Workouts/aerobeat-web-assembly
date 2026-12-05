// @ts-check
// Render-only recording views: no coordinator, leases, media, or input subscription.
import { recordedEquipmentPair } from "./play-movement-recording.js";
import { xrCaptureFramePoses, xrCaptureEquipmentFrame } from "./xr-capture-replay.js";
import { createXrCalibration, xrPointToJudge, xrOrientationToJudge, xrRenderEquipmentPoses, xrHalfShoulderWidthM, xrShoulderToEyeRatio } from "./xr-equipment-source.js";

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
  if (!b?.frame || gap <= 0 || gap > 250 || a.binding !== b.binding || a.frame.mode !== b.frame.mode ||
      JSON.stringify(a.frame.rig) !== JSON.stringify(b.frame.rig) || a.frame.stance !== b.frame.stance) return { ...a.frame, opacity };
  const t = Math.max(0, Math.min(1, age / gap));
  return { ...a.frame, opacity: 0.65,
    head: { ...vector(a.frame.head, b.frame.head, t), ...(a.frame.head.orientation && b.frame.head.orientation ? { orientation: rotation(a.frame.head.orientation, b.frame.head.orientation, t) } : {}) },
    equipmentPoses: a.frame.equipmentPoses.map((pose, i) => ({ ...pose,
      anchor: vector(pose.anchor, b.frame.equipmentPoses[i].anchor, t),
      scale: pose.scale + (b.frame.equipmentPoses[i].scale - pose.scale) * t,
      orientation: rotation(pose.orientation, b.frame.equipmentPoses[i].orientation, t) })) };
}

// Selected sources sample already decoded raw tables. Keep the same binary seek
// and bounded endpoint cache/interpolation without promise-only memory reads.
function loadedSource(count, timeAt, frameAt) {
  const cache = new Map();
  let left = -1, lastGood = null, previousSongMs = -Infinity;
  const get = i => {
    if (i < 0 || i >= count) return null;
    if (!cache.has(i)) {
      const value = frameAt(i);
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(i, value);
    }
    return cache.get(i);
  };
  return Object.freeze({
    sample(songMs) {
      if (!Number.isFinite(songMs) || count === 0) return null;
      if (left < 0 || timeAt(left) > songMs || left + 1 < count && timeAt(left + 1) <= songMs) {
        let lo = 0, hi = count;
        while (lo < hi) { const mid = (lo + hi) >>> 1; if (timeAt(mid) <= songMs) lo = mid + 1; else hi = mid; }
        left = lo - 1;
      }
      if (songMs < previousSongMs) lastGood = null;
      previousSongMs = songMs;
      const a = get(left), b = get(left + 1);
      if (a?.frame) lastGood = a;
      return interpolateGhost(a?.frame ? a : lastGood, b, songMs);
    }
  });
}

/** Existing equipment anchors are calibrated wrists in the mirrored note-grid
 * plane (x = gridX*4-.5, y = 2.5-gridY*3). Never mirror them a second time.
 * Only the render copy's Flow rotation changes; positions and recorded rows do not.
 */
export async function prepareWebcamGhostSource(capture) {
  if (typeof capture.readRows !== "function") return createWebcamGhostSource(capture);
  // Only the active source's original raw tables are loaded; no normalized
  // recording copy, new storage or persistence. Legacy arrays need no load.
  const counts = capture.getCounts(), movement = {};
  for (const table of ["ticks", "inputs", "equipment", "equipmentHeaders", "rawPoses"]) {
    movement[table] = [];
    for (let start = 0; start < counts[table]; start += 32) {
      const count = Math.min(32, counts[table] - start), rows = await capture.readRows(table, start, count);
      if (rows.length !== count) throw new Error(`Recording: ${table} storage read is incomplete.`);
      movement[table].push(...rows);
    }
  }
  return createWebcamGhostSource({ movement });
}

export function createWebcamGhostSource(capture) {
  if (typeof capture.readRows === "function") {
    // Preserve the sample-only async API for callers that do not preload.
    let loading = null;
    return Object.freeze({ sample(songMs) {
      loading ??= prepareWebcamGhostSource(capture);
      return loading.then(loaded => loaded.sample(songMs));
    } });
  }
  const rows = { counts: { ticks: capture.movement.ticks.length }, get(table, index) {
    if (index === -1) return null;
    const values = capture.movement[table];
    if (!Number.isSafeInteger(index) || index < 0 || index >= values.length) throw new Error(`Recording: ${table} reference is invalid.`);
    return values[index];
  } };
  const timeAt = i => rows.get("ticks", i)[2] * 1000;
  const endpointAt = i => {
    const tick = rows.get("ticks", i), input = rows.get("inputs", tick[4]);
    const equipment = rows.get("equipment", tick[5]);
    const head = (input?.anchors ?? input?.latestEvidence?.anchors ?? []).find(p => p.anchor === "nose" && p.valid === true && p.confidence >= 0.5);
    const time = tick[2] * 1000;
    if (!head || !equipment || !Number.isFinite(head.x) || !Number.isFinite(head.y)) return { time, frame: null };
    const headers = rows.get("equipmentHeaders", equipment[0]);
    const poses = recordedEquipmentPair({ equipment: [[0, ...equipment.slice(1)]], equipmentHeaders: [headers] }, 0);
    const orientation = recordedCameraHeadOrientation(rows.get("rawPoses", tick[6]));
    const measuredAt = input?.latestEvidence?.measurementTimestampMs ?? head.measurementTimestampMs;
    const poseTime = Number.isFinite(measuredAt) ? time - Math.max(0, tick[0] - measuredAt) : time;
    return { time: poseTime, binding: `${tick[7]}:${tick[8]}`, frame: { mode: poses[0].mode,
      // Same calibrated top-left athlete grid as the existing equipment projection. Depth is unknown.
      head: { x: head.x * 4 - 0.5, y: 2.5 - head.y * 3, z: 0, ...(orientation ? { orientation } : {}) },
      ...(poses[0].mode === "boxing" ? { stance: "orthodox" } : {}), equipmentPoses: poses } };
  };
  // One previous endpoint is enough for sequential playback. On a seek, walk
  // recorded neighbours backwards to the last valid movement, never future or
  // previous playback history. The bounded decoded endpoint cache still applies.
  let previous = null;
  const neutral = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  return loadedSource(rows.counts.ticks, timeAt, i => {
    const endpoint = endpointAt(i);
    if (!endpoint.frame || endpoint.frame.mode !== "flow") return endpoint;
    const orientations = [null, null];
    let cursor = endpoint;
    for (let j = i; j >= 0 && orientations.some(q => !q); j--) {
      if (previous?.index === j && previous.binding === cursor.binding) {
        orientations.forEach((q, hand) => { if (!q) orientations[hand] = previous.orientations[hand]; });
        break;
      }
      if (j === 0) break;
      const prior = endpointAt(j - 1), dt = cursor.time - prior.time;
      if (!prior.frame || prior.binding !== cursor.binding || prior.frame.mode !== "flow" || dt < 0 || dt > 250) break;
      if (dt > 0) orientations.forEach((q, hand) => {
        if (q) return;
        const a = prior.frame.equipmentPoses[hand].anchor, b = cursor.frame.equipmentPoses[hand].anchor;
        const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy);
        // Ignore numerical rest noise. The blade's local +X points along actual
        // wrist velocity, in WU/s, not shoulder angle or the upcoming chart cut.
        if (distance > 1e-4 && distance / (dt / 1000) > 1e-3) {
          const half = Math.atan2(dy, dx) / 2;
          orientations[hand] = { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
        }
      });
      cursor = prior;
    }
    const resolved = orientations.map(q => q ?? neutral);
    previous = { index: i, binding: endpoint.binding, orientations: resolved };
    return { ...endpoint, frame: { ...endpoint.frame, equipmentPoses: endpoint.frame.equipmentPoses.map((pose, hand) => ({ ...pose, orientation: resolved[hand] })) } };
  });
}

/** Reuse the existing XR frame decoder, recorded body calibration and source-side hand/controller choice. */
export function createXrGhostSource(capture) {
  return loadedSource(capture.header.tables.xr.rows, i => capture.xr(i, "songMs"), i => {
    const poses = xrCaptureFramePoses(capture, i), time = poses.songMs;
    const frame = xrCaptureEquipmentFrame(capture, i);
    if (!poses.head || !frame) return { time, frame: null };
    const ref = capture.xr(i, "calibration"), calibration = ref >= 0 ? capture.header.objects[ref] : createXrCalibration();
    // Dimensions bind to standing calibration, never current bobbing head Y.
    const rig = { eyeHeight: calibration.shoulderHeightM / xrShoulderToEyeRatio / calibration.cellMetres,
      shoulderWidth: 2 * xrHalfShoulderWidthM / calibration.cellMetres,
      armLength: (calibration.armSpanM / 2 - xrHalfShoulderWidthM) / calibration.cellMetres };
    return { time, binding: `${ref}:${capture.xr(i, "configIdentity")}`, frame: { mode: frame.equipmentPoses[0].mode,
      head: { ...xrPointToJudge(calibration, poses.head.position), orientation: xrOrientationToJudge(calibration, poses.head.orientation) },
      ...(ref >= 0 && Object.values(rig).every(v => Number.isFinite(v) && v > 0) ? { rig } : {}),
      // XR captures have head/grip/hand poses, not tracked feet or an explicit
      // stance. Orthodox is a cosmetic deterministic fallback, not handedness.
      ...(frame.equipmentPoses[0].mode === "boxing" ? { stance: "orthodox" } : {}),
      equipmentPoses: xrRenderEquipmentPoses(frame) } };
  });
}
