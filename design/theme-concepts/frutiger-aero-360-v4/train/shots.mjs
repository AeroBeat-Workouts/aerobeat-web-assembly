// Screenshots of the moving-monorail prototype, for looking at by eye.
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node shots.mjs [a|b ...]
// For each option: flat 1600x1000 toward the bridge with the train mid-bridge and near the station,
// a 2.5x crop around the train (from the mid-bridge frame), and VR on an emulated Quest 3 (IWER,
// local-floor) looking at the bridge. Then compare.jpg puts (a) and (b) side by side.
// A tiny static server rooted at aerobeat-web-assembly/design runs only for the life of this script.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const pw = (await import('/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');            // aerobeat-web-assembly/design
const out = join(here, 'shots'); mkdirSync(out, { recursive: true });
const iwer = readFileSync('/home/derrick/.dsh/projects/aerobeat/aerobeat-theme-helvetica-aqua/node_modules/iwer/build/iwer.min.js', 'utf8');
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const f = join(root, p.endsWith('/') ? p + 'index.html' : p);
    if (!f.startsWith(root)) { res.writeHead(403); res.end(); return; }
    const body = await readFile(f);
    res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/theme-concepts/frutiger-aero-360-v4/train/index.html`;
const modes = process.argv.slice(2).filter((m) => m === 'a' || m === 'b');
const MODES = modes.length ? modes : ['a', 'b'];
const VIEW = { yaw: +(process.env.YAW ?? 18), pitch: +(process.env.PITCH ?? -1) };
const MID_PX = 1105, STATION_PX = 1268;   // panorama pixel x of the train centre in the two frames

const browser = await pw.chromium.launch({ args: ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
async function open(w, h, mode, xr = false) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${mode}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${mode}: ${m.text()}`); });
  if (xr) await page.addInitScript({ content: iwer + `
    ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  await page.goto(`${base}?mode=${mode}&pause`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__trainReady === true, null, { timeout: 60000 });
  return page;
}
const jpg = (png, dst, extra = []) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, ...extra, '-q:v', '3', dst]);
const shot = async (page, name) => { const p = join(out, name + '.png'); await page.screenshot({ path: p }); jpg(p, join(out, name + '.jpg')); return p; };

for (const mode of MODES) {
  const page = await open(1600, 1000, mode);
  await page.evaluate(([y, p]) => { window.__train.shot(true); window.__train.view(y, p, 50); }, [VIEW.yaw, VIEW.pitch]);
  let crop = null;
  for (const [name, px] of [['mid', MID_PX], ['station', STATION_PX]]) {
    const t = await page.evaluate((px) => window.__train.timeForS(window.__train.sForPixelX(px)), px);
    await page.evaluate((t) => window.__train.set(t), t);
    await page.waitForTimeout(700);
    const png = await shot(page, `${mode}-flat-${name}`);
    if (name === 'mid') {
      const [sx, sy] = await page.evaluate((px) => window.__train.project(window.__train.sForPixelX(px)), px);
      const cw = 640, ch = 400, x = Math.round(Math.min(1600 - cw, Math.max(0, sx - cw / 2))), y = Math.round(Math.min(1000 - ch, Math.max(0, sy - ch / 2)));
      crop = [x, y]; jpg(png, join(out, `${mode}-zoom.jpg`), ['-vf', `crop=${cw}:${ch}:${x}:${y},scale=1600:1000:flags=lanczos`]);
    }
    console.log(`${mode}-flat-${name}.jpg (t=${t.toFixed(1)}s)${crop && name === 'mid' ? ' zoom crop at ' + crop : ''}`);
  }
  // station view: bearing 50 deg, fov 24, train arriving at the station
  await page.evaluate(() => window.__train.view(50, -1, 24));
  await page.waitForTimeout(500);
  await shot(page, `${mode}-station-view`);
  console.log(`${mode}-station-view.jpg`);
  await page.close();
  // VR: Quest 3 emulator, local-floor, eye 1.6 m; yaw counter-clockwise from above, so east is negative.
  const vr = await open(1280, 800, mode, true);
  const t = await vr.evaluate((px) => window.__train.timeForS(window.__train.sForPixelX(px)), MID_PX);
  await vr.evaluate((t) => { window.__train.set(t); window.__train.shot(false); }, t);
  await vr.waitForFunction(() => !document.getElementById('vr').hidden, null, { timeout: 15000 });
  await vr.locator('#vr').click();
  await vr.waitForTimeout(1500);
  await vr.evaluate(([y, p]) => {
    const r = Math.PI / 180, cy = Math.cos(y * r / 2), sy = Math.sin(y * r / 2), cp = Math.cos(p * r / 2), sp = Math.sin(p * r / 2);
    window.__xrDevice.quaternion.set(sp * cy, cp * sy, -sp * sy, cp * cy);
  }, [-VIEW.yaw, VIEW.pitch]);
  await vr.waitForTimeout(800);
  const p = join(out, `${mode}-vr.png`);
  for (let i = 0; i < 40; i++) { const buf = await vr.screenshot({ path: p }); if (buf.length > 20000) break; await vr.waitForTimeout(80); }
  jpg(p, join(out, `${mode}-vr.jpg`));
  console.log(`${mode}-vr.jpg`);
  await vr.close();
}
await browser.close(); server.close();
// compare.jpg: rows = flat mid, zoom, flat station, station view, VR; columns = (a), (b)
try {
  const row = (n) => ['a', 'b'].map((m) => join(out, `${m}-${n}.jpg`));
  const inputs = [...row('flat-mid'), ...row('zoom'), ...row('flat-station'), ...row('station-view'), ...row('vr')];
  const f = inputs.map((_, i) => `[${i}:v]scale=800:500,drawtext=text='${i % 2 ? '(b) 3D mesh' : '(a) sprite'}':x=10:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.5[v${i}]`).join(';');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs.flatMap((x) => ['-i', x]), '-filter_complex',
    `${f};${inputs.map((_, i) => `[v${i}]`).join('')}xstack=inputs=10:layout=0_0|800_0|0_500|800_500|0_1000|800_1000|0_1500|800_1500|0_2000|800_2000`, '-q:v', '3', join(out, 'compare.jpg')]);
  console.log('compare.jpg');
} catch (e) { console.warn('compare skipped:', e.message.split('\n')[0]); }
execFileSync('sh', ['-c', `rm -f ${out}/*.png`]);
if (errors.length) { console.error('page errors:\n' + errors.join('\n')); process.exit(1); }
