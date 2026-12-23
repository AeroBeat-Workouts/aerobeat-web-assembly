// unit.mjs: offline checks of the pure logic. node offline/unit.mjs <dir with stored VrApi sample logs>
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseVrApi, pickBrowserPid, summarizeVrApi, referenceMismatch, resolutionCheck, verdict, cutsOf, tagAt, DEFAULT_ORDER } from '../lib.mjs';
import { windowsCommand } from '../device.mjs';
import { report } from '../report.mjs';

const logs = process.argv[2];
for (const f of readdirSync(logs).filter((f) => f.endsWith('.log')).sort()) {
  const lines = parseVrApi(readFileSync(path.join(logs, f), 'utf8'));
  const raw = readFileSync(path.join(logs, f), 'utf8').split('\n').filter((l) => /VrApi\s*:\s*FPS=/.test(l)).length;
  assert.equal(lines.length, raw, `${f}: every VrApi FPS line parses`);
  const pick = pickBrowserPid(lines), s = summarizeVrApi(lines.filter((l) => l.pid === pick.pid));
  console.log(f, 'lines', raw, 'pids', [...new Set(lines.map((l) => l.pid))].join(','), 'picked', pick.pid, s ? `fps ${s.fps}/${s.target} App ${s.appGpuMs} ms GPU ${s.gpuPct} CPU ${s.cpuPct} lvl ${s.cpuLevel}/${s.gpuLevel} ${s.tempC} C` : pick.how);
}
assert.equal(pickBrowserPid([{ pid: 1, layers: 8 }, { pid: 2, layers: 2 }], { 2: 'com.oculus.browser' }).pid, 2);
assert.equal(pickBrowserPid([{ pid: 1, layers: 2 }, { pid: 2, layers: 2 }]).pid, null, 'two candidates: do not guess');

const ref = { themeId: 'frutiger-aqua', mapId: 'a', difficulty: 4, mode: 'mixed', lane: '360', build: { id: 'x' }, foveation: 1 };
assert.deepEqual(referenceMismatch(ref, ref), []);
for (const [k, v] of Object.entries({ themeId: 'other', mapId: 'b', difficulty: 3, mode: 'flow', lane: 'off', build: { id: 'y' } })) assert.equal(referenceMismatch(ref, { ...ref, [k]: v }).length, 1, k);
// Foveation is set by the game only once a song starts, so a pre-song reading must not refuse a run.
assert.equal(referenceMismatch(ref, { ...ref, foveation: 0 }).length, 0, 'foveation ignored');
console.log('reference rule: each of 7 fields refuses on change');

const res = (w, h) => ({ width: w * 2, height: h, viewports: [{ width: w, height: h }], end: { width: w * 2, height: h, viewports: [{ width: w, height: h }] } });
assert.equal(resolutionCheck(res(1680, 1760), res(1176, 1232)).valid, true);
assert.equal(resolutionCheck(res(1680, 1760), res(1680, 1760)).valid, false, 'scale not applied');
assert.equal(resolutionCheck(res(1680, 1760), res(840, 880)).valid, false, '0.5x is not 0.7x');
assert.equal(resolutionCheck(res(1680, 1760), { ...res(1176, 1232), end: res(1680, 1760).end }).valid, false, 'changed during run');
console.log('resolution rule: 0.7x passes; 1.0x, 0.5x and mid-run change fail');

const v = (a) => verdict({ fps2: 60, fps6: 61, fps5: 75, gpu2: 14, gpu6: 14, gpu5: 9, hz: 90, ...a }).verdict;
assert.equal(v({}), 'GPU-BOUND'); assert.equal(v({ fps5: 62 }), 'CPU-BOUND'); assert.equal(v({ fps5: 66 }), 'INCONCLUSIVE');
assert.equal(v({ fps6: 75 }), 'INCONCLUSIVE', 'drift larger than gain'); assert.equal(v({ gpu5: 14 }), 'INCONCLUSIVE', 'GPU time did not fall');
assert.equal(v({ gpu5: null }), 'INCONCLUSIVE'); assert.equal(v({ fps2: 90, fps6: 89, fps5: 90 }), 'CAPPED'); assert.equal(v({ fps5: null }), 'INCONCLUSIVE');
console.log('verdict rule: 8 cases ok');

const plan = { initialMode: 'flow', initialHeading: { headingDegrees: 0 }, headingTransitions: [{ cutTimeMs: 5000, headingDegrees: 90 }, { cutTimeMs: 8000, headingDegrees: 90 }], modeTransitions: [{ cutTimeMs: 20000, mode: 'boxing' }] };
const cuts = cutsOf(plan);
assert.deepEqual(cuts, { turns: [5000], modes: [20000] });
assert.deepEqual([4399, 4400, 4999, 5000, 5399, 5400, 17599, 17600, 19999, 20000, 20399, 8000].map((t) => tagAt(cuts, t)),
  ['elsewhere', 'turn-cue', 'turn-cue', 'after-cut', 'after-cut', 'elsewhere', 'elsewhere', 'mode-cue', 'mode-cue', 'after-cut', 'after-cut', 'elsewhere']);
console.log('turn tags: window edges ok; a heading that does not change is not a turn');

const enc = windowsCommand(['adb', '-s', 'X', 'shell', 'ps', '-A', '-o', "'PID,NAME'"]).split(' ').at(-1);
console.log('windows adb script:', Buffer.from(enc, 'base64').toString('utf16le'));
assert.deepEqual(DEFAULT_ORDER, [5, 1, 2, 3, 4, 6]);

// report.mjs on made-up runs: table, drift, verdict, theme cost.
const dir = mkdtempSync(path.join(tmpdir(), 'vrperf-'));
const spec = { 1: [72, 'menu'], 2: [55, 'game', 14, 1], 3: [50, 'game', 15, 1], 4: [64, 'game', 11, 1], 5: [70, 'game', 8, 0.7], 6: [54, 'game', 14, 1] };
for (const [n, [fps, kind, gpu, scale = 1]] of Object.entries(spec)) {
  const frames = Array.from({ length: 1200 }, (_, i) => [1000 + i * 1000 / fps, 1000 + i * 1000 / fps, 5, 100, 1000, Math.round(i * 1000 / fps), 1, 0]);
  const r = res(Math.round(1680 * scale), Math.round(1760 * scale));
  writeFileSync(path.join(dir, `run${n}.jsonl`), [{ type: 'meta', run: +n, kind, hz: 90, resolution: r, batteryBefore: { level: 80, temperatureC: 30 } }, { type: 'served', timeline: plan }, { type: 'chunk', frames, samples: [] },
    { type: 'result', valid: true, reasons: [], resolutionEnd: r.end, batteryAfter: { level: 78, temperatureC: 33 }, vrapi: { how: 'process name com.oculus.browser', summary: { appGpuMs: gpu ?? 3, gpuPct: 0.9, cpuPct: 0.5, tempC: 35 } } }].map((x) => JSON.stringify(x)).join('\n') + '\n');
}
const out = report(dir);
assert.equal(out.verdict.verdict, 'GPU-BOUND'); assert.equal(out.resolution.valid, true);
console.log(out.markdown);
console.log('UNIT OK');
