// rig.mjs: offline stand-in for the headset. Chromium + IWER Quest 3 serving the local build with
// every outside host blocked and API answers from fixtures. It exposes a CDP port and runs the real
// vrperf.mjs against it, playing Derrick's part (enter VR / AR when asked). SYNTHETIC.
//
//   node rig.mjs <name> [--daily-theme=id] [--athlete-theme=id] [--tier=free] [--not-ready] [--api429=<path part>]
//        [--honor-scale] [--wrong-xr] [--sigint-after=<log text>] [--seed-reference=<json>] [--debug] -- <vrperf args>
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(process.env.VRPERF_PLAYWRIGHT);
const [name, ...rest] = process.argv.slice(2);
const split = rest.indexOf('--'), opts = rest.slice(0, split), toolArgs = rest.slice(split + 1);
const opt = (k, d) => { const a = opts.find((x) => x === `--${k}` || x.startsWith(`--${k}=`)); return a === undefined ? d : a.includes('=') ? a.slice(k.length + 3) : true; };
const out = path.join(W, 'rig-out', name); mkdirSync(out, { recursive: true });

const PREFIX = 'https://www.aerobeat-workouts.com/review/latest-game/', URL0 = PREFIX + 'integration.html';
const root = path.join(W, 'dist');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', ktx2: 'image/ktx2', woff2: 'font/woff2', otf: 'font/otf', ttf: 'font/ttf', glb: 'model/gltf-binary' };
const bundleText = readFileSync(path.join(W, 'fixture/bundle.json'), 'utf8'), zip = readFileSync(path.join(W, 'fixture/source.zip'));
const SONG = '1436e', OTHER = '2144', packageSha256 = createHash('sha256').update(bundleText).digest('hex');
const report = { name, synthetic: true, blocked: [], api: [], errors: [], picks: [], shots: [] };
// A first-gameplay-run record that differs, to exercise the reference rule.
if (opt('seed-reference', null)) writeFileSync(path.join(out, 'reference.json'), opt('seed-reference'));
const port = 9400 + Math.floor(Math.random() * 500);

const context = await chromium.launchPersistentContext('', { headless: true, viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1,
  args: [`--remote-debugging-port=${port}`, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = context.pages()[0] ?? await context.newPage();
page.on('pageerror', (e) => report.errors.push(e.message.slice(0, 300)));
report.console = [];
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/Failed to load resource/.test(m.text())) { const t = m.type() + ': ' + m.text().slice(0, 400); if (report.console.length < 60) report.console.push(t); if (opt('debug', false)) console.log('RIGCON', t); } });
const iwer = readFileSync(process.env.AEROBEAT_IWER, 'utf8');
await context.addInitScript({ content: `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); d.installRuntime({forceInstall:true}); window.__xrDevice=d; })();` });
// IWER has no real XR layer size: it reports the canvas drawing buffer and ignores
// framebufferScaleFactor. The game resizes the canvas to the layer size, so scaling that value
// compounds every frame. --honor-scale reports a fixed 1280x720 base times the requested scale.
if (opt('honor-scale', false)) await context.addInitScript(() => {
  const P = XRWebGLLayer.prototype;
  const scale = () => Number(new URLSearchParams(location.search).get('xrscale') || 1);
  Object.defineProperty(P, 'framebufferWidth', { configurable: true, get: () => Math.round(1280 * scale()) });
  Object.defineProperty(P, 'framebufferHeight', { configurable: true, get: () => Math.round(720 * scale()) });
  P.getViewport = (view) => { const s = scale(), w = Math.round(640 * s); return { x: view.eye === 'right' ? w : 0, y: 0, width: w, height: Math.round(720 * s) }; };
});
// The athlete stays signed in across reloads, as on the headset.
await context.addInitScript(([theme]) => {
  try { if (theme) localStorage.setItem('aerobeat.athleteThemeId', theme); } catch {}
  const timer = setInterval(() => { const x = window.__integration; if (!x?.setApiToken || !x.round5?.route) return; clearInterval(timer); void x.setApiToken('synthetic-token'); }, 50);
}, [opt('athlete-theme', null)]);

await context.route('**/*', async (route) => {
  const req = route.request(), u = new URL(req.url()), m = req.method();
  if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue();
  if (req.url().startsWith(PREFIX)) {
    const rel = decodeURIComponent(u.pathname.slice(new URL(PREFIX).pathname.length)) || 'integration.html', file = path.join(root, rel);
    if (!file.startsWith(root + path.sep) || !existsSync(file) || !statSync(file).isFile()) return route.fulfill({ status: 404, body: 'not in dist' });
    return route.fulfill({ status: 200, body: readFileSync(file), headers: { 'content-type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream', 'cache-control': 'no-cache' } });
  }
  if (req.url() === 'https://cdn.beatsaver.com/unit-source.zip') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/zip' }, body: zip });
  if (u.hostname !== 'api.aerobeat-workouts.com') { report.blocked.push(`${m} ${u.origin}${u.pathname}`); return route.abort(); }
  const CORS = { 'access-control-allow-origin': 'https://www.aerobeat-workouts.com', 'access-control-allow-credentials': 'true', 'access-control-expose-headers': 'location', vary: 'Origin' };
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...CORS, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS' } });
  const json = (status, body) => { report.api.push(`${m} ${u.pathname}${u.searchParams.has('musicalVariants') ? ' mv' : ''} ${status}`); return route.fulfill({ status, contentType: 'application/json', headers: CORS, body: typeof body === 'string' ? body : JSON.stringify(body) }); };
  if (opt('api429', null) && u.pathname.includes(opt('api429'))) return json(429, { code: 'throttled' });
  if (u.pathname === '/v1/me') return json(200, { athleteId: 'synthetic-pro', tier: opt('tier', 'paid'), roles: [], devMode: false, capture: false, ageRequired: false, friends: { ageBand: 'adult' } });
  if (u.pathname === '/v1/friends/me') return json(200, { enabled: false, handle: 'synthetic_pro' });
  if (u.pathname === '/v1/music' && m === 'GET') return json(200, { rightsAcceptedAt: '2026-12-01T00:00:00Z', songs: [], items: [] });
  if (u.pathname === '/v1/playlists/daily') return json(200, { id: 'daily-2026-12-22', title: 'vrperf synthetic', date: '2026-12-22', themeId: opt('daily-theme', null), songs: [{ provider: 'beatsaver', mapId: SONG, title: 'Spider Dance', bpm: 115, seconds: 107 }, { provider: 'beatsaver', mapId: OTHER, title: 'Second song', bpm: 128, seconds: 200 }] });
  if (u.pathname === '/v1/playlists') return json(200, { playlists: [] });
  const profile = { profile: 'selected-v1', mode: 'mixed', lane: '360', knees: false }, selector = JSON.stringify(profile);
  const ident = { chartKey: 'vrperf-local-mixed-360', packageSha256, selectedMusicalProfile: profile };
  const ready = !opt('not-ready', false) && u.searchParams.get('musicalVariants') === selector;
  if (m === 'GET' && u.pathname === `/v1/maps/beatsaver/${SONG}`) return ready ? json(200, { ...ident, cache: 'hit', laneChangesAvailable: true }) : json(404, { cache: 'miss' });
  if (m === 'GET' && u.pathname === `/v1/maps/beatsaver/${SONG}/package`) return ready ? json(200, bundleText) : json(404, { code: 'provider_not_found' });
  if (m === 'GET' && u.pathname.startsWith('/v1/maps/')) return json(404, { cache: 'miss', code: 'provider_not_found' });
  if (m === 'POST' && u.pathname === '/v1/picks') { const b = req.postDataJSON(); report.picks.push({ mapId: b?.mapId, via: b?.via, recipe: b?.recipe ?? null }); return b?.mapId === SONG && ready !== null ? json(200, { state: 'done', counted: false, ...ident }) : json(404, {}); }
  return json(404, {});
});

await page.goto(URL0, { waitUntil: 'load', timeout: 90000 });

// ---- the athlete's part -------------------------------------------------------
const ev = (fn, a) => page.evaluate(fn, a);
const wait = (fn, a, t = 60000) => page.waitForFunction(fn, a, { timeout: t, polling: 100 });
const button = (n, v) => ev(([n, v]) => window.__xrDevice.controllers.right.updateButtonValue(n, v), [n, v]);
async function select(key) {
  const hit = await (await wait((key) => {
    const x = window.__integration, m = x.menu;
    if (!x.round5.kit) return false;
    const p = [...x.round5.kit.items].find((p) => p.key === key && p.alive && !p.removing && !p.hidden);
    if (m.moving || !p?.target?.live || p.disabled || p.show < 0.99 || p.want !== 1) return false;
    if (m.xr.active) return { id: p.id };
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    const t = m.context.camera.camera.worldToScreen(p.root.getPosition()), r = m.hands.targetsOnScreen()[p.id];
    if (r && t.x >= r.left && t.x <= r.right && t.y >= r.top && t.y <= r.bottom) return { x: b.left + t.x * b.width / canvas.width, y: b.top + t.y * b.height / canvas.height };
  }, key)).jsonValue();
  if (!hit.id) return page.mouse.click(hit.x, hit.y, { delay: 100 });
  await ev((id) => { const x = window.__integration, d = window.__xrDevice, c = d.controllers.right, r = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25); const t = [...x.round5.kit.items].find((p) => p.id === id).root.getPosition();
    const dx = t.x - r.x - c.position.x, dy = t.y - r.y - c.position.y, dz = t.z - r.z - c.position.z, q = [dy, -dx, 0, Math.hypot(dx, dy, dz) - dz], n = Math.hypot(...q); c.quaternion.set(...q.map((v) => v / n)); }, hit.id);
  await wait((id) => window.__integration.menu.hands.targets.some((t) => t.name === id && t.hovered), hit.id, 10000);
  await button('trigger', 1); await page.waitForTimeout(150); await button('trigger', 0);
  await ev(() => window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0));
}
async function athlete(mode) {
  await wait(() => window.__integration?.round5?.route, null, 90000);
  const active = await ev(() => window.__integration.menu.xr.active);
  if (active) {
    await page.waitForTimeout(800);
    await select(mode === 'ar' ? 'v2-utility-surroundings' : 'v2-utility-mode');
    await wait((m) => window.__integration.menu.xr.mode === m && !window.__integration.menu.xr.starting, mode);
    return;
  }
  await wait(() => window.__integration.menu.xr.available, null, 60000);
  await select('setup-vr');
  await wait(() => window.__integration.menu.app.xr.active && !window.__integration.menu.xr.starting);
  await ev(() => { const d = window.__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
    for (const h of ['left', 'right']) { const c = d.controllers[h]; c.position.set(h === 'left' ? -0.8 : 0.8, 1.4, -0.05); c.quaternion.set(0, 0, 0, 1); } });
  await page.waitForTimeout(600);
  await ev(() => { for (const h of ['left', 'right']) window.__xrDevice.controllers[h].updateButtonValue('squeeze', 1); });
  await wait(() => window.__integration.round5.route === 'home' || window.__integration.game.getBodyCalibrationSnapshot().status === 'measured', null, 90000);
  await ev(() => { for (const h of ['left', 'right']) { const c = window.__xrDevice.controllers[h]; c.updateButtonValue('squeeze', 0); c.quaternion.set(0, 1, 0, 0); c.position.set(h === 'left' ? -0.18 : 0.18, 1.25, -0.25); } });
  await wait(() => window.__integration.round5.route === 'home' && !window.__integration.menu.moving, null, 90000);
  if (mode === 'ar') { await page.waitForTimeout(800); await athlete('ar'); }
}
const storage = () => ev(() => localStorage.getItem('aerobeat.previewChoices.v1')).catch(() => null);
report.savedChoicesBefore = await storage();
const tool = spawn(process.execPath, [path.join(W, 'vrperf.mjs'), `--session=${name}`, `--out=${path.join(W, 'rig-out')}`, ...toolArgs], {
  env: { ...process.env, VRPERF_PORT: String(port), VRPERF_ADB: path.join(W, 'offline/fake-adb.sh') } });
let text = '', chain = Promise.resolve(), signalled = false;
const shoot = async (label) => { try { const file = `${label}.png`; await page.screenshot({ path: path.join(out, file) }); report.shots.push(file); } catch {} };
const onLine = (line) => {
  console.log(line); text += line + '\n';
  const ask = /DERRICK: (?:enter|switch to) (VR|AR)/.exec(line);
  if (ask) { const mode = opt('wrong-xr', false) ? (ask[1] === 'AR' ? 'vr' : 'ar') : ask[1].toLowerCase(); chain = chain.then(() => athlete(mode)).catch((e) => console.log('rig athlete failed', e.message)); }
  const run = /---- run (\d)/.exec(line); if (run) report.run = run[1];
  if (/recording \d+ s/.test(line)) setTimeout(() => void shoot(`run${report.run}-playing`), 6000);
  if (opt('debug', false) && /Workout pressed/.test(line)) { let n = 0; const t = setInterval(async () => { try { console.log('RIGLOOP', JSON.stringify(await ev(async () => { const probe = (f) => new Promise((ok) => { let done = false; f((t) => { if (!done) { done = true; ok(Math.round(t)); } }); setTimeout(() => { if (!done) { done = true; ok('dead'); } }, 4000); }); const a = window.__integration.menu.app, x = a.xr.session; return { win: await probe((cb) => requestAnimationFrame(cb)), xr: x ? await probe((cb) => x.requestAnimationFrame(cb)) : null, appFrame: a.frame, frameReq: a.frameRequestId ?? null, probeFrames: window.__vrperf?.frames.length, samples: window.__vrperf?.samples.length, lost: a.graphicsDevice.contextLost, autoRender: a.autoRender, inUpdate: a._inFrameUpdate, hidden: document.visibilityState }; }))); console.log('RIGDBG', JSON.stringify(await ev(() => { const x = window.__integration, g = x.game.graph, s = g.gameplay.getSnapshot(), a = g.audio.getClockSnapshot(); return { route: x.round5.route, st: s.session.state, pos: s.session.timelinePositionMs, cd: s.countdown?.value, why: s.countdown?.reason, cdState: s.countdown?.state, frozen: s.countdown?.gameplayTimeFrozen, safety: s.safety, audio: [a.playing, a.positionSeconds, a.state ?? a.contextState], vis: x.menu.app.xr.session?.visibilityState, frame: x.menu.app.frame, sync: x.game.audioSyncPending, pause: s.session.pauseReason, phase: x.state?.run?.preparation?.phase, track: x.game.getBodyTrackingSnapshot?.()?.state }; }))); } catch (e) { console.log('RIGDBG err', e.message); } if (++n > 6) clearInterval(t); }, 10000); }
  if (/theme restored/.test(line)) void shoot(`run${report.run}-restored`);
  if (opt('sigint-after', null) && !signalled && line.includes(opt('sigint-after'))) { signalled = true; setTimeout(() => tool.kill('SIGINT'), 4000); }
};
for (const stream of [tool.stdout, tool.stderr]) { let buf = ''; stream.on('data', (d) => { buf += d; const parts = buf.split('\n'); buf = parts.pop(); parts.forEach(onLine); }); }
report.exit = await new Promise((ok) => tool.on('close', ok));
await chain.catch(() => {});
report.after = await ev(() => ({ probeLeft: Boolean(window.__vrperf), search: location.search, route: window.__integration?.round5?.route,
  layers: window.__integration?.menu?.app?.scene.layers.layerList.filter((l) => Object.prototype.hasOwnProperty.call(l, 'enabled')).map((l) => l.name),
  session: window.__integration?.game?.graph?.gameplay?.getSnapshot?.()?.session?.state })).catch((e) => ({ error: e.message }));
report.savedChoicesAfter = await storage();
report.toolLog = text;
writeFileSync(path.join(out, 'rig.json'), JSON.stringify(report, null, 1));
console.log('RIG', name, 'exit', report.exit, JSON.stringify(report.after), 'blocked', report.blocked.length, 'picks', report.picks.length, 'errors', report.errors.length);
await context.close();
process.exit(0);
