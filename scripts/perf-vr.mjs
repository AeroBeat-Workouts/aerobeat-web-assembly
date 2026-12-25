// @ts-check
// VR frame-time profile (Quest budget check) on the real <aero-game> in an emulated Quest 3 (IWER).
// A dense Flow chart (default 8 notes/s, Expert-like) plays in Visual Test VR with the controllers
// swinging; CPU is throttled (default 4x) to approximate a mobile CPU. Per XR frame it records the
// total callback-to-callback time and the time spent in gameplay.advance, renderGameplay,
// renderRuntimePresentation, the XR HUD and the PlayCanvas render, then prints p50/p95/p99.
// --mode=boxing plays a dense Boxing chart instead (straights, hooks, uppercuts, guards, walls).
// Spawn hitch: frames within 3 frames of a target's first appearance are "spawn windows"; their
// max/p99 frame time is reported, plus entities/materials/shader links created after song start
// (spawning should allocate nothing once the renderer has prewarmed its pools).
// JS heap (CDP Performance.getMetrics, after a forced GC) is reported at song start and after the run.
// --input=xr plays through "Play in VR" (input xr, controller T-pose calibration) instead of Visual Test VR.
// --bombs=1 (Flow): forces a bomb hit every 400 ms. Each XR frame gets a fresh bomb explosion and red vignette
// (frame.bombExplosions / hazardContacts injected at the renderer boundary). This is the worst case for the pooled bursts.
// --clash=1 (Flow): cross the two sabers on and off every 0.5 s, so the clash sparks start and stop repeatedly.
//   node scripts/perf-vr.mjs [--mode=flow|boxing] [--input=test|xr] [--throttle=4] [--nps=8] [--seconds=12] [--budget-p95-ms=N] [--budget-spawn-max-ms=N]
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer as createViteServer } from 'vite';

const arg = (name, fallback) => { const hit = process.argv.find((a) => a.startsWith(`--${name}=`)); return hit ? Number(hit.split('=')[1]) : fallback; };
const throttle = arg('throttle', 4), nps = arg('nps', 8), seconds = arg('seconds', 12), budget = arg('budget-p95-ms', NaN), spawnBudget = arg('budget-spawn-max-ms', NaN);
const bombs = arg('bombs', 0), clash = arg('clash', 0);
const mode = process.argv.find((a) => a.startsWith('--mode='))?.split('=')[1] ?? 'flow';
assert(mode === 'flow' || mode === 'boxing', '--mode must be flow or boxing');
const input = process.argv.find((a) => a.startsWith('--input='))?.split('=')[1] ?? 'test';
assert(input === 'test' || input === 'xr', '--input must be test (Visual Test VR) or xr (Play in VR, camera-free)');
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
  await game.evaluate(async (element, { nps, seconds, mode, input }) => {
    const { installScoredPlayHarness } = await import('/scripts/fixtures/scored-play-browser-harness.js');
    const dirs = ['down', 'up', 'left', 'right'], events = [], count = nps * (seconds + 4), at = (i) => 2000 + i * 1000 / nps;
    if (mode === 'flow') for (let i = 0; i < count; i++) events.push({ schema: 'aerobeat/resolved_content_event', version: 3, eventId: `n${i}`, centerTimestampMs: at(i), sourceEventIds: [`p${i}`], authoredBeat: { type: 'note', hand: i % 2 ? 'right' : 'left', placement: [4, 5, 6, 7, 1, 2, 9, 10][i % 8], direction: dirs[i % 4], requiresDirection: true } });
    else {
      // Dense Boxing: every punch family on both hands across the grid, a guard every 16th beat and a
      // full-height weave wall every 24th (flattened obstacle shape as in the 0.0.58 vignette check).
      const punches = ['straight_left', 'straight_right', 'hook_left', 'hook_right', 'uppercut_left', 'uppercut_right'], leftCells = [5, 4, 1, 8, 9], rightCells = [6, 7, 2, 11, 10];
      for (let i = 0; i < count; i++) {
        const id = `b${i}`, base = { schema: 'aerobeat/resolved_content_event', version: 3, eventId: id, centerTimestampMs: at(i), sourceEventIds: [`p${i}`] };
        if (i % 24 === 23) { const gridMask = [0, 1, 4, 5, 8, 9]; events.push({ ...base, intervalStartTimestampMs: at(i), intervalEndTimestampMs: at(i) + 300, type: 'weave_right', sourceGeometry: { schema: 'aerobeat/obstacle_source_geometry', version: 1, coordinateSpace: 'beatsaber_v2_legacy_obstacle', kind: 'v2_type_1', x: 0, y: 0, width: 1, height: 3 }, gameplayGeometry: { schema: 'aerobeat/obstacle_gameplay_geometry', version: 1, coordinateSpace: 'aerobeat_top_left_grid', x: 0, y: 0, width: 2, height: 3 }, gridMask, blockedCells: [...gridMask], checkpoint: { kind: 'instantaneous', freshnessMs: 150, timingWindowMs: 180, noseSafeCells: [2, 3, 6, 7, 10, 11] } }); continue; }
        if (i % 16 === 15) { events.push({ ...base, authoredBeat: { type: 'guard', guardTarget: { leftCell: 5, rightCell: 6 } } }); continue; }
        const type = punches[i % punches.length], left = type.endsWith('left');
        events.push({ ...base, authoredBeat: { type, spatialTarget: { targetCell: (left ? leftCells : rightCells)[Math.floor(i / 6) % 5], acceptedSubcells: [], sourceCell: -1 } } });
      }
    }
    const harness = await installScoredPlayHarness(element, { events, mode, songDurationMs: (seconds + 8) * 1000 });
    await harness.waitForAssets(); await harness.selectChart();
    // Fixture content has no spawn-timing reader; without the native spawn-distance override no
    // target is ever staged (the pre-boxing version of this tool measured an empty track).
    await harness.setSetup({ spawnDistanceOverrideEnabled: true, spawnDistanceOverrideWorldUnits: 20 });
    if (input === 'test') {
      await element.startSession('visual_test', { requireDownloaded: false });
      element.setMenuOpen(false, { freshSession: true }); await element.menuPauseTail;
      if (element.lastError) throw new Error(`session start failed: ${element.lastError.message}`);
    }
    window.__vr = { element };
  }, { nps, seconds, mode, input });
  await page.waitForFunction(() => window.__vr.element.graph.renderer.isXrAvailable(), null, { timeout: 8000 });
  if (input === 'test') await game.locator('[data-role="vr-button"]').click();
  else {
    // Play in VR (input "xr", the camera-free path a Quest player uses): controller T-pose -> countdown -> playing.
    const grips = (l, r) => page.evaluate(([a, b]) => { const d = window.__xrDevice; d.controllers.left.position.set(...a); d.controllers.right.position.set(...b); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [l, r]);
    await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
    await game.evaluate((element) => { void element.playInVr(); });
    await page.waitForFunction(() => window.__vr.element.graph.gameplay.getSnapshot().session?.state === 'calibrating', null, { timeout: 15000 });
    await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
    await page.waitForFunction(() => window.__vr.element.graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 15000 });
    assert.equal(await game.evaluate((element) => element.sessionInputKind), 'xr', 'Play in VR must run with input xr');
  }
  await page.waitForFunction(() => window.__vr.element.graph.renderer.describe().xr.presenting, null, { timeout: 10000 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const heapMetrics = async () => { const { metrics } = await cdp.send('Performance.getMetrics'); const m = Object.fromEntries(metrics.map((x) => [x.name, x.value])); return { jsHeapUsedMB: +(m.JSHeapUsedSize / 1e6).toFixed(1), jsHeapTotalMB: +(m.JSHeapTotalSize / 1e6).toFixed(1), nodes: m.Nodes }; };
  await cdp.send('HeapProfiler.collectGarbage'); const heapBefore = await heapMetrics();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  if (bombs) await page.evaluate(() => { window.__forceBombs = true; });
  await game.evaluate((element) => {
    const s = { frames: [], display: [], advance: [], render: [], runtime: [], hud: [], pc: [], draws: [], spawnFrame: [], seen: new Set(), alloc: { entitiesBuilt: 0, materialsCloned: 0, materialsMade: 0, feedbackGlyphs: 0, textures: 0 } }; window.__perf = s;
    const wrap = (obj, key, bucket) => { const f = obj[key].bind(obj); obj[key] = (...a) => { const t = performance.now(); try { return f(...a); } finally { s[bucket].at(-1).v += performance.now() - t; } }; };
    const r = element.graph.renderer, app = r.app; let last = null;
    app.xr.on('update', () => { const now = performance.now(); if (last !== null) s.frames.push(now - last); last = now; for (const k of ['display', 'advance', 'render', 'runtime', 'hud', 'pc']) s[k].push({ v: 0 }); s.draws.push(app.stats.drawCalls?.total ?? app.stats.drawCalls ?? 0); s.spawnFrame.push(false); });
    // Spawn detection: a target (icon/obstacle) id first rendered in this frame marks it as a spawn frame.
    const render = r.renderGameplayScene.bind(r);
    r.renderGameplayScene = (...a) => { const out = render(...a); for (const o of r.lastModel?.objects ?? []) if ((o.kind === 'icon' || o.kind === 'obstacle') && o.targetId && !s.seen.has(o.targetId)) { s.seen.add(o.targetId); if (s.spawnFrame.length) s.spawnFrame[s.spawnFrame.length - 1] = o.kind; } return out; };
    // Allocation counters: anything these record after song start is per-spawn allocation.
    const count = (key, bucket) => { const f = r[key].bind(r); r[key] = (...a) => { s.alloc[bucket]++; return f(...a); }; };
    count('cloneAssetMaterials', 'entitiesBuilt'); count('makeMaterial', 'materialsMade'); count('createFeedbackGlyph', 'feedbackGlyphs');
    const clone = r.cloneAssetMaterials; r.cloneAssetMaterials = (entity) => { s.alloc.materialsCloned += entity.findComponents?.('render')?.reduce((n, c) => n + (c.meshInstances?.length ?? 0), 0) ?? 0; return clone(entity); };
    const tex = r.feedbackTextureFor.bind(r); r.feedbackTextureFor = (text) => { const had = r.feedbackTextures.has(text); const t = tex(text); if (!had) s.alloc.textures++; return t; };
    // Per-frame PlayCanvas work: material.update() calls and shader-variant (re)builds.
    const stdProto = r.playcanvas.StandardMaterial.prototype; s.builtPerFrame = []; s.matUpdates = []; s.variantBuilds = []; s.linksPerFrame = [];
    s.ms = { variant: [], acquire: [], update: [] };
    const timed = (obj, key, bucket, counter) => { const f = obj[key]; obj[key] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { if (s.ms[bucket].length) s.ms[bucket][s.ms[bucket].length - 1] += performance.now() - t; if (counter && counter.length) counter[counter.length - 1]++; } }; };
    timed(stdProto, 'update', 'update', s.matUpdates); timed(stdProto, 'getShaderVariant', 'variant', s.variantBuilds);
    for (const key of ['acquireAssetEntity', 'acquireAftermathAssetEntity', 'acquireFeedbackEntity', 'acquireColliderOverlayEntity', 'stageBoxingColliderWire']) timed(r, key, 'acquire', null);
    app.xr.on('update', () => { s.builtPerFrame.push(s.alloc.entitiesBuilt + s.alloc.feedbackGlyphs + s.alloc.materialsMade); s.matUpdates.push(0); s.variantBuilds.push(0); for (const k in s.ms) s.ms[k].push(0); s.linksPerFrame.push(app.graphicsDevice._shaderStats.linked); });
    const nodes = () => { let n = 0; const walk = (e) => { n++; for (const c of e.children) walk(c); }; walk(app.root); return n; };
    s.start = { nodes: nodes(), shaders: { ...app.graphicsDevice._shaderStats }, shaderCount: app.graphicsDevice.shaders.length }; s.nodes = nodes;
    wrap(element, 'runDisplayFrame', 'display'); wrap(element, 'renderGameplay', 'render'); wrap(element, 'renderRuntimePresentation', 'runtime'); wrap(element, 'syncXrHud', 'hud');
    s.bombs = 0; s.clashFrames = 0; s.explosionFrames = 0;
    if (window.__forceBombs) { const inner = r.renderGameplayScene; r.renderGameplayScene = (frame, ...rest) => { const now = Number(frame?.nowMs); if (Number.isFinite(now) && now > 0) { const k = Math.floor(now / 400), list = []; for (const j of [k, k - 1]) if (j >= 0) list.push({ eventId: `forced-bomb-${j}`, atMs: j * 400, cell: [5, 6, 1, 10][j % 4], beatCenterMs: j * 400 + 30 }); s.bombs = Math.max(s.bombs, k + 1); frame = { ...frame, bombExplosions: list, hazardContacts: list.map(({ eventId, atMs }) => ({ eventId, atMs })) }; } const out = inner(frame, ...rest); if ((r.lastModel?.objects ?? []).some((o) => o.kind === 'bomb_explosion')) s.explosionFrames++; return out; }; }
    if (typeof r.saberClashActive === 'function') app.xr.on('update', () => { if (r.saberClashActive()) s.clashFrames++; });
    let t0 = 0; app.on('framerender', () => { t0 = performance.now(); }); app.on('frameend', () => { if (s.pc.length) s.pc.at(-1).v += performance.now() - t0; });
  });
  if (process.env.AEROBEAT_PERF_PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); }
  // Swing both controllers continuously across the grid while the song plays.
  const start = Date.now(); let shots = 0;
  while (Date.now() - start < seconds * 1000) {
    const t = (Date.now() - start) / 1000;
    const clashOn = Boolean(clash);
    await page.evaluate(([t, clashOn]) => { void window.__vr.element.graph.audio.seek(1 + t); const d = window.__xrDevice, y = 1.35 + 0.35 * Math.sin(t * 6), x = 0.3 * Math.cos(t * 3); d.controllers.left.position.set(-0.2 + x, y, -0.45); d.controllers.right.position.set(0.2 - x, 2.7 - y, -0.45); if (clashOn && Math.floor(t * 2) % 2 === 0) { d.controllers.left.position.set(-0.15, 1.3, -0.3); d.controllers.right.position.set(0.15, 1.3, -0.3); d.controllers.left.quaternion.set(0, -0.2588, 0, 0.9659); d.controllers.right.quaternion.set(0, 0.2588, 0, 0.9659); } else { d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); } }, [t, clashOn]);
    // AEROBEAT_PERF_SHOTS=dir: three PNGs of the emulated headset view during the run (review evidence).
    if (process.env.AEROBEAT_PERF_SHOTS && shots < 3 && t > 2 + shots * 2.6) { mkdirSync(process.env.AEROBEAT_PERF_SHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.AEROBEAT_PERF_SHOTS, `shot-${shots}.png`) }); shots++; }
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
    const spawnShares = Object.fromEntries(['acquireAssetEntity', 'acquireAftermathAssetEntity', 'instantiateRenderEntity', 'cloneAssetMaterials', 'acquireFeedbackEntity', 'feedbackTextureFor', 'applyAssetAppearance', 'updateSceneObjects', 'getShaderVariant', 'updatePassShader', 'buildGameplaySceneModel', 'renderGameplayScene', 'collectGarbage', '(garbage collector)'].map((name) => [name, inclusive((f) => f.functionName === name)]));
    console.log('SPAWN SHARES', JSON.stringify(spawnShares));
    console.log('CPU SHARES', JSON.stringify(shares)); globalThis.__shares = shares;
    console.log('TOP SELF TIME'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${(100 * v / total).toFixed(1)}%  ${k}`);
  }
  const result = await game.evaluate((element) => {
    const s = window.__perf, q = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? +v[Math.min(v.length - 1, Math.floor(p * v.length))].toFixed(2) : null; };
    const pct = (arr) => ({ p50: q(arr, 0.5), p95: q(arr, 0.95), p99: q(arr, 0.99), mean: +(arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)).toFixed(2) });
    const out = { frames: s.frames.length, frame: pct(s.frames), frameMax: +Math.max(...s.frames).toFixed(2), forcedBombs: s.bombs, explosionFrames: s.explosionFrames, clashFrames: s.clashFrames, bombExplosionDiagnostics: element.graph.renderer.describe().sceneVisuals?.bombExplosions ?? null };
    for (const k of ['display', 'advance', 'render', 'runtime', 'hud', 'pc']) out[k] = pct(s[k].map((e) => e.v));
    out.advanceAndInput = pct(s.display.map((e, i) => Math.max(0, e.v - s.render[i].v - s.runtime[i].v))); out.drawCalls = pct(s.draws); out.judgements = element.graph.gameplay.getJudgements().length; out.heapMB = +(performance.memory?.usedJSHeapSize / 1e6 || 0).toFixed(1);
    out.xrFramebuffer = [element.graph.renderer.app.graphicsDevice.width, element.graph.renderer.app.graphicsDevice.height];
    // The game's XR listener runs before the probe's, so a spawn staged in XR frame N marks spawnFrame[N-2]
    // while that frame's staging + PlayCanvas render lands in frames[N-1]; the window covers it and the next frame.
    const spawnIdx = new Set(); s.spawnFrame.forEach((spawn, i) => { if (spawn) for (let k = i; k <= i + 2; k++) if (k < s.frames.length) spawnIdx.add(k); });
    const spawnFrames = [...spawnIdx].map((i) => s.frames[i]), other = s.frames.filter((_, i) => !spawnIdx.has(i));
    const r0 = element.graph.renderer, app = r0.app, sh = app.graphicsDevice._shaderStats;
    out.spawn = { targetsSeen: s.seen.size, spawnFrameCount: s.spawnFrame.filter(Boolean).length, windowFrames: spawnFrames.length, max: spawnFrames.length ? +Math.max(...spawnFrames).toFixed(2) : null, ...pct(spawnFrames), nonSpawn: { max: other.length ? +Math.max(...other).toFixed(2) : null, ...pct(other) } };
    out.spawn.worst = [...spawnIdx].sort((a, b) => s.frames[b] - s.frames[a]).slice(0, 5).map((i) => ({ frame: i, ms: +s.frames[i].toFixed(1), spawned: s.spawnFrame[i - 1] || s.spawnFrame[i] || s.spawnFrame[i - 2], matUpdates: s.matUpdates[i + 1], variantBuilds: s.variantBuilds[i + 1], links: (s.linksPerFrame[i + 2] ?? sh.linked) - s.linksPerFrame[i + 1], built: (s.builtPerFrame[i + 2] ?? 0) - s.builtPerFrame[i + 1], variantMs: +(s.ms.variant[i + 1] ?? 0).toFixed(1), acquireMs: +(s.ms.acquire[i + 1] ?? 0).toFixed(1), updateMs: +(s.ms.update[i + 1] ?? 0).toFixed(1) }));
    const avg = (a) => +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(1);
    out.perFrame = { variantMs: avg(s.ms.variant), acquireMs: avg(s.ms.acquire), acquireMsMax: +Math.max(...s.ms.acquire).toFixed(1), variantMsMax: +Math.max(...s.ms.variant).toFixed(1), matUpdates: avg(s.matUpdates), variantBuilds: avg(s.variantBuilds), matUpdatesMax: Math.max(...s.matUpdates), variantBuildsMax: Math.max(...s.variantBuilds) };
    out.pools = { asset: Object.fromEntries([...r0.assetPools].map(([k, v]) => [k, v.length])), aftermath: Object.fromEntries([...r0.aftermathAssetPools].map(([k, v]) => [k, v.length])), feedback: r0.feedbackPool.length, primitive: r0.pool.length };
    out.allocAfterStart = { ...s.alloc, sceneNodesAdded: s.nodes() - s.start.nodes, shadersLinked: sh.linked - s.start.shaders.linked, shaderCompileMs: +(sh.compileTime - s.start.shaders.compileTime).toFixed(1), shaderNames: app.graphicsDevice.shaders.slice(s.start.shaderCount).map((x) => x.name).slice(0, 12) };
    return out;
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await cdp.send('HeapProfiler.collectGarbage');
  result.heap = { atSongStart: heapBefore, afterSong: await heapMetrics() };
  result.mode = mode; result.input = input; result.bombs = bombs; result.clash = clash; result.throttle = throttle; if (globalThis.__shares) result.cpuShares = globalThis.__shares; result.nps = nps;
  console.log(JSON.stringify(result, null, 1));
  mkdirSync('.tmp', { recursive: true }); writeFileSync(`.tmp/perf-vr-${mode}${input === 'xr' ? '-xr' : ''}${bombs ? '-bombs' : ''}${clash ? '-clash' : ''}.json`, JSON.stringify(result, null, 1));
  if (Number.isFinite(budget)) { const ok = result.frame.p95 <= budget; console.log(`${ok ? 'PASS' : 'FAIL'} frame p95 ${result.frame.p95} ms <= ${budget} ms budget`); if (!ok) exitCode = 1; }
  if (Number.isFinite(spawnBudget)) { const ok = result.spawn.max !== null && result.spawn.max <= spawnBudget; console.log(`${ok ? 'PASS' : 'FAIL'} spawn-window max frame ${result.spawn.max} ms <= ${spawnBudget} ms budget (${result.spawn.spawnFrameCount} spawns)`); if (!ok) exitCode = 1; }
} finally { await browser.close(); await vite.close(); }
process.exit(exitCode);
