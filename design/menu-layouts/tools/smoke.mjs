// Quick look: open one screen and screenshot it.
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/smoke.mjs "?screen=home" shots/home.png
import { serve, pw, GPU_ARGS } from '../../components/serve.mjs';
const { server, url } = await serve();
const base = url.replace('/components/', '/menu-layouts/');
const b = await pw.chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(base + (process.argv[2] ?? ''), { waitUntil: 'load' });
await p.waitForFunction(() => window.__mlReady, null, { timeout: 60000 }).catch((e) => errs.push('ready: ' + e.message));
await p.waitForTimeout(+(process.argv[4] ?? 2500));
await p.screenshot({ path: process.argv[3] ?? 'shots/smoke.png' });
console.log(JSON.stringify(await p.evaluate(() => ({ s: window.__screen, t: window.__ml?.targets().map((t) => t.name) }))));
console.log(errs.join('\n'));
await b.close(); server.close();
