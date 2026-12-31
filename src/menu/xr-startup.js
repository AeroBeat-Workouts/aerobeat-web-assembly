// @ts-check
/**
 * Move the actual session's canvas allocation ahead of its first XR frame.
 * Call only from XR start; caller cleans up on first XR postrender, end or destroy.
 * @param {import("playcanvas").AppBase} app Owning menu application.
 * @returns {{prepared: boolean, cleanup: () => void}} Temporary setter ownership.
 */
export function prepareXrResolution(app) {
  const xr = app.xr, device = app.graphicsDevice;
  const layer = /** @type {{framebufferWidth?: number, framebufferHeight?: number, textureWidth?: number, textureHeight?: number, width?: number, height?: number} | null} */ (xr?.session && (xr.xrBridge?.presentationLayer ?? xr.session.renderState.baseLayer));
  const width = layer?.framebufferWidth ?? layer?.textureWidth ?? layer?.width;
  const height = layer?.framebufferHeight ?? layer?.textureHeight ?? layer?.height;
  if (!device?.canvas || !Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    return { prepared: false, cleanup() {} };
  }
  const original = device.setResolution;
  // An existing app-owned override may do more bookkeeping; delegate it unchanged.
  const descriptor = Object.getOwnPropertyDescriptor(device, "setResolution");
  /** @this {import("playcanvas").GraphicsDevice} @param {number} w @param {number} h */
  function setResolution(w, h) {
    if (!descriptor && this === device && !device.contextLost && device.canvas.width === w && device.canvas.height === h) {
      // PC 2.21.4 always notifies listeners, even when the dimensions are unchanged.
      // Omit only the destructive canvas assignments, not the public resize event.
      device.fire("resizecanvas", w, h);
      return;
    }
    return original.call(this, w, h);
  }
  const cleanup = () => {
    if (device.setResolution !== setResolution) return;
    if (descriptor) Object.defineProperty(device, "setResolution", descriptor);
    else delete device.setResolution;
  };
  device.setResolution = setResolution;
  try {
    device.setResolution(width, height);
    return { prepared: true, cleanup };
  } catch (error) {
    cleanup();
    throw error;
  }
}
