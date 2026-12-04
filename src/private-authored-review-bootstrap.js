// @ts-check
// Private review entry only. Ordinary builds never import this module.
import { exportAuthoredPackage, validateAuthoredPackage, validateMusicalVariantAnnotations } from "@aerobeat/web-content-authoring";

export const reviewSong = Object.freeze({ mapId: "15e09", versionHash: "83257b769e0a8e00f607a88438ed6e4f1ae83b18", packageId: "ab-songpkg-burn-the-house-down-83257b769e0a-easy" });

/** Use the normal importer and attach only the approved manual annotations locally.
 * @param {import('./index.js').AeroGame} game @param {unknown} annotations
 */
export async function configureAuthoredTransitionReview(game, annotations) {
  validateMusicalVariantAnnotations(annotations);
  const sidecar = /** @type {{chartBindings:{packageId:string,packageHash:string,chartIds:string[]}[]}} */ (annotations);
  const originalBinding = sidecar.chartBindings.find(binding => binding.packageId === reviewSong.packageId);
  if (!originalBinding) throw new Error("The review sidecar must bind the approved Easy song");
  await game.refreshLibrary(game.connectedGeneration, { autoSelect: false });
  const collection = game.libraryView.collections.find(entry => entry.difficulties.some(difficulty => difficulty.packageId === reviewSong.packageId));
  const difficulty = collection?.difficulties.find(entry => entry.packageId === reviewSong.packageId);
  let loaded = difficulty ? await game.graph.authoring.loadPackage({ key: difficulty.packageKey, packageId: difficulty.packageId }) : null;
  // The former hosted review package had no normal converter profile. Migrate it
  // through the real importer, rather than treating that old binary as a download.
  if (!loaded?.package.source.converterProfile) {
    const imported = await game.importBeatSaverById(reviewSong.mapId, reviewSong.versionHash, { sourceId: reviewSong.mapId });
    const easy = imported?.packages.find(entry => entry.packageId === reviewSong.packageId);
    if (!easy) throw new Error("The normal BeatSaver import did not provide the review Easy chart");
    loaded = await game.graph.authoring.loadPackage(easy.handle);
  }
  const source = loaded.package.source;
  if (loaded.package.packageId !== reviewSong.packageId || source.provider !== "beatsaver" || source.sourceId !== reviewSong.mapId || source.sourceVersionHash !== reviewSong.versionHash || source.difficulty !== "Easy") throw new Error("The review requires the original pinned BeatSaver Easy source");
  const chartIds = loaded.package.charts.map(chart => chart.chartId).sort();
  if (JSON.stringify(chartIds) !== JSON.stringify(originalBinding.chartIds)) throw new Error("The imported review chart set differs from the approved sidecar");
  const checked = await validateAuthoredPackage(loaded.package);
  if (!checked.valid) throw new Error("The imported review package failed strict validation");
  // Normal browser conversion includes its profile in the song hash. Bind those
  // exact local bytes, without altering any manual plan, timing or ordinary note.
  const musicalVariants = { ...sidecar, chartBindings: sidecar.chartBindings.map(binding => binding.packageId === reviewSong.packageId ? { ...binding, packageHash: checked.packageHash } : binding) };
  const assets = await Promise.all(loaded.assetPaths.map(async path => ({ path, bytes: await game.graph.authoring.readAsset(loaded.handle, path) })));
  const exported = await exportAuthoredPackage({ package: loaded.package, packageHash: checked.packageHash, assets, musicalVariants });
  const attached = await game.graph.authoring.importPackage(exported.bytes);
  await game.refreshLibrary(game.connectedGeneration, { preferredCollectionId: attached.collection.collectionId });
  await game.requestLibrarySelection(attached.collection.collectionId, reviewSong.packageId);
  const content = game.graph.content.getSnapshot();
  const flow = content.variants.find(variant => variant.mode === "flow" && variant.rulesetId === "flow_colliders_v1" && !variant.modifierIds.length);
  if (!flow) throw new Error("The review song has no normal Flow chart");
  await game.selectVariant(flow.variantId);
  await game.setWorkoutModifiers({ seated: false, oneHanded: null, speed: 1, mirror: false });
  for (const field of ["kneeStrikesEnabled", "spawnDistanceOverrideEnabled"]) {
    const control = game.shadowRoot?.querySelector(`[data-game-setup-field="${field}"]`);
    if (control?.checked && control instanceof HTMLInputElement) {
      control.checked = false;
      control.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  await game.lifecycleIntentTail;
  await game.setAuthoredTransitionSelection({ packageId: content.packageId, mode: "mixed", direction: "ninety" });
}

if (typeof document !== "undefined") {
  await customElements.whenDefined("aero-game");
  const game = /** @type {import('./index.js').AeroGame|null} */ (document.querySelector("aero-game"));
  try {
    if (!game?.graph) throw new Error("The normal game did not initialise");
    const response = await fetch(new URL("./musical-variants.json", document.baseURI));
    if (!response.ok) throw new Error(`Review sidecar HTTP ${response.status}`);
    await configureAuthoredTransitionReview(game, await response.json());
  } catch (error) {
    if (game) game.handleError(error);
    else throw error;
  }
}
