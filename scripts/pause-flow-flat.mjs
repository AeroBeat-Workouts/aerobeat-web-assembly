// AEROBEAT_E2E_CAMERA_Y4M=/absolute/held-tpose.y4m node scripts/pause-flow-flat.mjs URL OUT [desktop|phone|both]
// Reuse the recorded T-pose still from e2e-my-music.mjs, not the cropped wrist fixture.
// Candidate screenshots only. Phone is a Chromium viewport, not a physical device.
import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const [url, out, mode = 'both'] = process.argv.slice(2);
const video = process.env.AEROBEAT_E2E_CAMERA_Y4M;
// Set CHECK_PAUSE_ANCHOR=1 with a moving camera recording to isolate gameplay placement.
const checkAnchor = process.env.CHECK_PAUSE_ANCHOR === '1';
const sizes = { desktop: { width: 1280, height: 720 }, phone: { width: 390, height: 844 } };
if (!url || !out || !video || !['both', ...Object.keys(sizes)].includes(mode)) {
  throw Error('Set AEROBEAT_E2E_CAMERA_Y4M; supply built integration URL, output directory and optionally desktop|phone|both');
}
await access(video);

// CHECK_PLAY_COVERS=1 adds cover samples to journey.json alongside existing
// loading, playing, pause and resumed stills. Uploads may predate the workout.
const checkCovers = process.env.CHECK_PLAY_COVERS === '1';
function observeCovers() {
  performance.setResourceTimingBufferSize(5000);
  const uploads = new WeakMap(), samples = [];
  let serial = 0;
  for (const method of ['compressedTexImage2D', 'compressedTexSubImage2D']) {
    const proto = WebGL2RenderingContext.prototype, original = proto[method];
    proto[method] = function (...args) {
      const result = original.apply(this, args);
      if (args[0] !== this.TEXTURE_2D) return result;
      const texture = this.getParameter(this.TEXTURE_BINDING_2D);
      if (!texture) return result;
      const ms = performance.now(), data = args[method === 'compressedTexImage2D' ? 6 : 7];
      const record = uploads.get(texture) ?? { id: ++serial, firstUploadMs: ms, calls: 0, bytes: 0 };
      record.lastUploadMs = ms;
      record.calls++;
      if (ArrayBuffer.isView(data)) record.bytes += data.byteLength;
      uploads.set(texture, record);
      return result;
    };
  }
  const keys = { between: 'between-song', playing: 'hud-song', paused: 'pause-song' };
  let prior, enteredMs;
  function sample() {
    const { round5: r, menu } = window.__integration, key = keys[r.route], ms = performance.now();
    if (prior !== r.route) { prior = r.route; enteredMs = ms; }
    if (!key || !r.kit) return;
    const part = [...r.kit.items].find(p => p.key === key && p.alive && !p.removing && !p.hidden && p.root.enabled && p.show >= .5);
    const art = part?.plateMat?.getParameter('uCover')?.data;
    const upload = uploads.get(art?.impl?._glTexture);
    const last = samples.at(-1);
    if (last?.enteredMs === enteredMs && last.visible === !!part && last.upload?.id === upload?.id && last.upload?.calls === upload?.calls) return;
    samples.push({ route: r.route, key, enteredMs, ms, elapsedMs: ms - enteredMs, visible: !!part,
      expectedEdge: r.route === 'playing' ? 512 : 256, width: art?.width, height: art?.height,
      upload: upload ? { ...upload } : null, coverBytes: art?._gpuSize, rendererBytes: menu.app.graphicsDevice._vram.tex });
  }
  const attach = () => {
    const app = window.__integration?.menu?.app;
    if (app) app.on('postrender', sample);
    else requestAnimationFrame(attach);
  };
  requestAnimationFrame(attach);
  window.__playCovers = () => ({ samples, resources: performance.getEntriesByType('resource')
    .filter(e => /\.ktx2$/i.test(new URL(e.name).pathname))
    .map(e => ({ path: new URL(e.name).pathname, startMs: e.startTime, endMs: e.responseEnd, transferBytes: e.transferSize })) });
}

// Project live kit targets exactly as in e2e-integration's flat Guest journey.
function observe() {
  const x = window.__integration;
  if (!x?.round5?.kit || !x.game.graph || !x.menu) return {};
  const { menu, game, state, round5 } = x;
  const canvas = menu.app.graphicsDevice.canvas, bounds = canvas.getBoundingClientRect();
  const hits = menu.hands.targetsOnScreen(), targets = {}, parts = [], disabled = [], playlists = {};
  let paint;
  // between.js paints a 16-unit track below the wrapped label on a transparent
  // plate. Find its opaque band, then measure the highlight on the centre row.
  function measureTrack(p) {
    const { width, height } = p.canvas, ctx = p.canvas.getContext('2d');
    const scale = width / p.canvasSize[0], left = Math.round(20 * scale);
    const column = ctx.getImageData(width >> 1, 0, 1, height).data;
    let run = 0;
    for (let y = Math.floor(64 * scale); y < height; y++) {
      run = column[y * 4 + 3] === 255 ? run + 1 : 0;
      if (run < 15 * scale) continue;
      const row = y - Math.round(7 * scale), total = width - 2 * left;
      const pixels = ctx.getImageData(left, row, total, 1).data;
      let filled = 0, track = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const rgb = pixels[i] * 65536 + pixels[i + 1] * 256 + pixels[i + 2];
        if (rgb === 0x385360 || rgb === 0xd3e2eb) track++;
        else if (pixels[i + 3] === 255) filled++;
      }
      if (filled + track >= total - 4) return { row, filled, total, fraction: filled / total };
    }
  }
  for (const p of round5.kit.items) {
    if (!p.alive || p.removing || p.hidden || p.want !== 1) continue;
    if (p.show >= .5) parts.push(p.key);
    if (p.key === 'between-progress' && p.show >= .5 && p.canvas && p.betweenPhase === 'loading') paint = measureTrack(p);
    if (p.playlist?.id) playlists[p.key] = p.playlist.id;
    if (p.disabled) disabled.push(p.key);
    const hit = hits[p.id];
    if (!hit || !p.target?.live || p.disabled || p.show < .99 || menu.moving) continue;
    const point = menu.context.camera.camera.worldToScreen(p.root.getPosition());
    if (point.x < hit.left || point.x > hit.right || point.y < hit.top || point.y > hit.bottom) continue;
    const cx = bounds.left + point.x * bounds.width / canvas.width;
    const cy = bounds.top + point.y * bounds.height / canvas.height;
    if (cx >= 0 && cx < innerWidth && cy >= 0 && cy < innerHeight) targets[p.key] = [cx, cy];
  }
  const g = game.graph.gameplay?.getSnapshot(), c = game.getBodyCalibrationSnapshot();
  const tracking = game.getBodyTrackingSnapshot(), prep = state.run?.preparation;
  return { ms: performance.now(), route: round5.route, parts, disabled, targets, playlists, paint,
    cameraX: menu.context.camera.getPosition().x, nose: game.lastNoseCameraDeflection,
    guest: !x.auth.signedIn && !x.auth.athlete, song: state.run?.map?.id, position: state.run?.position,
    session: g?.session?.state, time: g?.session?.timelinePositionMs,
    reason: g?.countdown?.reason, digit: g?.countdown?.value,
    loading: prep?.status, phase: prep?.phase, progress: prep?.operation?.loadingProgress, limit: prep?.operation?.loadingProgressLimit,
    mix: JSON.parse(localStorage.getItem('aerobeat.audio-mix.v1')),
    saved: Boolean(JSON.parse(localStorage.getItem('aerobeat.calibration.guest.v1'))?.profiles?.webcam),
    source: c.source, calibration: c.status, calibrationId: c.calibrationId,
    cameraReady: tracking.state === 'ready' && !tracking.error && tracking.feed?.source.readyState >= 2
      && tracking.feed.width > 0 && tracking.feed.height > 0 && Number.isFinite(tracking.feed.frameVersion) };
}

async function journey(browser, profile) {
  const dir = path.join(out, profile), viewport = sizes[profile];
  await mkdir(dir, { recursive: true });
  const phone = profile === 'phone';
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone });
  const report = { url, viewport, video: path.basename(video), steps: [], errors: [] };
  page.on('pageerror', e => report.errors.push(e.message));
  const origin = new URL(url).origin;
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) report.steps.push({ navigation: new URL(frame.url()).origin });
  });
  const inApp = () => new URL(page.url()).origin === origin;
  page.on('crash', () => console.error(profile, 'renderer crash'));
  const read = () => {
    assert(inApp(), 'Left Guest app; refusing further interaction');
    return page.evaluate(observe);
  };
  const capture = async (name, sample) => {
    console.log(profile, name, sample.route, sample.session, sample.time);
    report.steps.push({ name, ...sample });
    await page.screenshot({ path: path.join(dir, `${name}.png`), timeout: 60000 });
  };
  async function wait(label, test, timeout = 20000) {
    const until = Date.now() + timeout;
    do {
      const s = await read();
      if (s.route) {
        assert(s.guest, 'Expected Guest');
        assert(!['error', 'pending'].includes(s.loading), `Preparation ${s.loading}: ${s.phase}`);
        if (test(s)) return s;
      }
      await page.waitForTimeout(50);
    } while (Date.now() < until);
    throw Error(`Timed out waiting for ${label}`);
  }
  async function click(key, scroll, remaining = 8) {
    const s = await wait(key, s => s.targets[key] || (scroll && s.targets[scroll]
      && (!s.parts.includes(key) || s.disabled.includes(key))));
    if (!s.targets[key]) {
      assert(remaining > 0, `${key} still unavailable after scrolling`);
      await click(scroll);
      await page.waitForTimeout(500);
      return click(key, scroll, remaining - 1);
    }
    if (key === 'v2-card-0-0') {
      assert(s.playlists[key] && s.playlists[key] === s.playlists['v2-hero'], 'Daily thumbnail must match hero');
    }
    report.steps.push({ click: key, point: s.targets[key], ms: s.ms, route: s.route });
    if (phone) await page.touchscreen.tap(...s.targets[key]);
    else {
      await page.mouse.click(...s.targets[key], { delay: 80 });
      await page.mouse.move(1, 1);
    }
  }
  async function ceremony(name, destination) {
    const s = await wait(name, s => s.route === 'setup-webcam' && s.parts.includes('tpose-ring') && !s.saved);
    await capture(name, s);
    assert(!s.parts.some(k => ['back', 'camera-continue', 'calibration-redo'].includes(k) || k.startsWith('v2-nav-')), 'Unexpected ceremony navigation');
    if (destination === 'paused') assert.equal(s.session, 'paused_manual');
    const returned = await wait(`automatic ${destination}`, s => s.route === destination && s.saved
      && s.targets[destination === 'home' ? 'v2-hero' : 'pause-resume'], 120000);
    await capture(`${name}-returned`, returned);
    return returned;
  }
  try {
    if (checkCovers) await page.addInitScript(observeCovers);
    const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    assert(response?.ok(), `Entry HTTP ${response?.status()}`);
    const setup = await wait('fresh Guest setup', s => s.route === 'setup' && s.targets['setup-webcam'], 90000);
    assert(!setup.saved);
    report.build = await page.evaluate(() => window.__integration.build);
    await click('setup-webcam');
    await capture('tracking', await wait('live tracking', s => s.cameraReady && s.targets['camera-continue'], 120000));
    await click('camera-continue'); // Tracking Next only. No Continue during any ceremony.
    await ceremony('cal-first', 'home');
    if (!checkAnchor) {
      await click('v2-utility-calibrate');
      await ceremony('cal-home', 'home');
    }
    if (phone) {
      // Observe the browser event and hands.js's actual consumed target; no synthetic dispatch.
      page.on('console', msg => {
        if (msg.text().startsWith('flat-input:')) report.steps.push(JSON.parse(msg.text().slice(11)));
      });
      await page.evaluate(() => {
        const app = window.__integration;
        const log = data => console.debug('flat-input:' + JSON.stringify({ ms: performance.now(), route: app.round5.route, ...data }));
        for (const type of ['pointerdown', 'click']) window.addEventListener(type, e => {
          log({ type, trusted: e.isTrusted, point: [e.clientX, e.clientY], element: e.composedPath()[0].tagName });
        }, { capture: true, passive: true });
        let last;
        app.menu.hands.onState(s => {
          if (s.consumed && s.consumed !== last) log({ consumed: s.consumed.name });
          last = s.consumed;
        });
      });
    }
    // Same openPlaylist action, without tapping the phone hero that redirected to login.
    await click(phone ? 'v2-card-0-0' : 'v2-hero');
    if (phone) await click('preview-tab-playlist');
    await capture('preview', await wait('Daily Preview', s => s.route === 'preview' && s.targets['preview-workout-cta']));
    await click('preview-workout-cta');
    if (checkAnchor) {
      const samples = report.anchor = [];
      const span = key => Math.max(...samples.map(s => s[key])) - Math.min(...samples.map(s => s[key]));
      function samplePause(s) {
        if (s.session !== 'playing' || !s.targets['hud-pause'] || !s.nose?.active) return false;
        const [x, y] = s.targets['hud-pause'];
        samples.push({ time: s.time, noseX: s.nose.xDeflection, cameraX: s.cameraX, x, y });
        return true;
      }
      const start = await wait('visible Pause with tracking', samplePause, 240000);
      await capture('anchor-start', start);
      const end = await wait('moving camera', s => samplePause(s) && samples.length >= 6
        && span('noseX') > .05 && Math.abs(s.cameraX - start.cameraX) > .02, 30000);
      await capture('anchor-end', end);
      assert(span('x') < 1 && span('y') < 1, 'Pause drifted by at least one CSS pixel');
      await click('hud-pause');
      await capture('paused', await wait('manual pause', s => s.route === 'paused' && s.session === 'paused_manual'));
      assert.deepEqual(report.errors, []);
      return;
    }
    const loading = await wait('Up Next', s => s.route === 'between' && s.loading === 'loading'
      && Number.isFinite(s.progress) && s.parts.includes('between-progress'), 90000);
    const fills = report.fills = [];
    function sample({ ms, phase, progress, limit, paint }) {
      const last = fills.at(-1);
      assert(progress >= (last?.progress ?? 0) && progress <= limit && limit <= 1, 'Invalid loading progress');
      if (paint) assert(paint.fraction <= limit + 3 / paint.total, 'Paint exceeds next checkpoint');
      if (!last || last.phase !== phase || last.progress !== progress || last.paint?.filled !== paint?.filled)
        fills.push({ ms, phase, progress, limit, paint });
    }
    sample(loading);
    // Poll during screenshot capture too: a paint transition lasts just 240 ms.
    const [, playing] = await Promise.all([capture('loading', loading), wait('first song', s => {
      if (s.route === 'between' && s.loading === 'loading') sample(s);
      return s.route === 'playing' && s.session === 'playing' && s.time > 0;
    }, 150000)]);
    const painted = fills.filter(s => s.paint);
    assert(painted.at(-1)?.paint.fraction > painted[0]?.paint.fraction, 'No visible loading fill advance sampled');
    assert.equal(playing.position, 0);
    await capture('playing', playing);
    // A continuous recorded T-pose can trigger the native hold before the mouse gets there.
    const pause = await wait('pause input', s => s.targets['hud-pause'] || s.session === 'paused_manual');
    if (pause.session !== 'paused_manual') await click('hud-pause');
    const held = await wait('manual pause', s => s.route === 'paused' && s.session === 'paused_manual' && s.targets['pause-resume']);
    await capture('pause', held);
    const run = await page.evaluateHandle(() => window.__integration.state.run);
    const levels = [5, 5];
    async function adjust(i, goal) {
      const prefix = `pause-audio-${i}-`;
      while (levels[i] !== goal) {
        const step = Math.sign(goal - levels[i]);
        const arrow = prefix + (step > 0 ? 'right' : 'left');
        await click(arrow, 'pause-body-down');
        levels[i] += step;
        const endpoint = levels[i] === 0 || levels[i] === 10;
        const s = await wait(`Music/SFX ${levels.join('/')}`, s => s.mix?.musicVolume === levels[0] / 10
          && s.mix.sfxVolume === levels[1] / 10 && (!endpoint || (s.disabled.includes(arrow)
            && s.targets[prefix + (step > 0 ? 'left' : 'right')])));
        assert.equal(s.time, held.time);
        if (endpoint) await capture(`${i ? 'sfx' : 'music'}-${goal}`, s);
      }
    }
    for (const goal of [0, 10, 6]) await adjust(0, goal);
    for (const goal of [10, 0, 4]) await adjust(1, goal);
    await capture('volume', await read());
    await click('pause-recalibrate', 'pause-body-up');
    const returned = await ceremony('cal-pause', 'paused');
    assert.equal(returned.session, 'paused_manual');
    assert.equal(returned.time, held.time);
    assert.equal(returned.song, held.song);
    await click('pause-resume');
    for (const digit of [3, 2, 1]) {
      const s = await wait(`resume ${digit}`, s => s.reason === 'manual_resume' && s.digit === digit && s.parts.includes('resume-countdown'), 6000);
      await capture(`resume-${digit}`, s);
      assert(!s.parts.some(k => k.startsWith('pause-')), 'Pause parts during resume');
    }
    const resumed = await wait('advancing gameplay', s => s.route === 'playing' && s.session === 'playing' && s.time > held.time + 200);
    await capture('resumed', resumed);
    assert.equal(resumed.song, held.song);
    assert(await run.evaluate(original => original === window.__integration.state.run), 'Run replaced');
    assert.deepEqual(report.errors, []);
  } catch (error) {
    report.failure = error.message;
    if (inApp()) await capture('failure', await read().catch(() => ({}))).catch(() => {});
    throw error;
  } finally {
    if (checkCovers && inApp()) report.covers = await page.evaluate(() => window.__playCovers()).catch(() => null);
    await writeFile(path.join(dir, 'journey.json'), JSON.stringify(report, null, 2));
    await page.close();
  }
}

const browser = await chromium.launch({ headless: true, args: [
  '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required',
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
  `--use-file-for-fake-video-capture=${path.resolve(video)}`
] });
try {
  for (const profile of mode === 'both' ? Object.keys(sizes) : [mode]) {
    try { await journey(browser, profile); }
    catch (error) { console.error(profile, error); process.exitCode = 1; }
  }
} finally { await browser.close(); }
