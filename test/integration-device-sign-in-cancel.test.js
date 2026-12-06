// @ts-check
// Source regression: switching from a pending device flow must not adopt its late approval.
import test from "node:test";
import assert from "node:assert/strict";
import { createDeviceSession, DEVICE_SESSION_KEY, runDeviceSignIn } from "../src/integration/device-sign-in.js";

for (const at of ["start", "token", "network"]) test(`cancel during ${at} response preserves session and emits no late callback`, async () => {
  const state = new Map([[DEVICE_SESSION_KEY, JSON.stringify({ idToken: "prior-session", refreshToken: "prior-refresh", expiresAt: 4102444800000 })]]);
  const saved = state.get(DEVICE_SESSION_KEY);
  const storage = { getItem: (k) => state.get(k) ?? null, setItem: (k, v) => { state.set(k, v); }, removeItem: (k) => { state.delete(k); } };
  const signal = { cancelled: false }, shown = [], polls = [];
  /** @type {() => void} */ let reached = () => {};
  const pending = new Promise((resolve) => { reached = () => resolve(undefined); });
  /** @type {(response: Response) => void} */ let release = () => {};
  /** @type {(error: Error) => void} */ let reject = () => {};
  const answer = new Promise((resolve, fail) => { release = resolve; reject = fail; });
  /** @type {typeof fetch} */
  const fetch = async (input) => {
    const isStart = String(input).endsWith("/device");
    if (at === "start" || !isStart) { reached(); return answer; }
    return new Response(JSON.stringify({ deviceCode: "fixture-device", userCode: "WXYZ-1234", expiresIn: 600, interval: 1 }), { status: 200 });
  };
  const result = runDeviceSignIn({ fetch, session: createDeviceSession({ storage, fetch }), signal, sleep: async () => {}, onStart: (start) => shown.push(start), onPoll: (code) => polls.push(code) });
  await pending;
  signal.cancelled = true;
  if (at === "network") reject(new Error("fixture offline"));
  else release(new Response(JSON.stringify(at === "start" ? { deviceCode: "fixture-device", userCode: "WXYZ-1234" } : { idToken: "late-session", refreshToken: "late-refresh", expiresIn: 86400 }), { status: 200 }));
  assert.equal(await result, "cancelled");
  assert.equal(state.get(DEVICE_SESSION_KEY), saved);
  assert.deepEqual(polls, []);
  assert.equal(shown.length, at === "start" ? 0 : 1);
});
