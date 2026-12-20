// @ts-check
// kpb9: keep generated package serialization, full integrity checks and persistence
// off the XR render thread. These are the same authoring functions as the former host path.
import { canonicalJson, createIndexedDbPersistenceAdapter, exportConvertedPackages, prefixedSha256, validateAuthoredPackage, validateMusicalVariantAnnotations, prepareGeneratedSong, generatedAudioManifestEntry } from "@aerobeat/web-content-authoring";
import { validateMusicalVariantPackageBinding } from "@aerobeat/web-content-authoring/musical-variant-annotations";
import { persistPackages } from "./library-import.js";

/** Finalize verified rendered audio without exporting or touching persistence.
 * The original bundle/song remain available for the ordinary deferred cache worker.
 * @param {Parameters<typeof exportConvertedPackages>[0]["bundle"]} bundle
 * @param {Uint8Array} song
 * @param {import("./api-content.js").ExportedSource} source
 * @param {{signal?: AbortSignal}} [options]
 */
export async function prepareConvertedSongInMemory(bundle, song, source, { signal } = {}) {
  signal?.throwIfAborted();
  if (!bundle || bundle.schema !== "aerobeat/generated-converted-charts" || bundle.version !== 1 || !Array.isArray(bundle.packages) || !bundle.packages.length) throw new TypeError("Unsupported converted chart bundle");
  const name = bundle.songFilename;
  if (typeof name !== "string" || !name || name.includes("/") || name.includes("\\")) throw new TypeError("Invalid bundle songFilename");
  if (!(song instanceof Uint8Array)) throw new TypeError("Rendered song bytes required");
  const selected = Object.hasOwn(bundle, "musicalVariants");
  let musicalVariants, annotations;
  if (selected) {
    const descriptor = Object.getOwnPropertyDescriptor(bundle, "musicalVariants");
    if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) throw new TypeError("musicalVariants must be an own data field");
    annotations = validateMusicalVariantAnnotations(descriptor.value);
  }
  // Rebinding must not mask a bad original hash in ordinary packets either.
  // Legacy final-audio references remain valid originals, independent of source SHA.
  const packageIds = new Set();
  for (const entry of bundle.packages) {
    signal?.throwIfAborted();
    const original = await validateAuthoredPackage(entry.package);
    signal?.throwIfAborted();
    if (!original.valid || original.packageHash !== entry.packageHash || entry.packageId !== entry.package.packageId || packageIds.has(entry.packageId)) throw new TypeError("Original converted package identity/hash is invalid");
    packageIds.add(entry.packageId);
    if (annotations) validateMusicalVariantPackageBinding(annotations, entry.package, original.packageHash);
  }
  if (annotations) {
    if (annotations.chartBindings.length !== packageIds.size) throw new TypeError("musicalVariants must bind exactly the bundle packages");
    musicalVariants = JSON.parse(JSON.stringify(annotations));
  }
  signal?.throwIfAborted();
  const contentHash = await prefixedSha256(song);
  const original = bundle.audioManifest?.source?.provider === "beatsaver" && bundle.audioManifest.source.serverDelivered === false
    ? await prepareGeneratedSong({ bundle, audio: song }) : null;
  const manifestBytes = original ? new TextEncoder().encode(JSON.stringify(original.manifest)) : null;
  const manifestAsset = manifestBytes ? { path: generatedAudioManifestEntry, kind: "other", critical: true, hash: await prefixedSha256(manifestBytes), bytes: manifestBytes } : null;
  signal?.throwIfAborted();
  const entries = [];
  for (const entry of bundle.packages) {
    signal?.throwIfAborted();
    const pkg = JSON.parse(JSON.stringify(entry.package));
    pkg.song = { ...pkg.song, audio: { filePath: name, contentHash } };
    const validation = await validateAuthoredPackage(pkg);
    signal?.throwIfAborted();
    if (!validation.valid || !validation.packageHash) throw new TypeError(`Converted ${entry.difficulty} failed validation: ${validation.issues.map(issue => issue.code).join(", ")}`);
    entries.push({ packageId: String(pkg.packageId), difficultyId: entry.difficulty, label: entry.difficulty,
      wrapper: { package: pkg, packageHash: validation.packageHash, assets: [{ path: name, kind: "audio", hash: contentHash, bytes: song }, ...(manifestAsset ? [manifestAsset] : [])] } });
  }
  if (musicalVariants) {
    const hashes = new Map(entries.map(entry => [entry.packageId, entry.wrapper.packageHash]));
    for (const binding of musicalVariants.chartBindings) binding.packageHash = hashes.get(binding.packageId);
    for (const entry of entries) {
      validateMusicalVariantPackageBinding(musicalVariants, entry.wrapper.package, entry.wrapper.packageHash);
      Object.assign(entry.wrapper, { musicalVariants });
    }
  }
  const identity = { sourceProvider: source.sourceProvider, sourceId: source.sourceId, packageHashes: entries.map(entry => entry.wrapper.packageHash) };
  const collectionId = `collection:${(await prefixedSha256(canonicalJson(identity))).slice(7)}`;
  signal?.throwIfAborted();
  const collection = { collectionId, songName: source.songName || String(entries[0].wrapper.package.songName ?? source.sourceId),
    sourceProvider: `aerobeat-api-${source.sourceProvider}`, sourceId: source.sourceId,
    difficulties: entries.map(({ packageId, difficultyId, label }) => ({ packageId, difficultyId, label })) };
  return { collectionId, packageId: entries[0].packageId, source, song, bundle, entries, collection };
}

/** Host-side summary of one rebound package: identity, song record and the
 * converter provenance Root reads on selection (packageCarriesConverterProfile).
 * Chart beats and trace payloads stay in the worker.
 * @param {Record<string, any>} pkg */
export function packageSummary(pkg) {
  /** @param {unknown} value @param {string[]} keys */
  const pick = (value, keys) => value && typeof value === "object"
    ? Object.fromEntries(keys.filter(key => Object.hasOwn(value, key)).map(key => [key, /** @type {Record<string, unknown>} */ (value)[key]])) : value;
  const trace = pkg.conversionTrace;
  return { packageId: pkg.packageId, songName: pkg.songName, song: pkg.song, source: pkg.source,
    ...(trace && typeof trace === "object" ? { conversionTrace: { ...pick(trace, ["converterProfile"]),
      ...(Array.isArray(trace.boxing) ? { boxing: trace.boxing.map(entry => pick(entry, ["converterProfile", "chartId"])) } : {}),
      ...(Array.isArray(trace.flow) ? { flow: trace.flow.map(entry => pick(entry, ["converterProfile"])) } : {}) } } : {}),
    ...(Array.isArray(pkg.charts) ? { charts: pkg.charts.map(chart => chart && typeof chart === "object"
      ? { ...pick(chart, ["mode", "chartId"]), ...(chart.prototype && typeof chart.prototype === "object" ? { prototype: pick(chart.prototype, ["converterProfile", "rulesetId"]) } : {}) } : chart) } : {}) };
}

/** 51lp1: parse the original response text here and return the rebound family
 * as encoded JSON plus its shared assets, so the host never walks package graphs.
 * Content's normal encoded-family Worker parses and fully validates that text.
 * @param {string} jsonText Original API response text.
 * @param {Uint8Array} song
 * @param {import("./api-content.js").ExportedSource} source
 * @param {{signal?: AbortSignal}} [options]
 */
export async function prepareEncodedSongInMemory(jsonText, song, source, options = {}) {
  if (typeof jsonText !== "string" || !jsonText) throw new TypeError("Encoded converted chart bundle required");
  const { collectionId, packageId, entries } = await prepareConvertedSongInMemory(JSON.parse(jsonText), song, source, options);
  const { assets, musicalVariants } = entries[0].wrapper;
  // Generated v1 bundle form: one shared sidecar and asset list for every package.
  const familyJson = JSON.stringify({ schema: "aerobeat/generated-converted-charts", version: 1,
    packages: entries.map(({ wrapper }) => ({ package: wrapper.package, packageHash: wrapper.packageHash })),
    ...(musicalVariants ? { musicalVariants } : {}) });
  return { collectionId, packageId, familyJson, assets,
    entries: entries.map(({ packageId, difficultyId, label, wrapper }) =>
      ({ packageId, difficultyId, label, wrapper: { package: packageSummary(wrapper.package), packageHash: wrapper.packageHash } })) };
}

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
  return persistPackages(store, packages, { ...source, ...(bundle.audioManifest?.source?.provider === "beatsaver" && bundle.audioManifest.source.serverDelivered === false ? { audioManifest: bundle.audioManifest } : {}) });
}

// The exported operation also runs in Node source tests without constructing a Worker.
if (typeof self !== "undefined" && typeof document === "undefined") {
  self.onmessage = async ({ data: { operation, bundle: input, cacheJson, jsonText, song, source } }) => {
    let store;
    try {
      if (operation === "prepare-memory") {
        const family = await prepareEncodedSongInMemory(jsonText, song, source);
        // The audio asset is this worker's private copy; transfer it back once.
        self.postMessage({ ok: true, family }, [family.assets[0].bytes.buffer]);
      } else {
        const bundle = cacheJson === undefined ? input : JSON.parse(cacheJson);
        store = createIndexedDbPersistenceAdapter();
        const selection = await materializeConvertedSong(bundle, song, source, store);
        // IndexedDB collection read-back validates every chart. Keep this work
        // here rather than deserializing every difficulty on the playing thread.
        const stored = await store.getCollection(selection.collectionId);
        if (!stored) throw new Error("Cached song collection is unavailable");
        const { collectionId, songName, createdAtMs } = stored;
        const packages = stored.packages.map(({ packageKey, packageId, difficultyId, difficultyLabel }) =>
          ({ packageKey, packageId, difficultyId, difficultyLabel }));
        self.postMessage({ ok: true, selection: { ...selection, collection: { collectionId, songName, createdAtMs, packages } } });
      }
    } catch (error) {
      self.postMessage({ ok: false, error: { message: error instanceof Error ? error.message : String(error), code: error?.code, stage: error?.stage } });
    } finally { store?.destroy(); }
  };
}
