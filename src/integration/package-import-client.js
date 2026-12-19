// @ts-check
import { songPrepMeasure, songPreparationWait } from "./next-song.js";

/** Validate/hash/rebind a memory family in the normal import worker, without storage.
 * 51lp1: the worker receives the original response TEXT (a string clones cheaply)
 * and returns the rebound family as encoded JSON plus its assets, so the playing
 * thread never clones or walks package graphs. Content parses that text in its
 * own Worker through prepareEncodedPackageFamily. Caller audio stays intact.
 * @param {string} jsonText Original converted-bundle response text.
 * @param {Uint8Array} song
 * @param {import("./api-content.js").ExportedSource} source
 * @param {{workerFactory?: () => Worker, signal?: AbortSignal, checkpoint?: () => Promise<void>}} [options]
 * @returns {Promise<Awaited<ReturnType<typeof import("./package-import-worker.js").prepareEncodedSongInMemory>>>}
 */
export async function prepareConvertedSong(jsonText, song, source, options = {}) {
  options.signal?.throwIfAborted();
  if (typeof jsonText !== "string" || !jsonText) throw new TypeError("Encoded converted chart bundle required");
  const worker = options.workerFactory ? options.workerFactory() : new Worker(new URL("./package-import-worker.js", import.meta.url), { type: "module", name: "aerobeat-package-import" });
  let cancel = () => {};
  try {
    const started = performance.now();
    const family = await new Promise((resolve, reject) => {
      cancel = () => reject(options.signal?.reason ?? new DOMException("Song preparation cancelled", "AbortError"));
      options.signal?.addEventListener("abort", cancel, { once: true });
      worker.onmessage = ({ data }) => {
        if (data?.ok) resolve(data.family);
        else reject(Object.assign(new Error(data?.error?.message ?? "Song preparation failed"), { code: data?.error?.code, stage: data?.error?.stage }));
      };
      worker.onerror = (event) => { event.preventDefault?.(); reject(new Error(event.message || "Song preparation worker failed")); };
      worker.onmessageerror = () => reject(new Error("Song preparation worker response could not be read"));
      // Structured clone, not a transfer: cancellation must not detach caller-owned audio.
      const posted = performance.now();
      worker.postMessage({ operation: "prepare-memory", jsonText, song, source });
      songPrepMeasure("import-post", posted);
    });
    songPrepMeasure("import-worker", started);
    options.signal?.throwIfAborted();
    if (options.checkpoint) await songPreparationWait(options.checkpoint(), options.signal);
    options.signal?.throwIfAborted();
    return family;
  } finally { options.signal?.removeEventListener("abort", cancel); worker.terminate(); }
}

/** Run one generated package import, returning only its library selection to the host.
 * @param {{refreshLibrary: (generation: undefined, options: {autoSelect: boolean, preparedSelection?: {collectionId: string, packageId: string}, signal?: AbortSignal}) => Promise<unknown>}} game
 * @param {Parameters<typeof import("@aerobeat/web-content-authoring").exportConvertedPackages>[0]["bundle"]} bundle
 * @param {Uint8Array} song Verified, rendered audio owned by this import; transferred, not copied back.
 * @param {import("./api-content.js").ExportedSource} source
 * @param {{workerFactory?: () => Worker, signal?: AbortSignal, checkpoint?: () => Promise<void>, deferRefresh?: boolean, cacheJson?: string}} [options]
 */
export async function importConvertedSong(game, bundle, song, source, options = {}) {
  options.signal?.throwIfAborted();
  const worker = options.workerFactory ? options.workerFactory() : new Worker(new URL("./package-import-worker.js", import.meta.url), { type: "module", name: "aerobeat-package-import" });
  let cancel = () => {};
  try {
    const selection = await new Promise((resolve, reject) => {
      cancel = () => reject(options.signal?.reason ?? new DOMException("Song preparation cancelled", "AbortError"));
      options.signal?.addEventListener("abort", cancel, { once: true });
      worker.onmessage = ({ data }) => {
        if (data?.ok) resolve(data.selection);
        else reject(Object.assign(new Error(data?.error?.message ?? "Package import failed"), { code: data?.error?.code, stage: data?.error?.stage }));
      };
      worker.onerror = (event) => { event.preventDefault?.(); reject(new Error(event.message || "Package import worker failed")); };
      worker.onmessageerror = () => reject(new Error("Package import worker response could not be read"));
      // Avoid walking the entire chart graph on the first playing frame.
      const payload = options.cacheJson === undefined ? { bundle } : { cacheJson: options.cacheJson };
      worker.postMessage({ ...payload, song, source }, [song.buffer]);
    });
    await options.checkpoint?.();
    options.signal?.throwIfAborted();
    // During play even an unselected refresh clears the library's visible selection.
    // Defer it until the prepared song is consumed by the normal advance.
    if (!options.deferRefresh) await songPreparationWait(game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: selection, signal: options.signal }), options.signal);
    options.signal?.throwIfAborted();
    return selection;
  } finally { options.signal?.removeEventListener("abort", cancel); worker.terminate(); }
}
