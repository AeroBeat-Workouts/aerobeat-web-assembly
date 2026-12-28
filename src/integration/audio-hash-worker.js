// @ts-check
// Built into the main script by audio-hash.js.
import { sha256Hex } from "@aerobeat/web-hash";

self.onmessage = async ({ data: { id, input } }) => {
  try { self.postMessage({ id, result: await sha256Hex(input) }); } catch { self.postMessage({ id }); }
};
