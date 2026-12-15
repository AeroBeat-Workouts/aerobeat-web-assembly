// @ts-check
import { AeroBeatSaverVendorService } from "@aerobeat/web-vendor-beatsaver";
import { extractSourceAudio } from "./beatsaver-source-worker.js";
import { validateGeneratedAudioManifest } from "@aerobeat/web-content-authoring";

/** Acquire ONLY the immutable source declared by the generated charts. No API audio proxy.
 * The existing vendor bounds ZIP expansion, resolves Info paths, and hashes map content.
 * @param {Parameters<typeof validateGeneratedAudioManifest>[0]} value
 * @param {{mapId: string, vendor?: AeroBeatSaverVendorService, signal?: AbortSignal, checkpoint?: () => Promise<void>, onProgress?: (progress: import('./next-song.js').SongProgress) => void}} options
 */
export async function acquireBeatSaverSourceAudio(value, { mapId, vendor = new AeroBeatSaverVendorService(), signal, checkpoint, onProgress }) {
  const manifest = validateGeneratedAudioManifest(value), source = manifest.source;
  if (source.provider !== "beatsaver" || source.mapId !== mapId.toLowerCase()) throw new Error("BeatSaver source map identity mismatch");
  const url = new URL(/** @type {string} */ (source.sourceDownloadUrl));
  if (url.protocol !== "https:" || url.username || url.password || !(url.hostname === "beatsaver.com" || url.hostname.endsWith(".beatsaver.com"))) throw new Error("BeatSaver source download must be direct credential-free BeatSaver HTTPS");
  const boundary = async () => { signal?.throwIfAborted(); await checkpoint?.(); signal?.throwIfAborted(); };
  await boundary();
  // Use the vendor's normal credential-free bounded transport, without a proxy.
  if (vendor.transport.proxyUrl) throw new Error("BeatSaver source audio does not support a proxy");
  const archive = await vendor.transport.getBytes(url, { signal, onProgress, maxBytes: vendor.maxDownloadBytes });
  await boundary();
  if (typeof Worker === 'undefined') return extractSourceAudio(archive, manifest, vendor, signal);
  const worker = new Worker(new URL('./beatsaver-source-worker.js', import.meta.url), { type: 'module', name: 'aerobeat-source-audio' });
  let abort;
  try {
    /** @type {Uint8Array} */
    const audio = await new Promise((resolve, reject) => {
      abort = () => reject(signal?.reason);
      signal?.addEventListener('abort', abort, { once: true });
      worker.onerror = event => reject(new Error(event.message));
      worker.onmessageerror = () => reject(new Error('Invalid source audio worker response'));
      worker.onmessage = ({ data }) => data.audio instanceof Uint8Array ? resolve(data.audio) : reject(new Error(data.error));
      worker.postMessage({ archive, manifest }, [archive.buffer]);
    });
    await boundary();
    return audio;
  } finally {
    if (abort) signal?.removeEventListener('abort', abort);
    worker.terminate();
  }
}
