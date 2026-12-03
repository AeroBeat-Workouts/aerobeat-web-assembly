// @ts-check
// kpb9: keep generated package serialization, full integrity checks and persistence
// off the XR render thread. These are the same authoring functions as the former host path.
import { createIndexedDbPersistenceAdapter, exportConvertedPackages, renderGeneratedSong } from "@aerobeat/web-content-authoring";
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
  const callbacks = new Map();
  let nextId = 0;
  const errorData = (error) => ({ message: error instanceof Error ? error.message : String(error), code: error?.code, stage: error?.stage });
  // WebAudio and the existing ffmpeg facade remain on the host. Verification and
  // PCM edits stay here, using the unchanged authoring renderer exactly once.
  const request = (callback, value, transfer = []) => new Promise((resolve, reject) => {
    const id = ++nextId;
    callbacks.set(id, { resolve, reject });
    self.postMessage({ callback, id, value }, transfer);
  });
  self.onmessage = async ({ data }) => {
    if (data.reply !== undefined) {
      const pending = callbacks.get(data.reply);
      if (!pending) return;
      callbacks.delete(data.reply);
      if (data.ok) pending.resolve(data.value);
      else pending.reject(Object.assign(new Error(data.error?.message ?? "Audio callback failed"), { code: data.error?.code, stage: data.error?.stage }));
      return;
    }
    const { bundle, song, source } = data;
    if (data.operation === "render") {
      try {
        const rendered = await renderGeneratedSong({ bundle, audio: data.audio,
          // Keep the original for duration verification's possible second decode,
          // but transfer an exact owned view instead of structured-cloning audio.
          decode: data.decodeAvailable ? (bytes) => { const owned = bytes.slice(); return request("decode", owned, [owned.buffer]); } : undefined,
          encodeVorbis: data.encodeAvailable ? (pcm, options) => request("encode", { pcm, options }, [...new Set(pcm.channels.map((channel) => channel.buffer))]) : undefined
        });
        self.postMessage({ ok: true, song: rendered.song }, [rendered.song.buffer]);
      } catch (error) { self.postMessage({ ok: false, error: errorData(error) }); }
      return;
    }
    const store = createIndexedDbPersistenceAdapter();
    try {
      const selection = await materializeConvertedSong(bundle, song, source, store);
      self.postMessage({ ok: true, selection });
    } catch (error) { self.postMessage({ ok: false, error: errorData(error) }); }
    finally { store.destroy(); }
  };
}
