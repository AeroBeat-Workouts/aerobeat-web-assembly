// Copied unchanged from aerobeat-web-assembly design/components/kit/common.js (branch theme-kit-components,
// commit 97f61be, theme kit component gallery, Bead aerobeat-web-assembly-tq9k). Refresh from there;
// do not edit here. The New Year's theme builds it with palette 'new-years'.

// Shared helpers for the theme kit components (design/components/kit). Each component is built from
// a menu theme context `ctx` (src/menu/runtime.js: pc, app, entity, addRender, mesh, verbs, reduced,
// time, headPosition, xr...) and uses ctx.pc only, so it shares the menu's PlayCanvas engine.
//
// Rules every component follows (theme kit plan, section 1 and Derrick's approval changes):
//   - anything that moves is real geometry in world space, never in the skybox;
//   - one draw call (or a few), animation in the shaders, no per-frame JS allocation;
//   - true scale: 1 unit = 1 m, ground at y = 0, athlete at the origin facing north (-Z), eye 1.6 m.

/** Named palettes. A component takes `palette` as one of these names or an object merged over it. */
export const PALETTES = Object.freeze({
  // Winter Holidays: deep blue, white and warm gold
  'winter-holidays': Object.freeze({
    snow: '#EEF3FA', snowShadow: '#7F9CCF', groove: '#3E5F9E', rim: '#FFFFFF', light: '#F2C46B',
    flake: '#F4F8FF', aurora: Object.freeze(['#3CF2A6', '#7A5CF0']),
    fireworks: Object.freeze(['#F2C46B', '#F4F8FF', '#9CC4FF', '#FFD98A']),
  }),
  // New Year's: midnight blue, gold and champagne
  'new-years': Object.freeze({
    snow: '#E9ECF4', snowShadow: '#6F7FB8', groove: '#2F3D7A', rim: '#FFF6E0', light: '#E9B949',
    flake: '#F7F1E3', aurora: Object.freeze(['#56E6C2', '#B07CF2']),
    fireworks: Object.freeze(['#E9B949', '#F3E3C0', '#FFFFFF', '#FFC86B']),
  }),
});

/**
 * @param {string | Record<string, unknown> | undefined} palette a PALETTES name or overrides
 * @param {string} fallback the default palette name
 */
export function resolvePalette(palette, fallback) {
  if (typeof palette === 'string') return PALETTES[palette] ?? PALETTES[fallback];
  return { ...PALETTES[fallback], ...(palette ?? {}) };
}

/** '#RRGGBB' -> [r, g, b] in 0..1 (the menu camera does no gamma, so these are the shown colours). */
export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** A small seeded random generator (repeatable layouts and screenshots). */
export function rng(seed) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** Unit direction for a compass bearing (deg, 0 = north, 90 = east) and elevation (deg). */
export function dirAt(bearingDeg, elevDeg = 0) {
  const b = bearingDeg * Math.PI / 180, e = elevDeg * Math.PI / 180;
  return [Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e)];
}

/**
 * A blended shader material on position/normal/uv0. Premultiplied blending: a fragment that
 * writes alpha 0 adds its colour (additive glow), alpha 1 covers.
 */
export function shaderMaterial(ctx, name, vs, fs, { blend = true, depthTest = true, params = {} } = {}) {
  const { pc } = ctx;
  const m = new pc.ShaderMaterial({
    uniqueName: 'kit-' + name, vertexGLSL: vs, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 },
  });
  if (blend) m.blendType = pc.BLEND_PREMULTIPLIED;
  m.depthTest = depthTest; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}

/**
 * Tracks what a component creates so dispose() frees all of it: the frame hook, the root entity
 * (and its render components), meshes, materials, textures and verb handles.
 */
export function createOwner(ctx, name) {
  const root = ctx.entity(name);
  const meshes = [], materials = [], textures = [], handles = [];
  let frame = null, disposed = false;
  return {
    root,
    mesh(m) { meshes.push(m); return m; },
    material(m) { materials.push(m); return m; },
    texture(t) { textures.push(t); return t; },
    handle(h) { if (h) handles.push(h); return h; },
    /** Runs fn(dt) every app update until dispose. */
    onFrame(fn) { frame = (dt) => { if (!disposed) fn(dt); }; ctx.app.on('update', frame); },
    get disposed() { return disposed; },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (frame) ctx.app.off('update', frame);
      for (const h of handles) h.remove();
      root.destroy();
      for (const m of meshes) if (m.vertexBuffer) m.destroy();
      for (const m of materials) m.destroy();
      for (const t of textures) t.destroy();
    },
  };
}

/** Draw calls and triangles of a component's enabled render components (what it costs per frame and eye). */
export function geometryCost(root) {
  let drawCalls = 0, triangles = 0;
  const walk = (e) => {
    if (!e.enabled) return;
    if (e.render?.enabled) for (const mi of e.render.meshInstances) {
      if (!mi.visible) continue;
      drawCalls++;
      triangles += Math.floor((mi.mesh.primitive[0]?.count ?? 0) / 3);
    }
    for (const c of e.children) walk(c);
  };
  walk(root);
  return { drawCalls, triangles };
}

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, k) => a + (b - a) * k;
/** Frame-rate independent approach of `from` toward `to` (rate per second). */
export const approach = (from, to, rate, dt) => to + (from - to) * Math.exp(-rate * dt);
