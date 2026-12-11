// @ts-check
// Host-owned PlayCanvas 2.21.x startup draw guard. No renderer/graphics errors
// are intercepted; only draws made before the first real XR views are withheld.

/**
 * Create once for the host app, then call run(() => enterXr()) synchronously in
 * each AR/VR user action. The callback is invoked immediately (no activation
 * losing await). Its return value/rejection is preserved as a Promise; success
 * does NOT mean views are ready. Draw suppression continues until XR update.
 *
 * Public event hooks: app 'update' and 'framerender'; app.xr 'update' and 'end'.
 * 'start'/xr.active alone never releases the guard. No loop is stopped/replaced.
 * cancel() restores rendering on host cancellation; destroy() also prevents reuse.
 * onTimeout(error) runs AFTER restoration: the host reports the error and ends
 * its session, including any late successful session request. The guard does
 * not own XR session creation/end or cancel an outstanding browser request.
 *
 * @param {import('playcanvas').AppBase} app
 * @param {{timeoutMs?: number, onTimeout?: (error: Error) => void}} [options]
 */
export function createXrStartupGuard(app, { timeoutMs = 15000, onTimeout = () => {} } = {}) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new RangeError('xr_startup_timeout_invalid');
  let current = null;
  let destroyed = false;

  function begin() {
    if (destroyed) throw new Error('xr_startup_guard_destroyed');
    if (current) throw new Error('xr_startup_guard_busy');
    const priorAuto = app.autoRender;
    const priorNext = app.renderNextFrame;
    const renderDescriptor = Object.getOwnPropertyDescriptor(app, 'render');
    let done = false;
    let timer;
    const suppress = () => { app.autoRender = false; app.renderNextFrame = false; };
    // Clearing flags in update alone misses later update/framerender listeners
    // that request a draw. Guard the public draw boundary too, including direct
    // app.render() calls. Preserve the original receiver/arguments after cleanup.
    const blockedRender = () => { suppress(); };
    const restore = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      app.off('update', suppress);
      app.off('framerender', suppress);
      app.xr.off('update', onViews);
      app.xr.off('end', restore);
      if (renderDescriptor) Object.defineProperty(app, 'render', renderDescriptor);
      else delete app.render;
      app.autoRender = priorAuto;
      app.renderNextFrame = priorNext;
      current = null;
    };
    const onViews = (frame) => {
      // Read views only inside a REAL XR update, not from stale lists in app
      // update, session start, or a fulfilled start promise.
      if (frame?.session && frame.session === app.xr.session && app.xr.active && !app.graphicsDevice?.contextLost && app.xr.views.list.length > 0) restore();
    };
    current = restore;
    suppress();
    app.render = blockedRender;
    app.on('update', suppress);
    app.on('framerender', suppress);
    app.xr.on('update', onViews);
    app.xr.on('end', restore);
    timer = setTimeout(() => {
      restore();
      onTimeout(new Error('xr_first_view_timeout'));
    }, timeoutMs);
    return restore;
  }

  return {
    /** Invoke the actual host entry now; clean up synchronous/async start failure. */
    run(start) {
      const restore = begin();
      try {
        return Promise.resolve(start()).catch((error) => { restore(); throw error; });
      } catch (error) {
        restore();
        return Promise.reject(error);
      }
    },
    cancel() { current?.(); },
    destroy() { current?.(); destroyed = true; },
    get waiting() { return current !== null; }
  };
}
