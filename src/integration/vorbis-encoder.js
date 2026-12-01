// @ts-check
// Ogg Vorbis encoder for API songs whose charts need edited audio (bsgen's lead-in or gain).
// ffmpeg.wasm (about 31 MB) is a dependency of @aerobeat/web-content-authoring; the integration
// build emits its worker and core from there, and this module is loaded only when an API song
// actually needs encoding.
import { createFfmpegWasmVorbisEncoder } from "@aerobeat/web-content-authoring";

/** @returns {Promise<(pcm: {sampleRate: number, channels: Float32Array[]}, o: {quality: number}) => Promise<Uint8Array>>} */
export async function loadVorbisEncoder() {
  const [{ FFmpeg }, core, wasm] = await Promise.all([
    import("../../../aerobeat-web-content-authoring/node_modules/@ffmpeg/ffmpeg/dist/esm/index.js"),
    import("../../../aerobeat-web-content-authoring/node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js?url"),
    import("../../../aerobeat-web-content-authoring/node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm?url")
  ]);
  return createFfmpegWasmVorbisEncoder({
    createFFmpeg: () => /** @type {ReturnType<Parameters<typeof createFfmpegWasmVorbisEncoder>[0]["createFFmpeg"]>} */ (/** @type {unknown} */ (new FFmpeg())),
    coreURL: new URL(core.default, document.baseURI).href, wasmURL: new URL(wasm.default, document.baseURI).href
  });
}
