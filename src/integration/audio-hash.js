// @ts-check
// Hashing a whole song on the playing thread costs a low-end headset more than a frame, so it runs in
// a worker. Load before src/index.js, which creates the game's services.
import AudioHashWorker from "./audio-hash-worker.js?worker&inline";
import { createAudioHash } from "./audio-hash-client.js";

/** @type {Record<symbol, unknown>} */ (/** @type {unknown} */ (globalThis))[Symbol.for("aerobeat.web-assembly.audio-hash")] = createAudioHash(() => new AudioHashWorker({ name: "aerobeat-audio-hash" }));
