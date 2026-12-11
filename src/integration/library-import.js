// @ts-check
// Interim adapter: imports AEROPKG1 packages (API songs) into the game's library.
//
// <aero-game> has no public method for this yet. The method the game should offer:
//
//   importAuthoredPackages(packages: {difficulty: string, fileName: string, bytes: Uint8Array}[],
//                          source: {sourceProvider: string, sourceId: string, songName: string})
//     => Promise<{collectionId: string, packageId: string}>
//
// It would run inside the game's lifecycle queue and persist one collection through its authoring
// service. Until then this adapter does the same from the host: it checks each AEROPKG1 file
// (inspectAuthoredPackageExport), writes one collection through the authoring package's own
// persistence adapter (the same IndexedDB the game's authoring service reads), and asks the game
// to re-read its library. A game that has `importAuthoredPackages` is used directly instead.
import { canonicalJson, createIndexedDbPersistenceAdapter, inspectAuthoredPackageExport, prefixedSha256, validateGeneratedAudioManifest, verifyGeneratedAudio, generatedAudioManifestEntry } from "@aerobeat/web-content-authoring";

/**
 * @typedef {{difficulty: string, fileName: string, bytes: Uint8Array}} ExportedPackage
 * @typedef {{sourceProvider: string, sourceId: string, songName: string, audioManifest?: unknown}} ExportedSource
 * @typedef {{putCollection: (batch: Record<string, unknown>, options?: Record<string, unknown>) => Promise<unknown>, schemaVersion?: number}} CollectionStore
 */

/**
 * One AEROPKG1 file read back into package, hash and assets (after a full integrity check).
 * @param {Uint8Array} bytes
 * @returns {Promise<{package: Record<string, unknown>, packageHash: string, assets: {path: string, bytes: Uint8Array}[], musicalVariants?: Record<string, unknown>}>}
 */
export async function readAeroPackage(bytes) {
  const inspected = await inspectAuthoredPackageExport(bytes);
  const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(8, true);
  const metadata = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + length)));
  const data = 12 + length;
  return {
    package: metadata.package, packageHash: inspected.packageHash,
    ...(metadata.musicalVariants === undefined ? {} : { musicalVariants: metadata.musicalVariants }),
    assets: inspected.assets.map((a) => ({ path: a.path, bytes: bytes.slice(data + a.offset, data + a.offset + a.byteLength) }))
  };
}

/**
 * The collection batch for the authoring persistence (same shape convertAllStandardAndPersist
 * writes): one package per difficulty sharing one audio asset.
 * @param {ExportedPackage[]} packages @param {ExportedSource} source @param {{now?: number, schemaVersion?: number}} [options]
 */
export async function collectionBatch(packages, source, { now = Date.now(), schemaVersion = 8 } = {}) {
  if (!packages.length) throw new Error("No packages to import");
  const read = await Promise.all(packages.map((p) => readAeroPackage(p.bytes)));
  /** @type {Map<string, Uint8Array>} */
  const shared = new Map();
  const writeToken = `integration-api-${now}`;
  const rows = [];
  for (let i = 0; i < read.length; i += 1) {
    const { package: pkg, packageHash, assets, musicalVariants } = read[i];
    if (source.audioManifest) {
      const manifest = validateGeneratedAudioManifest(source.audioManifest);
      const audio = assets.find(asset => asset.path === pkg.song.audio.filePath);
      if (!audio) throw new Error("Original audio asset unavailable");
      await verifyGeneratedAudio(manifest, audio.bytes);
      assets.push({ path: generatedAudioManifestEntry, bytes: new TextEncoder().encode(JSON.stringify(manifest)) });
    }
    const assetRefs = [];
    for (const asset of assets) {
      const contentHash = await prefixedSha256(asset.bytes);
      shared.set(contentHash, asset.bytes);
      assetRefs.push({ path: asset.path, contentHash });
    }
    const packageId = String(pkg.packageId);
    rows.push({ key: `${packageId}@${packageHash.slice(7, 19)}`, package: pkg, packageHash, ...(musicalVariants === undefined ? {} : { musicalVariants }), assets: [], sourceCache: [], createdAtMs: now, schemaVersion, writeToken, assetRefs, difficulty: packages[i].difficulty });
  }
  const profile = /** @type {Record<string, unknown>} */ (/** @type {Record<string, unknown>} */ (read[0].package.source ?? {}).converterProfile ?? {});
  const identity = { sourceProvider: source.sourceProvider, sourceId: source.sourceId, packageHashes: rows.map((r) => r.packageHash) };
  const collectionId = `collection:${(await prefixedSha256(canonicalJson(identity))).slice(7)}`;
  const collection = {
    collectionId, songName: source.songName || String(read[0].package.songName ?? source.sourceId),
    // An API song is not a BeatSaver archive the game could re-convert: its version is the chart
    // hash, so the game's Reimport (BeatSaver/local only) leaves it alone.
    sourceProvider: `aerobeat-api-${source.sourceProvider}`, sourceId: source.sourceId, sourceVersionHash: rows[0].packageHash.slice(7),
    converterProfileId: String(profile.profileId ?? "aero.converter.server"), converterProfileHash: String(profile.contentHash ?? "server"),
    modifierIds: [], packageKeys: rows.map((r) => r.key),
    packages: rows.map((r) => ({ packageKey: r.key, packageId: String(r.package.packageId), difficultyId: r.difficulty, difficultyLabel: r.difficulty })),
    createdAtMs: now, schemaVersion, writeToken
  };
  return {
    collection,
    packages: rows.map(({ difficulty: _d, ...row }) => row),
    assets: [...shared].map(([contentHash, bytes]) => ({ contentHash, bytes }))
  };
}

/**
 * Persists the packages as one collection and returns its library selection.
 * @param {CollectionStore} store @param {ExportedPackage[]} packages @param {ExportedSource} source
 */
export async function persistPackages(store, packages, source) {
  const batch = await collectionBatch(packages, source, { schemaVersion: store.schemaVersion ?? 8 });
  await store.putCollection(batch);
  return { collectionId: batch.collection.collectionId, packageId: batch.collection.packages[0].packageId };
}

/**
 * The import function for api-content.js: the game's own method when it has one, else this adapter.
 * @param {HTMLElement & Record<string, any>} game
 * @returns {(packages: ExportedPackage[], source: ExportedSource) => Promise<{collectionId: string, packageId: string}>}
 */
export function libraryImporter(game) {
  if (typeof game.importAuthoredPackages === "function") return (packages, source) => game.importAuthoredPackages(packages, source);
  return async (packages, source) => {
    const store = createIndexedDbPersistenceAdapter();
    try {
      const selection = await persistPackages(/** @type {CollectionStore} */ (/** @type {unknown} */ (store)), packages, source);
      await game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: selection });
      return selection;
    } finally { store.destroy(); }
  };
}
