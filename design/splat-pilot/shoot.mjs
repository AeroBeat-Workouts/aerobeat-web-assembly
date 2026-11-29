// Screenshot the splat-pilot viewer: node design/splat-pilot/shoot.mjs out.png "query string" [width height]
// Serves design/ over HTTP, waits for window.__compReady, writes a PNG and prints viewer info + console errors.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pw from '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js';
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const [out = join(here, 'shot.png'), qs = '', w = '1600', h = '1000'] = process.argv.slice(2);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.json': 'application/json', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  try {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const f = join(root, p.endsWith('/') ? p + 'index.html' : p);
    if (!f.startsWith(root)) { res.writeHead(403); res.end(); return; }
    const body = await readFile(f); res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/splat-pilot/?${qs}`;
const browser = await pw.chromium.launch({ args: process.env.SWIFTSHADER ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
const t0 = Date.now();
await page.goto(url);
await page.waitForFunction(() => window.__compReady === true, null, { timeout: 240000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: out });
const info = await page.evaluate(() => window.__info);
console.log(JSON.stringify({ url, out, info, loadMs: Date.now() - t0, errors }));
await browser.close(); server.close();
