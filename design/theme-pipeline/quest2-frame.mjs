// Emulated Quest 2 frame-time gate (theme kit checklist line 14; plan 2026-12-01-theme-kit.md).
// An EMULATION, not a headset measurement: read README.md ("Quest 2 frame gate") for what it does
// and does not tell you.
//
//   node design/theme-pipeline/quest2-frame.mjs <url | theme-repo-dir | review-copy-dir> [options]
//     --cpu-rate N     CDP CPU throttle rate (default: per host CPU from CPU_RATE below, JetStream 2 calibration, README)
//     --gpu-factor N   multiply measured GPU time by N (default: from the renderer string, GPU_TFLOPS below)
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
//                submission), in a pass with the CPU throttled;
//   gpuMs        GPU time of a frame (EXT_disjoint_timer_query_webgl2 TIME_ELAPSED around it), in a
//                separate pass with the CPU unthrottled (under throttling the timer would also count
//                the GPU waiting for commands), or without the extension the frame interval (upper bound);
//   gpuMsScaled  gpuMs x gpu-factor (Quest 2 GPU class);
//   frameMs      max(cpuMs p95, gpuMsScaled p95): Quest 2 runs a frame's CPU and GPU work in parallel
//                (pipelined), so the slower of the two sets the frame time.
// Pass when frameMs over every view is within the budget.
import { launchGpu, target, openXr, enterVr, look, pct, round, arg, positional, QUEST2 } from './lib.mjs';
import { writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { hostname, cpus } from 'node:os';

let budgetMs = 13.9;
try { ({ themeKitQuest2Budget: { frameMs: budgetMs } } = await import('../../../aerobeat-web-contracts-theme-kit/src/theme-kit-contracts.js')); } catch {
  try { ({ themeKitQuest2Budget: { frameMs: budgetMs } } = await import('../../../aerobeat-web-contracts/src/theme-kit-contracts.js')); } catch { /* plan number */ }
}
const [where] = positional();
if (!where) { console.error('usage: node quest2-frame.mjs <url | theme dir> [--cpu-rate N] [--gpu-factor N] [--seconds S] [--out FILE]'); process.exit(2); }
// CPU throttle rate per host CPU, from calibration/jetstream2.mjs (README "CPU throttle rate").
// Node reports "unknown" for Arm CPUs (DGX Spark), so fall back to lscpu's model names there.
let cpuModel = cpus()[0]?.model ?? '';
if (!cpuModel || cpuModel === 'unknown') cpuModel = [...new Set(String(spawnSync('lscpu').stdout ?? '').split('\n').filter((l) => /^Model name:/.test(l)).map((l) => l.split(':')[1].trim()))].join(' + ') || cpuModel;
const CPU_RATE = [[/Ryzen Z1 Extreme/i, 2], [/i7-12700/i, 10], [/Cortex-X925/i, 8]];
const cpuRate = Number(arg('--cpu-rate', (CPU_RATE.find(([re]) => re.test(cpuModel)) ?? [null, 2])[1]));
// FP32 throughput (TFLOPS) of the GPUs we measure on, against Quest 2's Adreno 650 (about 1.2 TFLOPS
// at 587 MHz). The factor is measuring GPU / Adreno 650: GPU time measured here x factor = Quest 2 class.
// Radeon 780M: 8.9 counted with RDNA 3 dual-issue (4.15 single-issue); the dual-issue figure is the strict end.
// RTX 3080: 29.8 (8704 CUDA cores x 2 x 1.71 GHz boost). README "GPU factor" explains the limits.
// GB10 (DGX Spark, Blackwell): 29.5 (6144 CUDA cores x 2 x 2.4 GHz boost, NVIDIA GB10 whitepaper; NVIDIA quotes ~31).
const ADRENO_650 = 1.2;
const GPU_TFLOPS = [[/RTX 3080/i, 29.8, 'NVIDIA GeForce RTX 3080', 1710], [/\bGB10\b/i, 29.5, 'NVIDIA GB10', 2400], [/780M|Radeon.*(Graphics|gfx1103)|RADV PHOENIX/i, 8.9, 'AMD Radeon 780M', 2700]];
// GPU clock during the GPU pass (NVIDIA: nvidia-smi). A desktop GPU drawing a light scene at 60 Hz drops
// to an idle power state (RTX 3080: P8, 210 MHz), which makes every frame look ~8x slower than at boost.
// The page runs uncapped (no vsync, no frame-rate limit) so the GPU stays busy and boosts. The GPU time is
// then converted to the clock the TFLOPS figure assumes (4th column; RTX 3080 1710 MHz rated boost), up or down.
const hasNvidiaSmi = spawnSync('sh', ['-c', 'command -v nvidia-smi']).status === 0;
function sampleClock() {
  if (!hasNvidiaSmi) return { stop: async () => null };
  const p = spawn('nvidia-smi', ['--query-gpu=clocks.gr', '--format=csv,noheader,nounits', '-lms', '100']);
  const v = []; p.stdout.on('data', (d) => { for (const l of String(d).split('\n')) if (/^\d+/.test(l.trim())) v.push(Number(l)); });
  return { stop: async () => { p.kill(); return v.length ? pct(v, 0.5) : null; } };
}
const gpuFactorArg = arg('--gpu-factor');
const seconds = Number(arg('--seconds', 4));
budgetMs = Number(arg('--budget', budgetMs));
const out = arg('--out');

const VIEWS = [['N', 0], ['E', -90], ['S', 180], ['W', 90]];
let server = null, browser = null;
try {
  const t = await target(where); server = t.server;
  browser = await launchGpu(['--disable-gpu-vsync', '--disable-frame-rate-limit']);
  const errors = [];
  const page = await openXr(browser, t.url, { errors });
  const renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
  const software = /llvmpipe|swiftshader|software|lavapipe/i.test(renderer);
  const known = GPU_TFLOPS.find(([re]) => re.test(renderer));
  if (!software && !known && !gpuFactorArg) throw new Error(`unknown GPU "${renderer}": add its FP32 TFLOPS to GPU_TFLOPS or pass --gpu-factor`);
  const gpuFactor = gpuFactorArg ? Number(gpuFactorArg) : known ? Number((known[1] / ADRENO_650).toFixed(2)) : 1;
  const gpuFactorFrom = gpuFactorArg ? 'command line' : known ? `${known[2]} ${known[1]} TFLOPS / Adreno 650 ${ADRENO_650} TFLOPS` : 'software renderer (none)';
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
    const P = window.__q2 = { on: false, cpu: [], gpu: [], intervals: [], draws: [], pending: [], last: 0, ext: Boolean(ext), q: null, start: 0 };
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
      P.draws.push(app.stats.drawCalls.total);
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
  // Two passes per view. GPU time is measured with the CPU unthrottled: a timer query counts elapsed GPU
  // time between its begin and end, so under CPU throttling it would include the GPU waiting for slow
  // command submission. CPU time is measured in a second pass with the CPU throttled.
  const measure = async (rate) => {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await page.waitForTimeout(1200);              // settle (texture uploads, menu motion, GPU clock ramp) before measuring
    const clock = rate === 1 ? sampleClock() : null;
    await page.evaluate(() => { const P = window.__q2; P.cpu = []; P.gpu = []; P.intervals = []; P.draws = []; P.last = 0; P.start = 0; P.on = true; });
    // at least `seconds`, and on until 30 frames (capped at 60 s), so a slow view still has a p95
    const t0 = Date.now();
    await page.waitForTimeout(seconds * 1000);
    while (Date.now() - t0 < 60000 && (await page.evaluate(() => window.__q2.cpu.length)) < 30) await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const P = window.__q2; P.on = false; return { cpu: P.cpu, gpu: P.gpu, intervals: P.intervals, draws: P.draws }; });
    r.clockMHz = clock ? await clock.stop() : null;
    return r;
  };
  const views = [];
  for (const [name, yaw] of VIEWS) {
    await look(page, yaw, 0);
    const g = await measure(1), c = await measure(cpuRate);
    let gpu = timer && g.gpu.length ? g.gpu : g.intervals;      // no timer queries: the frame interval bounds GPU time
    const ref = known?.[3], clockScale = ref && g.clockMHz ? g.clockMHz / ref : 1;
    if (clockScale !== 1) gpu = gpu.map((x) => x * clockScale);  // time the same work would take at the clock the TFLOPS figure assumes
    const cpuP95 = pct(c.cpu, 0.95), gpuScaledP95 = pct(gpu, 0.95) * gpuFactor;
    views.push({
      view: name, framesCpu: c.cpu.length, framesGpu: gpu.length,
      cpuMsP95: round(cpuP95), cpuMsMedian: round(pct(c.cpu, 0.5)),
      gpuMsP95: round(pct(gpu, 0.95), 3), gpuMsMedian: round(pct(gpu, 0.5), 3), gpuMsScaledP95: round(gpuScaledP95),
      frameMsP95: round(Math.max(cpuP95, gpuScaledP95)),
      gpuClockMHz: g.clockMHz, gpuClockScale: round(clockScale, 3), intervalMsMedianUnthrottled: round(pct(g.intervals, 0.5)),
      intervalMsMedianThrottled: round(pct(c.intervals, 0.5)), drawCalls: Math.max(0, ...c.draws),
      _cpu: c.cpu, _gpu: gpu,
    });
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const all = (k) => views.flatMap((v) => v[k]);
  const cpuMs = round(pct(all('_cpu'), 0.95)), gpuMsScaled = round(pct(all('_gpu'), 0.95) * gpuFactor);
  const frameMs = cpuMs === null || gpuMsScaled === null ? null : Math.max(cpuMs, gpuMsScaled);
  for (const v of views) { delete v._cpu; delete v._gpu; }
  const pass = !software && frameMs !== null && frameMs <= budgetMs && errors.length === 0;
  const result = {
    tool: 'quest2-frame', url: t.url, emulated: true, host: hostname(), cpu: cpuModel,
    device: `IWER metaQuest2 stereo, framebuffer ${fb ? fb.join('x') : '?'} (Quest 2 eye buffer ${QUEST2.eyeWidth}x${QUEST2.eyeHeight} x2), ${QUEST2.hz} Hz budget`,
    renderer, gpuTimer: timer ? 'EXT_disjoint_timer_query_webgl2' : 'frame interval (upper bound)',
    cpuThrottleRate: cpuRate, gpuFactor, gpuFactorFrom,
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
