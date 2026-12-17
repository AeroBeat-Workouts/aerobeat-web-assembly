// AEROBEAT_E2E_CAMERA_Y4M=/absolute/held-tpose.y4m node scripts/pause-flow-flat.mjs URL OUT [desktop|phone|both]
// Reuse the recorded T-pose still from e2e-my-music.mjs, not the cropped wrist fixture.
// Candidate screenshots only. Phone is a Chromium viewport, not a physical device.
import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const [url, out, mode = 'both'] = process.argv.slice(2);
const video = process.env.AEROBEAT_E2E_CAMERA_Y4M;
const sizes = { desktop: { width: 1280, height: 720 }, phone: { width: 390, height: 844 } };
if (!url || !out || !video || !['both', ...Object.keys(sizes)].includes(mode)) {
  throw Error('Set AEROBEAT_E2E_CAMERA_Y4M; supply built integration URL, output directory and optionally desktop|phone|both');
}
await access(video);

// Project live kit targets exactly as in e2e-integration's flat Guest journey.
function observe() {
  const x = window.__integration;
  if (!x?.round5?.kit || !x.game.graph || !x.menu) return {};
  const { menu, game, state, round5 } = x;
  const canvas = menu.app.graphicsDevice.canvas, bounds = canvas.getBoundingClientRect();
  const hits = menu.hands.targetsOnScreen(), targets = {}, parts = [], disabled = [];
  for (const p of round5.kit.items) {
    if (!p.alive || p.removing || p.hidden || p.want !== 1) continue;
    if (p.show >= .5) parts.push(p.key);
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
  return { ms: performance.now(), route: round5.route, parts, disabled, targets,
    guest: !x.auth.signedIn && !x.auth.athlete, song: state.run?.map?.id, position: state.run?.position,
    session: g?.session?.state, time: g?.session?.timelinePositionMs,
    reason: g?.countdown?.reason, digit: g?.countdown?.value,
    loading: prep?.status, phase: prep?.phase, progress: prep?.operation?.loadingProgress,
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
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) console.log(profile, 'navigation', frame.url().split('?')[0]); });
  page.on('crash', () => console.error(profile, 'renderer crash'));
  const read = () => page.evaluate(observe);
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
  async function click(key, scroll) {
    const s = await wait(key, s => s.targets[key] || (scroll && s.targets[scroll] && !s.parts.includes(key)));
    if (!s.targets[key]) {
      await click(scroll);
      await page.waitForTimeout(500);
      return click(key);
    }
    report.steps.push({ click: key, ms: s.ms, route: s.route });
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
    const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    assert(response?.ok(), `Entry HTTP ${response?.status()}`);
    const setup = await wait('fresh Guest setup', s => s.route === 'setup' && s.targets['setup-webcam'], 90000);
    assert(!setup.saved);
    report.build = await page.evaluate(() => window.__integration.build);
    await click('setup-webcam');
    await capture('tracking', await wait('live tracking', s => s.cameraReady && s.targets['camera-continue'], 120000));
    await click('camera-continue'); // Tracking Next only. No Continue during any ceremony.
    await ceremony('cal-first', 'home');
    await click('v2-utility-calibrate');
    await ceremony('cal-home', 'home');
    await click('v2-hero');
    await capture('preview', await wait('Daily Preview', s => s.route === 'preview' && s.targets['preview-workout-cta']));
    await click('preview-workout-cta');
    const loading = await wait('Up Next', s => s.route === 'between' && s.loading === 'loading'
      && Number.isFinite(s.progress) && s.parts.includes('between-progress'), 90000);
    await capture('loading', loading);
    let progress = loading.progress;
    const playing = await wait('first song', s => {
      if (s.loading === 'loading' && s.progress !== progress) {
        assert(s.progress >= progress && s.progress <= 1, 'Invalid loading progress');
        progress = s.progress;
        report.steps.push({ ms: s.ms, phase: s.phase, progress });
      }
      return s.route === 'playing' && s.session === 'playing' && s.time > 0;
    }, 150000);
    assert.equal(playing.position, 0);
    await capture('playing', playing);
    // A continuous recorded T-pose can trigger the native hold before the mouse gets there.
    const pause = await wait('pause input', s => s.targets['hud-pause'] || s.session === 'paused_manual');
    if (pause.session !== 'paused_manual') await click('hud-pause');
    const held = await wait('manual pause', s => s.route === 'paused' && s.session === 'paused_manual' && s.targets['pause-resume']);
    await capture('pause', held);
    const run = await page.evaluateHandle(() => window.__integration.state.run);
    await click('pause-audio-0-right', 'pause-body-down');
    await wait('Music 6 / SFX 5', s => s.mix?.musicVolume === .6 && s.mix.sfxVolume === .5);
    await click('pause-audio-1-left', 'pause-body-down');
    await capture('volume', await wait('Music 6 / SFX 4', s => s.mix?.musicVolume === .6 && s.mix.sfxVolume === .4));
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
    await capture('failure', await read().catch(() => ({}))).catch(() => {});
    throw error;
  } finally {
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
