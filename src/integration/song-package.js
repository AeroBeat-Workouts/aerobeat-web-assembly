// @ts-check
// Reading a whole song package (about 7 MB) on the playing thread costs a low-end headset several
// frames, so a worker reads it and returns what Root still needs. Load before app.js.
import SongPackageWorker from "./song-package-worker.js?worker&inline";
import { createWorkerCall } from "./worker-call.js";

/** @type {Record<symbol, unknown>} */ (/** @type {unknown} */ (globalThis))[Symbol.for("aerobeat.web-assembly.song-package")] = createWorkerCall(() => new SongPackageWorker({ name: "aerobeat-song-package" }));
