// @ts-check
// Private review-build entry only. The ordinary game never imports this module.
// Use the normal binary library path and the exact component-local next-run API.

await customElements.whenDefined("aero-game");
const game = /** @type {import('./index.js').AeroGame|null} */ (document.querySelector("aero-game"));

try {
  if (!game?.graph) throw new Error("The normal game did not initialise");
  const response = await fetch(new URL("./transition-review.aeropkg", import.meta.url));
  if (!response.ok) throw new Error(`Review song HTTP ${response.status}`);
  const imported = await game.graph.authoring.importPackage(new Uint8Array(await response.arrayBuffer()));
  await game.refreshLibrary(undefined, { preferredCollectionId: imported.collection.collectionId });
  const content = game.graph.content.getSnapshot();
  const flow = content.variants.find(variant => variant.mode === "flow" && variant.rulesetId === "flow_colliders_v1" && !variant.modifierIds.length);
  if (!flow) throw new Error("The review song has no normal Flow chart");
  await game.selectVariant(flow.variantId);
  await game.setWorkoutModifiers({ seated: false, oneHanded: null, speed: 1, mirror: false });
  // Use the existing settings controls, not a second configuration mechanism.
  // The authored review reserves the original source spawn and excludes knees.
  for (const field of ["kneeStrikesEnabled", "spawnDistanceOverrideEnabled"]) {
    const control = game.shadowRoot?.querySelector(`[data-game-setup-field="${field}"]`);
    if (control instanceof HTMLInputElement && control.checked) {
      control.checked = false;
      control.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  await game.lifecycleIntentTail;
  await game.setAuthoredTransitionSelection({ packageId: content.packageId, mode: "mixed", direction: "ninety" });
} catch (error) {
  if (game) game.handleError(error);
  else throw error;
}
