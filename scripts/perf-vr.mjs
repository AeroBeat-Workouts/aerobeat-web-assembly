// @ts-check
// VR frame-time profile (Quest budget check) on the real <aero-game> in an emulated Quest 3 (IWER).
// A dense Flow chart (default 8 notes/s, Expert-like) plays in Visual Test VR with the controllers
// swinging; CPU is throttled (default 4x) to approximate a mobile CPU. Per XR frame it records the
// total callback-to-callback time and the time spent in gameplay.advance, renderGameplay,
// renderRuntimePresentation, the XR HUD and the PlayCanvas render, then prints p50/p95/p99.
//   node scripts/perf-vr.mjs [--throttle=4] [--nps=8] [--seconds=12] [--budget-p95-ms=N]
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer as createViteServer } from 'vite';

const arg = (name, fallback) => { const hit = process.argv.find((a) => a.startsWith(`--${name}=`)); return hit ? Number(hit.split('=')[1]) : fallback; };
const throttle = arg('throttle', 4), nps = arg('nps', 8), seconds = arg('seconds', 12), budget = arg('budget-p95-ms', NaN);
const iwerPath = process.env.AEROBEAT_IWER ?? path.resolve('../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
assert(existsSync(iwerPath), 'IWER not found');
const iwer = readFileSync(iwerPath, 'utf8');
const vite = await createViteServer({ appType: 'spa', configFile: 'vite.config.js', logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
await vite.listen();
const url = vite.resolvedUrls?.local?.[0];
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let exitCode = 0;
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
  await page.addInitScript({ content: iwer + ';(()=>{const d=new IWER.XRDevice(IWER.metaQuest3);d.installRuntime({forceInstall:true});window.__xrDevice=d;})();' });
  await page.goto(url, { waitUntil: 'networkidle' });
  const game = page.locator('aero-game'); await game.waitFor();
  await game.evaluate(async (element, { nps, seconds }) => {
    const { installScoredPlayHarness } = await import('/scripts/fixtures/scored-play-browser-harness.js');
    const dirs = ['down', 'up', 'left', 'right'], events = [];
    for (let i = 0; i < nps * (seconds + 4); i++) events.push({ schema: 'aerobeat/resolved_content_event', version: 3, eventId: `n${i}`, centerTimestampMs: 2000 + i * 1000 / nps, sourceEventIds: [`p${i}`], appearanceColor: '#2693ff', authoredBeat: { type: 'note', hand: i % 2 ? 'right' : 'left', placement: [4, 5, 6, 7, 1, 2, 9, 10][i % 8], direction: dirs[i % 4], requiresDirection: true } });
    const harness = await installScoredPlayHarness(element, { events, mode: 'flow', songDurationMs: (seconds + 8) * 1000 });
    await harness.waitForAssets(); await harness.selectChart();
    await element.startSession('visual_test', { requireDownloaded: false });
    element.setMenuOpen(false, { freshSession: true }); await element.menuPauseTail;
    window.__vr = { element };
  }, { nps, seconds });
  await page.waitForFunction(() => window.__vr.element.graph.renderer.isXrAvailable(), null, { timeout: 8000 });
  await game.locator('[data-role="vr-button"]').click();
  await page.waitForFunction(() => window.__vr.element.graph.renderer.describe().xr.presenting, null, { timeout: 10000 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await game.evaluate((element) => {
    const s = { frames: [], display: [], advance: [], render: [], runtime: [], hud: [], pc: [], draws: [] }; window.__perf = s;
    const wrap = (obj, key, bucket) => { const f = obj[key].bind(obj); obj[key] = (...a) => { const t = performance.now(); try { return f(...a); } finally { s[bucket].at(-1).v += performance.now() - t; } }; };
    const r = element.graph.renderer, app = r.app; let last = null;
    app.xr.on('update', () => { const now = performance.now(); if (last !== null) s.frames.push(now - last); last = now; for (const k of ['display', 'advance', 'render', 'runtime', 'hud', 'pc']) s[k].push({ v: 0 }); s.draws.push(app.stats.drawCalls?.total ?? app.stats.drawCalls ?? 0); });
    wrap(element, 'runDisplayFrame', 'display'); wrap(element, 'renderGameplay', 'render'); wrap(element, 'renderRuntimePresentation', 'runtime'); wrap(element, 'syncXrHud', 'hud');
    let t0 = 0; app.on('framerender', () => { t0 = performance.now(); }); app.on('frameend', () => { if (s.pc.length) s.pc.at(-1).v += performance.now() - t0; });
  });
  if (process.env.AEROBEAT_PERF_PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); }
  // Swing both controllers continuously across the grid while the song plays.
  const start = Date.now();
  while (Date.now() - start < seconds * 1000) {
    const t = (Date.now() - start) / 1000;
    await page.evaluate((t) => { void window.__vr.element.graph.audio.seek(1 + t); const d = window.__xrDevice, y = 1.35 + 0.35 * Math.sin(t * 6), x = 0.3 * Math.cos(t * 3); d.controllers.left.position.set(-0.2 + x, y, -0.45); d.controllers.right.position.set(0.2 - x, 2.7 - y, -0.45); }, t);
    await page.waitForTimeout(50);
  }
  if (process.env.AEROBEAT_PERF_PROFILE) {
    const { profile } = await cdp.send('Profiler.stop'); const self = new Map(); const dt = profile.timeDeltas; const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    profile.samples.forEach((id, i) => { const n = byId.get(id); const key = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`; self.set(key, (self.get(key) ?? 0) + (dt[i] ?? 0)); });
    const total = [...self.values()].reduce((a, b) => a + b, 0);
    const parent = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const callers = new Map(); profile.samples.forEach((id, i) => { const n = byId.get(id); if (n.callFrame.functionName !== 'hasExactKeys' && !(n.callFrame.url.endsWith('contract-guards.js'))) return; let p = parent.get(id), chain = []; while (p && chain.length < 4) { const pn = byId.get(p); chain.push(`${pn.callFrame.functionName}:${pn.callFrame.lineNumber + 1}`); p = parent.get(p); } const k = chain.join(' < '); callers.set(k, (callers.get(k) ?? 0) + (dt[i] ?? 0)); });
    console.log('GUARD CALLERS'); for (const [k, v] of [...callers].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`${(100 * v / total).toFixed(1)}%  ${k}`);
    const inclusive = (pred) => { let sum = 0; profile.samples.forEach((id, i) => { let n = byId.get(id); for (let p = id; p; p = parent.get(p)) { if (pred(byId.get(p).callFrame)) { sum += dt[i] ?? 0; break; } } }); return +(100 * sum / total).toFixed(1); };
    const shares = { judgeAdvance: inclusive((f) => f.functionName === 'advance' && f.url.endsWith('session-coordinator.js')), renderGameplay: inclusive((f) => f.functionName === 'renderGameplay'), playcanvasRender: inclusive((f) => f.functionName === 'render' && f.url.includes('playcanvas')), idle: inclusive((f) => f.functionName === '(idle)') };
    const under = new Map(); profile.samples.forEach((id, i) => { let inAdv = false; for (let p = id; p; p = parent.get(p)) { const f = byId.get(p).callFrame; if (f.functionName === 'advance' && f.url.endsWith('session-coordinator.js')) { inAdv = true; break; } } if (!inAdv) return; const seen = new Set(); for (let p = id; p; p = parent.get(p)) { const f = byId.get(p).callFrame; const k = `${f.functionName}:${f.url.split('/').pop()}:${f.lineNumber + 1}`; if (seen.has(k)) continue; seen.add(k); under.set(k, (under.get(k) ?? 0) + (dt[i] ?? 0)); if (f.functionName === 'advance') break; } });
    console.log('INCLUSIVE UNDER ADVANCE'); for (const [k, v] of [...under].sort((a, b) => b[1] - a[1]).slice(0, 22)) console.log(`${(100 * v / total).toFixed(1)}%  ${k}`);
    console.log('CPU SHARES', JSON.stringify(shares)); globalThis.__shares = shares;
    console.log('TOP SELF TIME'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${(100 * v / total).toFixed(1)}%  ${k}`);
  }
  const result = await game.evaluate((element) => {
    const s = window.__perf, q = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? +v[Math.min(v.length - 1, Math.floor(p * v.length))].toFixed(2) : null; };
    const pct = (arr) => ({ p50: q(arr, 0.5), p95: q(arr, 0.95), p99: q(arr, 0.99), mean: +(arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)).toFixed(2) });
    const out = { frames: s.frames.length, frame: pct(s.frames) };
    for (const k of ['display', 'advance', 'render', 'runtime', 'hud', 'pc']) out[k] = pct(s[k].map((e) => e.v));
    out.advanceAndInput = pct(s.display.map((e, i) => Math.max(0, e.v - s.render[i].v - s.runtime[i].v))); out.drawCalls = pct(s.draws); out.judgements = element.graph.gameplay.getJudgements().length; out.heapMB = +(performance.memory?.usedJSHeapSize / 1e6 || 0).toFixed(1);
    out.xrFramebuffer = [element.graph.renderer.app.graphicsDevice.width, element.graph.renderer.app.graphicsDevice.height];
    return out;
  });
  result.throttle = throttle; if (globalThis.__shares) result.cpuShares = globalThis.__shares; result.nps = nps;
  console.log(JSON.stringify(result, null, 1));
  mkdirSync('.tmp', { recursive: true }); writeFileSync('.tmp/perf-vr.json', JSON.stringify(result, null, 1));
  if (Number.isFinite(budget)) { const ok = result.frame.p95 <= budget; console.log(`${ok ? 'PASS' : 'FAIL'} frame p95 ${result.frame.p95} ms <= ${budget} ms budget`); if (!ok) exitCode = 1; }
} finally { await browser.close(); await vite.close(); }
process.exit(exitCode);
