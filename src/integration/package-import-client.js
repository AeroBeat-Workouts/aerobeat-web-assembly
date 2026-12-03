// @ts-check

/** Run the unchanged authoring audio renderer off-thread, with host-only codecs.
 * @param {Parameters<typeof import("@aerobeat/web-content-authoring").renderGeneratedSong>[0]["bundle"]} bundle
 * @param {Uint8Array} audio
 * @param {{decode?: import("./api-content.js").Decode, encodeVorbis?: import("./api-content.js").EncodeVorbis}} ports
 * @param {{workerFactory?: () => Worker}} [options]
 * @returns {Promise<{song: Uint8Array}>}
 */
export async function renderConvertedSong(bundle, audio, ports, options = {}) {
  const worker = options.workerFactory ? options.workerFactory() : new Worker(new URL("./package-import-worker.js", import.meta.url), { type: "module", name: "aerobeat-audio-render" });
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = async ({ data }) => {
        if (data.callback) {
          try {
            let value;
            let transfer;
            if (data.callback === "decode") {
              if (!ports.decode) throw new Error("Audio decoder is unavailable");
              value = await ports.decode(data.value);
              transfer = [...new Set(value.channels.map((channel) => channel.buffer))];
            } else if (data.callback === "encode") {
              if (!ports.encodeVorbis) throw new Error("Vorbis encoder is unavailable");
              value = await ports.encodeVorbis(data.value.pcm, data.value.options);
              transfer = [value.buffer];
            } else throw new Error("Unknown audio worker callback");
            worker.postMessage({ reply: data.id, ok: true, value }, transfer);
          } catch (error) {
            worker.postMessage({ reply: data.id, ok: false, error: { message: error instanceof Error ? error.message : String(error), code: error?.code, stage: error?.stage } });
          }
        } else if (data?.ok) resolve({ song: data.song });
        else reject(Object.assign(new Error(data?.error?.message ?? "Audio rendering failed"), { code: data?.error?.code, stage: data?.error?.stage }));
      };
      worker.onerror = (event) => { event.preventDefault?.(); reject(new Error(event.message || "Audio rendering worker failed")); };
      worker.onmessageerror = () => reject(new Error("Audio rendering worker response could not be read"));
      // Vendor-owned source views may be reused; transfer an exact owned copy.
      const owned = audio.slice();
      worker.postMessage({ operation: "render", bundle, audio: owned, decodeAvailable: typeof ports.decode === "function", encodeAvailable: typeof ports.encodeVorbis === "function" }, [owned.buffer]);
    });
  } finally { worker.terminate(); }
}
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
