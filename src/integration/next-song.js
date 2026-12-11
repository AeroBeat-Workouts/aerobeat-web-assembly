// @ts-check

/** @typedef {Readonly<{location: string, provider: string, mapId: string, selector: string|null, state: string, observedAt: number}>} SongJob */
/** @typedef {Readonly<{phase: string, loadedBytes?: number, totalBytes?: number, state?: string, job?: SongJob}>} SongProgress */
/** @typedef {{signal: AbortSignal, checkpoint: () => Promise<void>, background: boolean, resumeJob?: SongJob, onProgress: (progress: SongProgress) => void}} SongPreparationOptions */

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

/** One cancellable slot for foreground OR prefetch, owned by exact run/map objects.
 * Preparation never selects content; cached results are consumed only on advance.
 * @template Run, Map, Selection
 * @param {(map: Map, via: 'daily'|'playlist', options: SongPreparationOptions, run: Run) => Promise<Selection>} prepare
 * @param {(selection: Selection, options: {signal: AbortSignal}) => Promise<unknown>} [consume]
 * @param {(run: Run, map: Map) => unknown} [identity] Immutable source/config/actor key for explicit re-entry.
 */
export function createNextSongPreparation(prepare, consume, identity) {
  /** @typedef {{run: Run, map: Map, key: unknown, controller: AbortController, background: boolean, promise: Promise<{value: Selection}|{error: unknown}>, lastProgress?: SongProgress, listeners: Set<(progress: SongProgress) => void>, taking?: Promise<Selection>}} Slot */
  /** @type {Slot|null} */
  let slot = null;
  // One descriptor, not a cache/registry. Local cancellation detaches observation;
  // it must not forget or cancel the shared server generation.
  /** @type {{key: unknown, map: Map, job: SongJob}|null} */
  let retained = null;
  const keyFor = (run, map) => identity ? identity(run, map) : run;
  const jobFor = (run, map) => retained && retained.key === keyFor(run, map) && (identity || retained.map === map) ? retained.job : undefined;
  const clear = () => { const current = slot; slot = null; current?.controller.abort(); };
  /** @param {Slot} current */
  const own = (current) => { current.controller.signal.throwIfAborted(); if (slot !== current || current.key !== keyFor(current.run, current.map)) throw new DOMException('Song preparation cancelled', 'AbortError'); };
  /** @param {Slot} current @param {'daily'|'playlist'} via */
  const attempt = (current, via) => {
    const signal = current.controller.signal;
    const checkpoint = () => { own(current); return backgroundSongTask(signal).then(() => { own(current); }); };
    /** @param {SongProgress} progress */
    const onProgress = (progress) => {
      if (slot !== current || signal.aborted) return;
      if (current.key !== keyFor(current.run, current.map)) { current.controller.abort(); return; }
      if (progress.job) retained = { key: current.key, map: current.map, job: Object.freeze({ ...progress.job }) };
      current.lastProgress = Object.freeze({ ...progress });
      for (const listener of current.listeners) { try { listener(current.lastProgress); } catch { /* Observers cannot change preparation. */ } }
    };
    const work = Promise.resolve().then(async () => {
      if (current.background) await checkpoint();
      own(current);
      return prepare(current.map, via, { signal, checkpoint, onProgress, background: current.background, resumeJob: jobFor(current.run, current.map) }, current.run);
    });
    return songPreparationWait(work, signal).then(value => ({ value }), error => ({ error }));
  };
  /** @param {Run} run @param {Map} map @param {'daily'|'playlist'} via @param {boolean} background */
  const create = (run, map, via, background) => {
    clear();
    /** @type {Slot} */
    const current = { run, map, key: keyFor(run, map), background, controller: new AbortController(), listeners: new Set(), promise: Promise.resolve(/** @type {{value: Selection}} */ ({})) };
    slot = current;
    current.promise = attempt(current, via);
    return current;
  };
  return {
    clear,
    /** @param {Run} run @param {Map} map @param {'daily'|'playlist'} via */
    start(run, map, via) { if (slot?.run !== run || slot.map !== map || slot.key !== keyFor(run, map)) create(run, map, via, true); },
    /** Join cached/in-flight work, or own a fresh foreground slot. An ordinary
     * background failure gets exactly one foreground retry, never cancellation.
     * @param {Run} run @param {Map} map @param {'daily'|'playlist'} via
     * @param {{signal?: AbortSignal, onProgress?: (progress: SongProgress) => void}} [options]
     */
    async take(run, map, via, options = {}) {
      if (options.signal?.aborted) {
        if (slot?.run === run && slot.map === map) { const cancelled = slot; slot = null; cancelled.controller.abort(options.signal.reason); }
        options.signal.throwIfAborted();
      }
      const current = slot?.run === run && slot.map === map && slot.key === keyFor(run, map) ? slot : create(run, map, via, false);
      const abort = () => current.controller.abort(options.signal?.reason);
      options.signal?.addEventListener('abort', abort, { once: true });
      if (options.signal?.aborted) abort();
      if (options.onProgress) {
        current.listeners.add(options.onProgress);
        if (current.lastProgress) { try { options.onProgress(current.lastProgress); } catch { /* Observer only. */ } }
      }
      current.taking ??= (async () => {
        let result = await current.promise;
        own(current);
        if ('error' in result && current.background && result.error?.name !== 'AbortError') {
          current.background = false;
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
      })().finally(() => { if (slot === current) slot = null; });
      try { return await songPreparationWait(current.taking, current.controller.signal); }
      finally { options.signal?.removeEventListener('abort', abort); if (options.onProgress) current.listeners.delete(options.onProgress); }
    }
  };
}
