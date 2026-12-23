// @ts-check
// VR device sign-in (device code; contract in .plans/2026-12-01-menu-integration.md, bsgen Lead):
//
//   POST /v1/auth/device               -> {deviceCode, userCode, verificationUri, verificationUriComplete, expiresIn, interval}
//   POST /v1/auth/device/token {deviceCode}
//                                      -> 400 authorization_pending | expired_token, 429 slow_down,
//                                         200 {idToken (AeroBeat session token, 24 h), refreshToken (90 d), expiresIn}
//   POST /v1/auth/refresh {refreshToken} -> 200 {idToken, refreshToken?, expiresIn}
//
// The headset shows the user code and a QR code of verificationUriComplete; the athlete approves
// on https://www.aerobeat-workouts.com/link/ in a phone or computer browser. This module polls
// every `interval` seconds (+5 s on slow_down) and stores the session in localStorage, refreshing
// it near expiry. aerobeat-web-api has no device flow or custom-session support yet, so this is the
// adapter: `createDeviceSession().getToken()` is a token source auth.js puts in front of Cognito.
import qrcode from "./vendor/qrcode-generator.js";

export const API_BASE = "https://api.aerobeat-workouts.com";
export const DEVICE_SESSION_KEY = "aerobeat.auth.device";

/**
 * @typedef {{deviceCode: string, userCode: string, verificationUri: string, verificationUriComplete: string, expiresIn: number, interval: number}} DeviceStart
 * @typedef {{idToken: string, refreshToken: string, expiresAt: number}} DeviceSession
 * @typedef {{getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem(k: string): void}} SessionStorageLike
 * @typedef {{status: number, body: Record<string, unknown>}} Answer
 */

/**
 * @param {typeof fetch} fetchImpl @param {string} base @param {string} path @param {unknown} body
 * @returns {Promise<Answer>}
 */
async function post(fetchImpl, base, path, body) {
  const response = await fetchImpl(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}), credentials: "omit", referrerPolicy: "no-referrer" });
  let parsed = {};
  try { const json = await response.json(); if (json && typeof json === "object") parsed = json; } catch { parsed = {}; }
  return { status: response.status, body: /** @type {Record<string, unknown>} */ (parsed) };
}

/**
 * The headset's device session: a stored AeroBeat session token, refreshed near expiry.
 * @param {{fetch?: typeof fetch, base?: string, storage?: SessionStorageLike | null, now?: () => number}} [options]
 */
export function createDeviceSession({ fetch: fetchImpl = globalThis.fetch.bind(globalThis), base = API_BASE, storage = globalThis.localStorage ?? null, now = Date.now } = {}) {
  /** @returns {DeviceSession | null} */
  const read = () => {
    try { const s = JSON.parse(storage?.getItem(DEVICE_SESSION_KEY) ?? "null"); return s && typeof s.idToken === "string" && typeof s.refreshToken === "string" ? s : null; } catch { return null; }
  };
  /** @param {DeviceSession | null} s */
  const write = (s) => { try { if (s) storage?.setItem(DEVICE_SESSION_KEY, JSON.stringify(s)); else storage?.removeItem(DEVICE_SESSION_KEY); } catch { /* storage blocked */ } };
  /** @param {Record<string, unknown>} body @param {string} [refreshToken] @returns {DeviceSession | null} */
  const fromAnswer = (body, refreshToken) => {
    const idToken = typeof body.idToken === "string" ? body.idToken : null;
    const refresh = typeof body.refreshToken === "string" ? body.refreshToken : refreshToken ?? null;
    if (!idToken || !refresh) return null;
    const expiresIn = typeof body.expiresIn === "number" && body.expiresIn > 0 ? body.expiresIn : 24 * 3600;
    return { idToken, refreshToken: refresh, expiresAt: now() + expiresIn * 1000 };
  };
  return {
    get signedIn() { return read() !== null; },
    /** Stores a session from a device/token or refresh answer. @param {Record<string, unknown>} body */
    store(body) { const s = fromAnswer(body); if (s) write(s); return s !== null; },
    /** A current session token, refreshed within 5 minutes of expiry; null when there is none. */
    async getToken() {
      const s = read();
      if (!s) return null;
      if (s.expiresAt - now() > 5 * 60_000) return s.idToken;
      try {
        const answer = await post(fetchImpl, base, "/v1/auth/refresh", { refreshToken: s.refreshToken });
        const next = answer.status === 200 ? fromAnswer(answer.body, s.refreshToken) : null;
        if (next) { write(next); return next.idToken; }
        // Only a refusal ends the session; a busy or failing server does not.
        if ([200, 400, 401, 403].includes(answer.status)) { write(null); return null; }
      } catch { /* network: keep the session */ }
      return s.expiresAt > now() ? s.idToken : null;
    },
    clear() { write(null); }
  };
}
/** @typedef {ReturnType<typeof createDeviceSession>} DeviceSessionStore */

/**
 * Starts a device sign-in and polls until it is approved, expires or is cancelled.
 * `onStart` gets the code to show; resolves "approved" (session stored), "expired", "cancelled"
 * or "error". `onPoll` reports each pending answer (tests, E2E).
 * @param {{session: DeviceSessionStore, fetch?: typeof fetch, base?: string, sleep?: (ms: number) => Promise<void>,
 *   onStart?: (start: DeviceStart) => void, onPoll?: (code: string) => void, signal?: {cancelled: boolean}}} options
 * @returns {Promise<"approved" | "expired" | "cancelled" | "error">}
 */
export async function runDeviceSignIn({ session, fetch: fetchImpl = globalThis.fetch.bind(globalThis), base = API_BASE, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), onStart = () => {}, onPoll = () => {}, signal = { cancelled: false } }) {
  const started = await post(fetchImpl, base, "/v1/auth/device", {});
  if (signal.cancelled) return "cancelled";
  const b = started.body;
  if (started.status !== 200 || typeof b.deviceCode !== "string" || typeof b.userCode !== "string") return "error";
  /** @type {DeviceStart} */
  const start = { deviceCode: b.deviceCode, userCode: b.userCode, verificationUri: String(b.verificationUri ?? ""), verificationUriComplete: String(b.verificationUriComplete ?? b.verificationUri ?? ""), expiresIn: Number(b.expiresIn) || 600, interval: Number(b.interval) || 5 };
  onStart(start);
  let interval = start.interval;
  const deadline = Date.now() + start.expiresIn * 1000;
  while (!signal.cancelled) {
    await sleep(interval * 1000);
    if (signal.cancelled) return "cancelled";
    if (Date.now() > deadline) return "expired";
    /** @type {Answer} */
    let answer;
    try { answer = await post(fetchImpl, base, "/v1/auth/device/token", { deviceCode: start.deviceCode }); } catch { if (signal.cancelled) return "cancelled"; onPoll("network"); continue; }
    if (signal.cancelled) return "cancelled";
    if (answer.status === 200) return session.store(answer.body) ? "approved" : "error";
    const code = String(answer.body.code ?? answer.status);
    onPoll(code);
    if (answer.status === 429 || code === "slow_down") { interval += 5; continue; }
    if (code === "authorization_pending") continue;
    if (code === "expired_token") return "expired";
    return "error";
  }
  return "cancelled";
}

/**
 * A QR code of `text` drawn on a canvas (dark modules on white, 4-module quiet zone), made locally.
 * @param {string} text @param {number} [size] canvas width and height in px
 * @returns {HTMLCanvasElement}
 */
export function qrCanvas(text, size = 512) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount(), quiet = 4, cell = Math.floor(size / (n + quiet * 2));
  const c = document.createElement("canvas"); c.width = size; c.height = size;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, size, size);
  const offset = Math.floor((size - cell * n) / 2);
  g.fillStyle = "#000000";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect(offset + x * cell, offset + y * cell, cell, cell);
  return c;
}

/**
 * QR module matrix (true = dark) for tests.
 * @param {string} text @returns {boolean[][]}
 */
export function qrMatrix(text) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x)));
}
