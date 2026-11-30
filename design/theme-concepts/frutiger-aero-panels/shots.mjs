// Screenshots of the frosted-glass panel concept on the real GPU (ANGLE/Vulkan), 1600x1000.
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node shots.mjs [name ...]
// Serves aerobeat-web-assembly/design on a throwaway local port, shoots every state into shots/*.jpg,
// then builds shots/comparison.jpg and contact-sheet.jpg with sheets.py (Python + Pillow).
// Pass shot names to shoot only those (the sheets are rebuilt from whatever is in shots/).
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const pw = (await import('/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');                       // aerobeat-web-assembly/design
const out = join(here, 'shots');
await mkdir(out, { recursive: true });
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
    if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/theme-concepts/frutiger-aero-panels/index.html`;

const only = process.argv.slice(2);
const want = (n) => !only.length || only.includes(n);
const browser = await pw.chromium.launch({ args: ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
const W = 1600, H = 1000;
let page = null;
async function open(query) {
  if (page) await page.close();
  page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await page.goto(`${base}?ui=0&paused=1&${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__concept?.ready === true, null, { timeout: 60000 });
  await frames();
  return page;
}
const frames = (n = 3) => page.evaluate((n) => new Promise((ok) => { let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const step = async (dt, n = 1) => { await page.evaluate(([dt, n]) => window.__concept.step(dt, n), [dt, n]); await frames(); };
async function shot(name, clip) {
  await page.screenshot({ path: join(out, name + '.jpg'), type: 'jpeg', quality: 90, ...(clip ? { clip } : {}) });
  console.log('shots/' + name + '.jpg');
}

if (want('home-idle')) { await open('screen=home&state=idle'); await shot('home-idle'); }
if (want('home-hover-hero')) { await open('screen=home&state=hover&target=hero'); await step(0.5, 10); await shot('home-hover-hero'); }
if (want('home-hold-rec')) { await open('screen=home&state=hold&target=rec1'); await step(0.5, 10); await shot('home-hold-rec'); }
if (want('preview-idle')) { await open('screen=preview&state=idle'); await shot('preview-idle'); }
if (want('preview-hold-play')) { await open('screen=preview&state=hold&target=play'); await step(0.5, 10); await shot('preview-hold-play'); }
if (want('preview-select-play')) { await open('screen=preview&state=select&target=play'); await step(0.05); await shot('preview-select-play'); }
if (want('home-side')) { await open('screen=home&state=idle&view=side'); await shot('home-side'); }
if (want('preview-side')) { await open('screen=preview&state=hold&target=play&view=side'); await step(0.5, 10); await shot('preview-side'); }
if (want('pop')) {
  // a bubble parked in the open sky between Library and More, popped from its upper left
  await open('screen=home&state=idle');
  await page.evaluate(() => window.__concept.park(0, 800, 655, 1.35, 0.085));
  await step(0.016);
  const b = await page.evaluate(() => window.__concept.bubbleScreen(0));
  const S = Math.round(b.r * 3.4), clip = { x: Math.round(b.x - S / 2), y: Math.round(b.y - S / 2), width: S, height: S };
  await shot('pop-1-zoom', clip);
  await page.evaluate(() => window.__concept.pop(0, -0.7, 0.4));
  await step(0.035);
  await shot('pop-2-zoom', clip);
  await step(0.2, 4);
  await shot('pop-3-zoom', clip);
}
await browser.close();
server.close();
execFileSync('python3', [join(here, 'sheets.py')], { stdio: 'inherit' });
if (errors.length) { console.log('PAGE ERRORS:\n' + [...new Set(errors)].join('\n')); process.exit(1); }
