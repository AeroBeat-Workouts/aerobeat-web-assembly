// Wrist-marker alignment probe.
//   node tools/align.mjs            (exit 1 if any droplet is > 3 px from its wrist)
// For each viewport x deviceScaleFactor, moves the mouse to several points and compares
// each droplet's visual centre (window.__comp.wristCentre(i), projected with the scene camera)
// with the wrist position hands.mjs reports (pointer +/- 24 px).
import { serve, pw } from './serve.mjs';
const { server, url: baseUrl } = await serve();
const url = (process.argv[2] ? baseUrl.replace('index.html', process.argv[2]) : baseUrl) + '?dpr=native';
const browser = await pw.chromium.launch();
const LIMIT = 3;
let worst = 0, failed = false;
for (const [w, h] of [[1600, 1000], [1715, 1032], [844, 390], [390, 844]]) for (const dpr of [1, 2]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__compReady === true, null, { timeout: 30000 });
  // Fallbacks so the same probe can measure the pre-fix build (which exposed neither hook).
  await page.evaluate(() => {
    window.__hands.onState((s) => { window.__probeWrists = s.wrists.map((w) => w && { ...w }); });
    if (!window.__comp.wristCentre) {
      const pc = window.__comp.app.root.findByName('camera');
      const marks = window.__comp.app.root.find((e) => e.name === 'wrist');
      window.__comp.wristCentre = (i) => {
        // old build: the quad was raised by 0.16 of its size so the round body sat on the wrist
        const e = marks[i]; const p = e.getPosition().clone();
        const up = e.up.clone().mulScalar(-0.16 * e.getLocalScale().y);
        p.add(up);
        const out = pc.camera.worldToScreen(p);
        return { x: out.x, y: out.y };
      };
    }
  });
  await page.waitForFunction(() => window.__comp.objs.filter((o) => o.visible).every((o) => o.live), null, { timeout: 15000 }).catch(() => {});
  const rects = await page.evaluate(() => window.__hands.targetsOnScreen());
  const pts = [[w / 2, h / 2], [30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30]];
  for (const r of Object.values(rects)) pts.push([(r.left + r.right) / 2, Math.min((r.top + r.bottom) / 2, h - 20)]);
  let vpWorst = 0;
  for (const [x, y] of pts) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(160);
    const m = await page.evaluate(() => ({ wrists: window.__probeWrists, marks: [0, 1].map((i) => window.__comp.wristCentre(i)), dpr: devicePixelRatio,
      canvas: [window.__comp.app.graphicsDevice.width, window.__comp.app.graphicsDevice.height] }));
    if (!m.wrists || !m.wrists[0]) { console.log('  no wrist state at', x, y); continue; }
    m.wrists.forEach((wr, i) => {
      const c = m.marks[i];
      if (process.env.VERBOSE) console.log(`  pt ${x},${y} wrist ${i} (${wr.x.toFixed(1)},${wr.y.toFixed(1)}) droplet (${c.x.toFixed(1)},${c.y.toFixed(1)})`);
      const e = Math.hypot(c.x - wr.x, c.y - wr.y);
      vpWorst = Math.max(vpWorst, e);
    });
  }
  const info = await page.evaluate(() => [devicePixelRatio, window.__comp.app.graphicsDevice.width, window.__comp.app.graphicsDevice.height]);
  console.log(`${w}x${h} dpr ${dpr} (backbuffer ${info[1]}x${info[2]}): max error ${vpWorst.toFixed(2)} px over ${pts.length} points${errors.length ? ' ERRORS ' + errors.join('; ') : ''}`);
  worst = Math.max(worst, vpWorst);
  if (errors.length) failed = true;
  await page.close();
}
await browser.close(); server.close();
console.log(`worst ${worst.toFixed(2)} px (limit ${LIMIT})`);
process.exit(failed || worst > LIMIT ? 1 : 0);
