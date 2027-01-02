// @ts-check

// A theme world can leave without destroying the app that owns the native XR session.
// Supplier load/build functions have no dispose hook, so own their GPU allocations here.
export function createThemeWorld(pc, ctx) {
  const resources = new Set(), entities = new Set();
  /** Each scenery entity and its layer outside AR. */
  const scenery = new Map();
  let disposed = false, environmentLayer = null;
  // A pending supplier load may resume after runtime.destroy: never retain its late allocations.
  const own = value => { if (disposed) value.destroy(); else resources.add(value); return value; };
  const scopedPc = { ...pc };
  for (const name of ['Mesh', 'Texture', 'StandardMaterial', 'ShaderMaterial']) {
    const Type = pc[name];
    scopedPc[name] = class extends Type { constructor(...args) { super(...args); own(this); } };
  }
  const context = Object.assign(Object.create(ctx), {
    pc: scopedPc,
    entity(name, parent) { const e = ctx.entity(name, parent); if (disposed) e.destroy(); else entities.add(e); return e; },
    // Suppliers use addRender during load, build and later animation updates.
    // Keep their normal layer outside AR, even for pooled effects.
    addRender(entity, mesh, material, order) {
      // The sky is drawn after opaque scenery and only the depth buffer holds it back. Opaque
      // scenery that writes no depth marks the stencil so the sky leaves its pixels alone.
      if (material?.blendType === pc.BLEND_NONE && material.depthWrite === false) {
        material.stencilFront = material.stencilBack = new pc.StencilParameters({ ref: 1, zpass: pc.STENCILOP_REPLACE });
      }
      // Ghost notes fade without writing depth. Draw blended scenery first, including nearby
      // mist and shader-placed glass whose mesh coordinates don't describe their world position.
      const backdrop = ctx.backdropLayer && material && material.blendType !== pc.BLEND_NONE;
      const home = backdrop ? ctx.backdropLayer : ctx.worldLayer;
      const instance = ctx.addRender(entity, mesh, material, order, environmentLayer ?? home);
      if (!disposed) scenery.set(entity, home);
      return instance;
    },
    mesh(...args) { return own(ctx.mesh(...args)); },
    texture(...args) { return own(ctx.texture(...args)); },
    loadTexture: ctx.loadTexture && (async (...args) => own(await ctx.loadTexture(...args))),
  });
  return {
    context, own,
    // Wrists share this world's asset lifetime but are foreground controls.
    foreground: Object.assign(Object.create(context), { addRender: ctx.addRender }),
    setEnvironmentLayer(layer) {
      if (environmentLayer === layer) return;
      environmentLayer = layer;
      for (const [entity, home] of scenery) {
        if (entity.render) entity.render.layers = [(layer ?? home).id];
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const entity of entities) entity.destroy();
      // MeshInstance retirement may already release a mesh; Mesh.destroy is idempotent.
      for (const resource of resources) resource.destroy();
      entities.clear(); resources.clear(); scenery.clear();
    }
  };
}

/** Fade using the app's render clock (including native XR), never a DOM overlay or timer.
 * Resolves only AFTER the frame carrying the final opacity has rendered.
 */
export function fadeTheme(app, material, from, to, valid, duration = 0.25) {
  return new Promise((resolve, reject) => {
    let elapsed = 0, finalFrame = false, settled = false;
    const finish = error => {
      if (settled) return;
      settled = true;
      app.off('update', update); app.off('postrender', rendered); app.off('destroy', stopped);
      if (error) reject(error); else resolve();
    };
    const cancelled = () => Object.assign(new Error('Theme switch cancelled'), { name: 'AbortError' });
    const stopped = () => finish(cancelled());
    const update = dt => {
      if (!valid()) { finish(cancelled()); return; }
      elapsed += dt;
      const t = duration <= 0 ? 1 : Math.min(1, elapsed / duration), eased = t * t * (3 - 2 * t);
      material.setParameter('uOpacity', from + (to - from) * eased);
      finalFrame = t === 1;
      app.renderNextFrame = true;
    };
    const rendered = () => { if (finalFrame) finish(); };
    material.setParameter('uOpacity', from);
    app.on('update', update); app.on('postrender', rendered); app.on('destroy', stopped);
  });
}
