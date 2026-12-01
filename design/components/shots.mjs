// Screenshots of every gallery component in every state, flat (1600x1000) and in VR (IWER, an
// emulated Quest 3, local-floor, looking at the component).
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/components/shots.mjs [id ...]
// Writes design/components/shots/<id>/flat-<state>.jpg, vr-<state>.jpg (the whole emulator frame) and
// vr-<state>-zoom.jpg (its centre at 2x), and shots/<id>.jpg: a sheet with the flat row on top and
// the VR 2x row below. Exit 1 on any page error.
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { serve, pw, GPU_ARGS, iwerPath, here } from './serve.mjs';

const only = process.argv.slice(2);
const out = join(here, 'shots');
mkdirSync(out, { recursive: true });
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const jpg = (png, dst, extra = []) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, ...extra, '-q:v', '3', dst]);

const { server, url } = await serve();
const browser = await pw.chromium.launch({ args: GPU_ARGS });
const errors = [];
async function open(xr) {
  const page = await browser.newPage({ viewport: xr ? { width: 1280, height: 800 } : { width: 1600, height: 1000 } });
  page.on('pageerror', (e) => errors.push(`${xr ? 'vr' : 'flat'}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${xr ? 'vr' : 'flat'}: ${m.text()}`); });
  if (xr) await page.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `
    ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__galleryReady === true, null, { timeout: 90000 });
  return page;
}

const flat = await open(false);
const entries = (await flat.evaluate(() => window.__gallery.entries)).filter((e) => !only.length || only.includes(e.id));
const vr = await open(true);
await vr.waitForFunction(() => !document.getElementById('vr').hidden, null, { timeout: 15000 });
await vr.locator('#vr').click();
await vr.waitForFunction(() => window.__gallery.menu.xr.active, null, { timeout: 15000 });
// the head looks straight ahead, a little down (the component and the VR controls below it), or, for
// a theme kit entry, at its view.pitch (the snow at the feet, the aurora and fireworks up in the north)
const lookAt = (deg) => vr.evaluate((d) => { const p = d * Math.PI / 360; window.__xrDevice.quaternion.set(Math.sin(p), 0, 0, Math.cos(p)); }, deg);

const vrShot = async (file) => {
  for (let i = 0; i < 40; i++) { const buf = await vr.screenshot({ path: file }); if (buf.length > 30000) return; await vr.waitForTimeout(80); }
  console.log(`  (${file}: only blank frames)`);
};
for (const e of entries) {
  const dir = join(out, e.id); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const row = { flat: [], vr: [] };
  await lookAt(e.view?.pitch ?? -4);
  for (const s of e.states) {
    // settle(): eased values at their state; burstAll(): fireworks bursting at staggered ages (kit hooks)
    for (const page of [flat, vr]) await page.evaluate(([id, st]) => { const g = window.__gallery; g.select(id, st); const i = g.instance(); i?.settle?.(); i?.burstAll?.(); }, [e.id, s]);
    await flat.waitForTimeout(700);
    const fp = join(dir, `flat-${slug(s)}.png`);
    await flat.screenshot({ path: fp }); jpg(fp, fp.replace(/\.png$/, '.jpg')); rmSync(fp);
    row.flat.push(fp.replace(/\.png$/, '.jpg'));
    const vp = join(dir, `vr-${slug(s)}.png`);
    await vrShot(vp); jpg(vp, vp.replace(/\.png$/, '.jpg'));
    // the sheet's VR row: the centre of the left eye at 2x (the component and the VR controls)
    jpg(vp, vp.replace(/\.png$/, '-zoom.jpg'), ['-vf', 'crop=640:400:320:230,scale=1280:800:flags=lanczos']); rmSync(vp);
    row.vr.push(vp.replace(/\.png$/, '-zoom.jpg'));
  }
  // the sheet: flat states on top, the same states in VR below, each 640x400 with its state name
  const n = e.states.length, ins = [...row.flat, ...row.vr];
  const f = ins.map((_, i) => `[${i}:v]scale=640:400,drawtext=text='${(i < n ? 'flat ' : 'VR 2x ') + e.states[i % n].replace(/[':]/g, (c) => '\\' + c)}':expansion=none:x=10:y=372:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.55[v${i}]`).join(';');
  const layout = ins.map((_, i) => `${(i % n) * 640}_${Math.floor(i / n) * 400}`).join('|');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...ins.flatMap((x) => ['-i', x]), '-filter_complex',
    `${f};${ins.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${ins.length}:layout=${layout}`, '-q:v', '4', join(out, `${e.id}.jpg`)]);
  console.log(`${e.id}: ${n} states -> shots/${e.id}/ and shots/${e.id}.jpg`);
}
await browser.close(); server.close();
if (errors.length) { console.error('page errors:\n' + [...new Set(errors)].join('\n')); process.exit(1); }
