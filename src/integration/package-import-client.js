// @ts-check
import { songPreparationWait } from "./next-song.js";

/** Validate/hash/clone a memory family in the normal import worker, without storage.
 * Keep the caller's audio intact; the worker returns its one shared audio buffer.
 * @param {Parameters<typeof import("./package-import-worker.js").prepareConvertedSongInMemory>[0]} bundle
 * @param {Uint8Array} song
 * @param {import("./api-content.js").ExportedSource} source
 * @param {{workerFactory?: () => Worker, signal?: AbortSignal, checkpoint?: () => Promise<void>}} [options]
 */
export async function prepareConvertedSong(bundle, song, source, options = {}) {
  options.signal?.throwIfAborted();
  // Clone would erase this existing sidecar guard (or evaluate an accessor).
  // Full package, hash and musical binding validation still runs in the worker.
  if (bundle && Object.hasOwn(bundle, "musicalVariants")) {
    const descriptor = Object.getOwnPropertyDescriptor(bundle, "musicalVariants");
    if (!descriptor?.enumerable || !("value" in descriptor)) throw new TypeError("musicalVariants must be an own data field");
  }
  const worker = options.workerFactory ? options.workerFactory() : new Worker(new URL("./package-import-worker.js", import.meta.url), { type: "module", name: "aerobeat-package-import" });
  let cancel = () => {};
  try {
    /** @type {Awaited<ReturnType<typeof import("./package-import-worker.js").prepareConvertedSongInMemory>>} */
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
      worker.postMessage({ operation: "prepare-memory", bundle, song, source });
    });
    options.signal?.throwIfAborted();
    if (options.checkpoint) await songPreparationWait(options.checkpoint(), options.signal);
    options.signal?.throwIfAborted();
    // These original inputs are only needed by the later, nongating cache operation.
    return { ...family, bundle, source };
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
