// @ts-check

/** @typedef {Readonly<{location: string, provider: string, mapId: string, selector: string|null, state: string, observedAt: number, queuePosition?: number, etaSeconds?: number, etaSecondsMin?: number, etaSecondsMax?: number, etaOverdue?: boolean, retryable?: false}>} SongJob */
/** @typedef {Readonly<{phase: string, loadedBytes?: number, totalBytes?: number, state?: string, job?: SongJob}>} SongProgress */
/** @typedef {{done?: Readonly<{provider: string, mapId: string, selector: string, chartKey: string, packageSha256: string}>}} SelectedPick */
/** @typedef {{signal: AbortSignal, checkpoint: () => Promise<void>, background: boolean, waitForTurn?: () => Promise<void>, resumeJob?: SongJob, selectedPick?: SelectedPick, onProgress: (progress: SongProgress) => void}} SongPreparationOptions */

/** How far into the current song the run-owned next-song lookahead starts. */
export const NEXT_SONG_LOOKAHEAD_DELAY_MS = 10000;

/** Yield to a real host task, not a microtask or an idle-only background queue.
 * @param {AbortSignal} signal @returns {Promise<void>}
 */
export function backgroundSongTask(signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const close = () => { channel.port1.close(); channel.port2.close(); signal.removeEventListener('abort', abort); };
    const abort = () => { close(); reject(signal.reason); };
    channel.port1.onmessage = () => { close(); if (signal.aborted) reject(signal.reason); else resolve(); };
    signal.addEventListener('abort', abort, { once: true });
    channel.port2.postMessage(null);
  });
}

/** 51lp1: permanent, cheap User Timing for song preparation (`songprep:*`).
 * Visible in DevTools Performance and `performance.getEntriesByType("measure")`.
 * @param {string} name @param {number} start `performance.now()` at the start */
export function songPrepMeasure(name, start) {
  try { performance.measure(`songprep:${name}`, { start, end: performance.now() }); } catch { /* timing is optional */ }
}

/** Stop waiting promptly even if a provider does not settle after abort. No timer.
 * The passed signal must also reach the underlying operation.
 * @template T @param {Promise<T>} promise @param {AbortSignal|undefined} signal @returns {Promise<T>}
 */
export function songPreparationWait(promise, signal) {
  if (!signal) return promise;
  return new Promise((resolve, reject) => {
    const cleanup = () => signal.removeEventListener('abort', abort);
    const abort = () => { cleanup(); reject(signal.reason); };
    signal.addEventListener('abort', abort, { once: true });
    promise.then(value => { cleanup(); resolve(value); }, error => { cleanup(); reject(error); });
    if (signal.aborted) abort();
  });
}

/** One foreground or prefetch slot, plus optional staged work for the following map.
 * Both belong to the exact run and map objects.
 * Preparation never selects content; cached results are consumed only on advance.
 * @template Run, Map, Selection
 * @param {(map: Map, via: 'daily'|'playlist', options: SongPreparationOptions, run: Run) => Promise<Selection>} prepare
 * @param {(selection: Selection, options: {signal: AbortSignal}) => Promise<unknown>} [consume]
 * @param {(run: Run, map: Map) => unknown} [identity] Immutable source/config/actor key for explicit re-entry.
 */
export function createNextSongPreparation(prepare, consume, identity) {
  /** @typedef {{run: Run, map: Map, key: unknown, controller: AbortController, background: boolean, ready?: boolean, promise: Promise<{value: Selection}|{error: unknown}>, lastProgress?: SongProgress, listeners: Set<(progress: SongProgress) => void>, taking?: Promise<Selection>, job?: SongJob, turn?: Promise<void>, promote?: () => void, reread?: boolean}} Slot */
  /** @type {Slot|null} */
  let slot = null;
  // Only the front slot can warm native audio or publish a content family.
  /** @type {Slot|null} */
  let following = null;
  // One descriptor, not a cache/registry. Local cancellation detaches observation;
  // it must not forget or cancel the shared server generation.
  /** @type {{key: unknown, map: Map, job: SongJob}|null} */
  let retained = null;
  // An immediate selected hit has no job URL. Hand its identity from lookahead
  // to the matching foreground attempt only, even if clear aborted the import.
  /** @type {{run: Run, map: Map, key: unknown, via: string, pick: SelectedPick}|null} */
  let lookahead = null;
  const keyFor = (run, map) => identity ? identity(run, map) : run;
  const jobFor = (run, map) => retained && retained.key === keyFor(run, map) && (identity || retained.map === map) ? retained.job : undefined;
  const clear = () => {
    const current = slot, queued = following;
    slot = following = null;
    current?.controller.abort(); queued?.controller.abort();
  };
  /** @param {Slot} current */
  const own = (current) => { current.controller.signal.throwIfAborted(); if ((slot !== current && following !== current) || current.key !== keyFor(current.run, current.map)) throw new DOMException('Song preparation cancelled', 'AbortError'); };
  /** @param {Slot} current @param {'daily'|'playlist'} via */
  const attempt = (current, via) => {
    const signal = current.controller.signal;
    const checkpoint = () => { own(current); return backgroundSongTask(signal).then(() => { own(current); }); };
    /** @param {SongProgress} progress */
    const onProgress = (progress) => {
      if ((slot !== current && following !== current) || signal.aborted) return;
      if (current.key !== keyFor(current.run, current.map)) { current.controller.abort(); return; }
      if (progress.job) {
        current.job = Object.freeze({ ...progress.job });
        if (slot === current) retained = { key: current.key, map: current.map, job: current.job };
      }
      current.lastProgress = Object.freeze({ ...progress });
      for (const listener of current.listeners) { try { listener(current.lastProgress); } catch { /* Observers cannot change preparation. */ } }
    };
    const work = Promise.resolve().then(async () => {
      if (current.background) await checkpoint();
      own(current);
      const turn = current.turn;
      let selectedPick;
      if (slot === current) {
        const { run, map, key } = current;
        if (current.background) lookahead = { run, map, key, via, pick: {} };
        if (lookahead && lookahead.run === run && lookahead.map === map && lookahead.key === key && lookahead.via === via) selectedPick = lookahead.pick;
        if (!current.background) lookahead = null;
      }
      const known = current.job ?? jobFor(current.run, current.map);
      return prepare(current.map, via, { signal, checkpoint, onProgress, background: current.background, selectedPick,
        ...(turn ? { waitForTurn: async () => { await songPreparationWait(turn, signal); own(current); } } : {}),
        // A real Retry or song start (foreground) asks again for a failed job, once,
        // unless the server said it cannot succeed. Lookahead only observes it.
        resumeJob: !current.background && !current.reread && known?.state === 'failed' && known.retryable !== false ? undefined : known }, current.run);
    });
    return songPreparationWait(work, signal).then(value => {
      current.ready = true;
      return { value };
    }, error => ({ error }));
  };
  /** @param {Run} run @param {Map} map @param {'daily'|'playlist'} via @param {boolean} background */
  const create = (run, map, via, background, ahead = false) => {
    if (!ahead) clear();
    /** @type {Slot} */
    const current = { run, map, key: keyFor(run, map), background, controller: new AbortController(), listeners: new Set(), promise: Promise.resolve(/** @type {{value: Selection}} */ ({})) };
    if (ahead) {
      following = current;
      current.turn = new Promise(resolve => { current.promote = resolve; });
    } else slot = current;
    current.promise = attempt(current, via);
    return current;
  };
  /** @param {Run} run @param {Map} map @param {'daily'|'playlist'} via @param {boolean} background */
  const acquire = (run, map, via, background) => {
    const key = keyFor(run, map);
    if (slot && slot.run === run && slot.map === map && slot.key === key) return slot;
    if (!slot && following && following.run === run && following.map === map && following.key === key) {
      slot = following; following = null;
      if (slot.job) retained = { key, map, job: slot.job };
      slot.promote?.();
      return slot;
    }
    return create(run, map, via, background);
  };
  /** @param {Run} run @param {Map} map */
  const holds = (run, map) => !!slot?.background && !slot.taking && !slot.controller.signal.aborted &&
    slot.run === run && slot.map === map && slot.key === keyFor(run, map);
  return {
    clear,
    holds,
    /** @param {Run} run @param {Map} map */
    ready(run, map) {
      return !!slot?.ready && holds(run, map);
    },
    /** @param {Run} run @param {Map} map @param {'daily'|'playlist'} via @param {Map} [ahead] */
    start(run, map, via, ahead) {
      const current = acquire(run, map, via, true);
      if (ahead) void current.promise.then(result => {
        if ('value' in result && slot === current && !following && !current.taking &&
            !current.controller.signal.aborted && current.key === keyFor(run, map)) create(run, ahead, via, true, true);
      });
      return current.promise;
    },
    /** Join cached/in-flight work, or own a fresh foreground slot. An ordinary
     * background failure gets exactly one foreground retry, never cancellation.
     * @param {Run} run @param {Map} map @param {'daily'|'playlist'} via
     * @param {{signal?: AbortSignal, onProgress?: (progress: SongProgress) => void}} [options]
     */
    async take(run, map, via, options = {}) {
      if (options.signal?.aborted) {
        if ((slot?.run === run && slot.map === map) || (!slot && following?.run === run && following.map === map)) {
          (slot ?? following)?.controller.abort(options.signal.reason);
          clear();
        }
        options.signal.throwIfAborted();
      }
      const current = acquire(run, map, via, false);
      const abort = () => {
        current.controller.abort(options.signal?.reason);
        if (slot === current) clear();
      };
      options.signal?.addEventListener('abort', abort, { once: true });
      if (options.signal?.aborted) abort();
      if (options.onProgress) {
        current.listeners.add(options.onProgress);
        if (current.lastProgress) { try { options.onProgress(current.lastProgress); } catch { /* Observer only. */ } }
      }
      current.taking ??= (async () => {
        // A job that fails only while this start waits is reread, not requested again.
        const failedAtStart = current.job?.state === 'failed';
        let result = await current.promise;
        own(current);
        if ('error' in result && current.background && result.error?.name !== 'AbortError') {
          current.background = false;
          current.reread = current.job?.state === 'failed' && !failedAtStart;
          current.promise = attempt(current, via);
          result = await current.promise;
          own(current);
        }
        if ('error' in result) throw result.error;
        if (current.background && consume) {
          await songPreparationWait(Promise.resolve().then(() => { own(current); return consume(result.value, { signal: current.controller.signal }); }), current.controller.signal);
          own(current);
        }
        // Keep the one actual descriptor through native startup too: a later
        // startup failure/Retry must not turn a known DONE job into another POST.
        return result.value;
      })().finally(() => {
        if (slot === current) { slot = null; lookahead = null; }
      });
      try { return await songPreparationWait(current.taking, current.controller.signal); }
      finally { options.signal?.removeEventListener('abort', abort); if (options.onProgress) current.listeners.delete(options.onProgress); }
    }
  };
}
