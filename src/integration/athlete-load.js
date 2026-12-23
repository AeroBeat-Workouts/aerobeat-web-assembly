// @ts-check
// Retries for loading the athlete (GET /v1/me) while a sign-in exists (bead ep2gp).
// A busy or unreachable API must not turn a signed-in athlete into a guest: only a 401 does.

/** Full-jitter caps for the quick retries. */
export const RETRY_CAPS_MS = Object.freeze([1000, 2000, 4000, 8000]);
/** Slow recheck once the quick retries are used up (randomized ±25%). */
export const RECHECK_MS = 60000;
/** One /v1/me request is abandoned after this long. */
export const ME_TIMEOUT_MS = 8000;

/** Delay before quick retry `n` (0-based); a readable Retry-After raises it, up to RECHECK_MS.
 * @param {number} n @param {() => number} random @param {number} [retryAfterMs] */
export function retryDelay(n, random, retryAfterMs = 0) {
  return Math.max(Math.min(retryAfterMs, RECHECK_MS), random() * RETRY_CAPS_MS[n]);
}

/** Retry-After in milliseconds (seconds or HTTP date); 0 when absent or unreadable.
 * @param {string | null | undefined} value */
export function retryAfterMs(value, now = Date.now()) {
  if (!value) return 0;
  const ms = /^\d+$/u.test(value.trim()) ? Number(value) * 1000 : Date.parse(value) - now;
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
}

/**
 * state: "idle" (athlete or guest is known), "loading" (first load or quick retries),
 * "unreachable" (quick retries used up; slow recheck running).
 * @typedef {"idle" | "loading" | "unreachable"} LoadState
 * @param {{attempt: () => Promise<unknown>, random?: () => number, onState?: () => void}} options
 *   attempt: resolves once the answer is known; rejects otherwise (status 401 = refused).
 */
export function createAthleteLoad({ attempt, random = Math.random, onState = () => {} }) {
  /** @type {LoadState} */ let state = "idle";
  let retries = 0, generation = 0;
  /** @type {ReturnType<typeof setTimeout> | undefined} */ let timer;
  /** @type {Promise<void> | null} */ let flight = null;

  /** @param {LoadState} next */
  function settle(next) { state = next; onState(); }
  function stop() { generation += 1; clearTimeout(timer); flight = null; retries = 0; }
  function done() { stop(); settle("idle"); }
  /** @param {any} error */
  function fail(error) {
    if (error?.status === 401) return done();
    const quick = retries < RETRY_CAPS_MS.length;
    const delay = quick ? retryDelay(retries++, random, error?.retryAfterMs)
      : Math.max(Math.min(error?.retryAfterMs ?? 0, RECHECK_MS), RECHECK_MS * (0.75 + random() / 2));
    clearTimeout(timer);
    timer = setTimeout(() => { void run(); }, delay);
    settle(quick ? "loading" : "unreachable");
  }
  function run() {
    if (flight) return flight;
    clearTimeout(timer);
    const owner = generation;
    flight = Promise.resolve().then(attempt).then(
      () => { if (owner === generation) done(); },
      (error) => { if (owner === generation) { flight = null; fail(error); } });
    onState();
    return flight;
  }
  return {
    get state() { return state; },
    /** A request is running now (Retry has nothing to add). */
    get busy() { return flight !== null; },
    /** The first load is running. */
    expect() { stop(); flight = Promise.resolve(); settle("loading"); },
    /** The first load did not produce an athlete. @param {unknown} [error] */
    failed(error) { stop(); fail(error); },
    /** Manual Retry. */
    retry() { return state === "idle" ? Promise.resolve() : run(); },
    /** The answer is known, or the sign-in changed: drop timers and ignore running requests. */
    done
  };
}
