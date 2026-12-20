// @ts-check
import { AeroBeatSaverVendorService } from "@aerobeat/web-vendor-beatsaver";
import { extractSourceAudio } from "./beatsaver-source-worker.js";
import { validateGeneratedAudioManifest, verifyGeneratedAudio } from "@aerobeat/web-content-authoring";
import { songPreparationWait } from './next-song.js';

const audioPrefix = 'https://aerobeat.invalid/beatsaver-audio/';
const maxTracks = 16, maxTrackBytes = 16 * 1024 * 1024;

/** @param {Cache} cache @param {string} key @param {Uint8Array} audio */
async function storeAudio(cache, key, audio) {
  await cache.put(key, new Response(audio));
  // Cache.keys() is insertion ordered. Never evict other workout assets.
  const tracks = (await cache.keys()).filter(request => request.url.startsWith(audioPrefix));
  for (const oldest of tracks.slice(0, -maxTracks)) await cache.delete(oldest);
}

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
  // Bind the archive and Info selection too: a matching song digest alone cannot
  // establish that this exact source declaration passed the vendor checks.
  let cache;
  let key = '';
  if (manifest.verify.kind === 'sha256' && source.sourceVersionHash && source.archiveSha256 && source.entry) {
    key = `${audioPrefix}${source.mapId}/${source.sourceVersionHash}/${manifest.verify.sha256}/${source.archiveSha256}?entry=${encodeURIComponent(source.entry)}`;
    let verified;
    try {
      if (globalThis.caches) cache = await songPreparationWait(globalThis.caches.open('aerobeat-workout-v1'), signal);
      const hit = cache && await songPreparationWait(cache.match(key), signal);
      if (hit) {
        const audio = new Uint8Array(await songPreparationWait(hit.arrayBuffer(), signal));
        await songPreparationWait(verifyGeneratedAudio(manifest, audio, undefined), signal);
        verified = audio;
      }
    } catch {
      // Unavailable storage or corrupt bytes: reacquire and replace from BeatSaver.
    }
    if (verified) {
      await boundary();
      return verified;
    }
  }
  signal?.throwIfAborted();
  const archive = await vendor.transport.getBytes(url, { signal, onProgress, maxBytes: vendor.maxDownloadBytes });
  await boundary();
  const audio = typeof Worker === 'undefined' ? await extractSourceAudio(archive, manifest, vendor, signal)
    : await extractInWorker(archive, manifest, signal);
  await boundary();
  if (cache && audio.byteLength <= maxTrackBytes) {
    await songPreparationWait(storeAudio(cache, key, audio).catch(() => {}), signal);
  }
  return audio;
}

/** @param {Uint8Array} archive @param {ReturnType<typeof validateGeneratedAudioManifest>} manifest @param {AbortSignal} [signal] */
async function extractInWorker(archive, manifest, signal) {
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
    return audio;
  } finally {
    if (abort) signal?.removeEventListener('abort', abort);
    worker.terminate();
  }
}
