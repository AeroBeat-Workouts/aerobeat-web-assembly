// @ts-check
/**
 * Capture Data for VR runs (Bead aerobeat-web-assembly-m5ix.17).
 *
 * Records what the judge saw so a real run can be re-judged offline, exactly:
 * - every gameplay coordinator call, in order (a tap around the coordinator built by the service graph);
 * - every XR equipment frame: head, both controller grips and both tracked hands (reference-space
 *   metres + quaternions), the calibration and the identity stamped on the evidence (frame timestamp =
 *   the timestamp the judge receives), plus the song clock;
 * - every advance: its timestamp, the audio clock and references to the XR frame whose input/poses it
 *   carried; the judgement count after it (to localize any divergence on replay).
 *
 * Hot path: numeric rows go into preallocated Float64Array chunks. Objects (calls, calibrations,
 * synthetic inputs) are kept by reference and serialized once, at export. No per-frame JSON.
 *
 * File: gzip("ABXC" + u32 version + u32 headerBytes + header JSON + zero pad to 8 + tables), where the
 * tables are little-endian Float64 rows in header.tables order. NaN = absent value.
 */
/** Recorded JSON value read field by field (records, arrays, numbers). @typedef {ReturnType<typeof JSON.parse>} CaptureValue */

export const XR_CAPTURE_FORMAT = "aerobeat-xr-capture";
export const XR_CAPTURE_VERSION = 1;
export const XR_CAPTURE_MAGIC = "ABXC";
/** Tap control on the tapped gameplay coordinator (not enumerable through JSON; symbol key). */
export const XR_CAPTURE_TAP = Symbol.for("aerobeat.assembly.gameplay-capture-tap");

/** Mutating coordinator methods, recorded in call order. */
const TAPPED = Object.freeze(["configureContent", "configureKneeColliderSettings", "setBoxingHeightTuning", "requestStart", "pause", "resume", "advance", "synchronizePausedClock", "seekTo", "seekAndPlay", "applyFutureContent", "applyLiveChartSwap", "setActiveEventIds", "setLeaseSnapshot", "stop", "reset"]);
/** Calls that define the configured content before a run starts (the replay preamble). */
const CONTENT_CALLS = new Set(["configureContent", "applyFutureContent", "applyLiveChartSwap", "configureKneeColliderSettings"]);

const pose = (/** @type {string} */ p) => [`${p}.px`, `${p}.py`, `${p}.pz`, `${p}.qx`, `${p}.qy`, `${p}.qz`, `${p}.qw`];
/** One row per XR equipment frame (xrEquipmentFrame call). Indices refer to header.strings / header.objects. */
export const XR_FRAME_COLUMNS = Object.freeze(["tMs", "songMs", "audioPlaying", "mode", "depth", "readiness", "frameSequence", "sourceIdentity", "calibrationId", "calibration", "body", "configIdentity", "scale", "output", "leftSource", "rightSource", ...pose("head"), ...pose("gripL"), ...pose("gripR"), ...pose("handL"), ...pose("handR")]);
/** One row per gameplay.advance. inputFrame/posesFrame: XR frame row (-1 none); *Object: header.objects index (-1 none/absent). */
export const XR_ADVANCE_COLUMNS = Object.freeze(["timestampMs", "contextTimeSeconds", "positionSeconds", "durationSeconds", "progress", "playing", "inputFrame", "inputObject", "posesFrame", "posesObject", "leaseObject", "interactionObject", "clockObject", "threw", "judgementsAfter", "stateAfter"]);
export const XR_MODES = Object.freeze(["flow", "boxing"]);
export const XR_READINESS = Object.freeze([undefined, "countdown", "ready"]);
/** leftSource / rightSource values. */
export const XR_HAND_SOURCES = Object.freeze(["none", "controller", "hand"]);

const CHUNK_ROWS = 4096;
/** JSON that keeps -0 (JSON.stringify writes it as 0); the reader revives it. */
export const xrCaptureJsonReplacer = (/** @type {string} */ _key, /** @type {unknown} */ value) => (typeof value === "number" && Object.is(value, -0) ? { $negativeZero: true } : value);
export const xrCaptureJsonReviver = (/** @type {string} */ _key, /** @type {CaptureValue} */ value) => (value && typeof value === "object" && value.$negativeZero === true && Object.keys(value).length === 1 ? -0 : value);
/** Append-only numeric table in fixed Float64Array chunks (no copy on growth). */
function createTable(/** @type {readonly string[]} */ columns) {
  const width = columns.length;
  /** @type {Float64Array[]} */
  const chunks = [];
  let rows = 0, chunk = new Float64Array(0), used = CHUNK_ROWS;
  return {
    columns, width,
    get rows() { return rows; },
    /** Reserve a row; returns its offset in `this.chunk`. */
    next() {
      if (used === CHUNK_ROWS) { chunk = new Float64Array(width * CHUNK_ROWS).fill(NaN); chunks.push(chunk); used = 0; }
      rows += 1; return width * used++;
    },
    get chunk() { return chunk; },
    /** Read one value (used for references between tables, not on the hot path). */
    get(/** @type {number} */ row, /** @type {number} */ column) { return chunks[Math.floor(row / CHUNK_ROWS)][(row % CHUNK_ROWS) * width + column]; },
    /** Used rows as one contiguous little-endian buffer list. */
    parts() { return chunks.map((c, i) => c.subarray(0, (i === chunks.length - 1 ? used : CHUNK_ROWS) * width)); }
  };
}

/** @param {unknown} v */
const finite = (v) => typeof v === "number" && Number.isFinite(v);
/** Write a {position, orientation} pose (or NaN when absent) at offset o. */
function writePose(/** @type {Float64Array} */ c, /** @type {number} */ o, /** @type {unknown} */ value) {
  const p = /** @type {{position?:Record<string,number>,orientation?:Record<string,number>}|null} */ (value);
  if (!p || !p.position || !p.orientation) return;
  c[o] = p.position.x; c[o + 1] = p.position.y; c[o + 2] = p.position.z;
  c[o + 3] = p.orientation.x; c[o + 4] = p.orientation.y; c[o + 5] = p.orientation.z; c[o + 6] = p.orientation.w;
}
/** Drop trailing undefined arguments so JSON keeps the call's arity (requestStart(t) differs from requestStart(t, null)). */
function trimArgs(/** @type {unknown[]} */ args) { let n = args.length; while (n > 0 && args[n - 1] === undefined) n -= 1; return args.slice(0, n); }

/**
 * Wrap a gameplay coordinator so every mutating call can be observed, without changing behaviour.
 * Read methods and symbol keys are forwarded unchanged. The tap also remembers the content
 * configuration calls, the last Boxing height tuning and the last lease: a replay starts from them.
 * @template {Record<string|symbol, unknown>} T
 * @param {T} coordinator
 * @returns {T}
 */
export function tapGameplayCoordinator(coordinator) {
  /** @type {((name:string,args:unknown[],threw:boolean)=>void)|null} */
  let listener = null;
  /** @type {{name:string,args:unknown[]}[]} */
  let content = [];
  /** @type {unknown} */ let tuning = null;
  /** @type {unknown} */ let lease = null;
  /** @type {Record<string|symbol, unknown>} */
  const out = {};
  for (const key of Reflect.ownKeys(coordinator)) out[key] = coordinator[key];
  for (const name of TAPPED) {
    const fn = coordinator[name];
    if (typeof fn !== "function") continue;
    out[name] = (/** @type {unknown[]} */ ...args) => {
      let result;
      try { result = fn(...args); } catch (error) { note(name, args, true); throw error; }
      note(name, args, false);
      return result;
    };
  }
  function note(/** @type {string} */ name, /** @type {unknown[]} */ args, /** @type {boolean} */ threw) {
    if (!threw) {
      if (name === "configureContent") content = [{ name, args: trimArgs(args) }];
      else if (CONTENT_CALLS.has(name)) content.push({ name, args: trimArgs(args) });
      else if (name === "setBoxingHeightTuning") tuning = args[0];
      else if (name === "setLeaseSnapshot") lease = args[0];
      else if (name === "advance") { const frame = /** @type {Record<string, unknown>|null} */ (args[0]); if (frame && frame.lease !== undefined) lease = frame.lease; }
    }
    // Observation must never break gameplay.
    if (listener) { try { listener(name, args, threw); } catch (error) { console.warn("capture tap:", error instanceof Error ? error.message : String(error)); } }
  }
  out[XR_CAPTURE_TAP] = Object.freeze({
    setListener(/** @type {typeof listener} */ fn) { listener = fn; },
    preamble: () => Object.freeze({ content: content.slice(), tuning, lease })
  });
  return /** @type {T} */ (Object.freeze(out));
}

/**
 * @typedef {Object} XrCaptureHeaderInput
 * @property {Record<string, unknown>} build
 * @property {Record<string, unknown>} map Map identity (package id, BeatSaver id/version/difficulty, chart/variant ids).
 * @property {string} purpose "play" | "visual_test"
 * @property {string} inputKind "xr" (VR Play) | "camera" (Visual Test; VR frames once the athlete enters VR)
 * @property {Record<string, unknown>} coordinator { sessionId, instanceId } of the live coordinator.
 * @property {Record<string, unknown>} [settings] Game setup in force for the run.
 */

/**
 * Start recording on a tapped coordinator. Call immediately before the run's requestStart.
 * @param {{coordinator: any, header: XrCaptureHeaderInput, onTerminal?: (state:string)=>void}} options
 */
export function createXrCaptureRecorder({ coordinator, header, onTerminal }) {
  const tap = coordinator?.[XR_CAPTURE_TAP];
  if (!tap) throw new TypeError("capture_tap_missing");
  const startedAt = new Date().toISOString();
  const preamble = tap.preamble();
  const xr = createTable(XR_FRAME_COLUMNS), adv = createTable(XR_ADVANCE_COLUMNS);
  /** @type {string[]} */ const strings = []; const stringIndex = new Map();
  /** @type {unknown[]} */ const objects = []; const objectIndex = new Map();
  /** @type {{at:number,name:string,args:unknown[],threw:boolean}[]} */ const calls = [];
  const inputRows = new WeakMap(), posesRows = new WeakMap();
  /** @type {CaptureValue} */ let lastLease = null, lastInteraction = null, lastSynthetic = null, lastTuning = null;
  let leaseIdx = -1, interactionIdx = -1, syntheticIdx = -1;
  let active = true, terminal = false, started = false;
  const coordinatorGeneration = coordinator.getSnapshot().generation;
  /** @type {null|{state:string,judgements:unknown[],scorePartitions:unknown[],obstacleOutcomes:unknown[],hazardOutcomes:unknown[],at:string}} */
  let final = null;
  const str = (/** @type {string} */ s) => { let i = stringIndex.get(s); if (i === undefined) { i = strings.length; strings.push(s); stringIndex.set(s, i); } return i; };
  const obj = (/** @type {unknown} */ o) => { let i = objectIndex.get(o); if (i === undefined) { i = objects.length; objects.push(o); objectIndex.set(o, i); } return i; };
  const sameLease = (/** @type {CaptureValue} */ a, /** @type {CaptureValue} */ b) => a === b || (a && b && a.ownerInstanceId === b.ownerInstanceId && a.generation === b.generation && a.state === b.state && a.schema === b.schema && a.version === b.version && Array.isArray(a.resources) && Array.isArray(b.resources) && a.resources.length === b.resources.length && a.resources.every((r, i) => r === b.resources[i]));
  const sameInteraction = (/** @type {CaptureValue} */ a, /** @type {CaptureValue} */ b) => a === b || (a && b && a.schema === b.schema && a.version === b.version && a.mode === b.mode && a.epoch === b.epoch && a.activationTimelineMs === b.activationTimelineMs && Object.keys(a).length === Object.keys(b).length);
  // XR Play's non-pose inputs (calibrating, tracking lost) are rebuilt every frame with the same content.
  const sameSynthetic = (/** @type {CaptureValue} */ a, /** @type {CaptureValue} */ b) => a === b || (a && b && a.latestEvidence === null && b.latestEvidence === null && a.sourceIdentity === b.sourceIdentity && a.countdownFrozen === b.countdownFrozen && a.calibration?.calibrationId === b.calibration?.calibrationId && a.calibration?.readiness === b.calibration?.readiness && a.tracking?.gameplayPaused === b.tracking?.gameplayPaused && a.tracking?.freshCalibrationRequired === b.tracking?.freshCalibrationRequired && Array.isArray(a.straightQualifications) && a.straightQualifications.length === 0 && Array.isArray(b.straightQualifications) && b.straightQualifications.length === 0 && Object.keys(a).length === Object.keys(b).length && Object.keys(a.calibration ?? {}).length === Object.keys(b.calibration ?? {}).length && Object.keys(a.tracking ?? {}).length === Object.keys(b.tracking ?? {}).length);
  const sameTuning = (/** @type {CaptureValue} */ a, /** @type {CaptureValue} */ b) => a === b || (a && b && a.shoulderWorldY === b.shoulderWorldY && a.offsets && b.offsets && ["straight", "hook", "uppercut", "guard", "knee"].every((k) => a.offsets[k] === b.offsets[k]) && Object.keys(a).length === Object.keys(b).length && Object.keys(a.offsets).length === Object.keys(b.offsets).length);

  function onAdvance(/** @type {CaptureValue} */ frame, /** @type {boolean} */ threw) {
    const o = adv.next(), c = adv.chunk;
    c[o] = frame.timestampMs;
    const clock = frame.clock;
    if (clock && finite(clock.positionSeconds) && typeof clock.playing === "boolean" && Object.keys(clock).length === 5 && "contextTimeSeconds" in clock && "durationSeconds" in clock && "progress" in clock) {
      c[o + 1] = clock.contextTimeSeconds; c[o + 2] = clock.positionSeconds; c[o + 3] = clock.durationSeconds === null ? NaN : clock.durationSeconds; c[o + 4] = clock.progress; c[o + 5] = clock.playing ? 1 : 0; c[o + 12] = -1;
    } else c[o + 12] = obj(clock);
    const input = frame.input;
    if (input === undefined) { c[o + 6] = -1; c[o + 7] = -1; }
    else {
      const row = input !== null && typeof input === "object" ? inputRows.get(input) : undefined;
      if (row !== undefined) { c[o + 6] = row; c[o + 7] = -1; }
      else { c[o + 6] = -1; if (!sameSynthetic(input, lastSynthetic)) { lastSynthetic = input; syntheticIdx = obj(input); } c[o + 7] = syntheticIdx; }
    }
    const poses = frame.equipmentPoses;
    if (poses === undefined) { c[o + 8] = -1; c[o + 9] = -1; }
    else { const row = poses !== null && typeof poses === "object" ? posesRows.get(poses) : undefined; if (row !== undefined) { c[o + 8] = row; c[o + 9] = -1; } else { c[o + 8] = -1; c[o + 9] = obj(poses); } }
    if (frame.lease === undefined) c[o + 10] = -1; else { if (!sameLease(frame.lease, lastLease)) { lastLease = frame.lease; leaseIdx = obj(frame.lease); } c[o + 10] = leaseIdx; }
    if (frame.interaction === undefined) c[o + 11] = -1; else { if (!sameInteraction(frame.interaction, lastInteraction)) { lastInteraction = frame.interaction; interactionIdx = obj(frame.interaction); } c[o + 11] = interactionIdx; }
    c[o + 13] = threw ? 1 : 0;
    const snapshot = coordinator.getSnapshot();
    c[o + 14] = snapshot.judgements.length;
    c[o + 15] = str(snapshot.session.state);
  }

  function listener(/** @type {string} */ name, /** @type {unknown[]} */ args, /** @type {boolean} */ threw) {
    if (!active) return;
    if (name === "advance") onAdvance(args[0], threw);
    else {
      if (name === "setBoxingHeightTuning" && !threw) { if (sameTuning(args[0], lastTuning)) return; lastTuning = args[0]; }
      calls.push({ at: adv.rows, name, args: trimArgs(args), threw });
      if (name === "requestStart" && !threw) started = true;
    }
    const state = coordinator.getSnapshot().session.state;
    if (!terminal && started && (state === "completed" || state === "stopped")) {
      terminal = true;
      if (onTerminal) setTimeout(() => onTerminal(state), 0);
    }
  }
  tap.setListener(listener);
  lastTuning = preamble.tuning;

  function snapshotFinal() {
    const s = coordinator.getSnapshot();
    return { state: s.session.state, judgements: [...s.judgements], scorePartitions: [...s.scorePartitions], obstacleOutcomes: [...s.obstacleOutcomes], hazardOutcomes: [...s.hazardOutcomes], at: new Date().toISOString() };
  }

  /** Build the header (all objects serialized here, once) and the numeric parts. */
  function encodeParts() {
    const end = final ?? snapshotFinal();
    const head = {
      format: XR_CAPTURE_FORMAT, version: XR_CAPTURE_VERSION, capturedAt: startedAt, finishedAt: end.at,
      complete: final !== null && end.state === "completed", finalState: end.state,
      build: header.build, map: header.map, purpose: header.purpose, inputKind: header.inputKind, coordinator: header.coordinator, settings: header.settings ?? null,
      coordinateSpace: "WebXR local-floor reference space, metres; +X right, +Y up, -Z forward; quaternions x,y,z,w",
      notes: "xr rows: one per xrEquipmentFrame call (tMs = the evidence timestamp the judge gets; songMs = audio position at that frame). advances: one per gameplay.advance; calls[].at = number of advances before the call.",
      coordinatorGeneration, preamble, calls, strings, objects,
      tables: { xr: { columns: XR_FRAME_COLUMNS, rows: xr.rows }, advances: { columns: XR_ADVANCE_COLUMNS, rows: adv.rows } },
      summary: { xrFrames: xr.rows, advances: adv.rows, calls: calls.length, judgements: end.judgements.length },
      final: end
    };
    const json = new TextEncoder().encode(JSON.stringify(head, xrCaptureJsonReplacer));
    const prefix = new Uint8Array(12); prefix.set(new TextEncoder().encode(XR_CAPTURE_MAGIC), 0);
    const view = new DataView(prefix.buffer); view.setUint32(4, XR_CAPTURE_VERSION, true); view.setUint32(8, json.byteLength, true);
    const pad = new Uint8Array((8 - ((12 + json.byteLength) % 8)) % 8);
    if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) throw new Error("capture_requires_little_endian");
    return { header: head, parts: [prefix, json, pad, ...xr.parts(), ...adv.parts()] };
  }

  return Object.freeze({
    get active() { return active; },
    get xrFrames() { return xr.rows; },
    get advances() { return adv.rows; },
    /**
     * Record one XR equipment frame: the exact xrEquipmentFrame options, its result and the raw inputs.
     * @param {CaptureValue} options xrEquipmentFrame options as called.
     * @param {CaptureValue} frame Its result (null when a hand is missing).
     * @param {{grips?:CaptureValue,hands?:CaptureValue}|null} raw Unmerged controller grips and tracked hands.
     * @param {{positionSeconds?:number,playing?:boolean}|null} clock Audio clock at the frame.
     * @param {unknown} body Body calibration (T-pose or head defaults) behind options.calibration.
     */
    recordXrFrame(options, frame, raw, clock, body) {
      if (!active) return;
      const o = xr.next(), c = xr.chunk, id = options.identity;
      c[o] = id.timestampMs; c[o + 1] = clock && finite(clock.positionSeconds) ? clock.positionSeconds * 1000 : NaN; c[o + 2] = clock?.playing ? 1 : 0;
      c[o + 3] = XR_MODES.indexOf(options.mode); c[o + 4] = options.depth === true ? 1 : 0; c[o + 5] = Math.max(0, XR_READINESS.indexOf(options.readiness));
      c[o + 6] = id.frameSequence; c[o + 7] = str(id.sourceIdentity); c[o + 8] = str(id.calibrationId);
      c[o + 9] = options.calibration ? obj(options.calibration) : -1; c[o + 10] = body ? obj(body) : -1; c[o + 11] = obj(options.configIdentity);
      c[o + 12] = finite(options.scale) ? options.scale : NaN; c[o + 13] = frame ? 1 : 0;
      const grips = raw?.grips ?? options.grips, hands = raw?.hands ?? null;
      c[o + 14] = grips?.left ? 1 : hands?.left ? 2 : 0; c[o + 15] = grips?.right ? 1 : hands?.right ? 2 : 0;
      writePose(c, o + 16, options.head); writePose(c, o + 23, grips?.left); writePose(c, o + 30, grips?.right); writePose(c, o + 37, hands?.left); writePose(c, o + 44, hands?.right);
      if (frame) { inputRows.set(frame.input, xr.rows - 1); posesRows.set(frame.equipmentPoses, xr.rows - 1); }
    },
    /** Stop recording and freeze the final judgements. */
    finish() { if (!active) return; active = false; tap.setListener(null); final = snapshotFinal(); },
    /** The capture as a gzip Blob (works mid-run too: complete = false). */
    async toBlob() {
      const { parts } = encodeParts();
      const stream = new Blob(/** @type {BlobPart[]} */ (parts)).stream().pipeThrough(new CompressionStream("gzip"));
      return new Response(stream).blob();
    },
    /** Header only (summary, map identity, final judgements); for listings and sinks. */
    describe() { const { header: h } = encodeParts(); return Object.freeze({ format: h.format, version: h.version, capturedAt: h.capturedAt, complete: h.complete, finalState: h.finalState, map: h.map, purpose: h.purpose, inputKind: h.inputKind, summary: h.summary, durationSec: Math.max(0, (Date.parse(h.finishedAt) - Date.parse(h.capturedAt)) / 1000) }); }
  });
}

/** The account API's presigned upload accepts up to 10 MB. */
export const XR_CAPTURE_UPLOAD_LIMIT_BYTES = 10 * 1024 * 1024;

/**
 * Capture sink interface: `upload(capture) -> Promise<{id?:string}>` where capture is
 * `{ blob: Blob (gzip, format above), meta: ReturnType<recorder.describe> }`.
 * Default (no account / no dev flag): keep the last few captures in this browser (IndexedDB).
 * @param {{keep?: number, dbName?: string}} [options]
 */
export function createLocalCaptureSink({ keep = 5, dbName = "aerobeat-captures-v1" } = {}) {
  const open = () => new Promise((resolve, reject) => { const req = indexedDB.open(dbName, 1); req.onupgradeneeded = () => req.result.createObjectStore("captures", { keyPath: "id" }); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
  const done = (/** @type {IDBTransaction} */ tx) => new Promise((resolve, reject) => { tx.oncomplete = () => resolve(undefined); tx.onerror = tx.onabort = () => reject(tx.error); });
  return Object.freeze({
    kind: "local",
    async upload(/** @type {{blob:Blob,meta:CaptureValue}} */ capture) {
      if (typeof indexedDB === "undefined") return { id: null };
      const db = /** @type {IDBDatabase} */ (await open());
      try {
        const id = `${capture.meta?.capturedAt ?? new Date().toISOString()}:${Math.random().toString(16).slice(2, 8)}`;
        let tx = db.transaction("captures", "readwrite"); tx.objectStore("captures").put({ id, savedAt: Date.now(), meta: capture.meta, blob: capture.blob }); await done(tx);
        tx = db.transaction("captures", "readwrite"); const store = tx.objectStore("captures");
        const keys = await new Promise((resolve, reject) => { const r = store.getAllKeys(); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
        for (const key of /** @type {IDBValidKey[]} */ (keys).slice(0, Math.max(0, /** @type {IDBValidKey[]} */ (keys).length - keep))) store.delete(key);
        await done(tx);
        return { id };
      } finally { db.close(); }
    },
    /** Delete one saved capture. */
    async remove(/** @type {string} */ id) {
      if (typeof indexedDB === "undefined") return;
      const db = /** @type {IDBDatabase} */ (await open());
      try { const tx = db.transaction("captures", "readwrite"); tx.objectStore("captures").delete(id); await done(tx); } finally { db.close(); }
    },
    /** Saved captures, oldest first: [{id, savedAt, meta, blob}]. */
    async list() {
      if (typeof indexedDB === "undefined") return [];
      const db = /** @type {IDBDatabase} */ (await open());
      try { return await new Promise((resolve, reject) => { const r = db.transaction("captures").objectStore("captures").getAll(); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); } finally { db.close(); }
    }
  });
}

/**
 * Account sink (bsgen API, used only when GET /v1/me says capture:true; see connectAccountCaptureSink):
 *   1. POST {apiBase}/v1/captures                      -> { captureId, uploadUrl (presigned S3 PUT, <= 10 MB), expiresIn }
 *   2. PUT uploadUrl, body = the gzip capture bytes, Content-Type: application/octet-stream
 *   3. POST {apiBase}/v1/captures/{captureId}/complete { map: "beatsaver:<id>", difficulty, mode, input: "vr"|"webcam", durationSec, bytes }
 * Each capture is first saved as pending (IndexedDB) and removed only after "complete" succeeds;
 * retryPending() resends what is left (call it on launch).
 * @param {{apiBase: string, getAccessToken: () => Promise<string|null>|string|null, fetchImpl?: typeof fetch, pending?: {upload:(capture:{blob:Blob,meta:CaptureValue})=>Promise<{id:string|null}>, list:()=>Promise<CaptureValue[]>, remove:(id:string)=>Promise<void>}}} options
 */
export function createAccountCaptureSink({ apiBase, getAccessToken, fetchImpl = globalThis.fetch?.bind(globalThis), pending = createLocalCaptureSink({ keep: 20, dbName: "aerobeat-captures-pending-v1" }) }) {
  const base = String(apiBase).replace(/\/+$/u, "");
  async function send(/** @type {Blob} */ blob, /** @type {CaptureValue} */ meta) {
    if (blob.size > XR_CAPTURE_UPLOAD_LIMIT_BYTES) throw new Error(`capture_too_large:${blob.size}`);
    const token = await getAccessToken();
    if (!token) throw new Error("capture_upload_unauthenticated");
    const auth = { authorization: `Bearer ${token}` };
    const created = await fetchImpl(`${base}/v1/captures`, { method: "POST", headers: { ...auth, "content-type": "application/json" }, body: "{}" });
    if (!created.ok) throw new Error(`capture_create_failed:${created.status}`);
    const { captureId, uploadUrl } = await created.json();
    if (typeof captureId !== "string" || typeof uploadUrl !== "string") throw new Error("capture_create_invalid");
    const put = await fetchImpl(uploadUrl, { method: "PUT", headers: { "content-type": "application/octet-stream" }, body: blob });
    if (!put.ok) throw new Error(`capture_put_failed:${put.status}`);
    const map = meta?.map ?? {};
    const complete = await fetchImpl(`${base}/v1/captures/${encodeURIComponent(captureId)}/complete`, { method: "POST", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify({ map: map.beatSaverMapId ? `beatsaver:${map.beatSaverMapId}` : `package:${map.packageId ?? "unknown"}`, difficulty: map.difficulty ?? null, mode: map.mode ?? null, input: meta?.inputKind === "xr" || meta?.purpose === "visual_test" ? "vr" : "webcam", durationSec: meta?.durationSec ?? null, bytes: blob.size }) });
    if (!complete.ok) throw new Error(`capture_complete_failed:${complete.status}`);
    return captureId;
  }
  return Object.freeze({
    kind: "account",
    async upload(/** @type {{blob:Blob,meta:CaptureValue}} */ capture) {
      const { id } = await pending.upload(capture);
      const captureId = await send(capture.blob, capture.meta);
      if (id) await pending.remove(id);
      return { id: captureId };
    },
    /** Resend captures left pending by an earlier failure. Returns how many were sent. */
    async retryPending() {
      let sent = 0;
      for (const entry of await pending.list()) {
        try { await send(entry.blob, entry.meta); await pending.remove(entry.id); sent += 1; }
        catch (error) { console.warn("Capture Data retry:", error instanceof Error ? error.message : String(error)); }
      }
      return sent;
    }
  });
}

/**
 * Use the account sink when the signed-in account has the captureData dev flag (GET /v1/me -> capture:true),
 * and resend pending captures. Returns the sink, or null (flag off / signed out: the local sink stays).
 * @param {{apiBase:string, getAccessToken:() => Promise<string|null>|string|null, fetchImpl?: typeof fetch}} options
 */
export async function connectAccountCaptureSink(options) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch?.bind(globalThis);
  const token = await options.getAccessToken();
  if (!token) return null;
  const me = await fetchImpl(`${String(options.apiBase).replace(/\/+$/u, "")}/v1/me`, { headers: { authorization: `Bearer ${token}` } });
  if (!me.ok || (await me.json().catch(() => ({})))?.capture !== true) return null;
  const sink = createAccountCaptureSink({ ...options, fetchImpl });
  void sink.retryPending();
  return sink;
}
