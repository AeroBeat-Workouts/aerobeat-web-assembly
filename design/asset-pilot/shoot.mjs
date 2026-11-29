// Screenshot the asset-pilot viewer: node design/asset-pilot/shoot.mjs [glb] [out.png] [angle]
// Serves design/ over HTTP, waits for window.__compReady, writes a 1600x1000 PNG.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pw from '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js';
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const [glb = 'terrarium_clean.glb', out = join(here, 'shot-playcanvas.png'), angle] = process.argv.slice(2);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const server = createServer(async (req, res) => {
  try {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const f = join(root, p.endsWith('/') ? p + 'index.html' : p);
    if (!f.startsWith(root)) { res.writeHead(403); res.end(); return; }
    const body = await readFile(f); res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/asset-pilot/?glb=${encodeURIComponent(glb)}${angle ? '&angle=' + angle : ''}${process.env.EXTRA || ''}`;
const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.__compReady === true, null, { timeout: 120000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: out });
const tris = await page.evaluate(() => window.__tris);
console.log(JSON.stringify({ url, out, tris, errors }));
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
