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
 *   createSignIn?: (o: {domain: string, clientId: string, redirectUri: string, logoutUri: string, navigate:(url:string)=>void}) => CognitoSignIn,
 *   createApi?: typeof createAeroWebApi, device?: import("./device-sign-in.js").DeviceSessionStore}} [options]
 */
export function createAuth({ location = globalThis.location, history = globalThis.history, fetch: fetchImpl, createSignIn = createCognitoSignIn, createApi = createAeroWebApi, device = createDeviceSession(fetchImpl ? { fetch: fetchImpl } : {}) } = {}) {
  /** @type {string | null} */
  let override = null;
  /** @type {() => void} */
  let tokenSet = () => {};
  const tokenReady = new Promise((resolve) => { tokenSet = () => resolve(undefined); });
  const redirect = authRedirect(location);
  // True only after this adapter's genuine callback exchange succeeds, never
  // merely because a prior browser/device session is present.
  let completedRedirect = false;
  let deleting = false;
  const cognito = createSignIn({ ...AEROBEAT_COGNITO, redirectUri: redirect.redirectUri, logoutUri: redirect.logoutUri,
    // Keep token clearing and revocation, but don't leave the game after deletion.
    navigate: url => { if (!deleting || new URL(url).pathname !== '/logout') location.assign(url); }
  });
  const provider = {
    /** @param {{provider?: string}} [o] */
    // Unregistered pages (release paths): the shared /auth/callback forwarder finishes the sign-in on
    // this origin and sends the athlete back to this page, carried in `state` (web-vendor-cognito 5730d85).
    beginSignIn: (o) => cognito.beginSignIn(redirect.registered ? o : { ...o, returnPath: location.pathname + location.search }),
    /** @param {string} url */
    completeSignIn: async (url) => { await cognito.completeSignIn(url); completedRedirect = true; },
    getToken: async () => override ?? (await device.getToken()) ?? cognito.getToken(),
    // Device and E2E-only sessions sign out locally; Cognito sessions use hosted logout.
    signOut: async () => { const wasOverride = override !== null; override = null; const wasDevice = device.signedIn; device.clear(); if ((!wasDevice && !wasOverride) || cognito.isSignedIn()) await cognito.signOut(); }
  };
  const api = createApi({
    signIn: provider, callbackPath: redirect.callbackPath, location,
    // After a sign-in redirect, drop ?code&state but stay on this page (web-api would go to "/").
    history: { replaceState: (d, t) => history.replaceState(d, t, location.pathname) },
    ...(fetchImpl ? { fetch: fetchImpl } : {})
  });

  return {
    api,
    redirect,
    /** A successful callback exchange performed on this page, not a cached login. */
    get completedRedirect() { return completedRedirect; },
    /** The signed-in athlete's tier from /v1/me ("free" | "paid" | "admin"), or null for a guest. */
    get tier() { return api.athlete?.tier ?? null; },
    get athlete() { return api.athlete; },
    get signedIn() { return override !== null || device.signedIn || cognito.isSignedIn(); },
    /** The VR device-code session store (device-sign-in.js). */
    device,
    /** A device sign-in was approved and stored: reload the athlete. */
    async deviceSignedIn() { tokenSet(); await api.refresh().catch(() => {}); return api.athlete?.tier ?? null; },
    getToken: provider.getToken,
    /** Resolves once a token is available (signed in, or the E2E override was set). */
    tokenReady,
    /**
     * Finishes a sign-in redirect if this load is one, then loads the athlete. Never throws; gives
     * up after `ms` (an unreachable API must not hold the menu).
     * @param {number} [ms]
     */
    async ready(ms = 8000) {
      await Promise.race([api.ready().catch(() => {}), new Promise((resolve) => setTimeout(resolve, ms))]);
      if (this.signedIn) tokenSet();
    },
    /** @param {(a: unknown) => void} fn */
    onChange: (fn) => api.onChange(fn),
    signIn: () => api.signIn(),
    signOut: () => api.signOut(),
    async signOutAfterDeletion() {
      deleting = true;
      try { await api.signOut(); } finally { deleting = false; }
    },
    /**
     * E2E only: use this ID token for every API call (memory only, never persisted or logged),
     * then reload the athlete. Resolves to the tier.
     * @param {unknown} token
     */
    async setOverrideToken(token) {
      override = typeof token === "string" && token ? token : null;
      if (override) tokenSet();
      // A refused token (401: expired or invalid) must not leave the previous athlete signed in.
      await api.refresh().catch(async (/** @type {{status?: number}} */ error) => {
        if (error?.status === 401) { override = null; await api.refresh().catch(() => {}); }
      });
      return api.athlete?.tier ?? null;
    }
  };
}
/** @typedef {ReturnType<typeof createAuth>} Auth */
