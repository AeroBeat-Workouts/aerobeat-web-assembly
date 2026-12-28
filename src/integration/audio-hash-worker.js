// @ts-check
// Built into the main script by audio-hash.js.
import { sha256Hex } from "@aerobeat/web-hash";

self.onmessage = async ({ data: { id, bytes } }) => {
  try { self.postMessage({ id, hash: await sha256Hex(bytes) }); } catch { self.postMessage({ id }); }
};
