// Actual production comparison studio only. Parent owns the BrowserServer and
// hardware allocation; this command never launches a browser or claims Quest GPU equivalence.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { isExpectedPlaycanvasMeshWarning, isExpectedColliderOverlayVertexWarning } from './readpixels-console-policy.js';

async function main() {
  const { values } = parseArgs({ options: {
    url: { type: 'string' }, out: { type: 'string' },
    sources: { type: 'string', default: 'xr-flow,xr-boxing,camera-flow,camera-boxing' },
    order: { type: 'string', default: 'particles,shader' },
    width: { type: 'string', default: '1832' }, height: { type: 'string', default: '1920' },
    'cpu-rate': { type: 'string', default: '4' }, frames: { type: 'string', default: '240' },
    warmup: { type: 'string', default: '30' }, 'start-ms': { type: 'string', default: '24000' },
    'step-ms': { type: 'string', default: String(1000 / 72) }, help: { type: 'boolean', default: false }
  } });
  if (values.help) {
    console.log('AEROBEAT_E2E_BROWSER_WS=<assigned endpoint> node scripts/benchmark-ghosts-model.mjs --url=<built studio URL> --out=<new directory> [--sources=xr-flow,xr-boxing,camera-flow,camera-boxing] [--order=particles,shader] [--width=1832 --height=1920 --cpu-rate=4 --frames=240 --warmup=30 --start-ms=24000 --step-ms=13.88888888888889]');
    console.log('1832×1920 is one Quest-2-class eye-sized render target, not stereo XR. CDP CPU slowdown is not Quest CPU calibration; no GPU throttle or physical-device equivalence is claimed. No video, screenshot readback, gl.finish or GPU-completion estimate.');
    return;
  }
  const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
  assert.ok(ws, 'Parent must supply the assigned AEROBEAT_E2E_BROWSER_WS; no local browser is launched.');
  assert.ok(values.url && values.out, 'Supply actual --url and new --out directory.');
  const url = new URL(values.url); assert.ok(['http:', 'https:'].includes(url.protocol));
  const sources = values.sources.split(','), styles = values.order.split(',');
  assert.ok(sources.length > 0 && sources.every(s => ['xr-flow', 'xr-boxing', 'camera-flow', 'camera-boxing'].includes(s)));
  assert.ok(styles.length === 2 && new Set(styles).size === 2 && styles.every(s => ['shader', 'particles'].includes(s)));
  const width = Number(values.width), height = Number(values.height), cpuRate = Number(values['cpu-rate']);
  assert.ok([width, height].every(v => Number.isInteger(v) && v >= 256 && v <= 4096));
  assert.ok(Number.isFinite(cpuRate) && cpuRate >= 1 && cpuRate <= 20);
  const options = { styles, frameCount: Number(values.frames), warmupFrames: Number(values.warmup), startSongMs: Number(values['start-ms']), stepMs: Number(values['step-ms']), orbitDegrees: 0 };
  assert.ok(Number.isInteger(options.frameCount) && options.frameCount >= 2 && options.frameCount <= 1800);
  assert.ok(Number.isInteger(options.warmupFrames) && options.warmupFrames >= 0 && options.warmupFrames <= 240);
  assert.ok(Number.isFinite(options.startSongMs) && options.startSongMs >= 0 && Number.isFinite(options.stepMs) && options.stepMs > 0 && options.stepMs <= 100);
  const out = path.resolve(values.out), qa = process.env.AEROBEAT_QA_REPO ?? '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly';
  const require = createRequire(path.join(qa, 'package.json')), { chromium } = require('playwright');
  const report = { pass: false, url: url.href, settings: { width, height, deviceScaleFactor: 1, cpuThrottleRate: cpuRate, gpuThrottle: null, stereo: false, requestedPreserveDrawingBuffer: false, ...options },
    limitations: ['Actual current browser renderer, not physical Quest GPU performance. Inspect each result graphics renderer string; assigned Spark may use software rendering.', 'Quest-class resolution, a 72-Hz recorded-time step and CDP CPU slowdown do not emulate a physical Quest GPU, stereo rendering or calibrated mobile CPU.', 'CPU render submission wall time and RAF intervals are separate from asynchronous GPU timer results. Unsupported, pending or disjoint GPU timings are null, never estimates.'], cases: [] };
  let browser, context;
  try {
    browser = await chromium.connect(ws);
    for (const source of sources) {
      context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      const page = await context.newPage(), errors = [];
      page.setDefaultTimeout(120000);
      page.on('pageerror', e => errors.push({ type: 'pageerror', message: e.message }));
      page.on('console', m => { if (!['error', 'warning'].includes(m.type())) return; const l = m.location();
        if (!isExpectedPlaycanvasMeshWarning(m.type(), m.text()) && !isExpectedColliderOverlayVertexWarning(m.type(), m.text(), l.url)) errors.push({ type: m.type(), message: m.text() }); });
      page.on('requestfailed', r => errors.push({ type: 'requestfailed', url: r.url(), reason: r.failure()?.errorText }));
      page.on('response', r => { if (r.status() >= 400) errors.push({ type: 'resource', url: r.url(), status: r.status() }); });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
      url.searchParams.set('source', source); url.searchParams.set('songMs', String(options.startSongMs));
      url.searchParams.set('width', String(width)); url.searchParams.set('height', String(height)); url.searchParams.set('style', styles[0]); url.searchParams.set('preserve-buffer', '0');
      const response = await page.goto(url.href, { waitUntil: 'load' }); assert.ok(response?.ok(), 'Built studio HTTP success');
      await page.waitForFunction(() => window.__ghostModel?.error || window.__ghostModel?.ready, null, { timeout: 120000 });
      const before = await page.evaluate(() => window.__ghostModel.describe());
      assert.equal(before.error, null, 'Actual studio source/render ready'); assert.equal(before.source, source);
      const network = await page.evaluate(() => {
        const resources = performance.getEntriesByType('resource'), row = e => ({ url: e.name, initiatorType: e.initiatorType,
          transferBytesIncludingHeaders: e.transferSize, encodedBodyBytes: e.encodedBodySize, decodedBodyBytes: e.decodedBodySize });
        const scripts = resources.filter(e => e.initiatorType === 'script' || new URL(e.name).pathname.endsWith('.js')).map(row);
        const glbs = resources.filter(e => new URL(e.name).pathname.endsWith('.glb')).map(row);
        const sum = key => scripts.reduce((total, e) => total + e[key], 0);
        return { observedAt: 'After actual initial studio/source load, before timed frames', sharedStudioJavaScript: { resources: scripts,
          transferBytesIncludingHeaders: sum('transferBytesIncludingHeaders'), encodedBodyBytes: sum('encodedBodyBytes'), decodedBodyBytes: sum('decodedBodyBytes') },
          runtimeGlbResources: glbs, notes: ['Actual ResourceTiming bytes; transferSize0 can mean a cached resource, not zero source size.',
            'Shared studio JS includes renderer, body generator, both treatments and other studio code; no invented body-only byte attribution.',
            'Downloaded GLB exports are geometry/skin files. Current body is generated from shared JS; GLB export size is not runtime startup download cost.'] };
      });
      const result = await page.evaluate(options => window.__ghostModel.benchmark(options), options);
      report.cases.push({ source, errors, network, ...result });
      for (const row of result.results) {
        assert.equal(row.source, source); assert.equal(row.frameCount, options.frameCount);
        assert.equal(row.renderSettings.width, width); assert.equal(row.renderSettings.height, height);
        assert.equal(row.bodyMetrics.drawCalls, 1, 'Last actual body draw count must be available and one');
        assert.equal(row.bodyDrawCalls.samples, options.frameCount); assert.equal(row.bodyDrawCalls.min, 1); assert.equal(row.bodyDrawCalls.max, 1, 'One instrumented body submission in every measured frame, separate from tools/studio');
        assert.ok(row.bodyMetrics.glbDownloadBytes > 0, 'Actual body GLB byte size, not estimate');
        assert.ok(row.style === 'shader' ? row.bodyMetrics.triangles > 0 && row.bodyMetrics.triangles < 6000 : row.bodyMetrics.points > 0, 'Actual body geometry counts must be available');
        assert.equal(row.cpuRenderSubmissionWallMs.samples, options.frameCount);
        assert.ok(row.rafIntervalMs?.samples > 0, 'Actual RAF intervals observed');
      }
      assert.deepEqual(result.results[0].renderSettings, result.results[1].renderSettings, 'Identical actual camera, resolution and device for both treatments');
      assert.equal(errors.length, 0, 'No unexpected studio/browser/resource errors');
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await context.close(); context = null;
    }
    report.pass = true;
  } catch (error) { report.failure = String(error.message).replaceAll(ws, '[assigned browser endpoint]'); throw error; }
  finally {
    if (context) await context.close(); if (browser) await browser.close();
    await mkdir(out, { recursive: true }); await writeFile(path.join(out, 'benchmark-result.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  }
  console.log(`Actual studio benchmark saved: ${path.join(out, 'benchmark-result.json')}. Physical Quest GPU acceptance is not claimed.`);
}
main().catch(error => { const message = String(error.message), ws = process.env.AEROBEAT_E2E_BROWSER_WS; console.error(`Ghost studio benchmark failed: ${ws ? message.replaceAll(ws, '[assigned browser endpoint]') : message}`); process.exitCode = 1; });
