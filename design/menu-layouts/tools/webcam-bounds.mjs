// Measure the live framing picture (Derrick Dec 7 18:46: live webcam feed, no stick figure). The body is the kit's
// shared Setup presenter: the picture is its 'camera-preview' frame part, the dashed guide the separate
// 'setup-camera-guide' part and the status pill 'setup-camera-status'. The host pump publishes an already-mirrored
// canvas copied from the live <video> (src/screens.js cameraFeed, review probe window.__mlSetupFrame).
//  - the dashed guide sits inside the picture (live part rects: left/right/top/bottom),
//  - no white stick-figure strokes are drawn by the picture or the guide,
//  - when a camera stream is live, the picture draws the host frame canvas (once, not mirrored again), whose source is
//    the <video> bound to that stream, mirrored (pixel-compared against the video drawn mirrored vs unmirrored), with
//    a frame version that keeps advancing;
//    without one, nothing is drawn from a canvas or video (neutral placeholder).
const measure = () => {
  const ml = window.__ml;
  if (ml.nav.current !== 'setup-webcam' || !['framing', 'framing-ok', 'torso'].includes(ml.nav.params.step)) return null;
  const live = [...ml.kit.items].filter((i) => i.alive && !i.removing), find = (k) => live.find((i) => i.key === k);
  const pic = find('camera-preview'), guide = find('setup-camera-guide'), status = find('setup-camera-status');
  if (!pic?.canvas || !pic.draw || !guide?.canvas || !guide.draw) throw new Error(`Missing live webcam picture or guide part: ${JSON.stringify({ pic: Boolean(pic), guide: Boolean(guide) })}`);
  const stream = window.__mlCameraStream?.() ?? null, probe = window.__mlSetupFrame ?? null;
  // Replay each part's own drawing on a scratch canvas and record what it strokes and draws.
  const replay = (it) => {
    const [W, H] = it.canvasSize, canvas = document.createElement('canvas');
    canvas.width = it.canvas.width; canvas.height = it.canvas.height;
    const g = canvas.getContext('2d'); g.scale(canvas.width / W, canvas.height / H);
    const out = { figureStrokes: 0, images: [] }, stroke = g.stroke.bind(g), draw = g.drawImage.bind(g);
    g.stroke = (...args) => { if (/^rgba?\(255,\s*255,\s*255/.test(g.strokeStyle)) out.figureStrokes++; stroke(...args); };
    g.drawImage = (src, ...args) => {
      out.images.push({ tag: src?.tagName ?? String(src?.constructor?.name), host: Boolean(probe) && src === probe.canvas, mirroredAgain: g.getTransform().a < 0 });
      draw(src, ...args);
    };
    it.draw(g, W, H, it);
    return out;
  };
  const p = replay(pic), gd = replay(guide);
  const rect = (i) => ({ left: i.x - i.w / 2, right: i.x + i.w / 2, top: i.y - i.h / 2, bottom: i.y + i.h / 2 });
  const pr = rect(pic), gr = rect(guide);
  const gaps = { left: gr.left - pr.left, right: pr.right - gr.right, top: gr.top - pr.top, bottom: pr.bottom - gr.bottom };
  return { step: ml.nav.params.step, pic: pr, guide: gr, gaps, status: Boolean(status), figureStrokes: p.figureStrokes + gd.figureStrokes,
    images: p.images, guideImages: gd.images.length, stream: Boolean(stream),
    probe: probe && { version: probe.version, mirrored: probe.mirrored === true, bound: Boolean(stream) && probe.video?.srcObject === stream,
      playing: Boolean(probe.video && !probe.video.paused && probe.video.videoWidth > 0), width: probe.canvas.width, height: probe.canvas.height } };
};
const pixelSample = () => {
  const probe = window.__mlSetupFrame;
  if (!probe?.video?.videoWidth || !probe.live) return null;
  const sample = (src, flip) => { const c = document.createElement('canvas'); c.width = 32; c.height = 24; const g = c.getContext('2d');
    if (flip) g.setTransform(-1, 0, 0, 1, 32, 0); g.drawImage(src, 0, 0, 32, 24); return g.getImageData(0, 0, 32, 24).data; };
  const host = sample(probe.canvas, false), diff = (o) => { let d = 0; for (let i = 0; i < o.length; i += 4) d += Math.abs(o[i] - host[i]) + Math.abs(o[i + 1] - host[i + 1]) + Math.abs(o[i + 2] - host[i + 2]); return d / (o.length / 4); };
  return { version: probe.version, mirrored: diff(sample(probe.video, true)), unmirrored: diff(sample(probe.video, false)) };
};
export async function checkWebcamBounds(page, label) {
  const applies = await page.evaluate(() => window.__ml.nav.current === 'setup-webcam' && ['framing', 'framing-ok', 'torso'].includes(window.__ml.nav.params.step));
  if (!applies) return;
  // With a live stream, wait for the host pump's first published frame (a new screen starts at version 0).
  await page.waitForFunction(() => !window.__mlCameraStream?.() || (window.__mlSetupFrame?.version ?? 0) >= 1, null, { timeout: 3000 }).catch(() => {});
  const result = await page.evaluate(measure);
  if (!result) return;
  if (result.stream) {
    // Pixel truth for "mirrored": the host canvas matches the current video frame drawn mirrored better than drawn
    // unmirrored (mean RGB difference on 32x24 samples). The pump copy may lag the video by one ~33 ms tick and a test
    // figure can be momentarily near-symmetric, so take several samples: mirrored must win clearly at least once and
    // never lose clearly. Kept short (~0.5 s): the framing-ok state auto-advances after 1.6 s.
    const samples = [];
    for (let k = 0; k < 5; k++) {
      if (k) await page.waitForTimeout(100);
      samples.push(await page.evaluate(pixelSample));
    }
    // framing-ok auto-advances to the T-pose (stopping the camera) after 1.6 s; a slow runner can leave mid-sample.
    // Then only the samples taken on this live screen count, and at least two are still required below.
    const still = await page.evaluate((step) => window.__ml.nav.current === 'setup-webcam' && window.__ml.nav.params.step === step, result.step);
    const valid = samples.filter(Boolean);
    if (!still) result.leftDuringSamples = true;
    result.pixels = valid.map((p) => [Math.round(p.mirrored * 10) / 10, Math.round(p.unmirrored * 10) / 10]);
    result.mirrorPixels = valid.length >= (still ? 3 : 2) && valid.some((p) => p.mirrored + 2 < p.unmirrored) && valid.every((p) => p.mirrored <= p.unmirrored + 4);
    result.advanced = valid.length >= 2 && valid.at(-1).version > (result.probe?.version ?? Infinity);
  }
  const bad = [];
  if (Object.values(result.gaps).some((gap) => !Number.isFinite(gap) || gap < 0)) bad.push('guide outside the picture');
  if (!result.status) bad.push('no status pill');
  if (result.figureStrokes) bad.push('stick figure drawn');
  if (result.guideImages) bad.push('guide draws an image');
  if (result.stream && !(result.images.length === 1 && result.images[0].host && !result.images[0].mirroredAgain
    && result.probe?.mirrored && result.mirrorPixels && result.probe.bound && result.probe.playing && result.probe.width > 0 && result.advanced)) bad.push('live stream not drawn from the mirrored host frame');
  if (!result.stream && result.images.length) bad.push('image drawn without a stream');
  if (bad.length) throw new Error(`Webcam framing picture (${label}): ${bad.join(', ')}: ${JSON.stringify(result)}`);
  console.log('webcam bounds', label, JSON.stringify(result));
}
