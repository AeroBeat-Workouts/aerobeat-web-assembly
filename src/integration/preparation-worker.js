// @ts-check
// Every song start needs this worker, and a browser asks the site for its file each time. Carrying it
// inside the main script lets a downloaded song start with no connection. Load before src/index.js,
// which creates the game's services.
import PreparationWorker from "./preparation-worker-entry.js?worker&inline";

/** @type {Record<symbol, unknown>} */ (/** @type {unknown} */ (globalThis))[Symbol.for("aerobeat.web-assembly.preparation-worker")] = () => new PreparationWorker({ name: "aerobeat-content-preparation" });
