// @ts-check

/** One reused worker, asked one thing at a time or many. Answers undefined when the worker cannot
 * start, breaks or has no answer, so the caller does the work on its own thread.
 * @param {() => Worker} createWorker */
export function createWorkerCall(createWorker) {
  /** @type {Worker|null} */
  let worker = null;
  let next = 0;
  /** @type {Map<number, (result?: any) => void>} */
  const waiting = new Map();
  const fail = () => { worker?.terminate(); worker = null; for (const done of [...waiting.values()]) done(); waiting.clear(); };
  /** @param {any} input Copied, never transferred: the caller still uses it. @returns {Promise<any>} */
  return input => new Promise(resolve => {
    const id = ++next;
    waiting.set(id, resolve);
    try {
      if (!worker) {
        worker = createWorker();
        worker.onmessage = ({ data }) => { const done = waiting.get(data.id); waiting.delete(data.id); done?.(data.result); };
        worker.onerror = event => { event.preventDefault?.(); fail(); };
        worker.onmessageerror = fail;
      }
      worker.postMessage({ id, input });
    } catch { fail(); }
  });
}
