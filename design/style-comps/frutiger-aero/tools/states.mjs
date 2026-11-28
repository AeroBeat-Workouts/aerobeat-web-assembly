// Non-hero state shots: rec-2 hover and arming, More hover, Library arming. Writes state-*.png.
import { serve, pw, compDir } from './serve.mjs';
import { join } from 'node:path';
const { server, url } = await serve();
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url); await page.waitForFunction(() => window.__compReady === true);
await page.waitForFunction(() => window.__comp.objs.every((o) => !o.visible || o.live), null, { timeout: 15000 });
const r = await page.evaluate(() => window.__hands.targetsOnScreen());
const c = (n) => [(r[n].left + r[n].right) / 2, (r[n].top + r[n].bottom) / 2];
const [rx, ry] = c('rec-2');
await page.mouse.move(rx + 110, ry); await page.waitForTimeout(500);       // one wrist on rec-2
await page.screenshot({ path: join(compDir, 'state-rec2-hover.png') });
await page.mouse.move(rx, ry - 300); await page.waitForTimeout(150); await page.mouse.move(rx, ry); await page.waitForTimeout(200);
await page.screenshot({ path: join(compDir, 'state-rec2-arming.png') });
await page.mouse.move(800, 980); await page.waitForTimeout(2500);
await page.screenshot({ path: join(compDir, 'state-rec2-selected.png') });
console.log('screen after rec-2', await page.evaluate(() => window.__screen));
await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
