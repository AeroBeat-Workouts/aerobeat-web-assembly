// Screenshots + hosted check of the gameplay panel proposal (built page, index.html + app/).
// Serves THIS FOLDER ALONE with a plain static server (anything outside it answers 403, like the
// hosted review site), so a passing run also proves the bundle needs no sibling repo.
//   node design/gameplay-hud-proposal/build.mjs
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/gameplay-hud-proposal/shots.mjs [only]
// Checks: no 4xx/5xx responses, no page errors, both themes render, IWER Quest 3 enters VR.
// Writes shots/*.png. Exit 1 on any failure.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const pw = (await import(process.env.PLAYWRIGHT ?? '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'shots');
mkdirSync(out, { recursive: true });
const iwer = readFileSync(join(here, '../../../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js'), 'utf8');
const only = process.argv[2] ?? '';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!path.startsWith('/hud/')) { res.writeHead(403); res.end(); return; }      // only this folder exists
  try {
    const file = join(here, path.slice(5) || 'index.html');
    if (!file.startsWith(here)) { res.writeHead(403); res.end(); return; }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/hud/index.html`;
const browser = await pw.chromium.launch();
const errors = [];
const results = {};

async function open(name, query, { w = 1920, h = 1080, xr = false } = {}) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${name}: pageerror ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: console ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${name}: HTTP ${r.status()} ${r.url()}`); });
  if (xr) await page.addInitScript({ content: iwer + `
    ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  await page.goto(`${base}?ui=0&${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__hudReady === true, null, { timeout: 120000 });
  await page.mouse.move(w - 3, 3);
  await page.waitForTimeout(1200);
  return page;
}
async function shot(page, name, clip) {
  for (let i = 0; i < 25; i++) {          // the emulator's canvas can be captured between frames (blank)
    const buf = await page.screenshot({ path: join(out, name + '.png'), clip });
    if (buf.length > 20000) break;
    await page.waitForTimeout(150);
  }
  console.log(name + '.png');
}
async function panelClip(page, pad = 24) {
  return page.evaluate((pad) => {
    const p = window.__hud.current, m = p.root.getWorldTransform(), cam = window.__menu.context.camera.camera, pc = window.__menu.context.pc;
    const { W, H } = p.L; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]) {
      const s = cam.worldToScreen(m.transformPoint(new pc.Vec3(x, y, 0)));
      x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y);
    }
    return { x: Math.max(0, Math.round(x0 - pad)), y: Math.max(0, Math.round(y0 - pad)), width: Math.round(x1 - x0 + 2 * pad), height: Math.round(y1 - y0 + 2 * pad) };
  }, pad);
}
// yaw counter-clockwise seen from above (WebXR): +yaw looks left; pitch + looks up
const look = (page, yaw, pitch) => page.evaluate(([y, p]) => {
  const r = Math.PI / 180, cy = Math.cos(y * r / 2), sy = Math.sin(y * r / 2), cp = Math.cos(p * r / 2), sp = Math.sin(p * r / 2);
  window.__xrDevice.quaternion.set(sp * cy, cp * sy, -sp * sy, cp * cy);
}, [yaw, pitch]);
const want = (n) => !only || n.includes(only);

for (const theme of ['aero', 'aqua']) {
  const q0 = theme === 'aero' ? 'theme=aero&probe=1' : 'theme=aqua';
  // 2D desktop, idle (semi-transparent) and focused (cursor over the panel)
  for (const focus of ['idle', 'focused']) {
    const n = `${theme}-2d-${focus}-1920x1080`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=2d&state=playing&layout=full`);
    if (focus === 'focused') { const c = await panelClip(page, 0); await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await page.waitForTimeout(900); }
    results[n] = await page.evaluate(() => ({ alpha: +window.__hudAlpha.toFixed(2), focused: window.__hudFocused }));
    await shot(page, n);
    await page.close();
  }
  // phone portrait: the compact panel docked at the bottom
  {
    const n = `${theme}-phone-390x844`;
    if (want(n)) {
      const page = await open(n, `${q0}&mode=2d&state=playing&focus=on`, { w: 390, h: 844 });
      results[n] = await page.evaluate(() => window.__hudKey);
      await shot(page, n);
      await page.close();
    }
  }
  // close-ups: full panel states + the compact (phone) panel
  for (const [state, layout] of [['playing', 'full'], ['paused', 'full'], ['stepup', 'full'], ['results', 'full'], ['playing', 'compact'], ['results', 'compact']]) {
    const n = `${theme}-closeup-${state}${layout === 'compact' ? '-phone' : ''}`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=closeup&state=${state}&layout=${layout}&focus=on`, { w: 1600, h: 1000 });
    await shot(page, n, await panelClip(page));
    await page.close();
  }
  // emulated VR (Quest 3): forward (panel faded, not gazed at) and a glance down-left (gaze: full)
  {
    const n = `${theme}-vr`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=vr&state=playing`, { w: 1600, h: 1000, xr: true });
    await page.locator('button.aerobeat-vr-button').click();
    await page.waitForFunction(() => window.__menu.xr.active && /\/vr\//.test(window.__hudKey), null, { timeout: 15000 });
    results[`${n}-entered`] = true;
    await page.waitForTimeout(800);
    for (const [yaw, pitch, name] of [[0, -8, 'forward'], [55, -27, 'glance']]) {
      await look(page, yaw, pitch);
      await page.waitForTimeout(900);
      results[`${n}-${name}`] = await page.evaluate(() => ({ alpha: +window.__hudAlpha.toFixed(2), focused: window.__hudFocused }));
      await shot(page, `${n}-${name}`);
    }
    await page.close();
  }
}
await browser.close(); server.close();
console.log(JSON.stringify(results, null, 1));
const bad = [];
for (const [k, v] of Object.entries(results)) {
  if (/2d-idle|vr-forward/.test(k) && !(v.alpha < 0.5 && !v.focused)) bad.push(`${k}: expected faded, got ${JSON.stringify(v)}`);
  if (/2d-focused|vr-glance/.test(k) && !(v.alpha > 0.95 && v.focused)) bad.push(`${k}: expected full, got ${JSON.stringify(v)}`);
  if (/phone/.test(k) && !String(v).startsWith('compact/')) bad.push(`${k}: expected the compact layout, got ${v}`);
}
if (errors.length || bad.length) { console.error('FAIL\n' + [...new Set(errors), ...bad].join('\n')); process.exit(1); }
console.log(`PASS: no 4xx, no page errors, both themes, IWER Quest 3 entered VR. Written to ${out}`);
