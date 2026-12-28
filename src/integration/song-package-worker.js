// @ts-check
// Built into the main script by song-package.js.
import { bundleSummary } from "./package-summary.js";

self.onmessage = ({ data: { id, input } }) => {
  try { self.postMessage({ id, result: bundleSummary(JSON.parse(input)) }); } catch { self.postMessage({ id }); }
};
