// @ts-check
/** Run one generated package import, returning only its library selection to the host.
 * @param {{refreshLibrary: (generation: undefined, options: {autoSelect: boolean}) => Promise<unknown>}} game
 * @param {Parameters<typeof import("@aerobeat/web-content-authoring").exportConvertedPackages>[0]["bundle"]} bundle
 * @param {Uint8Array} song Verified, rendered audio owned by this import; transferred, not copied back.
 * @param {import("./api-content.js").ExportedSource} source
 * @param {{workerFactory?: () => Worker}} [options]
 */
export async function importConvertedSong(game, bundle, song, source, options = {}) {
  const worker = options.workerFactory ? options.workerFactory() : new Worker(new URL("./package-import-worker.js", import.meta.url), { type: "module", name: "aerobeat-package-import" });
  try {
    const selection = await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data?.ok) resolve(data.selection);
        else reject(Object.assign(new Error(data?.error?.message ?? "Package import failed"), { code: data?.error?.code, stage: data?.error?.stage }));
      };
      worker.onerror = (event) => { event.preventDefault?.(); reject(new Error(event.message || "Package import worker failed")); };
      worker.onmessageerror = () => reject(new Error("Package import worker response could not be read"));
      worker.postMessage({ bundle, song, source }, [song.buffer]);
    });
    await game.refreshLibrary(undefined, { autoSelect: false });
    return selection;
  } finally { worker.terminate(); }
}
