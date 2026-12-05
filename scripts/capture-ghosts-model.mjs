// Capture the actual production mannequin in the separate model studio.
// Requires a Coordinator-assigned remote Playwright BrowserServer; never launches one.
// Example: AEROBEAT_E2E_BROWSER_WS=... node scripts/capture-ghosts-model.mjs \
//   --url=https://host/model/ --out=.tmp/model-proof --source=xr-flow --time-ms=10000 --seconds=12
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning, isExpectedColliderOverlayVertexWarning } from './readpixels-console-policy.js';

async function main() {
  const { values } = parseArgs({ options: {
    url: { type: 'string' }, out: { type: 'string' }, source: { type: 'string', default: 'xr-flow' },
    'time-ms': { type: 'string', default: '24000' }, seconds: { type: 'string', default: '12' },
    style: { type: 'string', default: 'particles' }, 'motion-fps': { type: 'string', default: '24' },
    'freeze-pose': { type: 'boolean', default: false }, 'fixed-view': { type: 'boolean', default: false }, help: { type: 'boolean', default: false },
  } });
  if (values.help) {
    console.log('Usage: AEROBEAT_E2E_BROWSER_WS=<assigned WS> node scripts/capture-ghosts-model.mjs --url=<studio URL> --out=<new directory> [--source=xr-flow] [--style=shader|particles] [--time-ms=24000] [--seconds=12] [--motion-fps=24] [--freeze-pose] [--fixed-view]');
    console.log('--freeze-pose: frozen original pose at the chosen song time; camera orbit only, NOT motion playback. Default advances original recording time.');
    console.log('--fixed-view: fixed front view at 0 degrees; original recording time advances. Mutually exclusive with --freeze-pose.');
    console.log('Each style uses identical original-time/orbit steps (--motion-fps), not wall-clock-selected poses. Slow actual rendering can lengthen the captured video; actual wall duration is reported. Capture readbacks/video are not performance measurements.');
    return;
  }
  assert.ok(!(values['fixed-view'] && values['freeze-pose']), '--fixed-view and --freeze-pose are mutually exclusive.');
  // Check before resolving dependencies, connecting, or writing any output.
  const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
  assert.ok(ws, 'AEROBEAT_E2E_BROWSER_WS is required (assigned remote Playwright server; no local launch).');
  assert.ok(values.url, 'Supply --url=<actual model studio URL>.');
  const url = new URL(values.url);
  assert.ok(['http:', 'https:'].includes(url.protocol), '--url must be HTTP(S).');
  assert.ok(values.out, 'Supply --out=<output directory>.');
  const source = values.source;
  assert.match(source, /^[a-z0-9][a-z0-9_-]*$/u, '--source must be a source ID such as xr-flow or camera-boxing.');
  const songMs = Number(values['time-ms']), seconds = Number(values.seconds), freezePose = values['freeze-pose'], fixedView = values['fixed-view'], style = values.style, motionFps = Number(values['motion-fps']);
  assert.ok(['shader', 'particles'].includes(style), '--style must be shader or particles.');
  assert.ok(Number.isFinite(motionFps) && motionFps >= 1 && motionFps <= 72, '--motion-fps must be between1and72.');
  const prefix = `${source}-${style}`;
  const videoLabel = freezePose ? `Frozen original pose at ${songMs}ms; camera orbit only, NOT motion playback` : fixedView ? 'Fixed front view, original recorded pose playback' : 'Original recorded motion playback with camera orbit';
  assert.ok(Number.isFinite(songMs) && songMs >= 0, '--time-ms must be finite and nonnegative.');
  assert.ok(Number.isFinite(seconds) && seconds > 0 && seconds <= 60, '--seconds must be finite, positive and at most60.');
  // Bootstrap into this original pose rather than an unrelated default sample.
  url.searchParams.set('source', source); url.searchParams.set('songMs', String(songMs)); url.searchParams.set('style', style);
  url.searchParams.set('width', '1440'); url.searchParams.set('height', '1200'); url.searchParams.set('preserve-buffer', '1');
  const out = path.resolve(values.out);
  // Reuse the existing review driver's dependency lookup for this isolated worktree.
  const qa = process.env.AEROBEAT_QA_REPO ?? '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly';
  const require = createRequire(path.join(qa, 'package.json'));
  const { chromium } = require('playwright');
  const browser = await chromium.connect(ws);
  let context;
  try {
    context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    const errors = [], expectedConsole = [];
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
    page.on('console', message => {
      if (!['error', 'warning'].includes(message.type())) return;
      const l = message.location(), row = { type: message.type(), text: message.text(), location: l };
      if (isExpectedReadPixelsWarning(message.type(), message.text(), l.url, l.lineNumber, l.columnNumber, url.href) || isExpectedPlaycanvasMeshWarning(message.type(), message.text()) || isExpectedColliderOverlayVertexWarning(message.type(), message.text(), l.url)) expectedConsole.push(row);
      else errors.push(row);
    });
    page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`); });
    page.on('requestfailed', request => errors.push(`requestfailed: ${request.url()}: ${request.failure()?.errorText}`));
    const checkErrors = () => assert.deepEqual(errors, [], 'Actual model page must have no errors.');
    const response = await page.goto(url.href, { waitUntil: 'load', timeout: 120000 });
    assert.ok(response?.ok(), 'Actual model studio HTTP response must succeed.');
    await page.waitForFunction(() => window.__ghostModel?.ready === true || Boolean(window.__ghostModel?.error), null, { timeout: 120000 });
    await page.evaluate(async ({ source, style }) => {
      const api = window.__ghostModel;
      if (api.error) throw new Error(`Model studio: ${api.error}`);
      if (typeof api.selectSource !== 'function' || typeof api.renderAt !== 'function' || typeof api.describe !== 'function' || typeof api.setStyle !== 'function') {
        throw new Error('Missing required __ghostModel comparison methods.');
      }
      await api.selectSource(source); await api.setStyle(style);
      if (api.describe().style !== style) throw new Error('Requested actual production style was not applied');
      await document.fonts.ready;
    }, { source, style });
    await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }' });
    await page.locator('canvas#model-canvas').waitFor({ state: 'visible' });
    checkErrors();
    await mkdir(out, { recursive: true });
    const files = [], stills = [];
    for (const [view, orbitDegrees] of [['front', 0], ['side', 90], ['back', 180]]) {
      const observation = await page.evaluate(async pose => {
        const api = window.__ghostModel;
        await api.renderAt(pose);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (api.error) throw new Error(`Model studio: ${api.error}`);
        const description = await api.describe();
        if (!description?.visible || !(description.actorCount > 0) || !description.mode ||
            (description.visiblePartCount !== undefined && !(description.visiblePartCount > 0))) {
          throw new Error(`No visible actual actor: ${JSON.stringify(description)}`);
        }
        const canvas = document.querySelector('canvas#model-canvas');
        const rect = canvas.getBoundingClientRect();
        if (!(canvas.width > 0 && canvas.height > 0 && rect.width > 0 && rect.height > 0) ||
            rect.left < 0 || rect.top < 0 || rect.right > innerWidth || rect.bottom > innerHeight) {
          throw new Error('Actual model canvas is empty or clipped outside the page viewport.');
        }
        // Sample the actual canvas, not page chrome or a substitute rendered mannequin.
        const sample = document.createElement('canvas'); sample.width = 128; sample.height = 128;
        const ctx = sample.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(canvas, 0, 0, 128, 128);
        const pixels = ctx.getImageData(0, 0, 128, 128).data;
        let min = 255, max = 0, opaque = 0, cyan = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i + 3] > 0) {
            opaque++;
            if (pixels[i + 1] > 80 && pixels[i + 2] > 80 && pixels[i + 1] > pixels[i] * 1.25 && pixels[i + 2] > pixels[i] * 1.25 && Math.abs(pixels[i + 1] - pixels[i + 2]) < 35) cyan++;
            const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
            min = Math.min(min, brightness); max = Math.max(max, brightness);
          }
        }
        if (opaque < 128 || max - min < 8 || cyan < 5) throw new Error('Actual actor canvas is blank/transparent/uniform or missing the cyan production ghost.');
        return { description, canvas: { width: canvas.width, height: canvas.height, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } }, pixels: { opaque, cyan, min, max } };
      }, { songMs, orbitDegrees });
      checkErrors();
      const file = `${prefix}-${view}.png`;
      const png = await page.screenshot({ animations: 'disabled', fullPage: false, type: 'png' });
      assert.ok(png.length > 100 && png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'Screenshot must contain an actual PNG.');
      await writeFile(path.join(out, file), png, { flag: 'wx' });
      files.push({ file, type: 'image/png', bytes: png.length });
      stills.push({ file, view, songMs, orbitDegrees, ...observation });
    }
    // The video contains only canvas pixels. Native playback controls stay on the studio page.
    const movie = await page.evaluate(async ({ songMs, seconds, freezePose, fixedView, motionFps }) => {
      const api = window.__ghostModel, canvas = document.querySelector('canvas#model-canvas');
      await api.renderAt({ songMs, orbitDegrees: 0 }); // Same front convention as the front PNG.
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
        throw new Error('Actual canvas captureStream/MediaRecorder is unavailable.');
      }
      const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error('This browser cannot record WebM.');
      const stream = canvas.captureStream(0), chunks = [], videoTrack = stream.getVideoTracks()[0];
      if (typeof videoTrack?.requestFrame !== 'function') { stream.getTracks().forEach(t => t.stop()); throw new Error('Manual actual-canvas frame capture is unavailable.'); }
      const recorder = new MediaRecorder(stream, { mimeType });
      let lastSongMs = songMs, lastOrbitDegrees = 0, renderedFrames = 0;
      const started = performance.now(); let stoppedAt = started;
      const stopped = new Promise((resolve, reject) => {
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onstop = resolve;
        recorder.onerror = event => reject(new Error(event.error?.message ?? 'MediaRecorder failed.'));
      });
      // Attach a rejection handler immediately, including during renderAt awaits.
      stopped.catch(() => {});
      try {
        recorder.start(250);
        const steps = Math.ceil(seconds * motionFps);
        for (let i = 0; i <= steps; i++) {
          // Identical original poses/orbit for both surfaces, independent of
          // software rendering speed. The actual video wall duration is retained.
          const elapsedMs = i / steps * seconds * 1000;
          const waitMs = started + elapsedMs - performance.now();
          if (waitMs > 0) await new Promise(resolve => setTimeout(resolve, waitMs));
          lastSongMs = freezePose ? songMs : songMs + elapsedMs; lastOrbitDegrees = fixedView ? 0 : 360 * elapsedMs / (seconds * 1000);
          await api.renderAt({ songMs: lastSongMs, orbitDegrees: lastOrbitDegrees });
          videoTrack.requestFrame();
          if (api.error) throw new Error(`Model studio: ${api.error}`);
          const state = await api.describe();
          if (!state?.visible || !(state.actorCount > 0)) throw new Error('Actor disappeared during actual orbit recording.');
          renderedFrames++;
          await new Promise(resolve => requestAnimationFrame(resolve));
          if (elapsedMs >= seconds * 1000) break;
          if (recorder.state !== 'recording') throw new Error('MediaRecorder stopped before the orbit completed.');
        }
        stoppedAt = performance.now(); recorder.stop(); await stopped;
      } finally {
        if (recorder.state !== 'inactive') recorder.stop();
        stream.getTracks().forEach(track => track.stop());
      }
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size < 1024 || renderedFrames < 2) throw new Error('Recorded orbit is empty or has fewer than two rendered frames.');
      // Decode the actual WebM before exporting; nonempty bytes alone are not video proof.
      const video = document.createElement('video'); video.muted = true; video.preload = 'auto';
      const objectUrl = URL.createObjectURL(blob);
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Recorded WebM decode timed out.')), 15000);
          video.onloadeddata = () => { clearTimeout(timer); resolve(); };
          video.onerror = () => { clearTimeout(timer); reject(new Error('Recorded WebM cannot be decoded.')); };
          video.src = objectUrl; video.load();
        });
        if (!(video.videoWidth > 0 && video.videoHeight > 0)) throw new Error('Recorded WebM has no decoded picture.');
        const sample = document.createElement('canvas'); sample.width = sample.height = 128;
        const ctx = sample.getContext('2d', { willReadFrequently: true }); ctx.drawImage(video, 0, 0, 128, 128);
        const pixels = ctx.getImageData(0, 0, 128, 128).data;
        let min = 255, max = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
          min = Math.min(min, brightness); max = Math.max(max, brightness);
        }
        if (max - min < 8) throw new Error('Recorded WebM decoded picture is blank/uniform.');
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let binary = '';
        for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return { base64: btoa(binary), mimeType, bytes: blob.size, width: video.videoWidth, height: video.videoHeight,
          renderedFrames, wallSeconds: (stoppedAt - started) / 1000, lastSongMs, lastOrbitDegrees };
      } finally { video.removeAttribute('src'); video.load(); URL.revokeObjectURL(objectUrl); }
    }, { songMs, seconds, freezePose, fixedView, motionFps });
    checkErrors();
    const webm = Buffer.from(movie.base64, 'base64');
    assert.ok(webm.length === movie.bytes && webm.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])), 'Actual recorded WebM must have an EBML header and complete bytes.');
    const file = `${prefix}-orbit.webm`;
    await writeFile(path.join(out, file), webm, { flag: 'wx' });
    files.push({ file, type: movie.mimeType, bytes: webm.length });
    const { base64, ...video } = movie;
    const manifest = {
      label: 'Production mannequin studio — NOT in-game evidence',
      url: page.url(), source, style, songMs, viewport: { width: 1440, height: 1200, deviceScaleFactor: 1 },
      motionFps, identicalRecordedPoseSteps: true, captureReadbacksNotPerformanceMeasurement: true,
      fontsReady: true, cssAnimationsFrozen: true, files, stills,
      orbit: { file, label: videoLabel, freezePose, fixedView, startSongMs: songMs, requestedSeconds: seconds, startOrbitDegrees: 0, endOrbitDegrees: fixedView ? 0 : 360, canvasOnly: true, ...video },
      pendingParentInputs: ['Real-scale in-scene VR view and measurements', 'Real-scale in-scene webcam view and measurements'],
      limitations: ['Studio stills and orbit are not installed-game, physical VR, or webcam tracking acceptance.', 'Page stills include DOM header/controls; canvas-only video includes actual ruler geometry, not DOM captions.', 'Pixel nonblank checks plus visible actor metadata are guards, not silhouette/fidelity comparisons.'],
      pageErrors: errors, expectedConsole,
      timingNote: 'Video captures actual browser wall time; a slow renderer can make identical original-time steps play slower than real time. Use the separate no-readback benchmark for timing.',
    };
    // Publisher supplies this JSON to AEROBEAT_MODEL_MEDIA_MANIFEST. Paths are
    // relative to the published studio page; place these actual files beside it.
    // Use a separate output directory per source/run (exclusive writes, no overwrite).
    const media = {
      turntable: file, turntableLabel: videoLabel,
      front: `${prefix}-front.png`, side: `${prefix}-side.png`, back: `${prefix}-back.png`,
      inSceneVr: null, inSceneWebcam: null,
    };
    const resultFile = 'capture-result.json', manifestFile = 'media-manifest.json';
    await writeFile(path.join(out, resultFile), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
    await writeFile(path.join(out, manifestFile), JSON.stringify(media, null, 2) + '\n', { flag: 'wx' });
    console.log(`Captured ${files.length} actual studio files; media: ${path.join(out, manifestFile)}; details: ${path.join(out, resultFile)}`);
  } finally {
    try { if (context) await context.close(); }
    finally { await browser.close(); } // Disconnects from the shared BrowserServer; never kills it.
  }
}

main().catch(error => { const message = String(error.message), ws = process.env.AEROBEAT_E2E_BROWSER_WS; console.error(`Ghost model capture failed: ${ws ? message.replaceAll(ws, '[assigned browser endpoint]') : message}`); process.exitCode = 1; });
