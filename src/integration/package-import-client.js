// @ts-check
import { songPreparationWait } from "./next-song.js";
/** Run one generated package import, returning only its library selection to the host.
 * @param {{refreshLibrary: (generation: undefined, options: {autoSelect: boolean, preparedSelection?: {collectionId: string, packageId: string}, signal?: AbortSignal}) => Promise<unknown>}} game
 * @param {Parameters<typeof import("@aerobeat/web-content-authoring").exportConvertedPackages>[0]["bundle"]} bundle
 * @param {Uint8Array} song Verified, rendered audio owned by this import; transferred, not copied back.
 * @param {import("./api-content.js").ExportedSource} source
 * @param {{workerFactory?: () => Worker, signal?: AbortSignal, checkpoint?: () => Promise<void>, deferRefresh?: boolean}} [options]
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
      worker.postMessage({ bundle, song, source }, [song.buffer]);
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
