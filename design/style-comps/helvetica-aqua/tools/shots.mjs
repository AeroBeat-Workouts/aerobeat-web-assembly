// Screens of the navigation flow, captured with the real two-wrist rule (mouse = midpoint of both wrists).
//   node tools/shots.mjs [prefix]   writes nav-<prefix>-*.png into the comp folder and checks
//   every visible target's size and gaps on every screen. Exit 1 on page errors or rule failures.
import { serve, pw, compDir } from './serve.mjs';
import { join } from 'node:path';
const prefix = process.argv[2] ?? 'r';
const { server, url } = await serve();
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__compReady === true, null, { timeout: 30000 });
const sleep = (ms) => page.waitForTimeout(ms);
const rects = () => page.evaluate(() => window.__hands.targetsOnScreen());
const idle = () => page.waitForFunction(() => window.__comp.objs.every((o) => !o.visible || o.live) && !window.__comp.objs.some((o) => o.glide), null, { timeout: 15000 });
let failed = false;
const minSide = { more: 170, back: 170, play: 170 };
async function check(label) {
  const r = await rects();
  const names = Object.keys(r);
  const out = [];
  for (const n of names) {
    const a = r[n], w = a.right - a.left, h = a.bottom - a.top;
    const need = minSide[n] ?? 180;
    if (Math.min(w, h) < need) { out.push(`${n} short side ${Math.min(w, h).toFixed(0)} < ${need}`); }
  }
  let minGap = Infinity, pair = '';
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = r[names[i]], b = r[names[j]];
    const gx = Math.max(a.left - b.right, b.left - a.right), gy = Math.max(a.top - b.bottom, b.top - a.bottom);
    const g = Math.max(gx, gy);
    if (g < minGap) { minGap = g; pair = `${names[i]}/${names[j]}`; }
  }
  if (minGap < 60) out.push(`gap ${minGap.toFixed(0)} < 60 (${pair})`);
  console.log(`${label}: ${names.length} targets [${names.map((n) => `${n} ${(r[n].right - r[n].left).toFixed(0)}x${(r[n].bottom - r[n].top).toFixed(0)}`).join(', ')}], min gap ${minGap.toFixed(0)} (${pair})${out.length ? '  FAIL ' + out.join('; ') : ''}`);
  if (out.length) failed = true;
  return r;
}
const centre = (a) => [(a.left + a.right) / 2, (a.top + a.bottom) / 2];
async function hold(name, shotMid = null, shotAfter = null) {
  const r = await rects();
  if (!r[name]) throw new Error(`no target ${name} on screen ${await page.evaluate(() => window.__screen)}`);
  const [x, y] = centre(r[name]);
  await page.mouse.move(x, y - 400 > 0 ? y - 400 : y + 300);
  await sleep(120);
  await page.mouse.move(x, y);
  if (shotMid) { await sleep(300); await page.screenshot({ path: join(compDir, shotMid) }); }
  const before = await page.evaluate(() => [window.__screen, window.__selectedPlay ?? 0]);
  await page.waitForFunction(([n, p]) => window.__screen !== n || (window.__selectedPlay ?? 0) !== p || window.__comp.objs[0].glide, before, { timeout: 8000, polling: 16 }).catch(() => {});
  if (shotAfter) { await page.mouse.move(800, 980); await page.screenshot({ path: join(compDir, shotAfter) }); }
  await page.mouse.move(800, 980);        // park the wrists in open water
}
const shot = (n) => page.screenshot({ path: join(compDir, `nav-${prefix}-${n}.png`) });
try {
  await sleep(600); await idle();
  await check('home'); await shot('1-home');
  await hold('hero', `nav-${prefix}-2-hero-arming.png`, `nav-${prefix}-3-hero-transition.png`);
  await idle(); await sleep(300);
  await check('hero preview'); await shot('4-hero-preview');
  await hold('back', null, `nav-${prefix}-5-back-transition.png`);
  await idle(); await sleep(300); await check('home again'); await shot('6-home-again');
  await hold('rec-2'); await idle(); await sleep(300);
  await check('rec-2 preview'); await shot('7-rec2-preview');
  // the same Back again, then Linkin Park by mouse click (the parallel input path)
  await hold('back'); await idle(); await sleep(200);
  const r = await rects(); const [cx, cy] = centre(r['rec-1']);
  await page.mouse.click(cx, cy); await page.mouse.move(800, 980); await idle(); await sleep(300);
  await check('rec-1 preview (click)'); await shot('8-rec1-preview');
  await hold('back'); await idle(); await sleep(200);
  await hold('library'); await idle(); await sleep(300);
  await check('library'); await shot('9-library');
  await hold('back'); await idle(); await sleep(200);
  await hold('more'); await idle(); await sleep(300);
  await check('more'); await shot('10-more');
  await hold('back'); await idle(); await sleep(200);
  await hold('hero'); await idle(); await sleep(200);
  await hold('play', null, `nav-${prefix}-11-play.png`);
  await idle(); await sleep(1800);
  // Back, then keep both wrists resting where Back was: the Library dome rises under them and must NOT fire.
  {
    const r2 = await rects(); const [bx, by] = centre(r2.back);
    await page.mouse.move(bx, by - 300); await sleep(120); await page.mouse.move(bx, by);
    await page.waitForFunction(() => window.__screen === 'home', null, { timeout: 8000 });
    await sleep(2500);
    const sc = await page.evaluate(() => window.__screen);
    console.log(`rest-on-rising-target check: screen after 2.5 s resting = ${sc} ${sc === 'home' ? 'OK' : 'FAIL'}`);
    if (sc !== 'home') failed = true;
    await shot('12-rest-after-back');
  }
  console.log('final screen', await page.evaluate(() => window.__screen));
} catch (e) { failed = true; console.error('FAIL', e.message); }
if (errors.length) { failed = true; console.error(errors.join('\n')); }
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
