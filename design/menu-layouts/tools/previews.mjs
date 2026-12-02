// Theme preview images for the menu-layouts theme picker: each theme's world with no UI at all
// (menu targets sunk with menu.setHidden(true) — or, on the older aero-360 runtime, target roots switched off — wrist markers off, DOM buttons hidden, mouse never
// on the canvas), from the flat design camera at 1280x720, downscaled to 640x360 JPEG (quality ~82).
//   flock -w 1800 ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/previews.mjs [only...]
// Writes design/menu-layouts/src/public/previews/<theme>.jpg. Needs python3 + PIL. Exit 1 on page errors.
// Sources (served from ~/.dsh/projects/aerobeat by a tiny static server here):
//   frutiger-aqua    design/theme-demo/frutiger-aqua/ (review copy)
//   frutiger-aero    design/theme-demo/aero-360/      (review copy)
//   winter-holidays  aerobeat-theme-winter-holidays/demo/?probe=1 (snowfall/aurora frozen for repeatable frames)
//   new-years        aerobeat-theme-new-years/demo/?probe=1 (frozen, fireworks shown at their peak)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');           // ~/.dsh/projects/aerobeat
const outDir = resolve(here, '../src/public/previews');
const pw = (await import('/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;
const GPU_ARGS = ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'];
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.otf': 'font/otf', '.wasm': 'application/wasm' };

const DESIGN = 'aerobeat-web-assembly-menu-layouts/design/theme-demo';
const THEMES = [
  { id: 'frutiger-aqua', path: `${DESIGN}/frutiger-aqua/` },
  { id: 'frutiger-aero', path: `${DESIGN}/aero-360/` },
  { id: 'winter-holidays', path: 'aerobeat-theme-winter-holidays/demo/index.html?probe=1', freeze: true },
  { id: 'new-years', path: 'aerobeat-theme-new-years/demo/index.html?probe=1', freeze: true, fireworks: true },
];
const only = process.argv.slice(2);

const server = createServer(async (req, res) => {
  try {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const f = join(root, p.endsWith('/') ? p + 'index.html' : p);
    if (!f.startsWith(root)) { res.writeHead(403); res.end(); return; }
    const body = await readFile(f);
    res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await pw.chromium.launch({ args: GPU_ARGS });
const errors = [];
mkdirSync(outDir, { recursive: true });
for (const t of THEMES) {
  if (only.length && !only.includes(t.id)) continue;
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push(`${t.id}: ${e.message}`));
  await page.goto(base + t.path, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__compReady === true && window.__menu, null, { timeout: 60000 });
  await page.waitForTimeout(1500);                    // let the home screen rise first
  // setHidden(true) sinks every target and hides wrist markers. The aero-360 review copy carries an older
  // runtime without it: there, an update listener after the runtime's own switches every target root
  // (and the wrist markers) off each frame, so nothing of the menu is drawn.
  const how = await page.evaluate(() => {
    const m = window.__menu;
    if (typeof m.setHidden === 'function') { m.setHidden(true); return 'setHidden'; }
    m.app.on('update', () => { for (const o of m.targets) { o.root.enabled = false; o.visible = false; } });
    return 'roots-off';
  });
  if (how === 'setHidden') await page.waitForFunction(() => window.__menu.hidden && !window.__menu.moving, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2000);                    // the sink motion
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach((b) => { b.style.display = 'none'; });
    for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT') el.style.display = 'none';
  });
  if (t.freeze) await page.evaluate(() => window.__themeProbe?.freeze(true));
  if (t.fireworks) await page.evaluate(() => window.__themeProbe?.fireworks(true));
  await page.waitForTimeout(500);
  const state = await page.evaluate((how) => ({ how, hidden: window.__menu.hidden ?? how === 'roots-off', visibleTargets: window.__menu.targets.filter((o) => o.visible || o.root.enabled).map((o) => o.name) }), how);
  if (!state.hidden || state.visibleTargets.length) errors.push(`${t.id}: UI still visible ${JSON.stringify(state)}`);
  const png = join(tmpdir(), `preview-${t.id}.png`);
  await page.screenshot({ path: png });
  const jpg = join(outDir, `${t.id}.jpg`);
  execFileSync('python3', ['-c', `import sys; from PIL import Image
Image.open(sys.argv[1]).convert('RGB').resize((640, 360), Image.LANCZOS).save(sys.argv[2], 'JPEG', quality=82, optimize=True)`, png, jpg]);
  rmSync(png);
  console.log(`${jpg} (${JSON.stringify(state)})`);
  await page.close();
}
await browser.close(); server.close();
if (errors.length) { console.error('errors:\n' + errors.join('\n')); process.exit(1); }
