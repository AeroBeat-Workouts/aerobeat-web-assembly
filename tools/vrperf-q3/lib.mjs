// lib.mjs: pure parts shared by vrperf.mjs, report.mjs and the offline tests. No browser, no device.

export const THEME = 'frutiger-aqua';

// The six runs. `xr` is what Derrick must be in; `scale` is the ?xrscale page flag.
export const RUNS = {
  1: { name: 'aqua-menu', kind: 'menu', xr: 'vr' },
  2: { name: 'aqua-vr', kind: 'game', xr: 'vr' },
  3: { name: 'aqua-ar', kind: 'game', xr: 'ar' },
  4: { name: 'aqua-ar-hidden', kind: 'game', xr: 'ar', hideTheme: true },
  5: { name: 'aqua-vr-scale70', kind: 'game', xr: 'vr', scale: 0.7 },
  6: { name: 'aqua-vr-repeat', kind: 'game', xr: 'vr' },
};
// Run 5 first: the ?xrscale page is loaded once at the start and reloaded once to the plain page.
export const DEFAULT_ORDER = [5, 1, 2, 3, 4, 6];

// --- turn marking -------------------------------------------------------------
export const TAGS = ['turn-cue', 'mode-cue', 'after-cut', 'elsewhere'];
/** Cut times that change something, from the product's loaded timeline. */
export function cutsOf(timeline) {
  const turns = [], modes = [];
  let heading = timeline.initialHeading?.headingDegrees ?? 0, mode = timeline.initialMode;
  for (const c of timeline.headingTransitions ?? []) { if (c.headingDegrees !== heading) turns.push(c.cutTimeMs); heading = c.headingDegrees; }
  for (const c of timeline.modeTransitions ?? []) { if (c.mode !== mode) modes.push(c.cutTimeMs); mode = c.mode; }
  return { turns, modes };
}
/** turn-cue = 600 ms before a turn, mode-cue = 2400 ms before a mode switch, after-cut = 400 ms after either. */
export function tagAt({ turns, modes }, songMs) {
  if (turns.some((t) => songMs >= t - 600 && songMs < t)) return 'turn-cue';
  if (modes.some((t) => songMs >= t - 2400 && songMs < t)) return 'mode-cue';
  if ([...turns, ...modes].some((t) => songMs >= t && songMs < t + 400)) return 'after-cut';
  return 'elsewhere';
}

// --- statistics ---------------------------------------------------------------
export const pct = (sorted, p) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * p) - 1))] : null;
export const round = (v, n = 2) => v === null || v === undefined || Number.isNaN(v) ? null : +v.toFixed(n);
export const median = (a) => pct([...a].sort((x, y) => x - y), 0.5);
export const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
export function spread(values) {
  const s = [...values].sort((a, b) => a - b);
  return { p50: round(pct(s, 0.5)), p95: round(pct(s, 0.95)), max: round(s.at(-1) ?? null) };
}

// --- VrApi logcat -------------------------------------------------------------
// threadtime: "12-20 14:38:03.000  8100 30282 I VrApi   : FPS=18/90,..."
// epoch:      "  1797795483.123  8100 30282 I VrApi   : FPS=18/90,..."
export function parseVrApiLine(line, year = new Date().getFullYear()) {
  const m = /^\s*(?:(\d+\.\d+)|(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)\.(\d+))\s+(\d+)\s+(\d+)\s+\w\s+VrApi\s*:\s*(FPS=.*)$/.exec(line);
  if (!m) return null;
  const [, epoch, mo, d, h, mi, s, ms, pid, tid, body] = m;
  const get = (re) => { const r = re.exec(body); return r ? r.slice(1) : null; };
  const num = (re) => { const r = get(re); return r ? Number(r[0]) : null; };
  const fps = get(/^FPS=(\d+)\/(\d+)/), levels = get(/CPU\d*\/GPU=(\d+)\/(\d+),(\d+)\/(\d+)MHz/), cpu = get(/CPU%=([\d.]+)\(W([\d.]+)\)/);
  if (!fps) return null;
  return {
    // threadtime has no year or zone: read it as local time (only offline sample logs use it).
    t: epoch ? Number(epoch) : new Date(year, mo - 1, d, h, mi, s, +String(ms).padEnd(3, '0').slice(0, 3)).getTime() / 1000,
    pid: Number(pid), tid: Number(tid),
    fps: Number(fps[0]), target: Number(fps[1]),
    appGpuMs: num(/,App=([\d.]+)ms/), cpuGpuMs: num(/CPU&GPU=([\d.]+)ms/), gpuPct: num(/GPU%=([\d.]+)/),
    cpuPct: cpu ? Number(cpu[0]) : null, cpuWorstPct: cpu ? Number(cpu[1]) : null,
    cpuLevel: levels ? Number(levels[0]) : null, gpuLevel: levels ? Number(levels[1]) : null,
    cpuMHz: levels ? Number(levels[2]) : null, gpuMHz: levels ? Number(levels[3]) : null,
    layers: num(/LCnt=(\d+)/), tempC: num(/Temp=([\d.]+)C/), stale: num(/,Stale=(\d+)/), fov: num(/,Fov=(\d+)/), sf: num(/,SF=([\d.]+)/),
  };
}
export const parseVrApi = (text, year) => String(text).split('\n').map((l) => parseVrApiLine(l.replace(/\r$/, ''), year)).filter(Boolean);

/** Which pid is the Quest Browser? Several processes log VrApi (the system shell does too). */
export function pickBrowserPid(lines, names = {}) {
  const count = new Map();
  for (const l of lines) count.set(l.pid, (count.get(l.pid) ?? 0) + 1);
  const pids = [...count.keys()].sort((a, b) => count.get(b) - count.get(a));
  const named = pids.filter((p) => /oculus\.browser|chromium/i.test(names[p] ?? ''));
  if (named.length) return { pid: named[0], how: `process name ${names[named[0]]}` };
  // Without names: the system shell submits many compositor layers (LCnt 7-8), an immersive page few.
  const layers = (p) => median(lines.filter((l) => l.pid === p).map((l) => l.layers ?? 0));
  const others = pids.filter((p) => !/vrshell|shellenv|guardian|systemux/i.test(names[p] ?? '') && (names[p] || layers(p) < 6));
  if (others.length === 1) return { pid: others[0], how: 'INFERRED: the only VrApi process that does not look like the system shell' };
  return { pid: null, how: `UNKNOWN: ${pids.length} VrApi processes and no browser name` };
}

export function summarizeVrApi(lines) {
  if (!lines.length) return null;
  const col = (k) => lines.map((l) => l[k]).filter((v) => v !== null && v < 1000 * (k === 'appGpuMs' || k === 'cpuGpuMs' ? 1 : 1e9));
  const med = (k) => round(median(col(k)));
  return {
    seconds: lines.length, fps: round(mean(col('fps'))), target: median(col('target')), appGpuMs: med('appGpuMs'), cpuGpuMs: med('cpuGpuMs'),
    gpuPct: med('gpuPct'), cpuPct: med('cpuPct'), cpuWorstPct: med('cpuWorstPct'), cpuLevel: med('cpuLevel'), gpuLevel: med('gpuLevel'),
    cpuMHz: med('cpuMHz'), gpuMHz: med('gpuMHz'), tempC: round(Math.max(...col('tempC'))), stale: round(mean(col('stale'))), fov: med('fov'), sf: med('sf'),
  };
}

// --- checks -------------------------------------------------------------------
/** Differences from the first gameplay run. An empty list means the run may start. */
export function referenceMismatch(reference, now) {
  return ['themeId', 'mapId', 'difficulty', 'mode', 'lane', 'build']
    .filter((k) => JSON.stringify(reference[k] ?? null) !== JSON.stringify(now[k] ?? null))
    .map((k) => `${k}: first gameplay run had ${JSON.stringify(reference[k] ?? null)}, this run has ${JSON.stringify(now[k] ?? null)}`);
}

/** Run 5 is valid only if the XR layer really is about 0.7x run 2 on each side (area about 0.49x). */
export function resolutionCheck(base, scaled) {
  if (!base || !scaled) return { valid: false, why: 'missing resolution record' };
  const eye = (r) => r.viewports?.[0];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [label, r] of [['run 2', base], ['run 5', scaled]]) if (r.end && !same([r.width, r.height, r.viewports], [r.end.width, r.end.height, r.end.viewports])) return { valid: false, why: `${label}: resolution changed during the run` };
  if (!eye(base) || !eye(scaled)) return { valid: false, why: 'no per-eye viewports recorded' };
  const ratios = { width: scaled.width / base.width, height: scaled.height / base.height, eyeWidth: eye(scaled).width / eye(base).width, eyeHeight: eye(scaled).height / eye(base).height };
  const area = (eye(scaled).width * eye(scaled).height) / (eye(base).width * eye(base).height);
  const ok = Object.values(ratios).every((v) => v >= 0.67 && v <= 0.73) && area >= 0.45 && area <= 0.53;
  const detail = `framebuffer ${base.width}x${base.height} -> ${scaled.width}x${scaled.height}, eye ${eye(base).width}x${eye(base).height} -> ${eye(scaled).width}x${eye(scaled).height}, area ${round(area)}x`;
  return { valid: ok, area: round(area, 3), why: ok ? detail : `not 0.7x: ${detail}` };
}

/** CPU or GPU? fps of run 5 against the mean of runs 2 and 6, with GPU time and drift. */
export function verdict({ fps2, fps6, fps5, gpu2, gpu6, gpu5, hz }) {
  if ([fps2, fps6, fps5].some((v) => v === null || v === undefined)) return { verdict: 'INCONCLUSIVE', why: 'runs 2, 5 and 6 are all needed and valid' };
  const base = (fps2 + fps6) / 2, gain = (fps5 - base) / base, drift = Math.abs(fps6 - fps2) / base;
  const gpuBase = gpu2 != null && gpu6 != null ? (gpu2 + gpu6) / 2 : null;
  const gpuFall = gpuBase && gpu5 != null ? (gpuBase - gpu5) / gpuBase : null;
  const p = (v) => `${(v * 100).toFixed(1)}%`;
  const facts = `run 5 ${p(gain)} fps vs runs 2/6 mean ${base.toFixed(1)}; GPU time ${gpuFall === null ? 'unknown' : `fell ${p(gpuFall)}`}; drift run2->run6 ${p(drift)}`;
  if (hz && base >= 0.95 * hz) return { verdict: 'CAPPED', why: `fps is at the ${hz} Hz refresh cap, so lower resolution cannot show a gain (neither CPU nor GPU limits fps here). ${facts}`, gain, drift, gpuFall };
  if (gain >= 0.15 && drift < gain && gpuFall !== null && gpuFall > 0.05) return { verdict: 'GPU-BOUND', why: facts, gain, drift, gpuFall };
  if (gain < 0.05 && drift < 0.10) return { verdict: 'CPU-BOUND', why: `${facts}. Lower resolution did not help`, gain, drift, gpuFall };
  return { verdict: 'INCONCLUSIVE', why: `${facts}${gain >= 0.15 && gpuFall === null ? '; no GPU time from the headset log' : ''}`, gain, drift, gpuFall };
}
