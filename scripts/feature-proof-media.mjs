// Browser-side media observation only. Serialize this function with .toString().
// Install after native XR starts; still(label) snapshots the latest copied frame.
// await stop() returns {ok,base64,mimeType,mime,frames,errors,durationMs,stills,...} even on failure.
export function installFeatureProofMedia(options = {}) {
  if (window.__featureProofMedia && !window.__featureProofMedia.settled) throw new Error('Feature proof media already installed and not settled');
  const bounded = (value, fallback, min, max) => {
    const n = value === undefined ? fallback : Number(value);
    if (!Number.isFinite(n) || n < min || n > max) throw new Error('Invalid feature proof media bounds');
    return n;
  };
  const fps = bounded(options.fps, 15, 1, 15);
  const maxDurationMs = bounded(options.maxDurationMs, 60000, 100, 1200000);
  const maxFrames = Math.floor(bounded(options.maxFrames, Math.ceil(maxDurationMs * fps / 1000), 1, 18000));
  const maxStills = Math.floor(bounded(options.maxStills, 16, 1, 32));
  const videoBitsPerSecond = Math.floor(bounded(options.videoBitsPerSecond, 4000000, 100000, 12000000));
  const flushTimeoutMs = bounded(options.flushTimeoutMs, 10000, 100, 30000);
  const app = window.__integration?.menu?.app;
  if (!app?.on || !app?.off) throw new Error('Actual menu app unavailable');
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  if (!ctx || !canvas.captureStream || typeof MediaRecorder === 'undefined') throw new Error('Canvas MediaRecorder unavailable');
  const mime = ['video/webm;codecs=vp8', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type));
  if (!mime) throw new Error('WebM MediaRecorder unavailable');
  const errors = [], stills = [], chunks = [], started = performance.now();
  let frames = 0, lastFrame = -Infinity, stopped = false, recorder, stream, pixels, image;
  let durationTimer, flushTimer, stopPromise, resolveStop, finalized = false, settled = false, ended;
  const errorText = error => String(error?.message ?? error);
  const recordError = error => { errors.push(errorText(error)); };
  const cleanup = () => {
    app.off('postrender', capture);
    clearTimeout(durationTimer);
    for (const track of stream?.getTracks() ?? []) {
      try { track.stop(); } catch (error) { recordError(error); }
    }
  };
  const finalize = async () => {
    if (finalized) return;
    finalized = true;
    clearTimeout(flushTimer);
    cleanup();
    if (recorder) recorder.ondataavailable = recorder.onerror = recorder.onstop = null;
    let base64 = '';
    const actualMime = recorder?.mimeType || mime;
    try {
      const bytes = new Uint8Array(await new Blob(chunks, { type: actualMime }).arrayBuffer());
      // Bounded string batches avoid spreading an entire recording onto the stack.
      const parts = [];
      for (let i = 0; i < bytes.length; i += 32768) parts.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
      base64 = btoa(parts.join(''));
      if (!bytes.length) recordError('No recorded WebM bytes');
    } catch (error) { recordError(error); }
    settled = true;
    resolveStop({ ok: errors.length === 0 && frames > 0 && Boolean(base64), base64, mimeType: actualMime, mime: actualMime,
      frames, errors: errors.slice(), durationMs: ended - started, stills: stills.slice(),
      width: canvas.width, height: canvas.height, fps, maxFrames, maxDurationMs,
      source: 'public XRWebGLLayer left-eye framebuffer at app postrender' });
  };
  const stop = () => {
    if (stopPromise) return stopPromise;
    stopPromise = new Promise(resolve => { resolveStop = resolve; });
    stopped = true; ended = performance.now();
    app.off('postrender', capture);
    clearTimeout(durationTimer);
    if (!frames) recordError('No actual XR frames captured');
    if (recorder && recorder.state !== 'inactive') {
      flushTimer = setTimeout(() => { recordError('MediaRecorder flush timed out'); void finalize(); }, flushTimeoutMs);
      try { recorder.stop(); } catch (error) { recordError(error); void finalize(); }
    } else void finalize();
    return stopPromise;
  };
  function capture() {
    if (stopped || performance.now() - lastFrame < 1000 / fps) return;
    lastFrame = performance.now();
    try {
      const gl = app.graphicsDevice?.gl, layer = app.xr?.session?.renderState?.baseLayer;
      // IWER's real XR layer uses WebGL's default framebuffer (null) without a
      // host swapchain. A missing layer is invalid; a null framebuffer is not.
      if (!gl || !app.xr.active || !layer) throw new Error('Public XR WebGL layer unavailable');
      const v = app.xr.views.list.find(view => view.eye === 'left')?.viewport;
      const width = layer.framebufferWidth, height = layer.framebufferHeight;
      if (!v || ![width, height, v.x, v.y, v.z, v.w].every(Number.isInteger)
        || width <= 0 || height <= 0 || v.z <= 0 || v.w <= 0 || v.x < 0 || v.y < 0
        || v.x + v.z > width || v.y + v.w > height || v.z * v.w > 16777216)
        throw new Error('Actual XR left-eye viewport outside layer framebuffer or pixel bound');
      if (!pixels) {
        canvas.width = v.z; canvas.height = v.w;
        pixels = new Uint8Array(v.z * v.w * 4); image = ctx.createImageData(v.z, v.w);
      } else if (canvas.width !== v.z || canvas.height !== v.w) throw new Error('XR capture viewport changed size');
      const webgl2 = gl.READ_FRAMEBUFFER !== undefined;
      const target = webgl2 ? gl.READ_FRAMEBUFFER : gl.FRAMEBUFFER;
      const previous = gl.getParameter(webgl2 ? gl.READ_FRAMEBUFFER_BINDING : gl.FRAMEBUFFER_BINDING);
      const pack = webgl2 ? gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING) : null;
      const packing = [gl.PACK_ALIGNMENT, ...(webgl2 ? [gl.PACK_ROW_LENGTH, gl.PACK_SKIP_PIXELS, gl.PACK_SKIP_ROWS] : [])]
        .filter(key => key !== undefined).map(key => [key, gl.getParameter(key)]);
      try {
        gl.bindFramebuffer(target, layer.framebuffer);
        if (webgl2) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        for (const [key] of packing) gl.pixelStorei(key, key === gl.PACK_ALIGNMENT ? 1 : 0);
        if (gl.checkFramebufferStatus(target) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Actual XR framebuffer incomplete');
        pixels.fill(0);
        gl.readPixels(v.x, v.y, v.z, v.w, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      } finally {
        for (const [key, value] of packing) gl.pixelStorei(key, value);
        if (webgl2) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
        gl.bindFramebuffer(target, previous);
      }
      let nonblack = false;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 3 || pixels[i + 1] > 3 || pixels[i + 2] > 3) { nonblack = true; break; }
      if (!nonblack) throw new Error('Actual XR left-eye readback is all black');
      const row = v.z * 4;
      for (let y = 0; y < v.w; y++) image.data.set(pixels.subarray((v.w - 1 - y) * row, (v.w - y) * row), y * row);
      ctx.putImageData(image, 0, 0);
      if (!recorder) {
        stream = canvas.captureStream(fps);
        recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond });
        recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
        recorder.onerror = event => { recordError(event.error ?? 'MediaRecorder failure'); void stop(); };
        recorder.onstop = () => { if (!stopped) { recordError('MediaRecorder stopped unexpectedly'); void stop(); } void finalize(); };
        recorder.start(1000);
      }
      frames++;
      if (frames >= maxFrames) void stop();
    } catch (error) { recordError(error); void stop(); }
  }
  // A new clip may replace this controller only after cleanup and result serialization.
  const api = { get stopped() { return stopped; }, get settled() { return settled; }, still(label) {
    if (stopped || errors.length || !frames) throw new Error('No current valid XR capture frame');
    if (stills.length >= maxStills) throw new Error('Feature proof still limit reached');
    try {
      const still = { label: String(label ?? '').slice(0, 200), frame: frames, ms: lastFrame - started,
        width: canvas.width, height: canvas.height, png: canvas.toDataURL('image/png') };
      stills.push(still); return { ...still };
    } catch (error) { recordError(error); void stop(); throw error; }
  }, stop };
  window.__featureProofMedia = api;
  try {
    app.on('postrender', capture);
    durationTimer = setTimeout(() => { void stop(); }, maxDurationMs);
  } catch (error) { recordError(error); void stop(); }
  return { fps, maxDurationMs, maxFrames, maxStills, videoBitsPerSecond, mime };
}
