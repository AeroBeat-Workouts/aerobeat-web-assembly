// @ts-check
// VR device sign-in (src/integration/device-sign-in.js): the device-code poll loop, session
// storage and refresh, the auth.js token order, and the locally made QR code. Fake API only.
import test from "node:test";
import assert from "node:assert/strict";
import { DEVICE_SESSION_KEY, createDeviceSession, qrMatrix, runDeviceSignIn } from "../src/integration/device-sign-in.js";
import { createAuth } from "../src/integration/auth.js";

function memoryStorage() {
  /** @type {Map<string, string>} */
  const data = new Map();
  return { data, getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data.set(k, v); }, removeItem: (/** @type {string} */ k) => { data.delete(k); } };
}
const START = { deviceCode: "dev-1", userCode: "WXYZ-1234", verificationUri: "https://www.aerobeat-workouts.com/link/", verificationUriComplete: "https://www.aerobeat-workouts.com/link/?user_code=WXYZ-1234", expiresIn: 600, interval: 5 };

/** Fake API: /v1/auth/device, then the token answers in order. @param {{status: number, body: unknown}[]} answers */
function fakeApi(answers, extra = /** @type {Record<string, {status: number, body: unknown}>} */ ({})) {
  /** @type {{path: string, body: unknown}[]} */
  const calls = [];
  /** @type {typeof fetch} */
  const impl = async (input, init = {}) => {
    const path = String(input).replace("https://api.aerobeat-workouts.com", "");
    calls.push({ path, body: init.body ? JSON.parse(String(init.body)) : null });
    const a = path === "/v1/auth/device" ? { status: 200, body: START } : path === "/v1/auth/device/token" ? answers.shift() ?? { status: 400, body: { code: "authorization_pending" } } : extra[path] ?? { status: 404, body: {} };
    return new Response(JSON.stringify(a.body), { status: a.status });
  };
  return { impl, calls };
}

test("device flow: shows the code, polls every interval (+5 s on slow_down), stores the session on approval", async () => {
  const storage = memoryStorage();
  const api = fakeApi([{ status: 400, body: { code: "authorization_pending" } }, { status: 429, body: { code: "slow_down" } }, { status: 200, body: { idToken: "abs1.session", refreshToken: "r-90d", expiresIn: 86400 } }]);
  const session = createDeviceSession({ fetch: api.impl, storage, now: () => 1000 });
  /** @type {number[]} */
  const slept = [];
  /** @type {unknown[]} */
  const shown = [];
  /** @type {string[]} */
  const polls = [];
  const result = await runDeviceSignIn({ session, fetch: api.impl, sleep: async (ms) => { slept.push(ms); }, onStart: (s) => shown.push(s), onPoll: (c) => polls.push(c) });
  assert.equal(result, "approved");
  assert.deepEqual(shown, [START]);
  assert.deepEqual(slept, [5000, 5000, 10000]);
  assert.deepEqual(polls, ["authorization_pending", "slow_down"]);
  assert.deepEqual(api.calls.filter((c) => c.path === "/v1/auth/device/token").map((c) => c.body), [{ deviceCode: "dev-1" }, { deviceCode: "dev-1" }, { deviceCode: "dev-1" }]);
  assert.deepEqual(JSON.parse(storage.data.get(DEVICE_SESSION_KEY) ?? "null"), { idToken: "abs1.session", refreshToken: "r-90d", expiresAt: 1000 + 86400_000 });
  assert.equal(await session.getToken(), "abs1.session");
});

test("device flow: expired_token ends it; cancel stops polling; a failed start is an error", async () => {
  const storage = memoryStorage();
  const expired = fakeApi([{ status: 400, body: { code: "expired_token" } }]);
  assert.equal(await runDeviceSignIn({ session: createDeviceSession({ fetch: expired.impl, storage }), fetch: expired.impl, sleep: async () => {} }), "expired");
  const signal = { cancelled: false };
  const pending = fakeApi([]);
  let n = 0;
  const cancelled = await runDeviceSignIn({ session: createDeviceSession({ fetch: pending.impl, storage }), fetch: pending.impl, signal, sleep: async () => { if (++n === 3) signal.cancelled = true; } });
  assert.equal(cancelled, "cancelled");
  assert.equal(storage.data.has(DEVICE_SESSION_KEY), false);
  /** @type {typeof fetch} */
  const down = async () => new Response("{}", { status: 503 });
  assert.equal(await runDeviceSignIn({ session: createDeviceSession({ fetch: down, storage }), fetch: down, sleep: async () => {} }), "error");
});

test("device session: refreshes near expiry; a failed refresh signs out", async () => {
  const storage = memoryStorage();
  let now = 0;
  const api = fakeApi([], { "/v1/auth/refresh": { status: 200, body: { idToken: "abs1.new", expiresIn: 86400 } } });
  const session = createDeviceSession({ fetch: api.impl, storage, now: () => now });
  session.store({ idToken: "abs1.old", refreshToken: "r1", expiresIn: 600 });
  assert.equal(await session.getToken(), "abs1.old");
  now = 400_000;   // within 5 min of expiry
  assert.equal(await session.getToken(), "abs1.new");
  assert.deepEqual(api.calls.at(-1), { path: "/v1/auth/refresh", body: { refreshToken: "r1" } });
  assert.equal(JSON.parse(storage.data.get(DEVICE_SESSION_KEY) ?? "{}").refreshToken, "r1", "refresh token kept when the answer has none");
  now = 400_000 + 86400_000;
  const denied = fakeApi([], { "/v1/auth/refresh": { status: 401, body: { code: "unauthenticated" } } });
  const s2 = createDeviceSession({ fetch: denied.impl, storage, now: () => now });
  assert.equal(await s2.getToken(), null);
  assert.equal(s2.signedIn, false);
});

test("auth token order: E2E override, then the device session, then Cognito; device sign-out stays local", async () => {
  const storage = memoryStorage();
  /** @type {string[]} */
  const seen = [];
  /** @type {typeof fetch} */
  const fetchImpl = async (_input, init = {}) => { const a = /** @type {Record<string, string>} */ (init.headers ?? {}).authorization ?? ""; seen.push(a); return new Response(JSON.stringify({ athleteId: "a", tier: a.includes("abs1") ? "paid" : "free" }), { status: 200 }); };
  const device = createDeviceSession({ fetch: fetchImpl, storage });
  /** @type {string[]} */
  const cognitoCalls = [];
  const createSignIn = () => ({ beginSignIn: async () => {}, completeSignIn: async () => {}, getToken: async () => "cognito-token", signOut: async () => { cognitoCalls.push("signout"); }, isSignedIn: () => false });
  const location = { href: "http://localhost:5173/review/integration/", origin: "http://localhost:5173", pathname: "/review/integration/", assign: () => {} };
  const auth = createAuth({ location, history: { replaceState: () => {} }, fetch: fetchImpl, createSignIn, device });
  assert.equal(await auth.getToken(), "cognito-token");
  device.store({ idToken: "abs1.device", refreshToken: "r", expiresIn: 86400 });
  assert.equal(await auth.getToken(), "abs1.device");
  assert.equal(await auth.deviceSignedIn(), "paid");
  assert.equal(await auth.setOverrideToken("override"), "free");
  assert.equal(await auth.getToken(), "override");
  await auth.signOut();
  assert.equal(device.signedIn, false);
  assert.deepEqual(cognitoCalls, [], "a device session does not go to the hosted logout page");
});

test("QR code: made locally, a valid QR matrix for the approval link", () => {
  const m = qrMatrix(START.verificationUriComplete);
  assert.ok(m.length >= 21 && (m.length - 17) % 4 === 0, `QR size ${m.length}`);
  // Finder patterns in three corners: dark 7x7 border with a dark 3x3 centre.
  for (const [r, c] of [[0, 0], [0, m.length - 7], [m.length - 7, 0]]) {
    for (let i = 0; i < 7; i++) { assert.ok(m[r][c + i] && m[r + 6][c + i] && m[r + i][c] && m[r + i][c + 6]); }
    assert.ok(m[r + 3][c + 3] && !m[r + 1][c + 1]);
  }
});
