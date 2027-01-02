// @ts-check
import { AeroBeatSaverVendorService } from "@aerobeat/web-vendor-beatsaver";
import { Sha256 } from "@aerobeat/web-hash";
import { prepareGeneratedSong } from "@aerobeat/web-content-authoring";

/** @param {Uint8Array} archive
 * @param {ReturnType<typeof import('@aerobeat/web-content-authoring').validateGeneratedAudioManifest>} manifest
 * @param {AeroBeatSaverVendorService} vendor
 * @param {AbortSignal} [signal] */
export async function extractSourceAudio(archive, manifest, vendor, signal) {
  const { source } = manifest;
  if (new Sha256().update(archive).digestHex() !== source.archiveSha256) throw new Error("BeatSaver source archive SHA256 mismatch");
  // The server supplied the playable charts; only the verified source track is needed.
  const { sourceHash, audioPath, audio } = await vendor.inspectGeneratedAudioArchive(archive, { signal });
  signal?.throwIfAborted();
  if (sourceHash !== source.sourceVersionHash) throw new Error("BeatSaver source Published version mismatch");
  const declared = /** @type {string} */ (source.entry);
  // Only Info can select the track, even for legacy basename declarations.
  const wanted = declared.includes("/") ? audioPath : audioPath.slice(audioPath.lastIndexOf("/") + 1);
  if (declared.toLowerCase() !== wanted.toLowerCase()) throw new Error("BeatSaver source audio entry disagrees with archive Info");
  if (manifest.verify.kind !== "sha256" || new Sha256().update(audio).digestHex() !== manifest.verify.sha256) throw new Error("BeatSaver source audio SHA256 mismatch");
  // The SDK verifies only the audio manifest and encoded bytes, not the chart graph.
  const bundle = /** @type {Parameters<typeof prepareGeneratedSong>[0]['bundle']} */ ({ audioManifest: manifest });
  await prepareGeneratedSong({ bundle, audio });
  return audio;
}

if (typeof self !== 'undefined' && typeof document === 'undefined') {
  self.onmessage = async ({ data: { archive, manifest } }) => {
    try {
      const audio = await extractSourceAudio(archive, manifest, new AeroBeatSaverVendorService());
      self.postMessage({ audio }, { transfer: [audio.buffer] });
    } catch (error) {
      self.postMessage({ error: error instanceof Error ? error.message : String(error) });
    }
  };
}
