// @ts-check

/** Yield to a real host task, not a microtask. Background work never owns the XR frame loop.
 * @param {AbortSignal} signal
 * @returns {Promise<void>}
 */
export function backgroundSongTask(signal) {
  signal.throwIfAborted();
  const scheduler = /** @type {{postTask?: (callback: () => void, options: {priority?: string, signal: AbortSignal}) => Promise<void>} | undefined} */ (globalThis.scheduler);
  // A TaskSignal owns mutable priority. An explicit priority would pin the task and defeat promotion.
  const taskPriority = /** @type {AbortSignal & {priority?: string}} */ (signal).priority;
  if (scheduler?.postTask) return scheduler.postTask(() => signal.throwIfAborted(), { ...(taskPriority ? {} : { priority: "background" }), signal });
  // Browsers without Scheduler still yield to their host queue between bounded pipeline stages.
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const close = () => { channel.port1.close(); channel.port2.close(); signal.removeEventListener("abort", abort); };
    const abort = () => { close(); reject(signal.reason); };
    channel.port1.onmessage = () => { close(); if (signal.aborted) reject(signal.reason); else resolve(); };
    signal.addEventListener("abort", abort, { once: true });
    channel.port2.postMessage(null);
  });
}

/** One next-song slot, owned by the exact run and map objects (not just a reusable song ID).
 * Preparation may persist a verified library collection, but must never select it or change play.
 * @template Run, Map, Selection
 * @param {(map: Map, via: "daily" | "playlist", options?: {signal: AbortSignal, checkpoint: () => Promise<void>}) => Promise<Selection>} prepare
 * @param {(selection: Selection) => Promise<unknown>} [consume] Refresh the library only after current-song finalization.
 */
export function createNextSongPreparation(prepare, consume) {
  /** @type {{run: Run, map: Map, controller: AbortController & {setPriority?: (priority: string) => void}, promise: Promise<{value: Selection} | {error: unknown}>} | null} */
  let slot = null;
  const clear = () => { slot?.controller.abort(); slot = null; };
  return {
    clear,
    /** @param {Run} run @param {Map} map @param {"daily" | "playlist"} via */
    start(run, map, via) {
      if (slot?.run === run && slot.map === map) return;
      clear();
      const TaskController = /** @type {{TaskController?: new(options: {priority: string}) => AbortController & {setPriority: (priority: string) => void}}} */ (globalThis).TaskController;
      const controller = TaskController ? new TaskController({ priority: "background" }) : new AbortController();
      const signal = controller.signal;
      const checkpoint = () => backgroundSongTask(signal);
      const promise = checkpoint().then(() => prepare(map, via, { signal, checkpoint })).then(
        (value) => ({ value }), (error) => ({ error })
      );
      slot = { run, map, controller, promise };
    },
    /** Consume the same in-flight work for short songs; failures retry the normal foreground path.
     * @param {Run} run @param {Map} map @param {"daily" | "playlist"} via
     */
    async take(run, map, via) {
      const current = slot;
      if (current?.run !== run || current.map !== map) return prepare(map, via);
      // Advance needs this same work now; it must not wait indefinitely for background idle time.
      current.controller.setPriority?.("user-visible");
      const result = await current.promise;
      if (slot !== current || current.controller.signal.aborted) throw new DOMException("Song preparation cancelled", "AbortError");
      if ("error" in result) { slot = null; return prepare(map, via); }
      await consume?.(result.value);
      if (slot !== current || current.controller.signal.aborted) throw new DOMException("Song preparation cancelled", "AbortError");
      slot = null;
      return result.value;
    }
  };
}
