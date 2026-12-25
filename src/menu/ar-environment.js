// @ts-check
// Keep Sky first. Finish both opaque and transparent scenery before the host's
// aperture; World and all of the renderer's gameplay layers stay downstream.
export function createArEnvironment({ pc, composition, camera, skyLayer, getWorld, phaseChanged = () => {} }) {
  const scenery = new pc.Layer({ name: 'AR theme', enabled: false, transparentSortMode: pc.SORTMODE_MANUAL });
  composition.insert(scenery, composition.getTransparentIndex(skyLayer) + 1);
  camera.layers = [...camera.layers, scenery.id];
  const themeClear = camera.clearColor.clone();
  let phase = null;
  return {
    get layerIndex() { return composition.getTransparentIndex(scenery) + 1; },
    // Everything the aperture masks: the renderer limits these to the portal window.
    get themeLayers() { return [skyLayer, scenery]; },
    get phase() { return phase; },
    // Theme changes can finish while passthrough is active. Save the new
    // desktop/VR clear without ever exposing it to an AR frame.
    loadWorld(r, g, b) {
      themeClear.set(r, g, b, 1);
      if (phase === null) camera.clearColor.copy(themeClear);
      else getWorld().setEnvironmentLayer(scenery);
    },
    setPhase(next) {
      if (next === phase) return;
      if (next === null) {
        getWorld().setEnvironmentLayer(null);
        camera.clearColor.copy(themeClear);
      } else {
        if (phase === null) getWorld().setEnvironmentLayer(scenery);
        camera.clearColor.set(0, 0, 0, 0);
      }
      skyLayer.enabled = next !== 'menu';
      scenery.enabled = next === 'gameplay';
      phase = next;
      phaseChanged();
    },
  };
}
