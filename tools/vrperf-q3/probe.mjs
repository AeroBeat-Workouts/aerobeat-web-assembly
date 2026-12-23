// probe.mjs: everything installed in the page. Each export is passed to page.evaluate, so it must be
// self-contained. Nothing here changes the product; uninstall() removes all of it.

export function installProbe() {
  const x = window.__integration, a = x.menu.app;
  const LAYERS = new Set(['Sky', 'AR theme', 'Aero AR Theme Aperture', 'Aero Environment Photosphere']);
  // Aqua scenery that can sit on World. Matched by entity name or shader name. HUD panels
  // (shader "aqua-kit-*") and gameplay/equipment layers never match.
  const NAMES = /^(sky|near-water|aqf-disc|aqs-.*|drop-batch|ripple|drop)$/;
  const SHADERS = /^ha-(bg|water|floor-marble|aqs-.*|bubble|burst|ripple|drop-batch)$|^ha-burst$/;
  const q = window.__vrperf = { frames: [], samples: [], long: [], hide: false, themeDraws: 0, byName: {}, total: 0 };
  const known = new Map(); // mesh instance -> {label, own, prior}
  const locks = new Map(); // layer -> wanted (what the product last asked for)
  const hidden = new Map(); // mesh instance -> visible before hiding
  const scan = () => {
    for (const layer of a.scene.layers.layerList) for (const mi of layer.meshInstances ?? []) {
      if (!known.has(mi)) {
        const node = mi.node?.name ?? '', shader = mi.material?.shaderDesc?.uniqueName ?? mi.material?.name ?? '';
        if (!(LAYERS.has(layer.name) || NAMES.test(node) || SHADERS.test(shader))) continue;
        const label = `${layer.name}:${node || shader}`;
        const own = Object.prototype.hasOwnProperty.call(mi, 'setParameters') ? mi.setParameters : null;
        const orig = mi.setParameters;
        // The forward renderer calls setParameters once per mesh instance per draw: a real draw census.
        mi.setParameters = function (...args) { q.themeDraws++; q.byName[label] = (q.byName[label] ?? 0) + 1; return orig.apply(this, args); };
        known.set(mi, { label, own, layer: layer.name });
      }
      if (q.hide) { if (!hidden.has(mi)) hidden.set(mi, mi.visible); if (mi.visible) mi.visible = false; }
    }
    if (q.hide) for (const layer of a.scene.layers.layerList) if (LAYERS.has(layer.name) && !locks.has(layer)) {
      // The product writes layer.enabled every frame (AR compose, aperture setWindow). Keep the
      // write as "wanted" and leave the layer off until restore.
      const lock = { wanted: layer.enabled };
      layer.enabled = false;
      Object.defineProperty(layer, 'enabled', { configurable: true, get: () => layer._enabled, set: (v) => { lock.wanted = v; } });
      locks.set(layer, lock);
    }
  };
  const restore = () => {
    q.hide = false;
    for (const [layer, lock] of locks) { delete layer.enabled; layer.enabled = lock.wanted; }
    locks.clear();
    for (const [mi, was] of hidden) mi.visible = was;
    hidden.clear();
  };
  // No XR rAF of our own: a second callback per frame doubles the XR handle rate, and PlayCanvas
  // also cancels its XR handle on window.requestAnimationFrame, which can stop another loop.
  // a._time is the XR frame timestamp PlayCanvas is rendering right now.
  let t0 = 0, pending = null;
  const update = () => { t0 = performance.now(); pending = [a._time, t0]; };
  const prerender = () => scan();
  const end = () => {
    if (!pending) return;
    const st = a.stats, c = x.game.graph?.audio?.getClockSnapshot?.(), draws = q.themeDraws;
    q.themeDraws = 0; q.total += draws;
    // [xr ms, perf ms, script ms, draw calls, triangles, song ms, song playing, theme draws]
    q.frames.push([+pending[0].toFixed(2), +pending[1].toFixed(2), +(performance.now() - t0).toFixed(2), st.drawCalls.total, st.frame.triangles, c ? Math.round(c.positionSeconds * 1000) : -1, c?.playing ? 1 : 0, draws]);
    pending = null;
  };
  a.on('frameupdate', update); a.on('prerender', prerender); a.on('frameend', end);
  const obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) q.long.push([+e.startTime.toFixed(1), +e.duration.toFixed(1)]); });
  obs.observe({ type: 'longtask' });
  const sample = () => {
    const g = x.game.graph?.gameplay?.getSnapshot?.(), xr = a.xr;
    return { t: +performance.now().toFixed(1), route: x.round5.route, state: g?.session?.state ?? null, xrType: xr.active ? xr.type : null,
      blend: xr.session?.environmentBlendMode ?? null, visible: xr.session?.visibilityState ?? null, hz: xr.session?.frameRate ?? null,
      themeId: x.menu.theme?.id ?? null, foveation: xr.fixedFoveation ?? null,
      themeLayersOn: a.scene.layers.layerList.filter((l) => LAYERS.has(l.name) && l.enabled).map((l) => l.name),
      themeVisible: [...known].filter(([mi, k]) => mi.visible && mi.node?.enabled !== false && a.scene.layers.getLayerByName(k.layer)?.enabled).length };
  };
  const timer = setInterval(() => q.samples.push(sample()), 250);
  q.sample = sample;
  q.hideTheme = () => { q.hide = true; scan(); };
  q.restoreTheme = restore;
  /** Every theme mesh known, and every mesh currently drawable that is NOT classed as theme. */
  q.census = () => {
    scan();
    const theme = {}, other = {};
    const cam = x.menu.context.camera.camera.layers;
    for (const layer of a.scene.layers.layerList) {
      if (!layer.enabled || !cam.includes(layer.id)) continue;
      for (const mi of layer.meshInstances ?? []) {
        if (!mi.visible || !(mi.node?.enabled ?? true)) continue;
        const bag = known.has(mi) ? theme : other, key = `${layer.name}:${mi.node?.name ?? ''}`;
        bag[key] = (bag[key] ?? 0) + 1;
      }
    }
    return { theme, other };
  };
  q.drain = () => ({ frames: q.frames.splice(0), samples: q.samples.splice(0), long: q.long.splice(0), themeDrawTotal: q.total });
  q.uninstall = () => {
    restore();
    for (const [mi, k] of known) { if (k.own) mi.setParameters = k.own; else delete mi.setParameters; }
    clearInterval(timer); obs.disconnect(); a.off('frameupdate', update); a.off('prerender', prerender); a.off('frameend', end);
    delete window.__vrperf;
  };
}

/** The XR layer's real size: framebuffer, per-eye viewports and the scale asked for. */
export function resolution() {
  const a = window.__integration.menu.app, xr = a.xr, layer = xr.session?.renderState.baseLayer;
  if (!layer) return null;
  return {
    width: layer.framebufferWidth, height: layer.framebufferHeight,
    viewports: (xr.views?.list ?? []).map((v) => ({ eye: v.eye, x: v.viewport.x, y: v.viewport.y, width: v.viewport.z, height: v.viewport.w })),
    requestedScale: xr.framebufferScaleFactor ?? null, devicePixelRatio: window.devicePixelRatio, maxPixelRatio: a.graphicsDevice.maxPixelRatio,
    urlScale: new URLSearchParams(location.search).get('xrscale'),
  };
}

export function facts() {
  const x = window.__integration, xr = x.menu.app.xr;
  return {
    ua: navigator.userAgent, build: x.build ?? null, tier: x.state?.athleteTier ?? null,
    xrType: xr.active ? xr.type : null, blend: xr.session?.environmentBlendMode ?? null,
    hz: xr.session?.frameRate ?? null, supportedHz: [...(xr.session?.supportedFrameRates ?? [])],
    themeId: x.menu.theme?.id ?? null, foveation: xr.fixedFoveation ?? null,
  };
}

/** What actually loaded for the running song, with the authored plan used for turn marking. */
export function served() {
  const x = window.__integration, c = x.game.graph.content.getSnapshot(), p = x.game.authoredTransitionsForContent?.();
  const map = x.state.run?.map;
  return {
    packageId: c.packageId, variant: c.selectedVariant?.variantId, rulesetId: c.selectedVariant?.rulesetId,
    athleteDifficulty: x.game.athleteDifficulty, song: map?.songName, mapId: map?.mapId ?? map?.id, themeId: x.menu.theme?.id ?? null,
    timeline: p ? JSON.parse(JSON.stringify(p.timeline)) : null,
  };
}
