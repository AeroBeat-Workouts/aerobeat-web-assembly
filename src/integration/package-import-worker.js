// @ts-check
// kpb9: keep generated package serialization, full integrity checks and persistence
// off the XR render thread. These are the same authoring functions as the former host path.
import { createIndexedDbPersistenceAdapter, exportConvertedPackages } from "@aerobeat/web-content-authoring";
import { persistPackages } from "./library-import.js";

/**
 * @param {Parameters<typeof exportConvertedPackages>[0]["bundle"]} bundle
 * @param {Uint8Array} song
 * @param {import("./api-content.js").ExportedSource} source
 * @param {import("./library-import.js").CollectionStore} store
 */
export async function materializeConvertedSong(bundle, song, source, store) {
  let packages;
  try { packages = await exportConvertedPackages({ bundle, song }); }
  catch (error) { throw Object.assign(error instanceof Error ? error : new Error(String(error)), { stage: "export" }); }
  // Do not trust supplied hashes or skip the read-back validation. persistPackages
  // checks every exported package, then putCollection validates and commits atomically.
  return persistPackages(store, packages, source);
}

// The exported operation also runs in Node source tests without constructing a Worker.
if (typeof self !== "undefined" && typeof document === "undefined") {
  self.onmessage = async ({ data: { bundle, song, source } }) => {
    const store = createIndexedDbPersistenceAdapter();
    try {
      const selection = await materializeConvertedSong(bundle, song, source, store);
      self.postMessage({ ok: true, selection });
    } catch (error) {
      self.postMessage({ ok: false, error: { message: error instanceof Error ? error.message : String(error), code: error?.code, stage: error?.stage } });
    } finally { store.destroy(); }
  };
}
