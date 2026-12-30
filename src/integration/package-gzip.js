// @ts-check
// Preview stores a song's other charts compressed. Compressing one on the playing thread costs a low-end
// headset about 4 frames, up to 16 times in a row, so a worker does it (66iaw). Load before app.js.
import PackageGzipWorker from "./package-gzip-worker.js?worker&inline";
import { createWorkerCall } from "./worker-call.js";

/** @type {Record<symbol, unknown>} */ (/** @type {unknown} */ (globalThis))[Symbol.for("aerobeat.web-assembly.package-gzip")] = createWorkerCall(() => new PackageGzipWorker({ name: "aerobeat-package-gzip" }));
