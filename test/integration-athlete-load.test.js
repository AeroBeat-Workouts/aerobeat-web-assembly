// @ts-check
// Retrying GET /v1/me (bead ep2gp): a busy API never turns a signed-in athlete into a guest.
import test from "node:test";
import assert from "node:assert/strict";
import { createCognitoSignIn } from "@aerobeat/web-vendor-cognito";
import { createAuth } from "../src/integration/auth.js";
import { RECHECK_MS, retryAfterMs, retryDelay } from "../src/integration/athlete-load.js";
import { createDeviceSession } from "../src/integration/device-sign-in.js";
import { createCaptureSink } from "../src/capture-upload.js";

const flush = async () => { for (let i = 0; i < 20; i += 1) await new Promise((resolve) => setImmediate(resolve)); };
/** @param {import("node:test").TestContext} t @param {number} ms */
async function tick(t, ms) { t.mock.timers.tick(ms); await flush(); }
const ok = (athleteId = "a1", tier = "paid") => () => new Response(JSON.stringify({ athleteId, tier }), { status: 200 });
const fail = (status, body = "{}", headers = {}) => () => new Response(body, { status, headers });
const network = () => { throw new TypeError("fetch failed"); };
const hang = (/** @type {RequestInit} */ init) => new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason)));

/** A signed-in (or guest) page whose /v1/me answers come from `answers`; the last one repeats.
 * random() is 1, so the quick delays are exactly 1, 2, 4, 8 s and the recheck is 75 s. */
function page(t, answers, { token = /** @type {string | null} */ ("tok") } = {}) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const state = { token, calls: 0, answers };
  const auth = createAuth({
    location: { href: "http://localhost:5173/review/integration/", origin: "http://localhost:5173", pathname: "/review/integration/", assign() {} },
    history: { replaceState() {} }, random: () => 1,
    fetch: /** @type {typeof fetch} */ (async (_url, init = {}) => {
      state.calls += 1;
      const answer = state.answers.length > 1 ? state.answers.shift() : state.answers[0];
      return answer(init);
    }),
    createSignIn: () => ({ async beginSignIn() {}, async completeSignIn() {}, async getToken() { return state.token; },
      async signOut() { state.token = null; }, isSignedIn: () => state.token !== null })
  });
  /** @type {(string | null)[]} */ const tiers = [];
  auth.onChange(() => tiers.push(auth.tier));
  return { auth, state, tiers };
}
async function boot(t, auth) { const ready = auth.ready(); await flush(); await tick(t, 0); return ready; }

for (const [name, answer] of /** @type {[string, any][]} */ ([["503", fail(503)], ["429", fail(429)], ["network error", network], ["non-JSON 503", fail(503, "<html>busy</html>")], ["empty 500", fail(500, "")]])) {
  test(`${name} then success: unknown, never a guest or a tier, then the athlete`, async (t) => {
    const { auth, state, tiers } = page(t, [answer, ok()]);
    await boot(t, auth);
    assert.deepEqual([auth.signedIn, auth.unknown, auth.unreachable, auth.tier], [true, true, false, null]);
    await tick(t, 999);
    assert.equal(state.calls, 1);
    await tick(t, 1);
    assert.deepEqual([state.calls, auth.tier, auth.unknown, tiers], [2, "paid", false, ["paid"]]);
    await tick(t, 10 * RECHECK_MS);
    assert.equal(state.calls, 2);
  });
}

test("a request that never answers times out after 8 s and is retried; boot does not wait longer", async (t) => {
  const { auth, state } = page(t, [hang, ok()]);
  let booted = false;
  void auth.ready().then(() => { booted = true; });
  await flush();
  await tick(t, 8000);
  assert.equal(booted, true);
  assert.deepEqual([auth.unknown, auth.tier], [true, null]);
  await tick(t, 1000);
  assert.deepEqual([state.calls, auth.tier], [2, "paid"]);
});

test("delays: full jitter over 1, 2, 4, 8 s; a readable Retry-After raises them", () => {
  assert.deepEqual([0, 1, 2, 3].map((n) => retryDelay(n, () => .5)), [500, 1000, 2000, 4000]);
  assert.equal(retryDelay(0, () => 0, 3000), 3000);
  assert.equal(retryDelay(0, () => 0, 3600_000), RECHECK_MS);
  assert.deepEqual([retryAfterMs("5"), retryAfterMs(null), retryAfterMs("soon"), retryAfterMs("Thu, 01 Jan 1970 00:00:10 GMT", 4000)], [5000, 0, 0, 6000]);
});

test("Retry-After is honoured", async (t) => {
  const { auth, state } = page(t, [fail(429, "{}", { "retry-after": "5" }), ok()]);
  await boot(t, auth);
  await tick(t, 4999);
  assert.equal(state.calls, 1);
  await tick(t, 1);
  assert.equal(auth.tier, "paid");
});

/** Runs out the four quick retries. */
async function exhaust(t) { for (const ms of [1000, 2000, 4000, 8000]) await tick(t, ms); }

test("quick retries used up: unreachable, slow recheck, then success", async (t) => {
  const { auth, state, tiers } = page(t, [fail(503)]);
  await boot(t, auth);
  await exhaust(t);
  assert.deepEqual([state.calls, auth.unreachable, auth.unknown, auth.signedIn, auth.tier], [5, true, true, true, null]);
  await tick(t, 74_999);
  assert.equal(state.calls, 5);
  await tick(t, 1);
  assert.deepEqual([state.calls, auth.unreachable], [6, true]);
  state.answers = [ok()];
  await tick(t, 75_000);
  assert.deepEqual([state.calls, auth.tier, auth.unreachable, tiers], [7, "paid", false, ["paid"]]);
});

test("manual Retry asks at once, not twice while in flight, and replaces the pending recheck", async (t) => {
  const { auth, state } = page(t, [fail(503)]);
  await boot(t, auth);
  await exhaust(t);
  state.answers = [ok()];
  const a = auth.retry(), b = auth.retry();
  assert.equal(auth.retrying, true);
  await a; await b; await flush();
  assert.deepEqual([state.calls, auth.tier, auth.unreachable], [6, "paid", false]);
  await tick(t, 10 * RECHECK_MS);
  assert.equal(state.calls, 6);
});

test("Retry during the first load adds no second request", async (t) => {
  const { auth, state } = page(t, [hang]);
  void auth.ready();
  await flush();
  await auth.retry();
  assert.equal(state.calls, 1);
});

test("401 gives a guest and no retries, also after earlier 503s", async (t) => {
  const { auth, state } = page(t, [fail(503), fail(401, '{"code":"unauthenticated"}')]);
  await boot(t, auth);
  await tick(t, 1000);
  assert.deepEqual([auth.athlete, auth.unknown, auth.unreachable], [null, false, false]);
  await tick(t, 10 * RECHECK_MS);
  assert.equal(state.calls, 2);
});

test("a genuine guest makes no /v1/me call and is never unknown", async (t) => {
  const { auth, state } = page(t, [fail(503)], { token: null });
  await boot(t, auth);
  await tick(t, 10 * RECHECK_MS);
  assert.deepEqual([state.calls, auth.signedIn, auth.unknown, auth.unreachable], [0, false, false, false]);
});

test("sign-out during retry cancels it", async (t) => {
  const { auth, state } = page(t, [fail(503)]);
  await boot(t, auth);
  await auth.signOut();
  await tick(t, 10 * RECHECK_MS);
  assert.deepEqual([state.calls, auth.unknown, auth.athlete], [1, false, null]);
});

test("account switch: a late answer for the earlier sign-in is ignored", async (t) => {
  /** @type {(r: Response) => void} */ let late = () => {};
  const { auth, state, tiers } = page(t, [fail(503), () => new Promise((resolve) => { late = resolve; }), ok("b", "free")]);
  await boot(t, auth);
  await tick(t, 1000);
  assert.equal(await auth.setOverrideToken("other"), "free");
  late(ok("a", "paid")());
  await flush();
  await tick(t, 10 * RECHECK_MS);
  assert.deepEqual([auth.athlete?.athleteId, auth.tier, tiers, state.calls], ["b", "free", ["free"], 3]);
});

test("a refresh that fails after the athlete loaded keeps the athlete", async (t) => {
  for (const answer of [fail(503), fail(503, "<html>"), network]) {
    const { auth, state, tiers } = page(t, [ok(), answer]);
    await boot(t, auth);
    await assert.rejects(auth.api.refresh());
    assert.deepEqual([state.calls, auth.tier, auth.unknown, tiers], [2, "paid", false, ["paid"]]);
    t.mock.timers.reset();
  }
});

const stored = (expiresAt) => {
  const data = new Map([["aerobeat.auth.device", JSON.stringify({ idToken: "abs1.old", refreshToken: "r", expiresAt })]]);
  return { getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data.set(k, v); }, removeItem: (/** @type {string} */ k) => { data.delete(k); } };
};

test("device session: a busy refresh keeps the session; a refusal ends it", async () => {
  for (const status of [429, 500, 503]) {
    const session = createDeviceSession({ fetch: /** @type {typeof fetch} */ (async () => new Response("<html>", { status })), storage: stored(Date.now() - 1) });
    assert.equal(await session.getToken(), null);
    assert.equal(session.signedIn, true);
  }
  const session = createDeviceSession({ fetch: /** @type {typeof fetch} */ (async () => new Response("{}", { status: 401 })), storage: stored(Date.now() - 1) });
  assert.equal(await session.getToken(), null);
  assert.equal(session.signedIn, false);
});

test("expired device token while refresh is busy: unknown, no anonymous /v1/me, recovers", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const urls = /** @type {string[]} */ ([]);
  let busy = true;
  const fetchImpl = /** @type {typeof fetch} */ (async (input) => {
    const path = new URL(String(input)).pathname;
    urls.push(path);
    if (path === "/v1/auth/refresh") return busy ? new Response("{}", { status: 503 }) : new Response(JSON.stringify({ idToken: "abs1.new", expiresIn: 86400 }), { status: 200 });
    return ok()();
  });
  const auth = createAuth({
    location: { href: "http://localhost:5173/review/integration/", origin: "http://localhost:5173", pathname: "/review/integration/", assign() {} },
    history: { replaceState() {} }, random: () => 1, fetch: fetchImpl,
    device: createDeviceSession({ fetch: fetchImpl, storage: stored(Date.now() - 1) }),
    createSignIn: () => ({ async beginSignIn() {}, async completeSignIn() {}, async getToken() { return "cognito-other"; }, async signOut() {}, isSignedIn: () => false })
  });
  await boot(t, auth);
  assert.deepEqual([auth.signedIn, auth.unknown, urls.includes("/v1/me")], [true, true, false]);
  busy = false;
  await tick(t, 1000);
  assert.equal(auth.tier, "paid");
});

for (const [name, refresh, kept] of /** @type {[string, () => Response, boolean][]} */ ([["503", fail(503, "<html>"), true], ["429", fail(429), true], ["network error", network, true], ["refusal", fail(400, '{"error":"invalid_grant"}'), false]])) {
  test(`Cognito token refresh, ${name}: ${kept ? "keeps the sign-in and the athlete" : "signs out"}`, async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const jwt = (/** @type {number} */ exp) => `h.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.s`;
    const data = new Map();
    const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => data.set(k, v), removeItem: (/** @type {string} */ k) => data.delete(k) } });
    t.after(() => { if (before) Object.defineProperty(globalThis, "localStorage", before); else delete (/** @type {any} */ (globalThis).localStorage); });
    const store = (/** @type {number} */ ms) => data.set("aerobeat.auth.cognito", JSON.stringify({ idToken: jwt(1), refreshToken: "r", expiresAt: Date.now() + ms }));
    store(3600_000);
    let answer = refresh;
    const auth = createAuth({
      location: { href: "http://localhost:5173/review/integration/", origin: "http://localhost:5173", pathname: "/review/integration/", assign() {} },
      history: { replaceState() {} }, random: () => 1,
      fetch: /** @type {typeof fetch} */ (async (input) => String(input).endsWith("/oauth2/token") ? answer() : ok()()),
      createSignIn: (options) => createCognitoSignIn({ ...options, session: /** @type {any} */ (globalThis.localStorage) })
    });
    await boot(t, auth);
    assert.equal(auth.tier, "paid");
    store(-1);
    await auth.api.refresh().catch(() => {});
    assert.deepEqual([auth.signedIn, auth.tier], kept ? [true, "paid"] : [false, null]);
    if (!kept) return;
    answer = () => new Response(JSON.stringify({ id_token: jwt(Math.floor(Date.now() / 1000) + 3600) }), { status: 200 });
    await auth.api.refresh();
    assert.equal(auth.tier, "paid");
  });
}

test("capture /v1/me: 503 is asked again; 401 is not", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const [statuses, calls] of /** @type {[number[], number][]} */ ([[[503, 200], 2], [[401], 1]])) {
    let count = 0;
    const sink = createCaptureSink({ isBusy: () => false, storage: null, schedule: () => {},
      fetchImpl: /** @type {typeof fetch} */ (async () => new Response('{"capture":true}', { status: statuses[Math.min(count++, statuses.length - 1)] })) });
    await assert.rejects(sink.setAccount({ apiBase: "https://api.invalid", getAccessToken: () => "tok" }));
    await tick(t, 60_000);
    assert.deepEqual([count, sink.eligible], [calls, statuses.at(-1) === 200]);
  }
});
