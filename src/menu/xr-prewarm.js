// @ts-check
/**
 * Submit the observed hidden menu participants and immediate-line program before XR.
 * Caller performs its normal flat draw afterwards, before the trusted session request.
 * Roots are live menu participants whose outside ancestors are already enabled.
 * @param {{pc: typeof import("playcanvas"), app: import("playcanvas").AppBase, camera: import("playcanvas").CameraComponent, roots: import("playcanvas").Entity[], beam?: ReturnType<typeof import("./xr-beam.js").createXrBeam>}} options Existing host resources only.
 * @returns {void}
 */
export function prewarmMenuXrParticipants({ pc, app, camera, roots, beam }) {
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
    if (beam) warmGameplayBeam({ pc, app, camera, beam });
    linkGameplayGamma({ pc, app, camera });
  } finally {
    for (const [entity, state] of enabled) entity.enabled = state;
    camera.renderTarget = cameraTarget; camera.frustumCulling = culling;
    device.setRenderTarget(deviceTarget);
    target?.destroy(); texture?.destroy();
  }
}

/**
 * The menu world stays on screen during play, where sRGB gamma needs a second program for each of its materials.
 * Start those links here without drawing, so they finish in the background instead of inside the press on Start.
 * @param {{pc: typeof import("playcanvas"), app: import("playcanvas").AppBase, camera: import("playcanvas").CameraComponent}} options
 */
function linkGameplayGamma({ pc, app, camera }) {
  const device = app.graphicsDevice, draw = device.draw, gamma = camera.gammaCorrection;
  const selection = ["shader", "shaderValid", "shaderAsyncCompile"].map((key) => [key, Reflect.get(device, key)]);
  device.draw = () => {};
  try { camera.gammaCorrection = pc.GAMMA_SRGB; app.render(); }
  finally {
    device.draw = draw; camera.gammaCorrection = gamma;
    device.clearVertexBuffer?.(); // The skipped draws would have consumed theirs.
    for (const [key, value] of selection) Reflect.set(device, key, value);
  }
}

/**
 * Gameplay switches the camera to sRGB gamma, which needs its own control-ray shader. Compile it here, before VR,
 * not when Up Next first shows the ray between songs. A private layer keeps the rest of the scene out of this draw.
 * @param {{pc: typeof import("playcanvas"), app: import("playcanvas").AppBase, camera: import("playcanvas").CameraComponent, beam: ReturnType<typeof import("./xr-beam.js").createXrBeam>}} options
 */
function warmGameplayBeam({ pc, app, camera, beam }) {
  // Copies: PlayCanvas empties a render component's own list in place when its layers change.
  const gamma = camera.gammaCorrection, cameraLayers = [...camera.layers], render = beam.entity.render, beamLayers = [...render.layers];
  const shown = beam.entity.enabled, layer = new pc.Layer({ name: "xr-beam-warm" }), eye = camera.entity.getPosition();
  const ahead = eye.clone().add(camera.entity.forward), side = ahead.clone().add(camera.entity.right);
  app.scene.layers.push(layer);
  try {
    render.layers = [layer.id]; camera.layers = [layer.id]; camera.gammaCorrection = pc.GAMMA_SRGB;
    beam.show(eye, ahead, side, new pc.Color(1, 1, 1, 0.5));
    app.render();
  } finally {
    beam.entity.enabled = shown; render.layers = beamLayers;
    camera.layers = cameraLayers; camera.gammaCorrection = gamma;
    app.scene.layers.remove(layer);
  }
}
