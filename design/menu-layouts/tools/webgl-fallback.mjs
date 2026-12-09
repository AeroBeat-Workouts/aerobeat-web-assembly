// Focused check: the loading screen says "Loading theme" on a normal start, and when WebGL device creation fails
// the page replaces it with a clear message and a Retry button (no hang).
//   node design/menu-layouts/tools/webgl-fallback.mjs   (BROWSER_WS connects to an existing browser)
import { serve, pw, GPU_ARGS } from '../../components/serve.mjs';
const local = process.env.SMOKE_URL ? null : await serve();
const base = process.env.SMOKE_URL || local.url.replace('/components/', '/menu-layouts/');
const b = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
const out = process.env.SHOTS_OUT || 'shots';
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) fails++; };
// Record every loading-screen label the page shows.
const recordLabels = () => {
  window.__loadLabels = [];
  new MutationObserver(() => {
    const t = document.querySelector('#progress span')?.textContent;
    if (t && window.__loadLabels.at(-1) !== t) window.__loadLabels.push(t);
  }).observe(document, { subtree: true, childList: true, characterData: true });
};

// 1) Normal startup.
{
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } });
  const p = await ctx.newPage();
  await p.addInitScript(recordLabels);
  await p.goto(base, { waitUntil: 'load' });
  const ready = await p.waitForFunction(() => window.__mlReady, null, { timeout: 60000 }).then(() => true, () => false);
  const labels = await p.evaluate(() => window.__loadLabels);
  ok(ready, 'normal startup reaches __mlReady');
  ok(labels.includes('Loading theme'), `normal startup shows "Loading theme" (labels: ${JSON.stringify(labels)})`);
  ok(!labels.some(l => /sea and sky/.test(l)), 'old "Loading the sea and sky…" text is gone');
  ok(await p.locator('#webgl-error').count() === 0, 'no WebGL error message on normal startup');
  await ctx.close();
}

// 2) WebGL unavailable: getContext returns null for every WebGL context type.
{
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/i.test(type) ? null : real.call(this, type, ...rest);
    };
  });
  const t0 = Date.now();
  await p.goto(base, { waitUntil: 'load' });
  const msg = p.locator('#webgl-error'), retry = p.locator('#webgl-retry');
  const shown = await msg.waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
  ok(shown, `WebGL failure shows the error message (after ${Date.now() - t0} ms)`);
  ok((await msg.textContent().catch(() => '')) === "Can't start 3D graphics (WebGL). Try restarting the browser or enabling hardware acceleration.", 'message text is exact');
  ok(await retry.isVisible().catch(() => false) && (await retry.textContent()) === 'Retry', 'Retry button is visible');
  ok(await p.locator('#progress b').count() === 0, 'loading bar is replaced');
  ok(errs.some(e => /WebGL/i.test(e)), `the WebGL error still surfaces in the console (${JSON.stringify(errs)})`);
  await p.screenshot({ path: `${out}/webgl-fallback.png` }).catch(e => console.log('screenshot:', e.message));
  // Retry reloads the page (the stub stays, so the message comes back).
  await p.evaluate(() => { window.__beforeReload = 1; });
  await Promise.all([p.waitForEvent('load', { timeout: 15000 }), retry.click()]);
  ok(await p.evaluate(() => window.__beforeReload) === undefined, 'Retry reloads the page');
  ok(await msg.waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false), 'message reappears after reload while WebGL is still unavailable');
  await ctx.close();
}
await b.close(); local?.server.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exitCode = fails ? 1 : 0;
