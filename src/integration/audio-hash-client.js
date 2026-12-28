// @ts-check
import { sha256Hex } from "@aerobeat/web-hash";

/** The audio service's hash check, in one reused worker. Any worker failure hashes here instead.
 * @param {() => Worker} createWorker @param {(bytes: ArrayBuffer) => Promise<string>} [hashHere] */
export function createAudioHash(createWorker, hashHere = sha256Hex) {
  /** @type {Worker|null} */
  let worker = null;
  let next = 0;
  /** @type {Map<number, (hash?: string) => void>} */
  const waiting = new Map();
  const fail = () => { worker?.terminate(); worker = null; for (const done of [...waiting.values()]) done(); waiting.clear(); };
  /** @param {ArrayBuffer} bytes @param {string} algorithm */
  return async (bytes, algorithm) => {
    if (algorithm !== "SHA-256") throw new TypeError("Only SHA-256 audio integrity expectations are supported");
    const hash = await new Promise(resolve => {
      const id = ++next;
      waiting.set(id, resolve);
      try {
        if (!worker) {
          worker = createWorker();
          worker.onmessage = ({ data }) => { const done = waiting.get(data.id); waiting.delete(data.id); done?.(data.hash); };
          worker.onerror = event => { event.preventDefault?.(); fail(); };
          worker.onmessageerror = fail;
        }
        worker.postMessage({ id, bytes }); // A copy: the caller still decodes these bytes.
      } catch { fail(); }
    });
    return hash ?? hashHere(bytes);
  };
}
