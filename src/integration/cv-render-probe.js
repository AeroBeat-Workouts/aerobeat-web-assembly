// URL-only Home comparison. Keep camera, updates and tracking running throughout.
/** @param {() => any} getCv @param {() => any} homeApp @param {string} dispatch */
export function mountRenderProbe(getCv, homeApp, dispatch) {
  const panel = document.createElement('div');
  panel.id = 'cv-render-probe';
  panel.style.cssText = `position:fixed;left:8px;top:calc(88px + env(safe-area-inset-top));
    pointer-events:none;z-index:2147483647;color:white;background:#000e;padding:6px;
    font:12px/1.45 monospace;white-space:pre;border-radius:5px`;
  panel.hidden = true;
  document.body.append(panel);
  const phases = ['Normal', 'Reduced', 'Normal'];
  /** @type {string[]} */
  const rows = [];
  /** @type {any} */
  let app, baseline, source;
  let xr = false, draws = 0, start = 0, lastDraw = 0, priorAuto = false;
  const countDraw = () => { draws++; };
  function limitDraws() {
    const now = performance.now();
    app.renderNextFrame = now - lastDraw >= 100;
    if (app.renderNextFrame) lastDraw = now;
  }
  function restore() {
    app.off('update', limitDraws);
    app.autoRender = priorAuto;
    app.renderNextFrame = true;
  }
  function reset() {
    if (app) {
      if (rows.length === 1) restore();
      app.off('prerender', countDraw);
    }
    app = source = baseline = null;
    rows.length = 0;
    panel.hidden = true;
  }
  function tick() {
    const home = homeApp();
    const cv = getCv();
    const s = cv?.getPerformanceSample?.();
    if (xr || document.hidden || !home || !s?.running || !s.inferenceCount) return reset();
    const now = performance.now();
    if (app !== home || cv !== source || (baseline && s.inferenceCount < baseline.inferenceCount)) {
      reset();
      app = home;
      source = cv;
      app.on('prerender', countDraw);
      panel.hidden = false;
      start = now + 2500;
    }
    if (rows.length === phases.length) return;
    if (!baseline && now >= start) {
      baseline = s;
      start = now;
      draws = 0;
    }
    const elapsed = now - start;
    if (baseline && elapsed >= 10000) {
      const n = s.inferenceCount - baseline.inferenceCount;
      const mean = n ? ((s.inferenceTotalMs - baseline.inferenceTotalMs) / n).toFixed(1) : '—';
      const detected = n ? Math.round(100 * (s.detectedCount - baseline.detectedCount) / n) : '—';
      const rate = (/** @type {number} */ count) => (count * 1000 / elapsed).toFixed(1);
      rows.push(`${phases[rows.length].padEnd(8)} ${rate(n).padStart(5)} ${mean.padStart(6)} ${String(detected).padStart(4)}% ${rate(draws).padStart(5)}`);
      if (rows.length === 1) {
        priorAuto = app.autoRender;
        app.autoRender = false;
        app.on('update', limitDraws);
      } else if (rows.length === 2) restore();
      else app.off('prerender', countDraw);
      baseline = null;
      start = now + 1000; // Drain the last in-flight frame before measuring again.
    }
    const status = rows.length === phases.length ? 'Done' : baseline
      ? `${phases[rows.length]} · ${Math.ceil((10000 - elapsed) / 1000)}s left` : 'Settling…';
    panel.textContent = [`${dispatch} · 480 px · ${status}`, '10s mean poses/s   ms pose% draws/s', ...rows].join('\n');
  }
  document.addEventListener('visibilitychange', reset);
  setInterval(tick, 200);
  return (/** @type {boolean} */ presenting) => { xr = presenting; if (xr) reset(); };
}
