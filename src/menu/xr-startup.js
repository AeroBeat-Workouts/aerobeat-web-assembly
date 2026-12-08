// @ts-check
/**
 * Move the actual session's canvas allocation ahead of its first XR frame.
 * Call only from XR start; caller cleans up on first XR postrender, end or destroy.
 * @param {import("playcanvas").AppBase} app Owning menu application.
 * @returns {{prepared: boolean, cleanup: () => void}} Temporary setter ownership.
 */
export function prepareXrResolution(app) {
  const xr = app.xr, device = app.graphicsDevice;
  const layer = /** @type {{framebufferWidth?: number, framebufferHeight?: number, width?: number, height?: number} | null} */ (xr?.session && (xr.xrBridge?.presentationLayer ?? xr.session.renderState.baseLayer));
  const width = layer?.framebufferWidth ?? layer?.width;
  const height = layer?.framebufferHeight ?? layer?.height;
  if (!device?.canvas || !Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    return { prepared: false, cleanup() {} };
  }
  const original = device.setResolution;
  const descriptor = Object.getOwnPropertyDescriptor(device, "setResolution");
  /** @this {import("playcanvas").GraphicsDevice} @param {number} w @param {number} h */
  function setResolution(w, h) {
    if (this === device && !device.contextLost && device.canvas.width === w && device.canvas.height === h) return;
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
