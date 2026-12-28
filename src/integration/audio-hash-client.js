// @ts-check
import { sha256Hex } from "@aerobeat/web-hash";
import { createWorkerCall } from "./worker-call.js";

/** The audio service's hash check, in a worker.
 * @param {() => Worker} createWorker @param {(bytes: ArrayBuffer) => Promise<string>} [hashHere] */
export function createAudioHash(createWorker, hashHere = sha256Hex) {
  const ask = createWorkerCall(createWorker);
  /** @param {ArrayBuffer} bytes @param {string} algorithm */
  return async (bytes, algorithm) => {
    if (algorithm !== "SHA-256") throw new TypeError("Only SHA-256 audio integrity expectations are supported");
    return await ask(bytes) ?? hashHere(bytes);
  };
}
