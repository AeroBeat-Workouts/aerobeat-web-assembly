// @ts-check
// Debug-only VR GPU probes, read once from the page URL. With none of these flags the module
// does nothing. Used to find what the GPU pays for in the VR menu on a real headset (OVR Metrics):
//
//   ?xrscale=0.7          framebuffer scale factor requested at VR entry (0.25..1.5; default 1)
//   ?xrfov=0..3           fixed foveation level applied when the VR session starts (default: unchanged)
//   ?xrhide=a,b,...       hide these render groups while presenting: sky, bubbles, panels, meadow,
//                         grass, city, water, land, balloons, wind, cliff
//
// Groups match a mesh instance by its material name or its entity name, across themes.

const GROUPS = Object.freeze({
  sky: /sky/i,
  bubbles: /bubble|^drop$|pop-ring|ornament|shard/i,
  panels: /^ShaderMaterial-ml-|^panel$|^ml-/i,
  meadow: /meadow|sunflower/i,
  grass: /grass/i,
  city: /distant-city|monorail|destination/i,
  water: /shoreline-water|water|ripple|fall/i,
  land: /shoreline-land|hills/i,
  balloons: /balloon/i,
  wind: /wind/i,
  cliff: /cliff|rock/i,
});

/** @returns {{scale: number | null, foveation: number | null, hide: RegExp[], groups: string[]}} */
export function readXrDebugFlags(search = globalThis.location?.search ?? "") {
  const q = new URLSearchParams(search);
  const num = (k, lo, hi) => { const v = q.get(k); if (v === null || v.trim() === "") return null; const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
  const groups = (q.get("xrhide") ?? "").split(",").map(s => s.trim().toLowerCase()).filter(g => Object.hasOwn(GROUPS, g));
  return { scale: num("xrscale", 0.25, 1.5), foveation: num("xrfov", 0, 3), hide: groups.map(g => GROUPS[g]), groups };
}

/**
 * Installs the probes on the menu app. Returns startXr extra options and a cleanup function.
 * @param {import("playcanvas").AppBase} app
 */
export function installXrDebug(app, flags = readXrDebugFlags()) {
  const active = flags.scale !== null || flags.foveation !== null || flags.hide.length > 0;
  if (!active) return { startOptions: {}, destroy() {} };
  console.info("[xr-debug]", JSON.stringify({ xrscale: flags.scale, xrfov: flags.foveation, xrhide: flags.groups }));
  const xr = app.xr;
  const onStart = () => { if (flags.foveation !== null) try { xr.fixedFoveation = flags.foveation; } catch {} };
  /** Meshes this probe hid, each with its own prior visibility, restored exactly on end/destroy. */
  const hidden = new Map();
  let lastScan = -Infinity;
  const restore = () => { for (const [mi, was] of hidden) mi.visible = was; hidden.clear(); lastScan = -Infinity; };
  const onPrerender = () => {
    if (!flags.hide.length || !xr?.active) return;
    const now = performance.now();
    if (now - lastScan > 2000) {
      lastScan = now;
      for (const layer of app.scene.layers.layerList) for (const mi of layer.meshInstances ?? []) {
        if (hidden.has(mi)) continue;
        const names = [mi.material?.name ?? "", mi.node?.name ?? ""];
        if (flags.hide.some(re => names.some(n => re.test(n)))) hidden.set(mi, mi.visible);
      }
    }
    for (const mi of hidden.keys()) mi.visible = false;
  };
  const onEnd = restore;
  xr?.on("start", onStart);
  xr?.on("end", onEnd);
  app.on("prerender", onPrerender);
  globalThis.__xrDebug = { flags: { xrscale: flags.scale, xrfov: flags.foveation, xrhide: flags.groups }, get hidden() { return hidden.size; } };
  return {
    startOptions: flags.scale !== null ? { framebufferScaleFactor: flags.scale } : {},
    destroy() { xr?.off("start", onStart); xr?.off("end", onEnd); app.off("prerender", onPrerender); restore(); delete globalThis.__xrDebug; },
  };
}
