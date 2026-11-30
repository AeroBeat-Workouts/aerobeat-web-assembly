// Real-GPU screenshots of the aqua-surroundings concepts, in VR on an emulated Meta Quest 3
// (IWER, test-only), looking front (N), right (E), behind (S), left (W) and up.
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node shots.mjs [a b c d]
// Writes shots/<concept>-<dir>.jpg and contact-sheet.jpg. Exit 1 on page errors.
// Serves aerobeat-web-assembly/design on a free local port for the duration of the run.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const pw = (await import('/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');                     // aerobeat-web-assembly/design
const outDir = join(here, 'shots');
mkdirSync(outDir, { recursive: true });
const iwer = readFileSync('/home/derrick/.dsh/projects/aerobeat/aerobeat-theme-helvetica-aqua/node_modules/iwer/build/iwer.min.js', 'utf8');
const concepts = process.argv.slice(2).length ? process.argv.slice(2) : ['a', 'b', 'c', 'd'];

const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.otf': 'font/otf', '.json': 'application/json', '.wasm': 'application/wasm' };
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
const base = `http://127.0.0.1:${server.address().port}/theme-concepts/aqua-surroundings/`;

const browser = await pw.chromium.launch({ args: ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
// yaw counter-clockwise seen from above (WebXR), so east is -90
const VIEWS = [['N', 0, 0], ['E', -90, 0], ['S', 180, 0], ['W', 90, 0], ['up', 0, 80]];
try {
  for (const c of concepts) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', (e) => errors.push(`${c}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`  [${c} ${m.type()}] ${m.text()}`); if (m.type() === 'error') errors.push(`${c}: ${m.text()}`); });
    await page.addInitScript({ content: iwer + `
      ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
    await page.goto(base + `index.html?concept=${c}&clean`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__compReady === true, null, { timeout: 60000 });
    await page.waitForFunction(() => !window.__menu.moving, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1200);
    await page.locator('button.aerobeat-vr-button').click();
    await page.waitForFunction(() => window.__menu.xr.active, null, { timeout: 10000 });
    await page.addStyleTag({ content: 'button.aerobeat-vr-button{display:none!important}' });
    if (c === concepts[0]) console.log('renderer:', await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
    for (const [name, yaw, pitch] of VIEWS) {
      await page.evaluate(([y, p]) => {
        const r = Math.PI / 180, cy = Math.cos(y * r / 2), sy = Math.sin(y * r / 2), cp = Math.cos(p * r / 2), sp = Math.sin(p * r / 2);
        window.__xrDevice.quaternion.set(sp * cy, cp * sy, -sp * sy, cp * cy);
      }, [yaw, pitch]);
      await page.waitForTimeout(500);
      const file = join(outDir, `${c}-${name}.jpg`);
      let buf = null;
      for (let i = 0; i < 40 && !(buf?.length > 40000); i++) {   // the emulator's canvas can be captured between frames (blank)
        if (i) await page.waitForTimeout(60 + 20 * i);
        buf = await page.screenshot({ type: 'jpeg', quality: 86 });
      }
      if (!(buf.length > 40000)) errors.push(`${c}-${name}: only blank frames captured`);
      writeFileSync(file, buf);
      console.log(`shots/${c}-${name}.jpg`);
    }
    await page.close();
  }

  // Contact sheet: one row per concept, five directions per row, labelled.
  const all = ['a', 'b', 'c', 'd'];
  const titles = { a: 'A · Glass cubes', b: 'B · Trapper Keeper', c: 'C · Monoliths & arches', d: 'D · Orbits' };
  const W = 384, H = 240;
  const sheet = await browser.newPage({ viewport: { width: 150 + VIEWS.length * (W + 6), height: 40 + all.length * (H + 6) } });
  const v = Date.now();
  await sheet.setContent(`<html><body style="margin:0;background:#0B4566;font:600 15px system-ui,sans-serif;color:#fff">
    <div style="display:grid;grid-template-columns:144px repeat(${VIEWS.length},${W}px);gap:6px;padding:0 0 6px 6px">
    <div></div>${VIEWS.map(([n]) => `<div style="height:34px;line-height:34px;text-align:center">${{ N: 'Front (N)', E: 'Right (E)', S: 'Behind (S)', W: 'Left (W)', up: 'Up' }[n]}</div>`).join('')}
    ${all.map((c) => `<div style="display:flex;align-items:center">${titles[c]}</div>` + VIEWS.map(([n]) =>
      `<img src="${base}shots/${c}-${n}.jpg?v=${v}" style="width:${W}px;height:${H}px;object-fit:cover;display:block">`).join('')).join('')}
    </div></body></html>`, { waitUntil: 'load' });
  await sheet.screenshot({ path: join(here, 'contact-sheet.jpg'), type: 'jpeg', quality: 85, fullPage: true });
  console.log('contact-sheet.jpg');
} finally {
  await browser.close();
  server.close();
}
if (errors.length) { console.error('FAIL page errors:\n' + errors.join('\n')); process.exit(1); }
