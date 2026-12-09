// @ts-check
/**
 * Pause content checkpoints while this instance owns XR startup holds.
 * A resolved wait is a checkpoint, not a lock on subsequent work.
 * @returns {{hold: () => (() => void), wait: (signal?: AbortSignal) => Promise<void>, releaseAll: () => void}}
 */
export function createXrContentWorkGate() {
  const holds = new Set();
  /** @type {Set<() => void>} */
  const waiters = new Set();
  const unblock = () => { if (!holds.size) for (const ready of waiters) ready(); };
  return {
    hold() {
      const token = Symbol();
      holds.add(token);
      return () => { if (holds.delete(token)) unblock(); };
    },
    wait(signal) {
      if (signal?.aborted) return Promise.reject(signal.reason);
      if (!holds.size) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const cleanup = () => { waiters.delete(ready); signal?.removeEventListener("abort", abort); };
        const ready = () => { cleanup(); resolve(); };
        const abort = () => { cleanup(); reject(signal?.reason); };
        waiters.add(ready);
        signal?.addEventListener("abort", abort, { once: true });
      });
    },
    releaseAll() { holds.clear(); unblock(); }
  };
}
