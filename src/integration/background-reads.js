// @ts-check
// The API takes about 10 calls at once, so a page's non-urgent reads share this one queue.
// Only reads nobody is waiting on go through it; a player's own action never waits here.

/**
 * @typedef {{priority?: number, live?: () => boolean, screens?: string[]}} ReadOptions
 * priority: lower starts first. live: asked before the read starts; false drops it (it rejects
 * like a failed call). screens: opening one of these starts the read at once.
 */

/** @param {{limit?: number, stallMs?: number}} [options] stallMs: a silent call gives up its slot. */
export function createBackgroundReads({ limit = 3, stallMs = 15000 } = {}) {
  /** @type {Set<any>} */ const queue = new Set();
  /** @type {Map<string, any>} */ const jobs = new Map(); // queued or in flight
  let active = 0;

  const forget = (/** @type {any} */ job) => { if (jobs.get(job.key) === job) jobs.delete(job.key); };
  function start(/** @type {any} */ job) {
    queue.delete(job);
    active += 1;
    let held = true;
    const release = () => {
      if (!held) return;
      held = false;
      clearTimeout(timer);
      active -= 1;
      pump();
    };
    // A later asker of a silent call sends its own.
    const timer = setTimeout(() => { forget(job); release(); }, stallMs);
    new Promise((resolve) => resolve(job.send())).then(
      (value) => { forget(job); job.resolve(value); release(); },
      (error) => { forget(job); job.reject(error); release(); });
  }
  function pump() {
    for (const job of queue) {
      if (job.live()) continue;
      queue.delete(job);
      jobs.delete(job.key);
      job.reject(new Error("background read dropped"));
    }
    while (active < limit && queue.size) start([...queue].reduce((a, b) => (b.priority < a.priority ? b : a)));
  }

  return {
    /**
     * A background read. The same key while queued or in flight is sent once.
     * @param {string} key @param {() => Promise<any>} send @param {ReadOptions} [options]
     * @returns {Promise<any>}
     */
    read(key, send, { priority = 0, live = () => true, screens = [] } = {}) {
      let job = jobs.get(key);
      if (!job) {
        job = { key, send };
        job.promise = new Promise((resolve, reject) => Object.assign(job, { resolve, reject }));
        jobs.set(key, job);
        queue.add(job);
      }
      Object.assign(job, { priority, live, screens });
      pump();
      return job.promise;
    },
    /**
     * A read the player is waiting for: a queued one starts now, one in flight is shared, and
     * anything else is simply sent.
     * @param {string} key @param {() => Promise<any>} send @returns {Promise<any>}
     */
    now(key, send) {
      const job = jobs.get(key);
      if (!job) return send();
      if (queue.has(job)) start(job);
      return job.promise;
    },
    /** The player opened a screen: start the queued reads it shows. @param {string} screen */
    hurry(screen) {
      for (const job of queue) if (job.screens.includes(screen) && job.live()) start(job);
    }
  };
}
