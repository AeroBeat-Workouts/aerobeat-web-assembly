// Emulated Quest 2 frame-time gate (theme kit checklist line 14; plan 2026-12-01-theme-kit.md).
// An EMULATION, not a headset measurement: read README.md ("Quest 2 frame gate") for what it does
// and does not tell you.
//
//   node design/theme-pipeline/quest2-frame.mjs <url | theme-repo-dir | review-copy-dir> [options]
//     --cpu-rate N     CDP CPU throttle rate (default 2: JetStream 2 calibration, README)
//     --gpu-factor N   multiply measured GPU time by N (default 7.4: Radeon 780M / Adreno 650 FP32, README)
//     --seconds S      seconds measured per view (default 4; continues to 30 frames, at most 60 s)
//     --budget MS      frame budget (default 13.9 = 72 Hz, from the theme kit contract when present)
//     --out FILE       also write the JSON result to FILE
//     --allow-software run on a software renderer anyway (harness testing only; never a gate result)
//   Exit 0 when frameMs p95 <= budget, 1 when over, 2 on a harness error, 3 when the renderer is
//   software (llvmpipe/SwiftShader: no real GPU, e.g. a sandbox without /dev/dri): no verdict.
//
// What it does: Chromium on the real GPU (ANGLE/Vulkan), IWER emulating a Meta Quest 2 in stereo at
// the Quest 2 eye-buffer size (1832x1920 per eye, both eyes in one 3664x1920 framebuffer), CPU
// throttled with Emulation.setCPUThrottlingRate. In VR it looks N (menu in view), E, S and W and
// for each frame records:
//   cpuMs        main-thread time from PlayCanvas frameupdate to frameend (scene update + render
//                submission), under CPU throttling;
//   gpuMs        GPU time of the same frame (EXT_disjoint_timer_query_webgl2 TIME_ELAPSED around
//                the frame), or, without the extension, the frame interval as an upper bound;
//   gpuMsScaled  gpuMs x gpu-factor (Quest 2 GPU class);
//   frameMs      max(cpuMs, gpuMsScaled): Quest 2 runs CPU and GPU work of a frame in parallel
//                (pipelined), so the slower of the two sets the frame time.
// Pass when the p95 of frameMs over every view is within the budget.
import { launchGpu, target, openXr, enterVr, look, pct, round, arg, positional, QUEST2 } from './lib.mjs';
import { writeFileSync } from 'node:fs';

let budgetMs = 13.9;
try { ({ themeKitQuest2Budget: { frameMs: budgetMs } } = await import('../../../aerobeat-web-contracts-theme-kit/src/theme-kit-contracts.js')); } catch {
  try { ({ themeKitQuest2Budget: { frameMs: budgetMs } } = await import('../../../aerobeat-web-contracts/src/theme-kit-contracts.js')); } catch { /* plan number */ }
}
const [where] = positional();
if (!where) { console.error('usage: node quest2-frame.mjs <url | theme dir> [--cpu-rate N] [--gpu-factor N] [--seconds S] [--out FILE]'); process.exit(2); }
const cpuRate = Number(arg('--cpu-rate', 2));
const gpuFactor = Number(arg('--gpu-factor', 7.4));
const seconds = Number(arg('--seconds', 4));
budgetMs = Number(arg('--budget', budgetMs));
const out = arg('--out');

const VIEWS = [['N', 0], ['E', -90], ['S', 180], ['W', 90]];
let server = null, browser = null;
try {
  const t = await target(where); server = t.server;
  browser = await launchGpu();
  const errors = [];
  const page = await openXr(browser, t.url, { errors });
  const renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
  const software = /llvmpipe|swiftshader|software|lavapipe/i.test(renderer);
  if (software && !process.argv.includes('--allow-software')) {
    const result = { tool: 'quest2-frame', url: t.url, emulated: true, renderer, pass: null, verdict: 'cannot-measure',
      reason: 'software renderer: this process has no GPU device (needs /dev/dri; run outside the sandbox)' };
    console.log(JSON.stringify(result, null, 1));
    if (out) writeFileSync(out, JSON.stringify(result, null, 1) + '\n');
    console.error(`NO VERDICT emulated Quest 2: ${renderer} is a software renderer`);
    await browser.close(); server?.close();
    process.exit(3);
  }
  await enterVr(page);
  const fb = await page.evaluate(() => { const l = window.__menu.app.xr.session?.renderState?.baseLayer; return l ? [l.framebufferWidth, l.framebufferHeight] : null; });
  // Install the per-frame probe (GPU timer queries round each PlayCanvas frame).
  const timer = await page.evaluate(() => {
    const app = window.__menu.app, gl = app.graphicsDevice.gl;
    const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const P = window.__q2 = { on: false, cpu: [], gpu: [], intervals: [], draws: [], tris: [], pending: [], last: 0, ext: Boolean(ext), q: null, start: 0 };
    app.on('frameupdate', () => {
      if (!P.on) return;
      const now = performance.now();
      if (P.last) P.intervals.push(now - P.last);
      P.last = now; P.start = now;
      if (ext && !P.q) { P.q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, P.q); }
    });
    app.on('frameend', () => {
      if (!P.on || !P.start) return;
      P.cpu.push(performance.now() - P.start);
      P.draws.push(app.stats.drawCalls.total); P.tris.push(app.stats.frame.triangles);
      if (ext && P.q) { gl.endQuery(ext.TIME_ELAPSED_EXT); P.pending.push(P.q); P.q = null; }
      // collect finished queries (results arrive a few frames later)
      const disjoint = ext && gl.getParameter(ext.GPU_DISJOINT_EXT);
      while (P.pending.length && gl.getQueryParameter(P.pending[0], gl.QUERY_RESULT_AVAILABLE)) {
        const q = P.pending.shift(), ns = gl.getQueryParameter(q, gl.QUERY_RESULT); gl.deleteQuery(q);
        if (!disjoint) P.gpu.push(ns / 1e6);
      }
    });
    return Boolean(ext);
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
  const views = [];
  for (const [name, yaw] of VIEWS) {
    await look(page, yaw, 0);
    await page.waitForTimeout(1200);              // settle (texture uploads, menu motion) before measuring
    await page.evaluate(() => { const P = window.__q2; P.cpu = []; P.gpu = []; P.intervals = []; P.draws = []; P.tris = []; P.last = 0; P.start = 0; P.on = true; });
    // at least `seconds`, and on until 30 frames (capped at 60 s), so a slow view still has a p95
    const t0 = Date.now();
    await page.waitForTimeout(seconds * 1000);
    while (Date.now() - t0 < 60000 && (await page.evaluate(() => window.__q2.cpu.length)) < 30) await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const P = window.__q2; P.on = false; return { cpu: P.cpu, gpu: P.gpu, intervals: P.intervals, draws: P.draws, tris: P.tris }; });
    const gpu = timer && r.gpu.length ? r.gpu : r.intervals;      // no timer queries: the frame interval bounds GPU time
    const n = Math.min(r.cpu.length, gpu.length);
    const frame = [];
    for (let i = 0; i < n; i++) frame.push(Math.max(r.cpu[r.cpu.length - n + i], gpu[gpu.length - n + i] * gpuFactor));
    views.push({
      view: name, frames: r.cpu.length,
      cpuMsP95: round(pct(r.cpu, 0.95)), cpuMsMedian: round(pct(r.cpu, 0.5)),
      gpuMsP95: round(pct(gpu, 0.95), 3), gpuMsScaledP95: round(pct(gpu, 0.95) * gpuFactor), frameMsP95: round(pct(frame, 0.95)),
      intervalMsMedian: round(pct(r.intervals, 0.5)), drawCalls: Math.max(0, ...r.draws),
      _cpu: r.cpu, _gpu: gpu, _frame: frame,
    });
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const all = (k) => views.flatMap((v) => v[k]);
  const cpuMs = round(pct(all('_cpu'), 0.95)), gpuMsScaled = round(pct(all('_gpu'), 0.95) * gpuFactor), frameMs = round(pct(all('_frame'), 0.95));
  for (const v of views) { delete v._cpu; delete v._gpu; delete v._frame; }
  const pass = !software && frameMs !== null && frameMs <= budgetMs && errors.length === 0;
  const result = {
    tool: 'quest2-frame', url: t.url, emulated: true,
    device: `IWER metaQuest2 stereo, framebuffer ${fb ? fb.join('x') : '?'} (Quest 2 eye buffer ${QUEST2.eyeWidth}x${QUEST2.eyeHeight} x2), ${QUEST2.hz} Hz budget`,
    renderer, gpuTimer: timer ? 'EXT_disjoint_timer_query_webgl2' : 'frame interval (upper bound)',
    cpuThrottleRate: cpuRate, gpuFactor,
    cpuMs, gpuMsScaled, frameMs, budgetMs, pass, verdict: software ? 'software-renderer-not-a-result' : pass ? 'pass' : 'over-budget',
    views, errors,
  };
  const json = JSON.stringify(result, null, 1);
  console.log(json);
  if (out) writeFileSync(out, json + '\n');
  console.error(`${pass ? 'PASS' : 'FAIL'} emulated Quest 2: frame p95 ${frameMs} ms (cpu ${cpuMs}, gpu scaled ${gpuMsScaled}) vs ${budgetMs} ms`);
  await browser.close(); server?.close();
  process.exit(software ? 3 : pass ? 0 : 1);
} catch (e) {
  console.error('ERROR', e.stack ?? e.message);
  await browser?.close(); server?.close();
  process.exit(2);
}
