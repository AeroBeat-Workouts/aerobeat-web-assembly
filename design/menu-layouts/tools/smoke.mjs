// Quick look: open one screen and screenshot it.
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/smoke.mjs "?screen=home" shots/home.png
import { serve, pw, GPU_ARGS } from '../../components/serve.mjs';
const local = process.env.SMOKE_URL ? null : await serve();
const base = process.env.SMOKE_URL || local.url.replace('/components/', '/menu-layouts/');
const b = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(base + (process.argv[2] ?? ''), { waitUntil: 'load' });
await p.waitForFunction(() => window.__mlReady, null, { timeout: 60000 }).catch((e) => errs.push('ready: ' + e.message));
await p.waitForTimeout(+(process.argv[4] ?? 2500));
await p.screenshot({ path: process.argv[3] ?? 'shots/smoke.png' });
const result = await p.evaluate(() => ({ s: window.__screen, t: window.__ml?.targets().map((t) => t.name), overflow: window.__mlOverflow || [] }));
console.log(JSON.stringify(result));
console.log(errs.join('\n'));
await p.context().close(); await b.close(); local?.server.close();
if (errs.length || result.overflow.length) process.exitCode = 1;
