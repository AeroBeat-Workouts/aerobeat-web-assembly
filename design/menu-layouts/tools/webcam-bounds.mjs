// Measure the live Canvas drawing of the framing picture (Derrick Dec 7 18:46: live webcam feed, no stick figure).
// No production bounds mirror: the picture, dashed guide and video draw come from it.draw.
//  - the dashed guide sits inside the picture (left/right/top),
//  - no white stick-figure strokes are drawn,
//  - when a camera stream is live, the frame is a mirrored drawImage of a <video> bound to that stream;
//    without one, nothing is drawn from a video (neutral placeholder).
export async function checkWebcamBounds(page, label) {
  const result = await page.evaluate(() => {
    const ml = window.__ml;
    if (ml.nav.current !== 'setup-webcam' || !['framing', 'framing-ok', 'torso'].includes(ml.nav.params.step)) return null;
    const it = [...ml.kit.items].find((i) => i.key === 'camera-preview' && i.alive && !i.removing);
    if (!it?.canvas || !it.draw) throw new Error('Missing live webcam preview drawing');
    const [W, H] = it.canvasSize, canvas = document.createElement('canvas');
    canvas.width = it.canvas.width; canvas.height = it.canvas.height;
    const g = canvas.getContext('2d');
    g.scale(canvas.width / W, canvas.height / H);
    const rects = [], videos = [];
    let rectangle = null, figureStrokes = 0, guide = null;
    const begin = g.beginPath.bind(g), rect = g.roundRect.bind(g), stroke = g.stroke.bind(g), fill = g.fill.bind(g), draw = g.drawImage.bind(g);
    g.beginPath = () => { rectangle = null; begin(); };
    g.roundRect = (x, y, w, h, ...args) => { rectangle = { x, y, w, h }; rect(x, y, w, h, ...args); };
    g.fill = (...args) => { if (rectangle) rects.push(rectangle); fill(...args); };
    g.stroke = (...args) => {
      if (/^rgba?\(255,\s*255,\s*255/.test(g.strokeStyle)) figureStrokes++;
      if (rectangle && g.getLineDash().length) {
        const p = g.lineWidth / 2;
        guide = { left: rectangle.x - p, right: rectangle.x + rectangle.w + p, top: rectangle.y - p, bottom: rectangle.y + rectangle.h + p };
      }
      stroke(...args);
    };
    const stream = window.__mlCameraStream?.() ?? null;
    g.drawImage = (src, ...args) => {
      if (src instanceof HTMLVideoElement) videos.push({ mirrored: g.getTransform().a < 0, bound: Boolean(stream) && src.srcObject === stream });
      draw(src, ...args);
    };
    it.draw(g, W, H, it);
    const pic = rects[0];
    if (!guide || !pic) throw new Error(`Missing camera picture or dashed guide: ${JSON.stringify({ guide, pic })}`);
    const gaps = { left: guide.left - pic.x, right: pic.x + pic.w - guide.right, top: guide.top - pic.y };
    return { step: ml.nav.params.step, pic, guide, gaps, figureStrokes, videos, stream: Boolean(stream) };
  });
  if (!result) return;
  const bad = [];
  if (Object.values(result.gaps).some((gap) => !Number.isFinite(gap) || gap < 0)) bad.push('guide outside the picture');
  if (result.figureStrokes) bad.push('stick figure drawn');
  if (result.stream && !(result.videos.length === 1 && result.videos[0].mirrored && result.videos[0].bound)) bad.push('live stream not drawn mirrored');
  if (!result.stream && result.videos.length) bad.push('video drawn without a stream');
  if (bad.length) throw new Error(`Webcam framing picture (${label}): ${bad.join(', ')}: ${JSON.stringify(result)}`);
  console.log('webcam bounds', label, JSON.stringify(result));
}
