// @ts-check
/**
 * Capture Data upload (Bead aerobeat-web-assembly-m5ix.17): every signed-in athlete who has not opted out.
 *
 * - Eligible = signed in (setAccount) AND GET /v1/me says `capture: true` (the API's default unless the
 *   athlete opted out) AND not opted out locally.
 * - Finished runs are queued in IndexedDB (`aerobeat-capture-queue-v1`) and uploaded later, one at a time,
 *   in idle time (requestIdleCallback) and never while a run is in motion. What is left is retried on the
 *   next sign-in / launch.
 * - Upload (bsgen account API): POST {apiBase}/v1/captures {bytes: exact gzip size, 1..10485760}
 *   -> {captureId, uploadUrl, expiresIn, maxBytes} (403 when opted out); PUT uploadUrl (presigned for that
 *   exact Content-Length, Content-Type application/octet-stream) with the same gzip bytes; POST {apiBase}/v1/captures/{captureId}/complete {map, mode, input, durationSec, bytes, difficulty?}
 *   (201; a repeat answers 200 {repeat:true}, so a retried complete is safe).
 * - Opt-out: setOptedOut(true) persists locally (localStorage `aerobeat.captureOptOut`), sends
 *   PUT {apiBase}/v1/me/prefs {captureOptOut:true} when signed in, and drops queued uploads.
 */

import { RETRY_CAPS_MS, retryDelay } from "./integration/athlete-load.js";

/** The account API's presigned upload accepts up to 10 MB. */
export const CAPTURE_UPLOAD_LIMIT_BYTES = 10 * 1024 * 1024;
const OPT_OUT_KEY = "aerobeat.captureOptOut";
const QUEUE_LIMIT = 20;

/** @typedef {{blob: Blob, meta: Record<string, unknown>}} QueuedCapture */
/** @typedef {{apiBase: string, getAccessToken: () => Promise<string|null>|string|null}} CaptureAccount */

/** IndexedDB queue of captures waiting for upload (oldest first; at most `limit`, oldest dropped). */
export function createCaptureQueue({ dbName = "aerobeat-capture-queue-v1", limit = QUEUE_LIMIT } = {}) {
  const available = () => typeof indexedDB !== "undefined";
  const open = () => /** @type {Promise<IDBDatabase>} */ (new Promise((resolve, reject) => { const req = indexedDB.open(dbName, 1); req.onupgradeneeded = () => req.result.createObjectStore("captures", { keyPath: "id", autoIncrement: true }); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }));
  const done = (/** @type {IDBTransaction} */ tx) => new Promise((resolve, reject) => { tx.oncomplete = () => resolve(undefined); tx.onerror = tx.onabort = () => reject(tx.error); });
  const result = (/** @type {IDBRequest} */ r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  /** @template T @param {(db: IDBDatabase) => Promise<T>} fn @returns {Promise<T>} */
  async function withDb(fn) { const db = await open(); try { return await fn(db); } finally { db.close(); } }
  return Object.freeze({
    /** @param {QueuedCapture} capture */
    async add(capture) {
      if (!available()) return;
      await withDb(async (db) => {
        const tx = db.transaction("captures", "readwrite"), store = tx.objectStore("captures");
        store.add({ savedAt: Date.now(), meta: capture.meta, blob: capture.blob });
        const keys = /** @type {IDBValidKey[]} */ (await result(store.getAllKeys()));
        for (const key of keys.slice(0, Math.max(0, keys.length + 1 - limit - 1))) store.delete(key);
        await done(tx);
      });
    },
    /** @returns {Promise<Array<QueuedCapture & {id: number}>>} */
    async list() { return available() ? withDb(async (db) => /** @type {Array<QueuedCapture & {id: number}>} */ (await result(db.transaction("captures").objectStore("captures").getAll()))) : []; },
    /** @param {number} id */
    async remove(id) { if (available()) await withDb(async (db) => { const tx = db.transaction("captures", "readwrite"); tx.objectStore("captures").delete(id); await done(tx); }); },
    async clear() { if (available()) await withDb(async (db) => { const tx = db.transaction("captures", "readwrite"); tx.objectStore("captures").clear(); await done(tx); }); }
  });
}

/**
 * @param {{
 *   isBusy: () => boolean,
 *   queue?: ReturnType<typeof createCaptureQueue>,
 *   fetchImpl?: typeof fetch,
 *   storage?: {getItem(key:string):string|null, setItem(key:string,value:string):void} | null,
 *   schedule?: (fn: () => void) => void
 * }} options isBusy: true while a run is in motion (no uploads then).
 */
export function createCaptureSink({ isBusy, queue = createCaptureQueue(), fetchImpl = globalThis.fetch?.bind(globalThis), storage = safeStorage(), schedule = idle }) {
  /** @type {CaptureAccount|null} */ let account = null;
  let localOptOut = storage?.getItem(OPT_OUT_KEY) === "true";
  let serverOptOut = false, meLoaded = false, draining = false, retryDelayMs = 30000;
  /** @type {ReturnType<typeof setTimeout>|null} */ let retryTimer = null;
  const base = () => String(account?.apiBase ?? "").replace(/\/+$/u, "");
  async function authHeaders() { const token = account ? await account.getAccessToken() : null; if (!token) throw new Error("capture_upload_unauthenticated"); return { authorization: `Bearer ${token}` }; }

  async function send(/** @type {QueuedCapture} */ capture) {
    const { blob, meta } = capture;
    if (blob.size < 1 || blob.size > CAPTURE_UPLOAD_LIMIT_BYTES) return "too_large";
    const auth = await authHeaders();
    const created = await fetchImpl(`${base()}/v1/captures`, { method: "POST", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify({ bytes: blob.size }) });
    if (created.status === 403) { serverOptOut = true; await queue.clear().catch(() => {}); return "opted_out"; }
    if (!created.ok) throw new Error(`capture_create_failed:${created.status}`);
    const { captureId, uploadUrl, maxBytes } = await created.json();
    if (typeof captureId !== "string" || typeof uploadUrl !== "string") throw new Error("capture_create_invalid");
    if (typeof maxBytes === "number" && blob.size > maxBytes) return "too_large";
    const put = await fetchImpl(uploadUrl, { method: "PUT", headers: { "content-type": "application/octet-stream" }, body: blob });
    if (!put.ok) throw new Error(`capture_put_failed:${put.status}`);
    const map = /** @type {Record<string, unknown>} */ (meta.map ?? {});
    const body = { map: map.beatSaverMapId ? `beatsaver:${String(map.beatSaverMapId).toLowerCase()}` : `package:${map.packageId ?? "unknown"}`, ...(map.difficulty ? { difficulty: map.difficulty } : {}), mode: map.mode ?? null, input: meta.input === "vr" ? "vr" : "webcam", durationSec: meta.durationSec ?? null, bytes: blob.size };
    const complete = await fetchImpl(`${base()}/v1/captures/${encodeURIComponent(captureId)}/complete`, { method: "POST", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!complete.ok) throw new Error(`capture_complete_failed:${complete.status}`);
    return captureId;
  }

  /** Upload queued captures one by one while idle; stop when a run starts or a request fails. */
  async function drain() {
    if (draining || !eligible()) return;
    draining = true;
    try {
      for (const entry of await queue.list()) {
        if (!eligible() || isBusy()) return;
        try { await send(entry); await queue.remove(entry.id); retryDelayMs = 30000; }
        catch (error) {
          console.warn("Capture Data upload:", error instanceof Error ? error.message : String(error));
          if (!retryTimer) { retryTimer = later(() => { retryTimer = null; kick(); }, retryDelayMs); retryDelayMs = Math.min(retryDelayMs * 2, 30 * 60000); }
          return;
        }
        await new Promise((resolve) => schedule(() => resolve(undefined)));
      }
    } finally { draining = false; }
  }
  function kick() { schedule(() => { if (isBusy()) { later(kick, 5000); return; } void drain(); }); }
  function eligible() { return account !== null && meLoaded && !serverOptOut && !localOptOut; }

  const settings = Object.freeze({
    /** True when this athlete opted out (locally or on the account). */
    get optedOut() { return localOptOut || serverOptOut; },
    /** Persist the choice locally and, when signed in, on the account (PUT /v1/me/prefs {captureOptOut}). Opting out drops queued uploads. @param {boolean} value */
    async setOptedOut(value) {
      const optOut = value === true;
      localOptOut = optOut; serverOptOut = optOut;
      try { storage?.setItem(OPT_OUT_KEY, String(optOut)); } catch { /* non-persistable context */ }
      if (optOut) await queue.clear().catch(() => {});
      if (account) {
        const response = await fetchImpl(`${base()}/v1/me/prefs`, { method: "PUT", headers: { ...(await authHeaders()), "content-type": "application/json" }, body: JSON.stringify({ captureOptOut: optOut }) });
        if (!response.ok) throw new Error(`capture_opt_out_failed:${response.status}`);
      }
      if (!optOut) kick();
    }
  });

  /** A busy or unreachable /v1/me is asked again a few times (same delays as the athlete load). */
  async function loadMe(/** @type {CaptureAccount} */ current, /** @type {number} */ tries) {
    const again = () => {
      if (tries < RETRY_CAPS_MS.length) later(() => { if (account === current) void loadMe(current, tries + 1).catch((error) => console.warn("Capture Data:", error instanceof Error ? error.message : String(error))); }, retryDelay(tries, Math.random));
    };
    let me;
    try { me = await fetchImpl(`${base()}/v1/me`, { headers: await authHeaders() }); }
    catch (error) { if (account === current) again(); throw error; }
    if (account !== current) return false;
    if (!me.ok) { if (me.status === 429 || me.status >= 500) again(); throw new Error(`capture_me_failed:${me.status}`); }
    const body = await me.json().catch(() => ({}));
    serverOptOut = body?.capture !== true; meLoaded = true;
    // The account is the record when signed in; the local flag follows it.
    localOptOut = serverOptOut; try { storage?.setItem(OPT_OUT_KEY, String(serverOptOut)); } catch { /* non-persistable */ }
    kick();
    return eligible();
  }

  return Object.freeze({
    settings,
    /** Whether a finished run should be recorded for upload now. */
    get eligible() { return eligible(); },
    /**
     * Signed in (or out: null). Reads GET /v1/me (capture: true|false), then resends what is queued.
     * @param {CaptureAccount|null} next
     */
    async setAccount(next) {
      account = next && typeof next.apiBase === "string" && typeof next.getAccessToken === "function" ? next : null;
      meLoaded = false; serverOptOut = false;
      return account ? loadMe(account, 0) : false;
    },
    /**
     * Build and queue a finished run's capture later, in idle time and only while no run is in motion
     * (serializing a capture is not free). No-op when not eligible.
     * @param {() => Promise<QueuedCapture|null>} produce
     */
    enqueueWhenIdle(produce) {
      if (!eligible()) return;
      const attempt = () => schedule(() => {
        if (isBusy()) { later(attempt, 5000); return; }
        void produce().then((capture) => capture && eligible() ? queue.add(capture).then(kick) : undefined).catch((error) => console.warn("Capture Data:", error instanceof Error ? error.message : String(error)));
      });
      attempt();
    },
    /** Queue a finished run's capture for idle upload (no-op when not eligible). @param {QueuedCapture} capture */
    async enqueue(capture) {
      if (!eligible()) return false;
      await queue.add(capture);
      kick();
      return true;
    },
    /** Pending uploads (for diagnostics and tests). */
    pending: () => queue.list(),
    /** Upload now if idle (tests; normally automatic). */
    flush: () => drain()
  });
}

/** A timer that never keeps a process alive (node tests). @param {() => void} fn @param {number} ms */
function later(fn, ms) { const timer = setTimeout(fn, ms); /** @type {{unref?: () => void}} */ (/** @type {unknown} */ (timer)).unref?.(); return timer; }
/** requestIdleCallback when available, else a short timeout. @param {() => void} fn */
function idle(fn) { if (typeof globalThis.requestIdleCallback === "function") globalThis.requestIdleCallback(() => fn(), { timeout: 10000 }); else setTimeout(fn, 200); }
function safeStorage() { try { return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage; } catch { return null; } }
