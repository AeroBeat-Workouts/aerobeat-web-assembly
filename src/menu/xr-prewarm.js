// @ts-check
/**
 * Submit the observed hidden menu participants and immediate-line program before XR.
 * Caller performs its normal flat draw afterwards, before the trusted session request.
 * Roots are live menu participants whose outside ancestors are already enabled.
 * @param {{pc: typeof import("playcanvas"), app: import("playcanvas").AppBase, camera: import("playcanvas").CameraComponent, roots: import("playcanvas").Entity[]}} options Existing host resources only.
 * @returns {void}
 */
export function prewarmMenuXrParticipants({ pc, app, camera, roots }) {
  if (!roots.length) return;
  const device = app.graphicsDevice;
  const cameraTarget = camera.renderTarget, culling = camera.frustumCulling, deviceTarget = device.getRenderTarget();
  /** @type {Map<import("playcanvas").GraphNode, boolean>} */
  const enabled = new Map();
  /** @param {import("playcanvas").GraphNode} node */
  // enabled is hierarchy-effective in PC: expose each parent before reading its children.
  const enable = (node) => { if (enabled.has(node)) return; enabled.set(node, node.enabled); node.enabled = true; for (const child of node.children) enable(child); };
  /** @type {import("playcanvas").Texture | undefined} */
  let texture;
  /** @type {import("playcanvas").RenderTarget | undefined} */
  let target;
  try {
    texture = new pc.Texture(device, { width: 32, height: 32, format: pc.PIXELFORMAT_RGBA8, mipmaps: false });
    target = new pc.RenderTarget({ colorBuffer: texture, depth: true });
    camera.renderTarget = target; camera.frustumCulling = false;
    roots.forEach(enable);
    app.drawLine(camera.entity.getPosition(), roots[0].getPosition(), new pc.Color(1, 1, 1), false);
    app.render();
  } finally {
    for (const [entity, state] of enabled) entity.enabled = state;
    camera.renderTarget = cameraTarget; camera.frustumCulling = culling;
    device.setRenderTarget(deviceTarget);
    target?.destroy(); texture?.destroy();
  }
}
