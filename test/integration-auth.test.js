// @ts-check
// Integration build sign-in (src/integration/auth.js): redirect URLs, the token source shared by
// every API call (Cognito session or the E2E override), and the athlete tier. Fakes only; the
// hosted page itself is exercised by scripts/e2e-integration.mjs (navigation) and aerobeat-web-api.
import test from "node:test";
import { createCognitoSignIn } from "@aerobeat/web-vendor-cognito";
import assert from "node:assert/strict";
import { FALLBACK_REDIRECT, authRedirect, createAuth } from "../src/integration/auth.js";

const signedProfileCall = `/v1/me?tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)} auth`;

test("redirects: registered pages return to themselves; other pages use the site callback", () => {
  for (const origin of ["https://www.aerobeat-workouts.com", "http://localhost:5173"]) {
    const r = authRedirect({ origin, pathname: "/review/integration/" });
    assert.deepEqual([r.redirectUri, r.logoutUri, r.callbackPath, r.registered], [`${origin}/review/integration/`, `${origin}/review/integration/`, "/review/integration/", true]);
  }
  const other = authRedirect({ origin: "https://www.aerobeat-workouts.com", pathname: "/releases/0.1.0/" });
  assert.deepEqual([other.redirectUri, other.callbackPath, other.registered, other.returnPath], [FALLBACK_REDIRECT, "/auth/callback", false, "/releases/0.1.0/"]);
  assert.equal(authRedirect({ origin: "http://localhost:4000", pathname: "/review/integration/" }).registered, false);
});

/** A fake Cognito provider and fetch for /v1/me. */
function fakes({ stored = /** @type {string | null} */ (null), tiers = /** @type {Record<string, string>} */ ({}) } = {}) {
  /** @type {Record<string, unknown>[]} */
  const created = [];
  /** @type {string[]} */
  const calls = [];
  const createSignIn = (/** @type {Record<string, unknown>} */ o) => { created.push(o); return { beginSignIn: async (/** @type {unknown} */ o) => { calls.push(`begin ${JSON.stringify(o ?? {})}`); }, completeSignIn: async () => { calls.push("complete"); }, getToken: async () => stored, signOut: async () => { calls.push("signout"); stored = null; }, isSignedIn: () => stored !== null }; };
  /** @type {typeof fetch} */
  const fetchImpl = async (input, init = {}) => {
    const auth = /** @type {Record<string, string>} */ (init.headers ?? {}).authorization ?? "";
    const tier = tiers[auth.replace(/^Bearer /u, "")];
    calls.push(`${String(input).replace("https://api.aerobeat-workouts.com", "")} ${auth ? "auth" : "anon"}`);
    return new Response(JSON.stringify(tier ? { athleteId: "a1", tier } : { code: "unauthenticated" }), { status: tier ? 200 : 401 });
  };
  const location = { href: "http://localhost:5173/review/integration/", origin: "http://localhost:5173", pathname: "/review/integration/", assign: () => {} };
  const history = { replaceState: () => {} };
  return { created, calls, createSignIn, fetchImpl, location, history };
}

test('accepted deletion clears the session without hosted navigation; ordinary logout still navigates', async () => {
  const f = fakes({ stored: 'synthetic', tiers: { synthetic: 'free' } });
  const assigned = /** @type {string[]} */ ([]);
  const logout = 'https://auth.example/logout?logout_uri=https://example.org/';
  const auth = createAuth({ location: { ...f.location, pathname: '/review/latest-game/integration.html', assign: url => assigned.push(url) },
    history: f.history, fetch: f.fetchImpl, createSignIn: options => {
      const fake = f.createSignIn(options);
      return { ...fake, async signOut() { await fake.signOut(); options.navigate(logout); } };
    } });
  await auth.ready(1000);
  assert.equal(auth.signedIn, true);
  await auth.signOutAfterDeletion();
  assert.equal(auth.signedIn, false);
  assert.equal(auth.athlete, null);
  assert.deepEqual(assigned, []);
  await auth.signOut();
  assert.deepEqual(assigned, [logout]);
});

test("accepted deletion: fresh Latest boot stays Guest despite a retained hosted session", async () => {
  const f = fakes({ tiers: { synthetic: "free" } });
  const page = new URL("https://www.aerobeat-workouts.com/review/latest-game/integration.html");
  const entries = new Map([["aerobeat.auth.cognito", JSON.stringify({
    idToken: "synthetic", refreshToken: "synthetic-refresh", expiresAt: Date.now() + 3600000
  })]]);
  const storage = {
    getItem: (/** @type {string} */ key) => entries.get(key) ?? null,
    setItem: (/** @type {string} */ key, /** @type {string} */ value) => { entries.set(key, value); },
    removeItem: (/** @type {string} */ key) => { entries.delete(key); }
  };
  // The hosted cookie belongs to Cognito, not game storage. Only hosted logout
  // would clear it; any automatic authorize trip could silently sign back in.
  let hostedSession = true;
  const boot = () => createAuth({
    location: { href: page.href, origin: page.origin, pathname: page.pathname, search: page.search,
      assign(url) {
        const path = new URL(url).pathname;
        if (path === "/logout") hostedSession = false;
        f.calls.push(`navigate ${path}`);
      } },
    history: { replaceState() { f.calls.push("replace"); } }, fetch: f.fetchImpl,
    createSignIn: options => createCognitoSignIn({ ...options, storage, session: storage,
      async fetch(input, init) {
        f.calls.push(`${init?.method} ${new URL(String(input)).pathname}`);
        return new Response(null, { status: 200 });
      } })
  });
  const auth = boot();
  await auth.ready(1000);
  assert.equal(auth.tier, "free");
  await auth.signOutAfterDeletion();
  assert.equal(entries.size, 0);
  assert.equal(await auth.getToken(), null);
  assert.equal(auth.signedIn, false);
  assert.deepEqual(f.calls, [signedProfileCall, "POST /oauth2/revoke"]);

  const fresh = boot();
  await fresh.ready(1000);
  await fresh.api.ready(); // Surface any startup error swallowed by the menu timeout wrapper.
  assert.equal(fresh.signedIn, false);
  assert.equal(fresh.athlete, null);
  assert.equal(fresh.tier, null);
  assert.equal(await fresh.getToken(), null);
  assert.equal(fresh.completedRedirect, false);
  assert.equal(hostedSession, true);
  assert.deepEqual(f.calls, [signedProfileCall, "POST /oauth2/revoke"]);
});

test("guest: no token, no /v1/me, tier null", async () => {
  const f = fakes();
  const auth = createAuth({ location: f.location, history: f.history, fetch: f.fetchImpl, createSignIn: f.createSignIn });
  await auth.ready(1000);
  assert.equal(auth.tier, null);
  assert.equal(auth.signedIn, false);
  assert.equal(await auth.getToken(), null);
  assert.ok(!f.calls.some((c) => c.startsWith("/v1/me")));
  assert.deepEqual(f.created[0], { navigate: f.created[0].navigate, fetch: f.created[0].fetch, storage: f.created[0].storage, domain: "aerobeat-workouts.auth.us-east-1.amazoncognito.com", clientId: "5muqonff85cduklpdd0941qftn", redirectUri: "http://localhost:5173/review/integration/", logoutUri: "http://localhost:5173/review/integration/" });
});

test("signed in (stored session): tier from /v1/me; the token goes on API calls", async () => {
  const f = fakes({ stored: "paid-token", tiers: { "paid-token": "paid" } });
  const auth = createAuth({ location: f.location, history: f.history, fetch: f.fetchImpl, createSignIn: f.createSignIn });
  await auth.ready(1000);
  assert.equal(auth.tier, "paid");
  assert.equal(auth.signedIn, true);
  assert.deepEqual(f.calls, [signedProfileCall]);
  assert.equal(auth.completedRedirect, false, "cached authentication is not a callback");
  await auth.tokenReady;
  await auth.signOut();
  assert.ok(f.calls.includes("signout"), "a stored Cognito session still uses hosted logout");
});

test("E2E override token: drives /v1/me and getToken; sign-out clears it", async () => {
  const f = fakes({ tiers: { "free-token": "free", "paid-token": "paid" } });
  const auth = createAuth({ location: f.location, history: f.history, fetch: f.fetchImpl, createSignIn: f.createSignIn });
  await auth.ready(1000);
  assert.equal(await auth.setOverrideToken("free-token"), "free");
  assert.equal(await auth.getToken(), "free-token");
  assert.equal(await auth.setOverrideToken("paid-token"), "paid");
  assert.equal(auth.tier, "paid");
  await auth.signOut();
  assert.equal(auth.tier, null);
  assert.equal(await auth.getToken(), null);
  assert.ok(!f.calls.includes("signout"), "synthetic override signs out locally without hosted logout");
});

test("a sign-in redirect back to the registered page completes and keeps the page path", async () => {
  const f = fakes({ stored: "paid-token", tiers: { "paid-token": "paid" } });
  /** @type {string[]} */
  const replaced = [];
  const location = { ...f.location, href: "http://localhost:5173/review/integration/?code=abc&state=xyz" };
  const auth = createAuth({ location, history: { replaceState: (_d, _t, u) => { replaced.push(u); } }, fetch: f.fetchImpl, createSignIn: f.createSignIn });
  await auth.ready(1000);
  assert.ok(f.calls.includes("complete"));
  assert.equal(auth.completedRedirect, true, "only successful callback exchange marks the redirect complete");
  assert.deepEqual(replaced, ["/review/integration/"]);
  assert.equal(auth.tier, "paid");
});

test("sign-in from an unregistered page sends its return path for the /auth/callback forwarder; a registered page does not", async () => {
  const release = fakes();
  Object.assign(release.location, { href: "https://www.aerobeat-workouts.com/releases/0.1.0/?x=1", origin: "https://www.aerobeat-workouts.com", pathname: "/releases/0.1.0/", search: "?x=1" });
  const a = createAuth({ location: release.location, history: release.history, fetch: release.fetchImpl, createSignIn: release.createSignIn });
  await a.signIn();
  assert.ok(release.calls.includes('begin {"returnPath":"/releases/0.1.0/?x=1"}'), JSON.stringify(release.calls));
  const reg = fakes();
  const b = createAuth({ location: reg.location, history: reg.history, fetch: reg.fetchImpl, createSignIn: reg.createSignIn });
  await b.signIn();
  assert.ok(reg.calls.some((c) => c.startsWith("begin") && !c.includes("returnPath")), JSON.stringify(reg.calls));
});

test("failed callback exchange never enables the explicit calibration draft bridge", async () => {
  const f = fakes({ stored: "paid-token", tiers: { "paid-token": "paid" } });
  const location = { ...f.location, href: "http://localhost:5173/review/integration/?code=bad&state=bad" };
  const auth = createAuth({ location, history: f.history, fetch: f.fetchImpl, createSignIn: (options) => ({ ...f.createSignIn(options), completeSignIn: async () => { throw new Error("callback refused"); } }) });
  await auth.ready(1000);
  assert.equal(auth.completedRedirect, false);
  assert.equal(auth.athlete, null);
});
