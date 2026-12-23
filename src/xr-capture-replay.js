// @ts-check
/**
 * Offline replay of a VR Capture Data file (Bead aerobeat-web-assembly-m5ix.17) through the SAME judge:
 * a fresh @aerobeat/web-gameplay coordinator with the recorded session identity, the recorded content
 * configuration, and every recorded coordinator call in order. XR advances are rebuilt from the raw
 * head / grip / hand poses with xrEquipmentFrame (src/xr-equipment-source.js) and the recorded calibration,
 * so a change to the XR source or the judge shows up as a divergence.
 */
/** Recorded JSON value read field by field (records, arrays, numbers). @typedef {ReturnType<typeof JSON.parse>} CaptureValue */
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { xrEquipmentFrame, xrIdentityEquipmentProjector } from "./xr-equipment-source.js";
import { XR_ADVANCE_COLUMNS, XR_CAPTURE_FORMAT, XR_CAPTURE_MAGIC, XR_CAPTURE_VERSION, XR_FRAME_COLUMNS, XR_MODES, XR_READINESS, xrCaptureJsonReplacer, xrCaptureJsonReviver } from "./xr-capture.js";

/**
 * @typedef {Object} ParsedXrCapture
 * @property {CaptureValue} header
 * @property {(row:number, column:string) => number} xr
 * @property {(row:number, column:string) => number} advance
 */

/**
 * Parse a capture file (gzip bytes, or already-decompressed bytes).
 * @param {Uint8Array|ArrayBuffer} input
 * @returns {Promise<ParsedXrCapture>}
 */
export async function parseXrCapture(input) {
  let bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(await new Response(new Blob([/** @type {BlobPart} */ (bytes)]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 4)) !== XR_CAPTURE_MAGIC) throw new TypeError("xr_capture_magic_invalid");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint32(4, true), headerBytes = view.getUint32(8, true);
  if (version !== XR_CAPTURE_VERSION) throw new TypeError(`xr_capture_version_unsupported:${version}`);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + headerBytes)), xrCaptureJsonReviver);
  if (header.format !== XR_CAPTURE_FORMAT) throw new TypeError("xr_capture_format_invalid");
  let offset = 12 + headerBytes; offset += (8 - (offset % 8)) % 8;
  const table = (/** @type {{columns:string[],rows:number}} */ spec, /** @type {readonly string[]} */ expected) => {
    if (spec.columns.length !== expected.length || spec.columns.some((c, i) => c !== expected[i])) throw new TypeError("xr_capture_columns_unsupported");
    const length = spec.rows * spec.columns.length, data = new Float64Array(bytes.buffer.slice(bytes.byteOffset + offset, bytes.byteOffset + offset + length * 8));
    if (data.length !== length) throw new TypeError("xr_capture_truncated");
    offset += length * 8;
    const index = new Map(spec.columns.map((c, i) => [c, i])), width = spec.columns.length;
    return (/** @type {number} */ row, /** @type {string} */ column) => data[row * width + /** @type {number} */ (index.get(column))];
  };
  const xr = table(header.tables.xr, XR_FRAME_COLUMNS), advance = table(header.tables.advances, XR_ADVANCE_COLUMNS);
  return { header, xr, advance };
}

/** @param {(row:number,column:string)=>number} xr @param {number} row @param {string} prefix */
function poseAt(xr, row, prefix) {
  const px = xr(row, `${prefix}.px`);
  if (Number.isNaN(px)) return null;
  return { position: { x: px, y: xr(row, `${prefix}.py`), z: xr(row, `${prefix}.pz`) }, orientation: { x: xr(row, `${prefix}.qx`), y: xr(row, `${prefix}.qy`), z: xr(row, `${prefix}.qz`), w: xr(row, `${prefix}.qw`) } };
}

/**
 * The raw poses of one recorded XR frame (reference-space metres), for rendering / ghosts.
 * @param {ParsedXrCapture} capture @param {number} row
 */
export function xrCaptureFramePoses(capture, row) {
  const { xr } = capture, src = ["none", "controller", "hand"];
  return {
    tMs: xr(row, "tMs"), songMs: xr(row, "songMs"),
    head: poseAt(xr, row, "head"), grips: { left: poseAt(xr, row, "gripL"), right: poseAt(xr, row, "gripR") }, hands: { left: poseAt(xr, row, "handL"), right: poseAt(xr, row, "handR") },
    sources: { left: src[xr(row, "leftSource")] ?? "none", right: src[xr(row, "rightSource")] ?? "none" }
  };
}

/** Rebuild one xrEquipmentFrame call from its row. */
function rebuildXrFrame(/** @type {ParsedXrCapture} */ capture, /** @type {number} */ row, /** @type {string|undefined} */ asMode = undefined) {
  const { header, xr } = capture, poses = xrCaptureFramePoses(capture, row);
  const pick = (/** @type {"left"|"right"} */ side) => poses.sources[side] === "controller" ? poses.grips[side] : poses.sources[side] === "hand" ? poses.hands[side] : null;
  const calibrationRef = xr(row, "calibration"), scale = xr(row, "scale"), readiness = XR_READINESS[xr(row, "readiness")];
  const options = {
    mode: asMode ?? XR_MODES[xr(row, "mode")], grips: { left: pick("left"), right: pick("right") },
    ...(calibrationRef >= 0 ? { calibration: header.objects[calibrationRef] } : {}),
    identity: { frameSequence: xr(row, "frameSequence"), timestampMs: xr(row, "tMs"), sourceIdentity: header.strings[xr(row, "sourceIdentity")], calibrationId: header.strings[xr(row, "calibrationId")] },
    configIdentity: header.objects[xr(row, "configIdentity")],
    ...(Number.isNaN(scale) ? {} : { scale }), head: poses.head, ...(xr(row, "depth") === 1 ? { depth: true } : {}), ...(readiness ? { readiness } : {})
  };
  return /** @type {ReturnType<typeof xrEquipmentFrame>} */ (xrEquipmentFrame(/** @type {CaptureValue} */ (options)));
}

const canon = (/** @type {unknown} */ value) => JSON.stringify(value, xrCaptureJsonReplacer);
/**
 * Captures made before the recorder tapped configureAuthoredModePlan hold only the Flow chart of a Mixed run:
 * the Boxing chart and the cut plan are missing and cannot be rebuilt. The XR rows do show when each mode was
 * active, so such a run can still be re-judged for its Flow segments. Returns null for every other capture.
 * @param {ParsedXrCapture} capture
 */
function flowOnlyMixed(capture) {
  const { header, xr, advance } = capture, content = header.preamble.content;
  if (content.length !== 1 || content[0].name !== "configureContent" || content[0].args[0]?.selectedVariant?.mode !== "flow") return null;
  /** @type {{startMs:number,endMs:number}[]} */ const boxing = [];
  const skip = new Set();
  let open = null;
  for (let k = 0; k < header.tables.advances.rows; k += 1) {
    const row = advance(k, "posesFrame");
    if (row < 0) continue;
    const isBoxing = XR_MODES[xr(row, "mode")] === "boxing";
    if (isBoxing) { skip.add(k); if (open === null) open = advance(k, "positionSeconds") * 1000; }
    else if (open !== null) { boxing.push({ startMs: open, endMs: advance(k, "positionSeconds") * 1000 }); open = null; }
  }
  if (open !== null) boxing.push({ startMs: open, endMs: Infinity });
  if (skip.size === 0) return null;
  const events = content[0].args[0].resolvedEvents.filter((/** @type {CaptureValue} */ e) => !boxing.some((s) => e.centerTimestampMs >= s.startMs && e.centerTimestampMs < s.endMs));
  return { skip, ids: new Set(events.map((/** @type {CaptureValue} */ e) => e.eventId)), content: [{ name: "configureContent", args: [{ ...content[0].args[0], resolvedEvents: events }, ...content[0].args.slice(1)] }] };
}

/** The judgement fields the report compares and prints. */
const judgementKey = (/** @type {CaptureValue} */ j) => canon(j);

/**
 * Re-run a parsed capture through a fresh coordinator and compare with what was recorded.
 * @param {ParsedXrCapture} capture
 * @param {{createCoordinator?: typeof createAeroGameplaySessionCoordinator}} [options]
 */
export function replayXrCapture(capture, { createCoordinator = createAeroGameplaySessionCoordinator } = {}) {
  const { header, advance } = capture;
  const g = createCoordinator({ ...(header.coordinator?.sessionId ? { sessionId: header.coordinator.sessionId } : {}), ...(header.coordinator?.instanceId ? { instanceId: header.coordinator.instanceId } : {}), reprojectEquipmentPose: xrIdentityEquipmentProjector });
  /** @type {string[]} */ const problems = [];
  const call = (/** @type {string} */ name, /** @type {unknown[]} */ args, /** @type {boolean} */ expectThrow, /** @type {string} */ where) => {
    let threw = false, message = "";
    try { /** @type {CaptureValue} */ (g)[name](...args); } catch (error) { threw = true; message = error instanceof Error ? error.message : String(error); }
    if (threw !== expectThrow) problems.push(`${where}: ${name} ${threw ? `threw (${message})` : "did not throw"} but the recorded call ${expectThrow ? "threw" : "succeeded"}`);
  };
  const mixed = flowOnlyMixed(capture);
  for (const entry of mixed?.content ?? header.preamble.content) call(entry.name, entry.args, false, "preamble");
  if (header.preamble.tuning) call("setBoxingHeightTuning", [header.preamble.tuning], false, "preamble");
  if (header.preamble.lease) call("setLeaseSnapshot", [header.preamble.lease], false, "preamble");
  // Obstacle episode ids carry the coordinator generation: bring the fresh coordinator to the recorded one.
  for (let guard = 0; g.getSnapshot().generation < header.coordinatorGeneration && guard < 100000; guard += 1) g.reset();
  if (g.getSnapshot().generation !== header.coordinatorGeneration) problems.push(`preamble: coordinator generation ${g.getSnapshot().generation} != recorded ${header.coordinatorGeneration}`);
  const frames = new Map();
  // Rebuilt frames are kept briefly so an advance that re-sends held poses gets the same objects, as live.
  const xrFrame = (/** @type {number} */ row) => { if (!frames.has(row)) { if (frames.size >= 64) frames.delete(frames.keys().next().value); frames.set(row, rebuildXrFrame(capture, row)); } return frames.get(row); };
  let ci = 0, firstDivergence = null, nonXrPoses = 0;
  const calls = header.calls;
  const rows = header.tables.advances.rows;
  // A later run of the same session starts already calibrated: requestStart keeps the previous run's calibration
  // and goes straight to the countdown, but the input that set it was recorded before this capture began. advance()
  // never leaves "calibrating" by itself, so "countdown" after the first advance means the run started calibrated:
  // feed the first advance's input to the coordinator before the recorded requestStart.
  const start = calls.find((/** @type {CaptureValue} */ c) => c.at === 0 && c.name === "requestStart" && !c.threw);
  if (start?.args[1]?.purpose === "play" && rows > 0 && header.strings[advance(0, "stateAfter")] === "countdown" && calls.filter((/** @type {CaptureValue} */ c) => c.at === 0 && c.name === "requestStart").length === 1) {
    const input = advance(0, "inputFrame") >= 0 ? xrFrame(advance(0, "inputFrame"))?.input : header.objects[advance(0, "inputObject")];
    if (input) call("advance", [{ timestampMs: start.args[0], clock: { contextTimeSeconds: 0, positionSeconds: 0, durationSeconds: 0, progress: 0, playing: false }, input }], false, "preamble calibration");
    else problems.push("preamble: the run started calibrated but its first advance carries no input");
  }
  for (let k = 0; k <= rows; k += 1) {
    while (ci < calls.length && calls[ci].at === k) { call(calls[ci].name, calls[ci].args, calls[ci].threw, `call ${ci} before advance ${k}`); ci += 1; }
    if (k === rows) break;
    const a = (/** @type {string} */ c) => advance(k, c);
    /** @type {Record<string, unknown>} */
    const frame = { timestampMs: a("timestampMs") };
    frame.clock = a("clockObject") >= 0 ? header.objects[a("clockObject")] : { contextTimeSeconds: a("contextTimeSeconds"), positionSeconds: a("positionSeconds"), durationSeconds: Number.isNaN(a("durationSeconds")) ? null : a("durationSeconds"), progress: a("progress"), playing: a("playing") === 1 };
    if (a("inputFrame") >= 0) { const f = xrFrame(a("inputFrame")); if (!f) problems.push(`advance ${k}: XR frame ${a("inputFrame")} no longer resolves (a hand is missing)`); else frame.input = f.input; }
    else if (a("inputObject") >= 0) frame.input = header.objects[a("inputObject")];
    if (a("posesFrame") >= 0) { const f = xrFrame(a("posesFrame")); if (f) frame.equipmentPoses = f.equipmentPoses; }
    else if (a("posesObject") >= 0) { frame.equipmentPoses = header.objects[a("posesObject")]; nonXrPoses += 1; }
    // Boxing segments of a Flow-only replay: nothing is judged there, but the coordinator still wants Flow evidence and poses.
    if (mixed?.skip.has(k)) { const f = rebuildXrFrame(capture, a("posesFrame"), "flow"); if (f) { if (frame.input !== undefined) frame.input = f.input; frame.equipmentPoses = f.equipmentPoses; } }
    if (a("leaseObject") >= 0) frame.lease = header.objects[a("leaseObject")];
    if (a("interactionObject") >= 0) frame.interaction = header.objects[a("interactionObject")];
    call("advance", [frame], a("threw") === 1, `advance ${k}`);
    const s = g.getSnapshot();
    if (firstDivergence === null && !mixed && (s.judgements.length !== a("judgementsAfter") || s.session.state !== header.strings[a("stateAfter")])) firstDivergence = { advance: k, timestampMs: a("timestampMs"), songMs: a("positionSeconds") * 1000, recorded: { judgements: a("judgementsAfter"), state: header.strings[a("stateAfter")] }, replayed: { judgements: s.judgements.length, state: s.session.state } };
  }
  const replayed = g.getSnapshot();
  // A Flow-only replay of a Mixed capture compares the Flow results only.
  const flow = (/** @type {CaptureValue[]} */ list) => mixed ? list.filter((e) => mixed.ids.has(e.eventId)) : list;
  const recorded = mixed ? { ...header.final, judgements: flow(header.final.judgements), obstacleOutcomes: flow(header.final.obstacleOutcomes), hazardOutcomes: flow(header.final.hazardOutcomes), scorePartitions: header.final.scorePartitions.filter((/** @type {CaptureValue} */ p) => replayed.scorePartitions.some((q) => q.partitionId === p.partitionId)) } : header.final;
  const byId = new Map(replayed.judgements.map((j) => [j.eventId + (j.shadow ? "#shadow" : ""), j]));
  const events = recorded.judgements.map((/** @type {CaptureValue} */ r) => { const p = /** @type {CaptureValue} */ (byId.get(r.eventId + (r.shadow ? "#shadow" : ""))) ?? null; return { eventId: r.eventId, shadow: r.shadow === true, recorded: r, replayed: p, identical: p !== null && judgementKey(p) === judgementKey(r) }; });
  const extra = replayed.judgements.filter((j) => !recorded.judgements.some((/** @type {CaptureValue} */ r) => r.eventId === j.eventId && Boolean(r.shadow) === Boolean(j.shadow)));
  const sameOrder = canon(replayed.judgements) === canon(recorded.judgements);
  // Combo (and so score) carries across the unreplayed Boxing notes: a Flow-only replay compares the counts.
  const counts = (/** @type {CaptureValue[]} */ list) => mixed ? list.map((p) => ({ partitionId: p.partitionId, hits: p.hits, misses: p.misses, ignored: p.ignored, bombContacts: p.bombContacts, obstacleContacts: p.obstacleContacts })) : list;
  const samePartitions = canon(counts(replayed.scorePartitions)) === canon(counts(recorded.scorePartitions));
  const sameObstacles = canon(replayed.obstacleOutcomes) === canon(recorded.obstacleOutcomes) && canon(replayed.hazardOutcomes) === canon(recorded.hazardOutcomes);
  const same = sameOrder && samePartitions && sameObstacles && extra.length === 0 && problems.length === 0 && replayed.session.state === recorded.state;
  return {
    // A partial replay is never "identical": flowOnly says whether the Flow part matched.
    identical: same && !mixed,
    flowOnly: mixed ? { identical: same, boxingJudgementsSkipped: header.final.judgements.length - recorded.judgements.length } : null,
    events, extra, problems, firstDivergence, nonXrPoses,
    checks: { judgementsInOrder: sameOrder, scorePartitions: samePartitions, obstacleAndHazardOutcomes: sameObstacles, finalState: { recorded: recorded.state, replayed: replayed.session.state } },
    score: replayed.scorePartitions.map((p) => ({ partitionId: p.partitionId, score: p.score, hits: p.hits, misses: p.misses, maxCombo: p.maxCombo }))
  };
}
