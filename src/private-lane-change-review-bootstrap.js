// @ts-check
// Import-only review entry. The ordinary game never imports this module.

/** Import delivered bytes through the closed library, then bind its actual plan.
 * No conversion, sidecar attachment, audio rewriting or automatic Start.
 * @param {import('./index.js').AeroGame} game @param {Uint8Array} bytes
 */
export async function importLaneChangeReview(game, bytes) {
  const graph = game.graph, generation = game.connectedGeneration;
  const current = () => {
    if (!graph || game.graph !== graph || game.connectedGeneration !== generation) throw new Error('The game connection changed during package import');
    if (game.getWorkoutModifiersSnapshot().locked) throw new Error('End the current run before importing a lane-change package');
  };
  current();
  // Retire old next-run intent before replacement. Failed imports never retain
  // a previous package's heading selection as a claim about the new file.
  await game.setAuthoredTransitionSelection(null);
  current();
  const imported = await graph.authoring.importPackage(bytes);
  current();
  const target = imported.defaultPackage;
  const loaded = await graph.authoring.loadPackage(target.handle);
  current();
  if (loaded.package.packageId !== target.packageId) throw new Error('Imported default package binding differs from its library handle');
  const direction = loaded.musicalVariants?.schemaVersion === 4 ? 'lane-turns' : 'full-circle';
  const plan = loaded.musicalVariants?.plans.find(entry => entry.variant === direction);
  if (!plan?.transitions.length) throw new Error(`The imported default package requires a nonempty ${direction} plan`);
  await game.refreshLibrary(generation, { autoSelect: false });
  current();
  await game.requestLibrarySelection(imported.collection.collectionId, target.packageId);
  current();
  const content = graph.content.getSnapshot();
  if (content.state !== 'ready' || content.packageId !== target.packageId) throw new Error('The imported default package was not selected');
  const annotations = graph.content.getMusicalVariants();
  const boundPlan = annotations?.plans.find(entry => entry.variant === direction);
  if (!boundPlan?.transitions.length) throw new Error(`The selected package has no loaded nonempty ${direction} plan`);
  const flow = content.variants.find(variant => variant.mode === 'flow' && variant.rulesetId === 'flow_colliders_v1' && !variant.modifierIds.length);
  if (!flow) throw new Error('The imported package has no normal native Flow chart');
  await game.setWorkoutModifiers({ seated: false, oneHanded: null, speed: 1, mirror: false, noObstacles: false, noBombs: false });
  current();
  await game.selectVariant(flow.variantId);
  current();
  // Use the existing next-run controls, never change scoring or calibration.
  for (const field of ['kneeStrikesEnabled', 'spawnDistanceOverrideEnabled']) {
    const control = game.shadowRoot?.querySelector(`[data-game-setup-field="${field}"]`);
    if (control && control instanceof HTMLInputElement && control.checked) {
      control.checked = false;
      control.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  await game.lifecycleIntentTail;
  current();
  if (graph.content.getSnapshot().packageId !== target.packageId || graph.content.getMusicalVariants() !== annotations) throw new Error('Selected content changed during lane-change preparation');
  await game.setAuthoredTransitionSelection({ packageId: target.packageId, mode: null, direction });
  current();
  return Object.freeze({ packageId: target.packageId, transitionCount: boundPlan.transitions.length });
}

/** Attach a small local chooser, leaving native VR Start/calibration in charge.
 * @param {import('./index.js').AeroGame} game
 */
export function mountLaneChangeReview(game) {
  const panel = document.createElement('section');
  panel.className = 'lane-change-review';
  panel.style.cssText = 'position:fixed;left:12px;top:12px;z-index:40;max-width:min(420px,calc(100vw - 48px));padding:12px;border:1px solid #ffffff57;border-radius:12px;background:#03131fee;color:#eaf9ff;font:14px system-ui';
  const label = document.createElement('label');
  label.textContent = 'Lane-change prototype · choose local .aeropkg';
  const file = document.createElement('input');
  file.type = 'file'; file.accept = '.aeropkg'; file.style.cssText = 'display:block;max-width:100%;margin-top:8px;font:inherit';
  label.append(file);
  const status = document.createElement('p');
  status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  status.textContent = 'Import the producer package, then use normal VR Start. Camera and Test are unsupported. No song is downloaded by this entry.';
  panel.append(label, status); document.body.append(panel);
  let busy = false;
  const update = () => { file.disabled = busy || game.getWorkoutModifiersSnapshot().locked; };
  file.addEventListener('change', async () => {
    const selected = file.files?.[0]; file.value = '';
    if (!selected || busy) return;
    busy = true; update(); status.textContent = 'Importing local package…';
    try {
      const result = await importLaneChangeReview(game, new Uint8Array(await selected.arrayBuffer()));
      status.textContent = `Ready: ${result.packageId} · ${result.transitionCount} authored turns. Enter VR and use normal Start. Camera and Test are unsupported.`;
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : String(error);
    } finally { busy = false; update(); }
  });
  // The bound heading-only selection uses native Start's non-XR rejection
  // for both Camera and Test; no replacement Start handler or runtime override.
  game.addEventListener('aero-game-event', update);
  update();
  return panel;
}

if (typeof document !== 'undefined') {
  await customElements.whenDefined('aero-game');
  const game = /** @type {import('./index.js').AeroGame|null} */ (document.querySelector('aero-game'));
  if (!game?.graph) throw new Error('The normal game did not initialise');
  mountLaneChangeReview(game);
}
