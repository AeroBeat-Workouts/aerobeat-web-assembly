// @ts-check
// Athlete sign-in for the integration build: aerobeat-web-api with its Cognito provider
// (hosted sign-in page, PKCE; the session survives reloads in localStorage).
//
//   Redirects  The hosted page returns to this page itself when it is a registered URL:
//              https://www.aerobeat-workouts.com/review/integration/ and
//              http://localhost:5173/review/integration/ (Cognito app client callback and logout
//              lists). Any other page (future release paths) uses the site's
//              https://www.aerobeat-workouts.com/auth/callback instead. That callback has to send
//              the athlete back to the page they came from, so the page path must travel in the
//              OAuth `state`. The Cognito provider does not carry a return path yet, so sign-in
//              completes only on the registered pages. Follow-up: a return path in the provider's
//              state plus a forwarding /auth/callback page.
//   Tokens     One token source for every API call on the page, first that has one: an override
//              set through __integration.setApiToken (E2E only, memory only, never logged), the
//              VR device-code session (device-sign-in.js, an AeroBeat session token), then the
//              Cognito session. /v1/me follows the same source, so `tier` does too.
//              aerobeat-web-api takes one injected provider and has no device flow, so the device
//              session is added here as an adapter in front of Cognito (see README for what
//              web-api would need: a device flow and a custom session token in its provider).
import { AEROBEAT_COGNITO, createCognitoSignIn } from "@aerobeat/web-vendor-cognito";
import { createAeroWebApi } from "@aerobeat/web-api";
import { createDeviceSession } from "./device-sign-in.js";
import { LAST_ACCOUNT_KEY } from "./offline-workouts.js";
import { ME_TIMEOUT_MS, createAthleteLoad, retryAfterMs } from "./athlete-load.js";

/** Pages the Cognito app client accepts as callback and logout URLs (origin + path). */
export const REGISTERED_AUTH_PAGES = Object.freeze([
  "https://www.aerobeat-workouts.com/review/integration/",
  "http://localhost:5173/review/integration/"
]);
/** Where pages that are not registered send the hosted sign-in page back to. */
export const FALLBACK_REDIRECT = "https://www.aerobeat-workouts.com/auth/callback";
export const FALLBACK_LOGOUT = "https://www.aerobeat-workouts.com/";

/**
 * Redirect and logout URLs for this page.
 * @param {{origin: string, pathname: string}} loc
 * @returns {{redirectUri: string, logoutUri: string, callbackPath: string, registered: boolean, returnPath: string}}
 */
export function authRedirect(loc) {
  const page = `${loc.origin}${loc.pathname}`;
  if (REGISTERED_AUTH_PAGES.includes(page)) return { redirectUri: page, logoutUri: page, callbackPath: loc.pathname, registered: true, returnPath: loc.pathname };
  return { redirectUri: FALLBACK_REDIRECT, logoutUri: FALLBACK_LOGOUT, callbackPath: new URL(FALLBACK_REDIRECT).pathname, registered: false, returnPath: loc.pathname };
}

/**
 * @typedef {{beginSignIn(o?: {provider?: string, returnPath?: string}): Promise<void>, completeSignIn(url: string): Promise<void>, getToken(): Promise<string | null>, signOut(): Promise<void>, isSignedIn(): boolean}} CognitoSignIn
 * @typedef {ReturnType<typeof createAeroWebApi>} AeroWebApi
 */

/**
 * The page's sign-in: web-api over the Cognito provider, plus the E2E token override.
 * @param {{location?: {href: string, origin: string, pathname: string, assign(url: string): void},
 *   history?: {replaceState(d: unknown, t: string, u: string): void}, fetch?: typeof fetch,
 *   createSignIn?: (o: {domain: string, clientId: string, redirectUri: string, logoutUri: string, navigate:(url:string)=>void, fetch?: typeof fetch, storage?: {getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem(k: string): void}}) => CognitoSignIn,
 *   createApi?: typeof createAeroWebApi, device?: import("./device-sign-in.js").DeviceSessionStore, random?: () => number}} [options]
 */
export function createAuth({ location = globalThis.location, history = globalThis.history, fetch: fetchImpl, createSignIn = createCognitoSignIn, createApi = createAeroWebApi, device = createDeviceSession(fetchImpl ? { fetch: fetchImpl } : {}), random = Math.random } = {}) {
  /** @type {string | null} */
  let override = null;
  /** @type {() => void} */
  let tokenSet = () => {};
  const tokenReady = new Promise((resolve) => { tokenSet = () => resolve(undefined); });
  const redirect = authRedirect(location);
  /** The next person here must never see the last account's saved workouts. */
  const forgetAccount = () => { try { globalThis.localStorage?.removeItem(LAST_ACCOUNT_KEY); } catch { /* Storage unavailable. */ } };
  // True only after this adapter's genuine callback exchange succeeds, never
  // merely because a prior browser/device session is present.
  let completedRedirect = false;
  let deleting = false;
  // The provider forgets its tokens on any failed refresh. Keep them when Cognito was only busy
  // or unreachable (network, 429, 5xx): that is not a sign-out, and the next call tries again.
  let refreshBusy = false;
  const cognito = createSignIn({ ...AEROBEAT_COGNITO,
    fetch: async (/** @type {RequestInfo | URL} */ input, /** @type {RequestInit | undefined} */ init) => {
      const send = fetchImpl ?? globalThis.fetch.bind(globalThis);
      if (!String(input).endsWith("/oauth2/token")) return send(input, init);
      refreshBusy = true;
      const res = await send(input, init);
      refreshBusy = res.status === 429 || res.status >= 500;
      return res;
    },
    storage: {
      getItem: (/** @type {string} */ key) => globalThis.localStorage.getItem(key),
      setItem: (/** @type {string} */ key, /** @type {string} */ value) => globalThis.localStorage.setItem(key, value),
      removeItem: (/** @type {string} */ key) => { if (!refreshBusy) globalThis.localStorage.removeItem(key); }
    }, redirectUri: redirect.redirectUri, logoutUri: redirect.logoutUri,
    // Keep token clearing and revocation, but don't leave the game after deletion.
    navigate: url => { if (!deleting || new URL(url).pathname !== '/logout') location.assign(url); }
  });
  const provider = {
    /** @param {{provider?: string}} [o] */
    // Unregistered pages (release paths): the shared /auth/callback forwarder finishes the sign-in on
    // this origin and sends the athlete back to this page, carried in `state` (web-vendor-cognito 5730d85).
    beginSignIn: (o) => cognito.beginSignIn(redirect.registered ? o : { ...o, returnPath: location.pathname + location.search }),
    /** @param {string} url */
    completeSignIn: async (url) => { await cognito.completeSignIn(url); completedRedirect = true; forgetAccount(); },
    // A device session kept through a failed refresh must not fall through to another account.
    getToken: async () => override ?? (await device.getToken()) ?? (device.signedIn ? null : cognito.getToken()),
    // Device and E2E-only sessions sign out locally; Cognito sessions use hosted logout.
    signOut: async () => { const wasOverride = override !== null; override = null; const wasDevice = device.signedIn; device.clear(); refreshBusy = false; if ((!wasDevice && !wasOverride) || cognito.isSignedIn()) await cognito.signOut(); }
  };
  // Every change of who is signed in bumps this, so a late /v1/me answer is dropped.
  let epoch = 0;
  /** @type {unknown} */ let meError;
  /**
   * GET /v1/me gets a timeout, and any failure (also a non-JSON error body) keeps its status and
   * Retry-After. Other requests pass through unchanged.
   * @type {typeof fetch}
   */
  const apiFetch = async (input, init) => {
    const send = fetchImpl ?? globalThis.fetch.bind(globalThis);
    const url = new URL(String(input), location.href);
    if (url.pathname !== "/v1/me" || (init?.method ?? "GET") !== "GET") return send(input, init);
    const owner = epoch, abort = new AbortController();
    const timer = setTimeout(() => abort.abort(new DOMException("/v1/me timed out", "TimeoutError")), ME_TIMEOUT_MS);
    try {
      const res = await send(input, { ...init, signal: abort.signal });
      const text = res.ok ? await res.text() : "";
      // Never settles: web-api would apply a late answer, or clear the newer athlete on an error.
      if (owner !== epoch) return new Promise(() => {});
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status, retryAfterMs: retryAfterMs(res.headers?.get("retry-after")) });
      return new Response(text, { status: res.status });
    } catch (error) {
      if (owner !== epoch) return new Promise(() => {});
      meError = error;
      throw error;
    } finally { clearTimeout(timer); }
  };
  const api = createApi({
    // A session that could not be refreshed just now is not a signed-out page: fail the
    // call instead of sending it as a guest (web-api would drop the loaded athlete).
    signIn: { ...provider, getToken: async () => {
      const token = await provider.getToken();
      if (!token && signedIn()) throw new Error("sign-in could not be refreshed");
      return token;
    } }, callbackPath: redirect.callbackPath, location,
    // After a sign-in redirect, drop ?code&state but stay on this page (web-api would go to "/").
    history: { replaceState: (d, t) => history.replaceState(d, t, location.pathname) },
    fetch: apiFetch
  });

  const signedIn = () => override !== null || device.signedIn || cognito.isSignedIn();
  /** @type {Set<() => void>} */ const loadListeners = new Set();
  const load = createAthleteLoad({
    random,
    onState: () => { for (const fn of loadListeners) fn(); },
    async attempt() {
      const owner = epoch;
      // No usable token: a guest, unless the sign-in is still stored (its refresh failed just now).
      if (!(await provider.getToken())) { if (signedIn()) throw new Error("sign-in could not be refreshed"); return; }
      if (owner !== epoch) return;
      await api.refresh();
      if (owner === epoch && !api.athlete) throw new Error("/v1/me returned no athlete");
    }
  });
  /** After a first load: keep trying unless the answer is already known. */
  const settleFirstLoad = () => { if (api.athlete || !signedIn()) load.done(); else load.failed(meError); };
  /** Who is signed in changes: drop retries and late answers. */
  const changeSignIn = () => { forgetAccount(); refreshBusy = false; epoch += 1; meError = undefined; load.done(); };

  return {
    api,
    redirect,
    /** A successful callback exchange performed on this page, not a cached login. */
    get completedRedirect() { return completedRedirect; },
    /** The signed-in athlete's tier from /v1/me ("free" | "paid" | "admin"), or null for a guest. */
    get tier() { return api.athlete?.tier ?? null; },
    get athlete() { return api.athlete; },
    get signedIn() { return signedIn(); },
    /** Signed in, but /v1/me has not answered yet: neither a guest nor any tier. */
    get unknown() { return load.state !== "idle" && !api.athlete; },
    /** The quick retries are used up; the athlete is rechecked slowly (say so in a toast). */
    get unreachable() { return load.state === "unreachable" && !api.athlete; },
    get retrying() { return load.busy; },
    /** Manual Retry of the athlete load. */
    retry: () => load.retry(),
    /** @param {() => void} fn called whenever unknown/unreachable/retrying may have changed */
    onLoadState: (fn) => { loadListeners.add(fn); return () => loadListeners.delete(fn); },
    /** The VR device-code session store (device-sign-in.js). */
    device,
    /** A device sign-in was approved and stored: reload the athlete. */
    async deviceSignedIn() {
      changeSignIn(); tokenSet(); load.expect();
      const owner = epoch;
      await api.refresh().catch(() => {});
      if (owner === epoch) settleFirstLoad();
      return api.athlete?.tier ?? null;
    },
    getToken: provider.getToken,
    /** Resolves once a token is available (signed in, or the E2E override was set). */
    tokenReady,
    /**
     * Finishes a sign-in redirect if this load is one, then loads the athlete. Never throws; gives
     * up after `ms` (an unreachable API must not hold the menu).
     * @param {number} [ms]
     */
    async ready(ms = 8000) {
      const owner = epoch;
      if (signedIn() && !api.athlete) load.expect();
      const first = api.ready().catch(() => {}).then(() => { if (owner === epoch) settleFirstLoad(); });
      await Promise.race([first, new Promise((resolve) => setTimeout(resolve, ms))]);
      if (this.signedIn) tokenSet();
    },
    /** @param {(a: unknown) => void} fn */
    onChange: (fn) => api.onChange(fn),
    signIn: () => api.signIn(),
    signOut: () => { changeSignIn(); return api.signOut(); },
    async signOutAfterDeletion() {
      changeSignIn();
      deleting = true;
      try { await api.signOut(); } finally { deleting = false; }
    },
    /**
     * E2E only: use this ID token for every API call (memory only, never persisted or logged),
     * then reload the athlete. Resolves to the tier.
     * @param {unknown} token
     */
    async setOverrideToken(token) {
      changeSignIn();
      override = typeof token === "string" && token ? token : null;
      if (override) tokenSet();
      // A refused token (401: expired or invalid) must not leave the previous athlete signed in.
      if (override) load.expect();
      const owner = epoch;
      await api.refresh().catch(async (/** @type {{status?: number}} */ error) => {
        if (error?.status === 401) { override = null; meError = undefined; await api.refresh().catch(() => {}); }
      });
      if (owner === epoch) settleFirstLoad();
      return api.athlete?.tier ?? null;
    }
  };
}
/** @typedef {ReturnType<typeof createAuth>} Auth */
