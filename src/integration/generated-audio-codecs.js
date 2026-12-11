// @ts-check

/**
 * @typedef {{sampleRate: number, channels: Float32Array[]}} GeneratedPCM
 */

const ENCODE_FRAMES = 16384;

/**
 * Validate the PCM contract without clipping, resampling or mutating SDK output.
 * @param {GeneratedPCM} pcm
 * @returns {number} Frames per channel.
 */
function validatePCM(pcm) {
  if (!Number.isInteger(pcm?.sampleRate) || pcm.sampleRate < 8000 || pcm.sampleRate > 192000) {
    throw new Error("Vorbis PCM sampleRate must be an integer from 8000 to 192000 Hz");
  }
  if (!Array.isArray(pcm.channels) || pcm.channels.length < 1 || pcm.channels.length > 2) {
    throw new Error("Vorbis encoding supports mono or stereo PCM only");
  }
  const frames = pcm.channels[0]?.length;
  if (!frames || pcm.channels.some((channel) => !(channel instanceof Float32Array) || channel.length !== frames)) {
    throw new Error("Vorbis PCM channels must be nonempty equal-length Float32Arrays");
  }
  return frames;
}

/**
 * Decode a complete Ogg Vorbis source at its original sample rate. No browser
 * AudioContext (and therefore no implicit device-rate resampling) is involved.
 * Other codecs fail explicitly; filenames including .egg do not affect decoding.
 * @param {Uint8Array} bytes
 * @returns {Promise<GeneratedPCM>}
 */
export async function decode(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    throw new Error("Vorbis source must be a nonempty Uint8Array");
  }
  const { OggVorbisDecoder } = await import("@wasm-audio-decoders/ogg-vorbis");
  const decoder = new OggVorbisDecoder();
  await decoder.ready;
  try {
    const result = await decoder.decodeFile(bytes);
    // A container's end granule is not necessarily the number of decodable
    // frames (verified VLC-encoded5E differs by63). Return actual PCM, never
    // reject or invent tail samples solely to match that container position.
    if (result.errors.length) throw new Error(result.errors[0].message);
    const pcm = { sampleRate: result.sampleRate, channels: result.channelData };
    validatePCM(pcm);
    return pcm;
  } catch (cause) {
    throw new Error("Unable to decode Ogg Vorbis source", { cause });
  } finally {
    decoder.free();
  }
}

/**
 * Encode actual Ogg Vorbis with libvorbis VBR quality (the -1..10 scale, not
 * 0..1). The SDK's quality 6 is passed through unchanged. WASM and code are
 * bundled locally, not downloaded from a runtime CDN or supplied by WebCodecs.
 * @param {GeneratedPCM} pcm
 * @param {{quality?: number, signal?: AbortSignal}} [options]
 * @returns {Promise<Uint8Array>}
 */
export async function encodeVorbis(pcm, { quality = 6, signal } = {}) {
  signal?.throwIfAborted();
  const frames = validatePCM(pcm);
  if (!Number.isFinite(quality) || quality < -1 || quality > 10) {
    throw new Error("Vorbis quality must be a finite number from -1 to 10");
  }
  const { createOggEncoder } = await import("wasm-media-encoders");
  signal?.throwIfAborted();
  const encoder = await createOggEncoder();
  signal?.throwIfAborted();
  encoder.configure({ channels: pcm.channels.length, sampleRate: pcm.sampleRate, vbrQuality: quality });
  /** @type {Uint8Array[]} */
  const chunks = [];
  let size = 0;
  for (let offset = 0; offset < frames; offset += ENCODE_FRAMES) {
    signal?.throwIfAborted();
    const channels = pcm.channels.map((channel) => channel.subarray(offset, offset + ENCODE_FRAMES));
    for (const channel of channels) {
      for (const sample of channel) {
        if (!Number.isFinite(sample) || sample < -1 || sample > 1) {
          throw new Error("Vorbis PCM samples must be finite and within [-1, 1]; apply SDK gain/limiter first");
        }
      }
    }
    // The package owns this output view. Copy before another encoder call.
    const chunk = encoder.encode(channels).slice();
    chunks.push(chunk);
    size += chunk.length;
    // Yield to browser tasks between bounded chunks; no worker protocol needed.
    if (offset + ENCODE_FRAMES < frames) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  signal?.throwIfAborted();
  const tail = encoder.finalize().slice();
  chunks.push(tail);
  size += tail.length;
  // No public dispose API: the per-call encoder/WASM instance becomes collectible.
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}
