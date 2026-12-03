// @ts-check
// Existing integration encoder, unchanged apart from this review's directory depth.
import { createFfmpegWasmVorbisEncoder } from "@aerobeat/web-content-authoring";

/** @returns {Promise<(pcm:{sampleRate:number,channels:Float32Array[]},o:{quality:number})=>Promise<Uint8Array>>} */
export async function loadVorbisEncoder() {
  const [{ FFmpeg }, core, wasm] = await Promise.all([
    import("../../../../aerobeat-web-content-authoring/node_modules/@ffmpeg/ffmpeg/dist/esm/index.js"),
    import("../../../../aerobeat-web-content-authoring/node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js?url"),
    import("../../../../aerobeat-web-content-authoring/node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm?url")
  ]);
  return createFfmpegWasmVorbisEncoder({
    createFFmpeg: () => /** @type {ReturnType<Parameters<typeof createFfmpegWasmVorbisEncoder>[0]["createFFmpeg"]>} */ (/** @type {unknown} */ (new FFmpeg())),
    coreURL: new URL(core.default, document.baseURI).href, wasmURL: new URL(wasm.default, document.baseURI).href
  });
}
