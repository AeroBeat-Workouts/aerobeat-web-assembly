// @ts-check
// A theme world can leave without destroying the app that owns the native XR session.
// Supplier load/build functions have no dispose hook, so own their GPU allocations here.
export function createThemeWorld(pc, ctx) {
  const resources = new Set(), entities = new Set();
  let disposed = false;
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
    mesh(...args) { return own(ctx.mesh(...args)); },
    texture(...args) { return own(ctx.texture(...args)); },
    loadTexture: ctx.loadTexture && (async (...args) => own(await ctx.loadTexture(...args))),
  });
  return {
    context, own,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const entity of entities) entity.destroy();
      // MeshInstance retirement may already release a mesh; Mesh.destroy is idempotent.
      for (const resource of resources) resource.destroy();
      entities.clear(); resources.clear();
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
