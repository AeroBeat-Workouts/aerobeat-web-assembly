#!/usr/bin/env node
// Actual static-page QA only; connects to the assigned existing BrowserServer.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';
const styles = ['particles', 'shader'], sizes = { particles: 123428, shader: 155808 };
async function main() {
  const { values: v } = parseArgs({ options: { url: { type: 'string' }, out: { type: 'string' }, installed: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
  if (v.help) { console.log('Usage: AEROBEAT_E2E_BROWSER_WS=<assigned endpoint> node scripts/qa-ghosts-comparison.mjs --url=<actual comparison URL> --out=<QA directory> [--installed]\nConnects only to the assigned browser. Sequential1440x1200 and390x844/DPR1 contexts; actual images/posters/videos/GLBs/measurements/anchors/error/overflow checks and six screenshots. --installed also clicks Back to Ghosts and its actual index link back. No browser launch, publication or physical-device/golden approval. Run only after parent explicit GO.'); return; }
  assert.ok(v.url && v.out, '--url and --out required'); const url = new URL(v.url); assert.match(url.protocol, /^https?:$/);
  const ws = process.env.AEROBEAT_E2E_BROWSER_WS; assert.ok(ws, 'Assigned AEROBEAT_E2E_BROWSER_WS required; no browser is launched');
  const require = createRequire(join(process.env.AEROBEAT_QA_REPO ?? '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly', 'package.json'));
  const { chromium } = require('playwright'), out = resolve(v.out), report = { pass: false, url: url.href, installed: !!v.installed, cases: [], limitation: 'Actual static-page/media QA, not model/golden approval or physical Quest performance.' };
  await mkdir(out, { recursive: true }); let browser;
  try {
    browser = await chromium.connect(ws);
    for (const [name, width, height] of [['desktop', 1440, 1200], ['mobile', 390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      const page = await context.newPage(), row = { name, width, height, dpr: 1, errors: [], images: [], posters: [], videos: [], screenshots: [] }; report.cases.push(row);
      const handlers = { pageerror: e => row.errors.push({ type: 'pageerror', text: e.message }), console: m => { if (m.type() === 'error') row.errors.push({ type: 'console', text: m.text() }); },
        response: r => { if (r.status() >= 400) row.errors.push({ type: 'http', status: r.status(), url: r.url() }); }, requestfailed: r => row.errors.push({ type: 'requestfailed', url: r.url(), reason: r.failure()?.errorText }) };
      for (const [event, handler] of Object.entries(handlers)) page.on(event, handler);
      const get = async href => { const r = await context.request.get(href); assert.equal(r.status(), 200, `GET must succeed: ${href}`); return r; };
      try {
        const response = await page.goto(url.href, { waitUntil: 'load', timeout: 60000 }); assert.equal(response.status(), 200);
        await page.evaluate(() => document.fonts.ready); assert.equal(await page.evaluate(() => devicePixelRatio), 1);
        assert.deepEqual(await page.locator('.style-section').evaluateAll(es => es.map(e => e.id)), styles);
        assert.equal(await page.locator('.style-section .stills img').count(), 6); assert.equal(await page.locator('.scenes video').count(), 8); assert.equal(await page.locator('video').count(), 10);
        const images = page.locator('img');
        for (let i = 0; i < await images.count(); i++) {
          const image = images.nth(i); await image.scrollIntoViewIfNeeded();
          await image.evaluate(e => e.decode()); const info = await image.evaluate(e => ({ src: e.currentSrc, width: e.naturalWidth, height: e.naturalHeight }));
          assert.ok(info.width > 0 && info.height > 0); await get(info.src); row.images.push(info);
        }
        const videos = page.locator('video');
        for (let i = 0; i < 10; i++) {
          const video = videos.nth(i); await video.scrollIntoViewIfNeeded();
          const poster = await video.evaluate(async e => { assertVideo(e); const image = new Image(); image.src = e.poster; await image.decode(); return { src: image.src, width: image.naturalWidth, height: image.naturalHeight }; function assertVideo(e) { if (!e.controls || !e.muted || !e.playsInline || e.preload !== 'none' || !e.poster) throw new Error('Actual controls/muted/playsinline/preloadnone/poster required'); } });
          assert.ok(poster.width > 0 && poster.height > 0); await get(poster.src); row.posters.push(poster);
          const before = await video.evaluate(async e => { const start = e.currentTime; await e.play(); return start; });
          await page.waitForFunction(({ i, before }) => { const e = document.querySelectorAll('video')[i]; return e.readyState >= 2 && e.videoWidth > 0 && e.videoHeight > 0 && e.currentTime > before + .05; }, { i, before }, { timeout: 45000 });
          row.videos.push(await video.evaluate(e => { e.pause(); return { src: e.currentSrc, readyState: e.readyState, currentTime: e.currentTime, width: e.videoWidth, height: e.videoHeight }; }));
        }
        const measurements = await (await get(new URL('measurements.json', url).href)).json(); assert.equal(measurements.rows.length, 8);
        const keys = new Set();
        for (const r of measurements.rows) { assert.ok(styles.includes(r.style)); keys.add(`${r.style}/${r.source}`); assert.equal(r.frameCount, 240); assert.equal(r.bodyMetrics.textures, 0); assert.equal(r.bodyMetrics.glbDownloadBytes, sizes[r.style]); assert.equal(r.bodyDrawCalls.min, 1); assert.equal(r.bodyDrawCalls.max, 1); }
        assert.deepEqual([...keys].sort(), styles.flatMap(s => ['xr-flow', 'xr-boxing', 'camera-flow', 'camera-boxing'].map(source => `${s}/${source}`)).sort()); row.measurementRows = keys.size;
        row.glbs = [];
        for (const style of styles) { const href = new URL(measurements.exportedGlb[style].file, url).href, b = await (await get(href)).body(); assert.equal(b.toString('ascii', 0, 4), 'glTF'); assert.equal(b.readUInt32LE(4), 2); assert.equal(b.readUInt32LE(8), b.length); assert.equal(b.length, sizes[style]); row.glbs.push({ style, bytes: b.length }); }
        const anchors = await page.locator('a[href]').evaluateAll(es => es.map(e => e.href)); row.localAnchors = 0;
        for (const href of new Set(anchors)) { const target = new URL(href); if (target.origin !== url.origin) continue;
          if (target.hash && target.pathname === url.pathname) { assert.ok(await page.evaluate(id => !!document.getElementById(id), decodeURIComponent(target.hash.slice(1)))); }
          else if (/\.(png|webm|glb|json)$/.test(target.pathname)) await get(href);
          else continue; // Public-site navigation aliases are tested only by --installed below.
          row.localAnchors++;
        }
        const overflow = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth })); assert.ok(overflow.document <= overflow.viewport + 1, JSON.stringify(overflow)); row.overflow = overflow;
        await page.evaluate(() => scrollTo(0, 0)); const top = join(out, `${name}-top.png`); await page.screenshot({ path: top }); row.screenshots.push(top);
        for (const style of styles) { const file = join(out, `${name}-${style}.png`); await page.locator(`#${style}`).screenshot({ path: file }); row.screenshots.push(file); }
        if (v.installed && name === 'desktop') {
          // The comparison has no in-page Back link; test the actual existing Ghosts index entry.
          await page.goto(new URL('../ghosts/', url).href, { waitUntil: 'load' });
          const normal = href => new URL(href).pathname.replace(/index\.html$/, '').replace(/\/+$/, '');
          const links = page.locator('a[href]'); let index = -1;
          for (let i = 0; i < await links.count(); i++) if (normal(await links.nth(i).evaluate(e => e.href)) === normal(url.href)) { index = i; break; }
          assert.ok(index >= 0, 'Existing Ghosts index must link back to this comparison'); const from = page.url(); await links.nth(index).click();
          await page.waitForURL(u => normal(u.href) === normal(url.href)); assert.equal(await page.locator('.style-section').count(), 2); row.navigation = { back: from, returned: page.url() };
        }
        assert.deepEqual(row.errors, [], 'No actual page/runtime/network failures'); row.pass = true;
      } finally {
        // Detach only after the final flow assertion (or a failed flow), before intentional teardown aborts.
        for (const [event, handler] of Object.entries(handlers)) page.off(event, handler);
        await context.close();
      }
    }
    report.pass = true;
  } catch (error) { report.failure = { message: String(error.message).replaceAll(ws, '[assigned browser endpoint]') }; throw error; }
  finally { if (browser) await browser.close(); await writeFile(join(out, 'result.json'), JSON.stringify(report, null, 2) + '\n'); }
  console.log(JSON.stringify({ pass: report.pass, out, cases: report.cases.map(c => ({ name: c.name, videos: c.videos.length, screenshots: c.screenshots.length })) }));
}
main().catch(error => { const ws = process.env.AEROBEAT_E2E_BROWSER_WS; console.error(ws ? String(error.message).replaceAll(ws, '[assigned browser endpoint]') : error.message); process.exitCode = 1; });
