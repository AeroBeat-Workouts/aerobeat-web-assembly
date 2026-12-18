// Playwright init script shared by flat and IWER workout captures.
export function observeCovers() {
  performance.setResourceTimingBufferSize(5000);
  const uploads = new WeakMap(), samples = [];
  let serial = 0;
  for (const method of ['compressedTexImage2D', 'compressedTexSubImage2D']) {
    const proto = WebGL2RenderingContext.prototype, original = proto[method];
    proto[method] = function (...args) {
      const result = original.apply(this, args);
      if (args[0] !== this.TEXTURE_2D) return result;
      const texture = this.getParameter(this.TEXTURE_BINDING_2D);
      if (!texture) return result;
      const ms = performance.now(), data = args[method === 'compressedTexImage2D' ? 6 : 7];
      const record = uploads.get(texture) ?? { id: ++serial, firstUploadMs: ms, calls: 0, bytes: 0 };
      record.lastUploadMs = ms;
      record.calls++;
      if (ArrayBuffer.isView(data)) record.bytes += data.byteLength;
      uploads.set(texture, record);
      return result;
    };
  }
  const keys = { between: 'between-song', playing: 'hud-song', paused: 'pause-song' };
  let prior, enteredMs;
  function sample() {
    const { round5: r, menu } = window.__integration, key = keys[r.route], ms = performance.now();
    if (prior !== r.route) { prior = r.route; enteredMs = ms; }
    if (!key || !r.kit) return;
    const part = [...r.kit.items].find(p => p.key === key && p.alive && !p.removing && !p.hidden && p.root.enabled && p.show >= .5);
    const art = part?.plateMat?.getParameter('uCover')?.data;
    const upload = uploads.get(art?.impl?._glTexture);
    const last = samples.at(-1);
    if (last?.enteredMs === enteredMs && last.visible === !!part && last.upload?.id === upload?.id && last.upload?.calls === upload?.calls) return;
    samples.push({ route: r.route, key, enteredMs, ms, elapsedMs: ms - enteredMs, visible: !!part,
      expectedEdge: r.route === 'playing' ? 512 : 256, width: art?.width, height: art?.height,
      upload: upload ? { ...upload } : null, coverBytes: art?._gpuSize, rendererBytes: menu.app.graphicsDevice._vram.tex });
  }
  const attach = () => {
    const app = window.__integration?.menu?.app;
    if (app) app.on('postrender', sample);
    else requestAnimationFrame(attach);
  };
  requestAnimationFrame(attach);
  window.__playCovers = () => ({ samples, resources: performance.getEntriesByType('resource')
    .filter(e => /\.ktx2$/i.test(new URL(e.name).pathname))
    .map(e => ({ path: new URL(e.name).pathname, startMs: e.startTime, endMs: e.responseEnd, transferBytes: e.transferSize })) });
}
