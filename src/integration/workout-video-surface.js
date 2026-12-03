// @ts-check

/**
 * Silent preview/private playback quad inside the existing menu world. It never
 * opens a camera, changes scenes, owns tracks or starts another XR session.
 * @param {object} options
 * @param {object} options.menu Existing createMenu runtime.
 * @param {object} options.pc The menu's existing PlayCanvas engine.
 * @param {(code: string) => void} [options.onError]
 * @param {() => HTMLVideoElement} [options.createVideo]
 */
export function createWorkoutVideoSurface({ menu, pc, onError = () => {}, createVideo = () => document.createElement('video') }) {
  const video = createVideo();
  video.muted = true; video.playsInline = true; video.preload = 'metadata'; video.crossOrigin = 'anonymous';
  const ctx = menu.context;
  const root = ctx.entity('workout-private-video');
  const texture = new pc.Texture(menu.app.graphicsDevice, { format: pc.PIXELFORMAT_RGB8, mipmaps: false,
    minFilter: pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR, addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE });
  const material = new pc.StandardMaterial();
  material.useLighting = false; material.useSkybox = false; material.useFog = false; material.useTonemap = false;
  material.emissive = new pc.Color(1, 1, 1); material.diffuse = new pc.Color(0, 0, 0);
  material.emissiveMap = texture; material.blendType = pc.BLEND_NORMAL;
  material.depthWrite = false; material.depthTest = false; material.cull = pc.CULLFACE_NONE;
  material.update();
  ctx.addRender(root, ctx.quad, material, 196);
  root.enabled = false;
  let visible = false, disposed = false, ready = false, generation = 0;
  let lastTime = -1;
  const failed = () => { if (!disposed) { ready = false; root.enabled = false; onError('video_unavailable'); } };
  video.addEventListener('error', failed);
  const frame = () => {
    if (disposed) return;
    root.enabled = Boolean(visible && ready && !menu.hidden && !menu.moving);
    if (!root.enabled) return;
    const ratio = video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 16 / 9;
    const w = Math.min(500, 290 * ratio), h = w / ratio, depth = 1.65, scale = ctx.pxAt(depth);
    root.setPosition(ctx.worldAt(1070, 440, depth)); root.setRotation(ctx.cameraRotation);
    root.setLocalScale(w * scale, -h * scale, 1);
    if (video.currentTime !== lastTime || video.srcObject) {
      try { texture.setSource(video); texture.upload(); lastTime = video.currentTime; }
      catch { failed(); }
    }
  };
  menu.app.on('update', frame);
  function reset() {
    generation++; ready = false; lastTime = -1; root.enabled = false;
    video.pause(); video.srcObject = null; video.removeAttribute('src'); video.load();
  }
  async function play() {
    const token = generation;
    try { await video.play(); if (disposed || token !== generation) return false; ready = true; return true; }
    catch { if (!disposed && token === generation) failed(); return false; }
  }
  const api = {
    /** Camera ownership stays with the controller; preview never stops its tracks. */
    preview(stream) { if (disposed) return Promise.resolve(false); reset(); visible = true; video.srcObject = stream; return play(); },
    /** The API supplies an expiring, owned HTTPS playback URL, never a public bucket URL. */
    playback(url) {
      if (disposed) return Promise.resolve(false);
      let parsed;
      try { parsed = new URL(url, globalThis.location?.origin); } catch { failed(); return Promise.resolve(false); }
      if (parsed.username || parsed.password || parsed.hash || (parsed.protocol !== 'https:' && parsed.origin !== globalThis.location?.origin)) {
        failed(); return Promise.resolve(false);
      }
      reset(); visible = true; video.src = parsed.href; return play();
    },
    pause() { video.pause(); },
    resume() { return disposed ? Promise.resolve(false) : play(); },
    seek(seconds) { if (!disposed && Number.isFinite(seconds) && seconds >= 0 && Number.isFinite(video.duration)) video.currentTime = Math.min(seconds, video.duration); },
    hide() { visible = false; root.enabled = false; video.pause(); },
    clear() { if (!disposed) { visible = false; reset(); } },
    dispose() {
      if (disposed) return;
      visible = false; reset(); disposed = true;
      video.removeEventListener('error', failed); menu.app.off('update', frame); offDestroy();
      root.destroy(); material.destroy(); texture.destroy();
    }
  };
  const offDestroy = menu.onDestroy(() => api.dispose());
  return api;
}
