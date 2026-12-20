// @ts-check
/**
 * Menu draws never wait on a native program link (aerobeat-web-assembly-cj4my).
 *
 * PlayCanvas 2.21 forward rendering always selects shaders with asyncCompile=false, so the
 * first draw of every new menu/theme material finalizes it at once: a blocking
 * getProgramParameter(LINK_STATUS) on the frame its link was submitted. The engine's own
 * asyncCompile path instead polls COMPLETION_STATUS_KHR: a draw whose program is still
 * linking is skipped, and the program is finalized on a later frame once it is ready.
 * This opts the menu's device into that path while `enabled()` holds (the host keeps
 * gameplay frames synchronous). Without KHR_parallel_shader_compile nothing changes.
 *
 * @param {import("playcanvas").GraphicsDevice} device The menu application's device.
 * @param {() => boolean} enabled Whether the current frame may defer an unlinked draw.
 * @returns {boolean} Whether the async path was installed.
 */
export function installAsyncMenuPrograms(device, enabled) {
  if (!Reflect.get(device, "extParallelShaderCompile")) return false;
  const setShader = device.setShader.bind(device);
  device.setShader = (shader, asyncCompile = false) => {
    const deferred = asyncCompile || enabled();
    // The engine re-checks a shader only when it changes. Re-select a still-linking one,
    // so a repeated draw neither keeps an earlier "not linked yet" answer nor, once the
    // host stops deferring (menu -> gameplay), the earlier frame's async mode.
    if (shader && !shader.ready && !shader.failed && shader === Reflect.get(device, "shader")) Reflect.set(device, "shader", null);
    setShader(shader, deferred);
  };
  return true;
}
