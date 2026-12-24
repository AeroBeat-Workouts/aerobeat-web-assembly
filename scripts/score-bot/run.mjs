// Score bot proof driver (test-only, SYNTHETIC fixtures, IWER Quest 3, SwiftShader).
// node scripts/score-bot/run.mjs <dist> <out> <flow|boxing|mixed> <grade S|A+|A|B|C|D|E|F> [kept|lost]
// Env: INPUT=webcam (fake MediaPipe pose; needs AEROBEAT_E2E_CAMERA_Y4M) else IWER VR; FIX_DIR (bundle.json + source.zip), IWER (iwer.min.js), AB_PORT.
// Plays the fixture song to Results with the score bot and records the game's own grade.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { planOutcome } from './plan.mjs';
import { installScoreBot as installVrBot, readScoreBot, stopScoreBot } from './vr-actor.mjs';
import { FAKE_VISION_BUNDLE, installWebcamPoseSource, installWebcamScoreBot } from './webcam-actor.mjs';
const [dist, out, MODE, GRADE, FEVER] = process.argv.slice(2), kind = process.env.INPUT === 'webcam' ? 'flat' : 'vr'; mkdirSync(out, { recursive: true });
assert(['flow', 'boxing', 'mixed'].includes(MODE) && GRADE, 'usage: <dist> <out> <flow|boxing|mixed> <grade> [kept|lost]');
const FIX = process.env.FIX_DIR;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', glb: 'model/gltf-binary', ktx2: 'image/ktx2', svg: 'image/svg+xml', woff2: 'font/woff2', task: 'application/octet-stream', bin: 'application/octet-stream' };
const root = path.resolve(dist);
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://l').pathname; const rel = decodeURIComponent(p.replace(/^\/review\/integration\//, '')) || 'integration.html';
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root + path.sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(readFileSync(file));
});
const PORT = Number(process.env.AB_PORT ?? 5173);
await new Promise(r => server.listen(PORT, '127.0.0.1', r));
const ORIGIN = `http://localhost:${PORT}`;
const report = { dist, mode: MODE, target: { grade: GRADE, fever: FEVER ?? null }, synthetic: 'every API answer and song is a local fixture', hosts: {}, aborted: [], api: [], marks: [], errors: [], console: [] };
const flat = kind === 'flat', y4m = process.env.AEROBEAT_E2E_CAMERA_Y4M;
const browser = await chromium.launch({ headless: true, ...(flat ? { executablePath: `${process.env.HOME}/aerobeat-review/ms-playwright/chromium-1234/chrome-linux/chrome` } : {}), args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--ignore-gpu-blocklist', '--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', ...(flat ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`] : [])] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, ...(flat ? { permissions: ['camera'] } : {}), ...(process.env.VIDEO ? { recordVideo: { dir: path.join(out, 'video'), size: { width: 1280, height: 720 } } } : {}) });
const page = await context.newPage(); const videoT0 = Date.now();
page.on('pageerror', e => report.errors.push(e.message.slice(0, 300)));
page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !m.text().startsWith('WebGL')) report.console.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
// Boxing Off accepts only a constant Boxing plan or no annotations (authored-transition-runtime.js):
// the fixture's annotations are the Mix plan, so Boxing gets the same charts with none.
const bundleJson = JSON.parse(readFileSync(path.join(FIX, 'bundle.json'), 'utf8'));
if (MODE === 'boxing') delete bundleJson.musicalVariants;
const bundle = JSON.stringify(bundleJson), zip = readFileSync(path.join(FIX, 'source.zip'));
const selected = { profile: 'selected-v1', mode: MODE, lane: 'off', knees: false }, selector = JSON.stringify(selected);
const identBase = { chartKey: 'mhk9y-local', packageSha256: 'f'.repeat(64), selectedMusicalProfile: selected };
const daily = { id: 'daily-2026-12-22', title: 'mhk9y fixture', date: '2026-12-22', themeId: null, songs: [{ provider: 'beatsaver', mapId: '1436e', title: 'Spider Dance', bpm: 115, seconds: 107 }] };
const CORS = { 'access-control-allow-origin': ORIGIN, 'access-control-allow-credentials': 'true', 'access-control-expose-headers': 'location', vary: 'Origin' };
const tally = (u, how) => { const h = report.hosts[u.host] ??= {}; h[how] = (h[how] ?? 0) + 1; };
if (flat) { await context.route('**/assets/mediapipe/vision_bundle.js', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_VISION_BUNDLE })); await page.addInitScript(installWebcamPoseSource); }
await context.route('**/*', async route => {
  const req = route.request(), url = new URL(req.url()), m = req.method();
  const stop = () => { tally(url, 'aborted'); report.aborted.push(`${m} ${req.url().slice(0, 200)}`); return route.abort(); };
  if (flat && url.pathname.endsWith('/assets/mediapipe/vision_bundle.js')) return route.fallback();
  if (url.origin === ORIGIN || url.protocol === 'data:' || url.protocol === 'blob:') { tally(url, 'local'); return route.continue(); }
  if (url.href === 'https://cdn.beatsaver.com/unit-source.zip') { tally(url, 'fixture'); return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/zip' }, body: zip }); }
  if (url.hostname !== 'api.aerobeat-workouts.com') return stop();
  tally(url, 'fixture');
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...CORS, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS' } });
  const asked = url.searchParams.get('musicalVariants'); if (asked) { report.asked = [...new Set([...(report.asked ?? []), asked])]; }
  const ident = { ...identBase, selectedMusicalProfile: asked ? JSON.parse(asked) : selected };
  const json = (status, body) => { report.api.push(`${status} ${m} ${url.pathname}`); return route.fulfill({ status, contentType: 'application/json', headers: CORS, body: typeof body === 'string' ? body : JSON.stringify(body) }); };
  if (url.pathname === '/v1/me') return json(200, { athleteId: 'synthetic-pro', tier: 'paid', roles: [], devMode: false, capture: false, ageRequired: false, friends: { handle: 'synthetic_pro', enabled: false } });
  if (url.pathname === '/v1/friends/me') return json(200, { enabled: false, handle: 'synthetic_pro' });
  if (url.pathname === '/v1/music' && m === 'GET') return json(200, { rightsAcceptedAt: '2026-12-01T00:00:00.000Z', songs: [], items: [] });
  if (url.pathname === '/v1/playlists/daily') return json(200, daily);
  if (url.pathname === '/v1/playlists') return json(200, { playlists: [] });
  if (url.pathname === '/v1/maps/beatsaver/1436e') return json(200, { ...ident, cache: 'hit', laneChangesAvailable: true });
  if (url.pathname === '/v1/maps/beatsaver/1436e/package') return json(200, bundle);
  if (m === 'POST' && url.pathname === '/v1/picks') return json(200, { state: 'done', counted: false, ...ident, stars: [2, 3, 4, 5, 6] });
  if (url.pathname.startsWith('/v1/me/')) return json(404, {});
  return stop();
});
await page.addInitScript(([flatKind, MODE_]) => { try { localStorage.setItem('aerobeat.previewChoices.v1', JSON.stringify({ mode: MODE_, lane: 'off', knees: false, modifiers: {} })); if (flatKind) localStorage.setItem('aerobeat.cameraMenuControls.v1', JSON.stringify('mouse-only')); } catch {} }, [flat, MODE]);
if (!flat) { const iwer = readFileSync(process.env.IWER, 'utf8');
  await page.addInitScript({ content: `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); d.installRuntime({forceInstall:true}); window.__xrDevice=d; })();` }); }
const ev = (fn, a) => page.evaluate(fn, a);
const wait = (fn, a, timeout = 30000) => page.waitForFunction(fn, a, { timeout, polling: 50 });
const mark = async name => { const t = await ev(() => Math.round(performance.now())); report.marks.push([name, t]); console.log(new Date().toISOString().slice(11, 19), name); };
async function point(key, timeout = 30000) {
  const hit = await (await wait(key => { const x = window.__integration, m = x.menu; const p = [...x.round5.kit.items].find(p => p.key === key && p.alive && !p.removing && !p.hidden);
    if (m.moving || !p?.target?.live || p.target.disabled || p.show < .99 || p.want !== 1) return false;
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    const t = m.context.camera.camera.worldToScreen(p.root.getPosition()), r = m.hands.targetsOnScreen()[p.id];
    if (r && t.x >= r.left && t.x <= r.right && t.y >= r.top && t.y <= r.bottom) return { x: b.left + t.x * b.width / canvas.width, y: b.top + t.y * b.height / canvas.height }; }, key, timeout)).jsonValue();
  await page.mouse.move(hit.x - 6, hit.y, { steps: 2 }); await page.mouse.move(hit.x, hit.y, { steps: 4 });
  return page.mouse.click(hit.x, hit.y, { delay: 100 });
}
const button = (n, v) => ev(([n, v]) => window.__xrDevice.controllers.right.updateButtonValue(n, v), [n, v]);
async function xrSelect(key, timeout = 30000) {
  const hit = await (await wait(key => {
    const x = window.__integration, m = x.menu;
    const p = [...x.round5.kit.items].find(p => p.key === key && p.alive && !p.removing && !p.hidden);
    if (m.moving || !p?.target?.live || p.disabled || p.show < .99 || p.want !== 1) return false;
    if (m.xr.active) return { id: p.id };
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    const t = m.context.camera.camera.worldToScreen(p.root.getPosition()), r = m.hands.targetsOnScreen()[p.id];
    if (r && t.x >= r.left && t.x <= r.right && t.y >= r.top && t.y <= r.bottom) return { x: b.left + t.x * b.width / canvas.width, y: b.top + t.y * b.height / canvas.height };
  }, key, timeout)).jsonValue();
  if (!hit.id) return page.mouse.click(hit.x, hit.y, { delay: 100 });
  await ev(id => { const x = window.__integration, d = window.__xrDevice, c = d.controllers.right; const r = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + .18, h.y - .35, h.z - .25); const t = [...x.round5.kit.items].find(p => p.id === id).root.getPosition();
    const dx = t.x - r.x - c.position.x, dy = t.y - r.y - c.position.y, dz = t.z - r.z - c.position.z; const q = [dy, -dx, 0, Math.hypot(dx, dy, dz) - dz], n = Math.hypot(...q); c.quaternion.set(...q.map(v => v / n)); }, hit.id);
  await wait(id => window.__integration.menu.hands.targets.some(t => t.name === id && t.hovered), hit.id, 8000);
  await button('trigger', 1); await page.waitForTimeout(130); await button('trigger', 0);
  await ev(() => window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0));
}
const playing = () => wait(() => { if (window.__integration.state.run?.preparation?.status === 'error') throw new Error('preparation error'); const g = window.__integration.game.graph; return g.gameplay.getSnapshot().session?.state === 'playing' && g.audio.getClockSnapshot().playing; }, null, 150000).catch(async e => { report.state = await ev(() => { const x = window.__integration, g = x.game.graph, r = x.state.run, p = r?.preparation; return { route: x.round5.route, xr: x.menu.app.xr.active, visible: x.menu.app.xr.session?.visibilityState, session: g.gameplay.getSnapshot().session, countdown: g.gameplay.getSnapshot().countdown, safety: g.gameplay.getSnapshot().safety, audio: g.audio.getClockSnapshot(), prep: p && { phase: p.phase, status: p.status, message: String(p.error?.message ?? p.error ?? p.message ?? ''), all: JSON.stringify(p, (k, v) => k === 'signal' ? 0 : v instanceof Error ? v.message + ' ' + v.stack : v).slice(0, 900), needsPose: p.needsPose, op: p.operation }, run: r && { position: r.position, mode: x.state.mode, started: r.hostedStarted }, error: x.state.error ?? x.round5.error ?? null, calib: x.game.getBodyCalibrationSnapshot()?.status, tracking: x.game.getBodyTrackingSnapshot?.()?.state }; }).catch(x => String(x)); console.log('state', JSON.stringify(report.state)); throw e; });
async function journey() {
  await page.goto(`${ORIGIN}/review/integration/`, { waitUntil: 'load', timeout: 90000 });
  await wait(() => window.__integration?.round5?.route === 'setup', null, 90000); await mark('setup');
  report.tier = await ev(() => window.__integration.setApiToken('synthetic-pro-token')); assert.equal(report.tier, 'paid');
  if (flat) {
    await point('setup-webcam', 60000);
    await wait(() => { const c = window.__integration.game.getBodyTrackingSnapshot(); return c.state === 'ready' && !c.error && c.feed?.source.readyState >= 2; }, null, 120000);
    await page.waitForTimeout(2000);
    if (await ev(() => window.__integration.round5.route) !== 'home') await point('camera-continue', 60000).catch(e => console.log('camera-continue', e.message)); await page.mouse.move(1, 1);
    await wait(() => window.__integration.round5.route === 'home', null, 300000); await mark('home');
  } else {
    await wait(() => window.__integration.menu.xr.available, null, 60000);
    await xrSelect('setup-vr', 60000);
    await wait(() => window.__integration.menu.app.xr.active && window.__integration.round5.route === 'setup-vr');
    await ev(() => { const d = window.__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
      for (const h of ['left', 'right']) { const c = d.controllers[h]; c.position.set(h === 'left' ? -.8 : .8, 1.4, -.05); c.quaternion.set(0, 0, 0, 1); } });
    await page.waitForTimeout(600);
    await ev(() => { for (const h of ['left', 'right']) window.__xrDevice.controllers[h].updateButtonValue('squeeze', 1); });
    await wait(() => { const c = window.__integration.game.getBodyCalibrationSnapshot(); const saved = JSON.parse(localStorage.getItem('aerobeat.calibration.guest.v1'))?.profiles?.xr;
      return (c.source === 'xr' && c.status === 'measured' && c.fresh) || (window.__integration.round5.route === 'home' && !!saved); }, null, 60000);
    await ev(() => { for (const h of ['left', 'right']) { const c = window.__xrDevice.controllers[h]; c.updateButtonValue('squeeze', 0); c.quaternion.set(0, 1, 0, 0); c.position.set(h === 'left' ? -.18 : .18, 1.25, -.25); } });
    await wait(() => { const x = window.__integration; return x.round5.route === 'home' && !x.menu.moving; }, null, 90000); await mark('home');
    if (kind === 'ar') { await page.waitForTimeout(1500); await xrSelect('v2-utility-surroundings'); await wait(() => { const x = window.__integration, m = x.menu; return m.xr.active && !m.xr.starting && m.xr.mode === 'ar' && m.app.xr.session?.environmentBlendMode === 'alpha-blend' && x.round5.route === 'home' && !m.moving; }, null, 60000); await mark('ar-home'); }
  }
  await wait(() => { const x = window.__integration, p = x.content?.playlistOfTheDay; return x.round5.route === 'home' && !x.menu.moving && p?.source !== 'loading' && p?.maps?.length > 0; }, null, 120000);
  await page.waitForTimeout(1500);
  if (flat) await point('v2-hero'); else await xrSelect('v2-hero');
  await wait(() => window.__integration.round5.route === 'preview' && !window.__integration.menu.moving, null, 90000); await mark('preview');
  await page.waitForTimeout(2000);
  if (flat) { await page.mouse.move(4, 716); await point('preview-workout-cta'); } else await xrSelect('preview-workout-cta');
  await mark('start-pressed');
}
try {
  await journey();
  await wait(() => { const x = window.__integration, p = x.state.run?.preparation; if (p?.status === 'error') throw new Error('preparation error: ' + String(p.error?.message ?? p.error ?? p.message ?? p.phase)); return ['countdown', 'playing'].includes(x.game.graph.gameplay.getSnapshot().session?.state); }, null, 150000)
    .catch(async e => { report.prep = await ev(() => { const p = window.__integration.state.run?.preparation; return p && JSON.stringify(p, (k, v) => k === 'signal' ? 0 : v instanceof Error ? v.message + ' ' + v.stack : v).slice(0, 2000); }).catch(String); console.log('prep', report.prep); throw e; });
  report.botStart = await ev(flat ? installWebcamScoreBot : installVrBot, { target: report.target, planSource: planOutcome.toString(), log: true });
  console.log('bot', JSON.stringify(report.botStart));
  await playing(); await mark('PLAYING');
  const t0 = Date.now();
  while (true) {
    const s = await ev(() => { const x = window.__integration, g = x.game.graph; return { route: x.round5.route, mode: x.state.mode, session: g.gameplay.getSnapshot().session?.state, pos: g.audio.getClockSnapshot().positionSeconds, result: !!x.state.lastResult }; });
    if (s.route === 'results' && s.result) break;
    if (Date.now() - t0 > 400000) throw new Error('no Results after 400 s: ' + JSON.stringify(s));
    if ((Date.now() - t0) % 20000 < 2100) console.log('progress', JSON.stringify(s), JSON.stringify((await ev(readScoreBot))?.planned));
    await page.waitForTimeout(2000);
  }
  await mark('results');
  report.bot = await ev(stopScoreBot).catch(() => null) ?? report.bot;
  await page.waitForTimeout(2500);
  report.input = kind;
  report.result = await ev(() => { const r = window.__integration.state.lastResult, w = r.workout; return { end: r.end, hits: r.songs?.[0]?.hits, misses: r.songs?.[0]?.misses, score: r.score,
    workout: w && { grade: w.grade, accuracy: w.accuracy, perfect: w.perfect, complete: w.complete, feverShare: w.feverShare, feverAward: w.feverAward, bombs: w.bombs, walls: w.walls,
      songs: w.songs.map(s => ({ grade: s.grade, accuracy: s.accuracy, hits: s.hits, misses: s.misses, keptFever: s.keptFever, feverShare: s.feverShare, bombs: s.bombs, walls: s.walls })) } }; });
  await page.screenshot({ path: path.join(out, 'results.png') });
  const w = report.result.workout, want = GRADE === 'F' ? 'E' : GRADE;
  report.check = { gradeMatches: w?.grade === want, feverMatches: FEVER ? (FEVER === 'kept') === (w?.feverAward === true) : null };
  report.passed = report.check.gradeMatches && report.check.feverMatches !== false;
  console.log('RESULT', JSON.stringify({ target: report.target, result: report.result.workout && { grade: w.grade, accuracy: +w.accuracy.toFixed(2), feverShare: w.feverShare, feverAward: w.feverAward }, plan: report.bot?.plan && { hits: report.bot.plan.hits, total: report.bot.plan.total, accuracy: report.bot.plan.accuracy, feverShare: report.bot.plan.feverShare }, planned: report.bot?.planned, passed: report.passed }));
} catch (e) { report.failure = String(e).slice(0, 500); console.error('FAIL', report.failure); report.bot ??= await ev(readScoreBot).catch(() => null); await page.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {}); }
finally {
  writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  await context.close(); await browser.close(); server.close();
  process.exit(report.passed ? 0 : 1);
}
