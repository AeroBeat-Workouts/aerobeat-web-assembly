// report.mjs out/<session>: one comparison table for the six runs, turn marking, drift and verdict.
// Frame gaps are deltas between consecutive XR rAF timestamps. Gameplay runs count only frames
// with the song playing, from 3 s after the measurement started.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RUNS, TAGS, cutsOf, tagAt, spread, round, mean, resolutionCheck, verdict } from './lib.mjs';

export function loadRun(file) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  return { meta: rows.find((r) => r.type === 'meta'), served: rows.find((r) => r.type === 'served') ?? null,
    chunks: rows.filter((r) => r.type === 'chunk'), result: rows.find((r) => r.type === 'result') ?? { valid: false, reasons: ['run did not finish'] } };
}

export function summarizeRun({ meta, served, chunks, result }) {
  const frames = chunks.flatMap((c) => c.frames);
  const game = meta.kind === 'game';
  const first = frames.length ? frames[0][1] : 0;
  const counted = (f) => !game || (f[6] === 1 && f[1] >= first + 3000);
  const cuts = served?.timeline ? cutsOf(served.timeline) : null;
  const all = { gaps: [], js: [] }, by = Object.fromEntries(TAGS.map((t) => [t, { gaps: [], js: [] }]));
  const draws = [], theme = [];
  for (let i = 1; i < frames.length; i++) {
    const f = frames[i], prev = frames[i - 1];
    if (!counted(f) || !counted(prev)) continue;
    const gap = f[0] - prev[0];
    if (gap <= 0 || gap > 2000) continue;
    all.gaps.push(gap); all.js.push(f[2]); draws.push(f[3]); theme.push(f[7]);
    if (cuts) { const t = by[tagAt(cuts, f[5])]; t.gaps.push(gap); t.js.push(f[2]); }
  }
  const stats = (b) => ({ frames: b.gaps.length, fps: b.gaps.length ? round(1000 / mean(b.gaps), 1) : null, gapMs: spread(b.gaps), scriptMs: spread(b.js) });
  return {
    ...stats(all), valid: result.valid, reasons: result.reasons, hz: meta.hz,
    drawCalls: spread(draws).p50, themeDrawsPerFrame: round(mean(theme), 1),
    tags: cuts ? Object.fromEntries(TAGS.map((t) => [t, stats(by[t])])) : null,
    vrapi: result.vrapi?.summary ?? null, vrapiHow: result.vrapi?.how ?? result.vrapi?.error ?? null,
    battery: { before: meta.batteryBefore ?? null, after: result.batteryAfter ?? null },
    resolution: meta.resolution && { ...meta.resolution, end: result.resolutionEnd ?? null },
  };
}

export function report(dir) {
  const runs = {};
  for (const n of Object.keys(RUNS)) {
    const file = path.join(dir, `run${n}.jsonl`);
    if (existsSync(file)) runs[n] = summarizeRun(loadRun(file));
  }
  const check5 = runs[2] && runs[5] ? resolutionCheck(runs[2].resolution, runs[5].resolution) : null;
  if (check5 && !check5.valid) { runs[5].valid = false; runs[5].reasons = [...runs[5].reasons, check5.why]; }
  const v = (n, f) => runs[n]?.valid ? f(runs[n]) : null;
  const gpu = (n) => v(n, (r) => r.vrapi?.appGpuMs ?? null);
  const result = verdict({ fps2: v(2, (r) => r.fps), fps6: v(6, (r) => r.fps), fps5: v(5, (r) => r.fps), gpu2: gpu(2), gpu6: gpu(6), gpu5: gpu(5), hz: runs[2]?.hz });

  const show = (x) => x === null || x === undefined ? '-' : x;
  const trio = (s) => `${show(s.p50)}/${show(s.p95)}/${show(s.max)}`;
  const lines = ['| run | what | ok | fps | gap p50/p95/max ms | script p50/p95/max ms | GPU App ms | GPU load 0-1 | CPU load 0-1 (worst core) | CPU/GPU level | stale/s | temp C | battery % (C) | theme draws/frame |',
    '|--|--|--|--|--|--|--|--|--|--|--|--|--|--|'];
  const batt = (b) => b && !b.error ? `${b.level} (${b.temperatureC})` : '-';
  for (const [n, r] of Object.entries(runs)) {
    const h = r.vrapi ?? {};
    lines.push(`| ${n} | ${RUNS[n].name} | ${r.valid ? 'yes' : 'NO'} | ${show(r.fps)} | ${trio(r.gapMs)} | ${trio(r.scriptMs)} | ${show(h.appGpuMs)} | ${show(h.gpuPct)} | ${show(h.cpuPct)}(${show(h.cpuWorstPct)}) | ${show(h.cpuLevel)}/${show(h.gpuLevel)} | ${show(h.stale)} | ${show(h.tempC)} | ${batt(r.battery.before)} > ${batt(r.battery.after)} | ${show(r.themeDrawsPerFrame)} |`);
  }
  lines.push('', 'Turn marking. Each cell: fps, gap p50/p95/max ms, script p50/p95/max ms, frame count.', '', '| run | ' + TAGS.join(' | ') + ' |', '|--|' + TAGS.map(() => '--').join('|') + '|');
  for (const [n, r] of Object.entries(runs)) if (r.tags) lines.push(`| ${n} | ` + TAGS.map((t) => r.tags[t].frames ? `${r.tags[t].fps} fps, ${trio(r.tags[t].gapMs)}, ${trio(r.tags[t].scriptMs)}, n=${r.tags[t].frames}` : '-').join(' | ') + ' |');
  lines.push('');
  for (const [n, r] of Object.entries(runs)) if (!r.valid) lines.push(`Run ${n} INVALID: ${r.reasons.join('; ')}`);
  if (check5) lines.push(`Run 5 resolution: ${check5.valid ? 'ok' : 'FAILED'} (${check5.why}).`);
  const d2 = v(2, (r) => r.fps), d6 = v(6, (r) => r.fps);
  if (d2 && d6) lines.push(`Drift run 2 -> run 6: ${d2} -> ${d6} fps (${round(100 * (d6 - d2) / d2, 1)}%), headset temperature ${show(runs[2].vrapi?.tempC)} -> ${show(runs[6].vrapi?.tempC)} C.`);
  lines.push(`VERDICT: ${result.verdict}. ${result.why}.`);
  const ar = v(3, (r) => r), hid = v(4, (r) => r);
  if (ar && hid) {
    const capped = ar.hz && ar.fps >= 0.95 * ar.hz;
    lines.push(`Theme cost in AR (run 4 vs run 3): fps ${ar.fps} with theme, ${hid.fps} hidden (${round(100 * (hid.fps - ar.fps) / ar.fps, 1)}%); gap p50 ${ar.gapMs.p50} -> ${hid.gapMs.p50} ms; script p50 ${ar.scriptMs.p50} -> ${hid.scriptMs.p50} ms; GPU App ${show(ar.vrapi?.appGpuMs)} -> ${show(hid.vrapi?.appGpuMs)} ms; GPU load ${show(ar.vrapi?.gpuPct)} -> ${show(hid.vrapi?.gpuPct)}.${capped ? ` Run 3 is already at the ${ar.hz} Hz cap: read the theme cost from GPU time, not fps.` : ''}`);
  } else lines.push('Theme cost in AR: needs valid runs 3 and 4.');
  for (const [n, r] of Object.entries(runs)) if (r.vrapiHow) lines.push(`Run ${n} headset log process: ${r.vrapiHow}.`);
  lines.push('', 'GPU App ms is the VrApi "App=" field: the time the GPU spent on the browser\'s own frame (all eyes), as the headset driver reports it. It is not CPU time. Doubts: it is one value per second, not per frame; it may include time the system compositor pre-empted the app; and it belongs to the browser only if the process above was chosen correctly.');
  return { markdown: lines.join('\n') + '\n', runs, verdict: result, resolution: check5 };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dir = process.argv[2];
  if (!dir) throw Error('usage: node report.mjs out/<session>');
  const r = report(dir);
  writeFileSync(path.join(dir, 'report.md'), r.markdown);
  writeFileSync(path.join(dir, 'report.json'), JSON.stringify(r, null, 1));
  console.log(r.markdown);
}
