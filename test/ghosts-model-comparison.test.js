// Source/command/config checks only; parent owns actual built browser measurements.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parseXrCapture } from '../src/xr-capture-replay.js';
const root = new URL('../', import.meta.url);
const studio = readFileSync(new URL('src/review/ghosts-model.js', root), 'utf8');
const summarize = new Function(studio.slice(studio.indexOf('function summarize('), studio.indexOf('async function benchmark(')) + ';return summarize;')();

test('actual timing summary uses measured values, null for unavailable, exact interpolated quantiles', () => {
  assert.equal(summarize([]), null);
  const values = [9, 1, 5, 3], before = [...values], result = summarize(values);
  assert.deepEqual(values, before);
  assert.equal(result.samples, 4); assert.equal(result.min, 1); assert.equal(result.median, 4);
  assert.equal(result.max, 9); assert.equal(result.mean, 4.5); assert.ok(Math.abs(result.p95 - 8.4) < 1e-12);
});

test('capture and benchmark commands support safe no-browser help', () => {
  const env = { ...process.env }; delete env.AEROBEAT_E2E_BROWSER_WS;
  for (const command of ['scripts/capture-ghosts-model.mjs', 'scripts/benchmark-ghosts-model.mjs']) {
    const output = execFileSync(process.execPath, [new URL(command, root).pathname, '--help'], { cwd: root.pathname, env, encoding: 'utf8' });
    assert.match(output, /shader/); assert.match(output, /particles/);
    assert.match(output, /studio/);
  }
});

test('comparison exposes both real styles and separates CPU, RAF and optional native GPU timing', () => {
  const html = readFileSync(new URL('ghosts-model.html', root), 'utf8');
  assert.match(html, /id="style"/); assert.match(html, /value="shader"/); assert.match(html, /value="particles"/);
  assert.match(studio, /actor\.setStyle\(style\)/);
  assert.match(studio, /cpuRenderSubmissionWallMs/); assert.match(studio, /rafIntervalMs/);
  assert.match(studio, /this\.passTimings\.get\("GpuFrame"\)/);
  assert.match(studio, /gpuFrameTimerMs: summarize\(gpu\)/);
  assert.doesNotMatch(studio, /\.readPixels\s*\(|\.finish\s*\(/);
  assert.match(studio, /startSongMs \+ i \* stepMs/);
  assert.match(studio, /exportGhostBodyGlb\(style\)/); assert.match(studio, /bytes: bytes\.byteLength/);
  assert.match(studio, /actor\.setEffectTime\?\.\(time\)/);
  assert.match(studio, /contextAttributes: gl\.getContextAttributes\(\)/);
  assert.match(studio, /actor\.bodyInstance\.aabb\.clone\(\)/);
  assert.match(studio, /actor\.parts\.slice\(16\)/);
  assert.match(studio, /bounds\.add\(instance\.aabb\)/);
  assert.match(html, /rel="icon" href="data:,"/);
  assert.doesNotMatch(studio, /function posedBodyBounds/);
  assert.match(studio, /Reflect\.apply\(originalDraw, this, args\)/);
  assert.match(studio, /this\._drawCallsPerFrame - before/);
  const bench = readFileSync(new URL('scripts/benchmark-ghosts-model.mjs', root), 'utf8');
  assert.match(bench, /performance\.getEntriesByType\('resource'\)/);
  assert.match(bench, /sharedStudioJavaScript/); assert.match(bench, /runtimeGlbResources/);
});

test('capture requests each actual pose, paces fast renders and excludes export time from recording duration', () => {
  const capture = readFileSync(new URL('scripts/capture-ghosts-model.mjs', root), 'utf8');
  assert.match(capture, /canvas\.captureStream\(0\)/);
  assert.match(capture, /videoTrack\.requestFrame\(\)/);
  assert.match(capture, /started \+ elapsedMs - performance\.now\(\)/);
  assert.match(capture, /wallSeconds: \(stoppedAt - started\) \/ 1000/);
  assert.match(studio, /params\.get\("style"\) \?\? "particles"/);
});

test('Vite comparison defaults emit exact R3 XR originals and unchanged R2 camera originals', async () => {
  const names = ['AEROBEAT_MODEL_XR_FLOW_CAPTURE', 'AEROBEAT_MODEL_XR_BOXING_CAPTURE', 'AEROBEAT_MODEL_CAMERA_FLOW_CAPTURE', 'AEROBEAT_MODEL_CAMERA_BOXING_CAPTURE'];
  const prior = names.map(name => process.env[name]); names.forEach(name => { delete process.env[name]; });
  try {
    const { default: config } = await import('../vite.ghosts-model.config.js');
    const emitted = new Map(); config.plugins[0].buildStart.call({ emitFile: asset => emitted.set(asset.fileName, asset.source) });
    const sources = JSON.parse(config.define.__GHOST_MODEL_SOURCES__); assert.equal(sources.length, 4);
    for (const source of sources) {
      const suffix = source.inputKind === 'xr' ? '.abxc.gz' : '.jsonl.gz';
      const folder = source.inputKind === 'xr' ? 'round3-seeds' : 'round2-seeds';
      const original = readFileSync(new URL(`design/ghosts/evidence/${folder}/${source.id}${suffix}`, root));
      assert.deepEqual(emitted.get(source.url), original);
      if (source.inputKind === 'xr') {
        const capture = await parseXrCapture(original);
        assert.equal(capture.header.inputKind, 'xr'); assert.equal(capture.header.complete, true);
        assert.equal(capture.header.purpose, 'play'); assert.equal(capture.header.map.mode, source.mode);
      }
    }
  } finally { names.forEach((name, i) => { if (prior[i] === undefined) delete process.env[name]; else process.env[name] = prior[i]; }); }
});
