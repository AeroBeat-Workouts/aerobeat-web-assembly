// Screenshots + hosted check of the gameplay panel proposal (built page, index.html + app/).
// Serves THIS FOLDER ALONE with a plain static server (anything outside it answers 403, like the
// hosted review site), so a passing run also proves the bundle needs no sibling repo.
//   node design/gameplay-hud-proposal/build.mjs
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/gameplay-hud-proposal/shots.mjs [only]
// Checks: no 4xx/5xx responses, no page errors, both themes render, IWER Quest 3 enters VR; every panel's
// labels fit (text-overflow check); flat play keeps the card out of the playfield; Pause and every paused
// option work by click (flat) and by controller ray + trigger (VR).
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
  await page.mouse.move(3, h - 3);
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
const hud = (page) => page.evaluate(() => window.__hud.state);
/** Clicks a panel button where the panel drew it (flat). */
async function click(page, id) {
  const p = await page.evaluate((i) => window.__hud.hitScreen(i), id);
  if (!p) throw new Error(`no button ${id} on ${await page.evaluate(() => window.__hudKey)}`);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(350);
}
const checks = [];
const check = (ok, what, detail = '') => { checks.push({ ok: !!ok, what, detail }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? '  ' + detail : ''}`); };
const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/** Every shot's panel: its labels fit (the page measured them as it drew). */
async function fits(page, name) { const o = await page.evaluate(() => window.__hudOverflow); check(!o.length, `${name}: every label fits its panel`, o.join('; ')); }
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
  const T = (s) => `${theme}: ${s}`;

  // flat desktop: the card at the top right (idle 45% / cursor over it), never over the playfield;
  // the one control is Pause; Pause opens the full panel front and centre and every option works
  for (const focus of ['idle', 'focused']) {
    const n = `${theme}-2d-${focus}-1920x1080`;
    if (!want(n) && !(focus === 'idle' && want(`${theme}-2d-paused`))) continue;
    const page = await open(n, `${q0}&mode=2d&state=playing`);
    if (focus === 'focused') { const c = await panelClip(page, 0); await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await page.waitForTimeout(900); }
    results[n] = await page.evaluate(() => ({ alpha: +window.__hudAlpha.toFixed(2), focused: window.__hudFocused }));
    await fits(page, n);
    if (focus === 'idle') {
      const r = await page.evaluate(() => window.__hud.rects());
      check(!overlaps(r.panel, r.playfield) && r.panel.x0 > 960 && r.panel.y1 < 540, T('desktop card sits top right, outside the playfield'), JSON.stringify(r));
      check(JSON.stringify(await page.evaluate(() => window.__hud.buttons())) === '["hud-pause"]', T('desktop play: the only control is Pause'));
    }
    await shot(page, n);
    if (focus === 'idle') {
      // the interactions, by clicking where the panel drew each button
      await click(page, 'hud-pause');
      let s = await hud(page);
      check(s.state === 'paused' && s.key === 'pause/2d/paused', T('click Pause: the full paused panel opens front and centre'), s.key);
      const opts = await page.evaluate(() => window.__hud.buttons());
      check(['pause-resume', 'pause-restart', 'pause-next', 'pause-calibrate', 'pause-fullscreen', 'pause-quit', 'vol-down', 'vol-up'].every((x) => opts.includes(x)), T('paused: every option is a button'), opts.join(','));
      const c = await panelClip(page, 0);
      check(Math.abs(c.x + c.width / 2 - 960) < 4 && Math.abs(c.y + c.height / 2 - 540) < 4, T('paused panel is centred'), JSON.stringify(c));
      await fits(page, `${theme}-2d-paused`);
      await shot(page, `${theme}-2d-paused-1920x1080`);
      await click(page, 'vol-up'); s = await hud(page);
      const vol = await page.evaluate(() => window.__hudVolume);
      check(s.volume === 8 && vol && Math.abs(vol.gain - 0.8) < 1e-6, T('Volume +: level 7 -> 8 and the Web Audio gain follows'), JSON.stringify(vol));
      await click(page, 'vol-down'); await click(page, 'vol-down'); s = await hud(page);
      check(s.volume === 6, T('Volume - twice: level 6'), String(s.volume));
      await click(page, 'pause-calibrate'); s = await hud(page);
      check(s.state === 'paused' && /^Demo:/.test(s.note ?? ''), T('Calibrate: a clear demo note, still paused'), s.note);
      await fits(page, `${theme}-2d-paused+note`);
      // the Fullscreen API settles asynchronously: wait for the page to report the outcome
      const fsDone = (want) => page.waitForFunction((w) => /^Full screen (on|off)$|not available/.test(window.__hud.state.note ?? '') && window.__hud.state.note !== w, null, { timeout: 5000 }).catch(() => {});
      await click(page, 'pause-fullscreen'); await fsDone(null); await page.waitForTimeout(400); s = await hud(page);
      check(s.fullscreen || /not available/.test(s.note ?? ''), T('Full screen: the Fullscreen API is called'), `fullscreen=${s.fullscreen} note=${s.note}`);
      if (s.fullscreen) { await click(page, 'pause-fullscreen'); await fsDone('Full screen on'); await page.waitForTimeout(400); s = await hud(page); check(!s.fullscreen && s.note === 'Full screen off', T('Full screen again: leaves full screen'), s.note); }
      await click(page, 'pause-restart'); s = await hud(page);
      check(s.state === 'playing' && s.progress === 0 && s.current === 1, T('Restart song: playing from 0:00'), JSON.stringify(s));
      check(JSON.stringify(await page.evaluate(() => window.__hud.buttons())) === '["hud-pause"]', T('playing again: the options are gone, only Pause'));
      await click(page, 'hud-pause'); await click(page, 'pause-next'); s = await hud(page);
      check(s.state === 'playing' && s.current === 2 && s.progress === 0, T('Next song: the next song plays'), JSON.stringify(s));
      await click(page, 'hud-pause'); await click(page, 'pause-quit'); s = await hud(page);
      check(s.state === 'paused' && /again/.test(s.note ?? ''), T('Exit workout asks for a second press'), s.note);
      await click(page, 'pause-quit'); s = await hud(page);
      check(s.state === 'results' && s.endedEarly, T('Exit workout twice: the results card ("Workout ended")'), s.key);
      await click(page, 'replay'); s = await hud(page);
      check(s.state === 'playing' && s.progress === 0, T('Results Replay: playing from 0:00'), s.key);
      await click(page, 'hud-pause'); await click(page, 'pause-resume'); s = await hud(page);
      check(s.state === 'playing' && s.key === 'card/2d/playing', T('Resume: back to the card'), s.key);
      const all = await page.evaluate(() => window.__hud.checkAll());
      check(!Object.keys(all).length, T('text-overflow check of every panel (all variants, sets, states, notes)'), JSON.stringify(all));
    }
    await page.close();
  }
  // phones: portrait (card across the top, no bottom row) and landscape (card top right); Pause opens
  // the condensed paused panel, centred
  for (const [w, h, tag] of [[390, 844, 'phone'], [844, 390, 'phone-landscape']]) {
    const n = `${theme}-${tag}-${w}x${h}`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=2d&state=playing&focus=on`, { w, h });
    const r = await page.evaluate(() => window.__hud.rects());
    results[n] = await page.evaluate(() => window.__hudKey);
    check(results[n] === 'card/2d/playing', T(`${tag}: the card`), results[n]);
    check(!overlaps(r.panel, r.playfield) && r.panel.y0 < h * 0.4, T(`${tag}: the card is at the top, outside the playfield`), JSON.stringify(r));
    await fits(page, n);
    await shot(page, n);
    await click(page, 'hud-pause');
    const s = await hud(page), c = await panelClip(page, 0);
    check(s.key === 'pauseCompact/2d/paused' && Math.abs(c.x + c.width / 2 - w / 2) < 4 && Math.abs(c.y + c.height / 2 - h / 2) < 4 && c.width <= w && c.height <= h,
      T(`${tag}: Pause opens the condensed panel, centred and on screen`), `${s.key} ${JSON.stringify(c)}`);
    await fits(page, `${n} paused`);
    await shot(page, `${theme}-${tag}-paused-${w}x${h}`);
    await click(page, 'pause-resume');
    check((await hud(page)).state === 'playing', T(`${tag}: Resume`));
    await page.close();
  }
  // close-ups of each panel
  for (const [state, extra, name] of [['playing', '', 'closeup-playing'], ['stepup', '', 'closeup-stepup'], ['paused', '', 'closeup-paused'], ['paused', '&layout=compact', 'closeup-paused-phone'],
    ['playing', '&set=vr', 'closeup-playing-vr'], ['paused', '&set=vr', 'closeup-paused-vr'], ['results', '', 'closeup-results'], ['results', '&layout=compact', 'closeup-results-phone']]) {
    const n = `${theme}-${name}`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=closeup&state=${state}&focus=on${extra}`, { w: 1600, h: 1000 });
    await fits(page, n);
    await shot(page, n, await panelClip(page));
    await page.close();
  }
  // emulated VR (Quest 3): forward (panel faded), a glance down-left (full), then the controller ray +
  // trigger on Pause: the paused panel comes front and centre; its buttons work by ray too
  {
    const n = `${theme}-vr`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=vr&state=playing`, { w: 1600, h: 1000, xr: true });
    await page.locator('button.aerobeat-vr-button').click();
    await page.waitForFunction(() => window.__menu.xr.active && /\/vr\//.test(window.__hudKey), null, { timeout: 15000 });
    results[`${n}-entered`] = true;
    check(JSON.stringify(await page.evaluate(() => window.__hud.buttons())) === '["hud-pause"]', T('VR play: lower-left panel, the only control is Pause'));
    await page.waitForTimeout(800);
    for (const [yaw, pitch, name] of [[0, -8, 'forward'], [55, -27, 'glance']]) {
      await look(page, yaw, pitch);
      await page.waitForTimeout(900);
      results[`${n}-${name}`] = await page.evaluate(() => ({ alpha: +window.__hudAlpha.toFixed(2), focused: window.__hudFocused }));
      await shot(page, `${n}-${name}`);
    }
    // aim the right controller from hand height at a button's centre and pull the trigger
    const press = async (id) => {
      await page.evaluate((i) => {
        const dev = window.__xrDevice, c = dev.controllers.right, R = window.__menu.context.camera.parent.getPosition(), head = dev.position;
        c.position.set(head.x + 0.18, head.y - 0.35, head.z - 0.25);
        const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z }, t = window.__hud.hitWorld(i);
        let d = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z }; const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
        let qq = [d.y, -d.x, 0, 1 - d.z]; const qn = Math.hypot(...qq); qq = qq.map((v) => v / qn);
        c.quaternion.set(qq[0], qq[1], qq[2], qq[3]);
      }, id);
      await page.waitForTimeout(300);
      await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1));
      await page.waitForTimeout(250);
      await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0));
      await page.waitForTimeout(500);
    };
    await press('hud-pause');
    let s = await hud(page);
    check(s.state === 'paused' && s.key === 'pause/vr/paused', T('VR: ray + trigger on Pause opens the paused panel'), s.key);
    await look(page, 0, -8);
    await page.waitForTimeout(900);
    await fits(page, `${n}-paused`);
    await shot(page, `${n}-paused`);
    await press('pause-recenter'); s = await hud(page);
    check(s.state === 'paused' && /^Demo:/.test(s.note ?? ''), T('VR: Recenter by ray: a clear demo note'), s.note);
    await press('pause-resume'); s = await hud(page);
    check(s.state === 'playing' && s.key === 'full/vr/playing', T('VR: Resume by ray: back to the lower-left panel'), s.key);
    await press('hud-pause'); await press('pause-exitvr');
    await page.waitForTimeout(800);
    check(!(await page.evaluate(() => window.__menu.xr.active)), T('VR: Exit VR by ray ends the session'));
    await page.close();
  }
}
await browser.close(); server.close();
console.log(JSON.stringify(results, null, 1));
const bad = checks.filter((c) => !c.ok).map((c) => `${c.what} ${c.detail}`);
for (const [k, v] of Object.entries(results)) {
  if (/2d-idle|vr-forward/.test(k) && !(v.alpha < 0.5 && !v.focused)) bad.push(`${k}: expected faded, got ${JSON.stringify(v)}`);
  if (/2d-focused|vr-glance/.test(k) && !(v.alpha > 0.95 && v.focused)) bad.push(`${k}: expected full, got ${JSON.stringify(v)}`);
}
if (errors.length || bad.length) { console.error('FAIL\n' + [...new Set(errors), ...bad].join('\n')); process.exit(1); }
console.log(`PASS: ${checks.length} checks; no 4xx, no page errors, both themes, IWER Quest 3 entered VR; every label fits; Pause and the paused options work. Written to ${out}`);
