// @ts-check
import { AeroBeatSaverVendorService } from "@aerobeat/web-vendor-beatsaver";
import { Sha256 } from "@aerobeat/web-hash";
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
  if (new Sha256().update(archive).digestHex() !== source.archiveSha256) throw new Error("BeatSaver source archive SHA256 mismatch");
  const acquired = await vendor.importLocalArchive(archive, { signal });
  await boundary();
  if (acquired.sourceHash !== source.sourceVersionHash) throw new Error("BeatSaver source Published version mismatch");
  const audioPath = acquired.source.manifest.audioPath;
  const declared = /** @type {string} */ (source.entry);
  // A legacy basename must agree with THIS archive's Info declaration. Never
  // search by audio extension or fall back to a different candidate song.
  const wanted = declared.includes("/") ? audioPath : audioPath.slice(audioPath.lastIndexOf("/") + 1);
  if (declared.toLowerCase() !== wanted.toLowerCase()) throw new Error("BeatSaver source audio entry disagrees with archive Info");
  const audio = acquired.source.readEntry(audioPath);
  if (manifest.verify.kind !== "sha256" || new Sha256().update(audio).digestHex() !== manifest.verify.sha256) throw new Error("BeatSaver source audio SHA256 mismatch");
  await boundary();
  return audio;
}
