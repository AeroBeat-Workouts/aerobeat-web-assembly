// Measure the live Canvas drawing, including geometry hidden by the camera clip.
// No production bounds mirror: transforms, paths and dashed guide come from it.draw.
export async function checkWebcamBounds(page, label) {
  const result = await page.evaluate(() => {
    const ml = window.__ml;
    if (ml.nav.current !== 'setup-webcam' || !['framing', 'framing-ok', 'torso'].includes(ml.nav.params.step)) return null;
    const it = [...ml.kit.items].find((i) => i.key === 'camera-preview' && i.alive && !i.removing);
    if (!it?.canvas || !it.draw) throw new Error('Missing live webcam preview drawing');
    const [W, H] = it.canvasSize, canvas = document.createElement('canvas');
    canvas.width = it.canvas.width; canvas.height = it.canvas.height;
    const g = canvas.getContext('2d'), sx = canvas.width / W, sy = canvas.height / H;
    g.scale(sx, sy);
    let path = [], rectangle = null, guide = null;
    const figures = [];
    const point = (x, y) => {
      const m = g.getTransform();
      path.push([(m.a * x + m.c * y + m.e) / sx, (m.b * x + m.d * y + m.f) / sy]);
    };
    const begin = g.beginPath.bind(g), move = g.moveTo.bind(g), line = g.lineTo.bind(g);
    const arc = g.arc.bind(g), rect = g.roundRect.bind(g), stroke = g.stroke.bind(g);
    g.beginPath = () => { path = []; rectangle = null; begin(); };
    g.moveTo = (x, y) => { point(x, y); move(x, y); };
    g.lineTo = (x, y) => { point(x, y); line(x, y); };
    g.arc = (x, y, r, ...args) => {
      // The actual head is a full circle; transformed extrema include its radius.
      for (const [dx, dy] of [[-r, -r], [-r, r], [r, -r], [r, r]]) point(x + dx, y + dy);
      arc(x, y, r, ...args);
    };
    g.roundRect = (x, y, w, h, ...args) => {
      rectangle = { x, y, w, h }; rect(x, y, w, h, ...args);
    };
    g.stroke = (...args) => {
      const m = g.getTransform();
      if (/^rgba?\(255,\s*255,\s*255/.test(g.strokeStyle) && path.length) {
        const px = g.lineWidth / 2 * Math.hypot(m.a, m.c) / sx;
        const py = g.lineWidth / 2 * Math.hypot(m.b, m.d) / sy;
        figures.push({ left: Math.min(...path.map((p) => p[0])) - px,
          right: Math.max(...path.map((p) => p[0])) + px,
          top: Math.min(...path.map((p) => p[1])) - py,
          bottom: Math.max(...path.map((p) => p[1])) + py });
      }
      if (rectangle && g.getLineDash().length) {
        const p = g.lineWidth / 2;
        guide = { left: rectangle.x + p, right: rectangle.x + rectangle.w - p,
          top: rectangle.y + p, bottom: rectangle.y + rectangle.h - p };
      }
      stroke(...args);
    };
    it.draw(g, W, H, it);
    if (!guide || figures.length !== 2) throw new Error(`Missing dashed guide or head/body strokes: ${JSON.stringify({ guide, figures })}`);
    const figure = { left: Math.min(...figures.map((b) => b.left)), right: Math.max(...figures.map((b) => b.right)),
      top: Math.min(...figures.map((b) => b.top)), bottom: Math.max(...figures.map((b) => b.bottom)) };
    const gaps = { left: figure.left - guide.left, right: guide.right - figure.right,
      top: figure.top - guide.top, bottom: guide.bottom - figure.bottom };
    return { step: ml.nav.params.step, guide, figure, gaps };
  });
  if (!result) return;
  // Canvas transform matrices introduce a few millionths of a logical pixel.
  if (Object.values(result.gaps).some((gap) => !Number.isFinite(gap) || gap < 16 - 0.001))
    throw new Error(`Webcam figure outside guide/16px margin (${label}): ${JSON.stringify(result)}`);
  console.log('webcam bounds', label, JSON.stringify(result));
}
