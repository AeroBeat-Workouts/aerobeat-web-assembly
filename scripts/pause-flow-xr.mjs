// node scripts/pause-flow-xr.mjs <built integration.html URL> <capture directory>
// Guest, IWER Quest 2. Adapted from e2e-integration.mjs (native kit selection and XR readback).
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { installIwerFlowActor, stopIwerFlowActor } from './iwer-flow-actor.mjs';

import { observeCovers } from './observe-play-covers.mjs';

// CHECK_PLAY_COVERS=1 adds throttled workout texture and network samples to pause-flow.json.
const checkCovers = process.env.CHECK_PLAY_COVERS === '1';
const [, , url, out] = process.argv;
const iwer = readFileSync(process.env.AEROBEAT_IWER || new URL(import.meta.resolve('iwer/build/iwer.min.js')), 'utf8');
if (url === '--check') {
  assert(chromium && iwer.includes('IWER'));
  console.log('Playwright and IWER bundle resolved');
  process.exit(0);
}
assert(url && out, 'Supply built integration.html URL and output directory');
mkdirSync(out, { recursive: true });
const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
const browser = ws ? await chromium.connect(ws) : await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required',
    ...(checkCovers ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [])],
});
// Measure twice, then inject missing native geometry at Preview. VR_RECORD_VIDEO=1 records either journey.
const candidate = process.env.VR_CALIBRATION_JOURNEY === '1';
const viewport = { width: 1280, height: 720 };
const context = await browser.newContext({ viewport, deviceScaleFactor: 1,
  recordVideo: process.env.VR_RECORD_VIDEO === '1' ? { dir: out, size: viewport } : undefined });
const page = await context.newPage();
const video = page.video();
const report = { url, profile: 'IWER Quest 2', frames: {}, errors: [] };
page.on('pageerror', e => report.errors.push(e.message));
const wait = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout, polling: 40 });
const button = (name, value) => page.evaluate(([key, v]) => {
  window.__xrDevice.controllers.right.updateButtonValue(key, v);
}, [name, value]);

async function select(key) {
  console.log('Selecting', key);
  const hit = await (await wait(key => {
    const x = window.__integration, m = x.menu;
    const p = [...x.round5.kit.items].find(p => p.key === key && p.alive && !p.removing && !p.hidden);
    if (m.moving || !p?.target?.live || p.disabled || p.show < .99 || p.want !== 1) return false;
    if (m.xr.active) return { id: p.id };
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    const t = m.context.camera.camera.worldToScreen(p.root.getPosition()), r = m.hands.targetsOnScreen()[p.id];
    if (r && t.x >= r.left && t.x <= r.right && t.y >= r.top && t.y <= r.bottom)
      return { x: b.left + t.x * b.width / canvas.width, y: b.top + t.y * b.height / canvas.height };
  }, key)).jsonValue();
  if (!hit.id) return page.mouse.click(hit.x, hit.y, { delay: 100 });
  await page.evaluate(id => {
    const x = window.__integration, d = window.__xrDevice, c = d.controllers.right;
    const r = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + .18, h.y - .35, h.z - .25);
    const t = [...x.round5.kit.items].find(p => p.id === id).root.getPosition();
    const dx = t.x - r.x - c.position.x, dy = t.y - r.y - c.position.y, dz = t.z - r.z - c.position.z;
    const q = [dy, -dx, 0, Math.hypot(dx, dy, dz) - dz], norm = Math.hypot(...q);
    c.quaternion.set(...q.map(v => v / norm));
  }, hit.id);
  // Only the primary hand hovers. A fresh trigger makes the right hand primary.
  if (candidate && key === 'v2-utility-calibrate') await page.waitForTimeout(500);
  else await wait(id => window.__integration.menu.hands.targets.some(t => t.name === id && t.hovered), hit.id, 8000);
  await button('trigger', 1);
  await page.waitForTimeout(130);
  await button('trigger', 0);
  await page.evaluate(() => { window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0); });
}

// Keep the observer in a Playwright handle, not on the product or page globals.
function observer(candidate) {
  const x = window.__integration, g = x.game, app = x.menu.app, xr = app.xr.session;
  let injectedProfile, violation = null;
  function calibration() {
    const c = g.getBodyCalibrationSnapshot(), rig = g.xrPresentation;
    const saved = JSON.parse(localStorage.getItem('aerobeat.calibration.guest.v1'))?.profiles?.xr;
    return { setup: c.source === 'xr' && c.status === 'pending' && g.bodyCalibration?.running === true,
      sequence: g.bodyCalibrationSequence ?? 0, saved: !!saved, retained: !!g.hostedVrCalibration?.body,
      retainedSequence: g.hostedVrCalibration?.seq, measuredRig: !!rig?.bodyMetricsProfile,
      profileUnchanged: injectedProfile && injectedProfile === JSON.stringify(saved),
      estimated: rig?.estimatedBody === true, needsPose: !!x.state.run?.preparation?.needsPose };
  }
  // Catch even a transient return to setup while the song is preparing.
  if (candidate) app.on('postrender', () => {
    if (!injectedProfile || violation) return;
    const c = calibration();
    if (!c.profileUnchanged || c.retained || c.measuredRig || c.setup || c.needsPose || x.round5.route === 'setup-vr')
      violation = { route: x.round5.route, ...c };
  });
  function read() {
    const snap = g.graph.gameplay.getSnapshot(), clock = g.graph.audio.getClockSnapshot();
    const parts = [...x.round5.kit.items].filter(p => p.alive && !p.hidden && p.show > 0 && p.root.enabled);
    const hud = parts.find(p => p.key === 'hud-pause');
    const stats = g.getHostedGameplayHudSnapshot();
    const pad = Array.from(xr.inputSources).find(s => s.handedness === 'right' && s.gamepad?.mapping === 'xr-standard')?.gamepad;
    return { ms: performance.now(), guest: !x.auth.signedIn, sameXR: app.xr.active && app.xr.session === xr,
      route: x.round5.route, visible: parts.map(p => p.key), state: snap.session?.state,
      ...(candidate && { ...calibration(), violation, playlist: x.round5.playlistId, daily: x.content?.playlistOfTheDay?.id,
        settled: parts.filter(p => !p.removing && p.show >= .99 && p.want === 1).map(p => p.key),
        tracking: snap.safety?.ready === true && snap.safety.freshCalibrationRequired === false && g.xrPresentation?.lostSinceMs === null }),
      visibility: xr.visibilityState, facing: g.xrPresentation?.body?.facingYawRad,
      lane: g.graph.renderer.gameplayRoot?.getLocalEulerAngles()?.y,
      world: g.graph.renderer.worldRoot?.getLocalEulerAngles()?.y,
      digit: snap.countdown?.value, reason: snap.countdown?.reason, map: x.state.run?.map?.id,
      session: snap.session?.sessionId, source: g.graph.audio.getSource()?.id,
      audio: clock.playing, seconds: clock.positionSeconds, pressed: pad?.buttons[3]?.pressed,
      score: stats?.score, combo: stats?.combo, multiplier: stats?.multiplier,
      progress: g.stickPauseHold?.progress, preparation: x.state.run?.preparation?.status,
      hudInteractive: hud && (typeof hud.onSelect === 'function' || !!hud.target?.live || x.menu.hands.targets.some(t => t.name === hud.id)) };
  }
  function capture(name) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { app.off('postrender', frame); reject(Error('Missing XR frame')); }, 10000);
      function frame() {
        try {
          const state = read(), gl = app.graphicsDevice.gl, layer = xr.renderState.baseLayer;
          // Progress changes may replace the panel between the wait and this frame.
          if (candidate && name === 'loading' && state.preparation === 'loading' && !state.settled.includes('between-progress')) {
            app.once('postrender', frame); return;
          }
          clearTimeout(timer);
          const { x, y, z: w, w: h } = app.xr.views.list.find(v => v.eye === 'left').viewport;
          const pixels = new Uint8Array(w * h * 4), previous = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
          const pack = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
          try {
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layer.framebuffer);
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
            gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          } finally {
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, previous);
          }
          if (!pixels.some((v, i) => i % 4 !== 3 && v > 3)) throw Error('Blank XR eye');
          const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h), row = w * 4;
          for (let i = 0; i < h; i++) image.data.set(pixels.subarray(i * row, (i + 1) * row), (h - 1 - i) * row);
          // The opaque headset ignores framebuffer alpha; PNG viewers do not.
          if (candidate) for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
          ctx.putImageData(image, 0, 0);
          resolve({ state, png: canvas.toDataURL().split(',')[1] });
        } catch (e) { reject(e); }
      }
      app.once('postrender', frame);
    });
  }
  return { read, capture, dropNativeGeometry() {
    const before = read();
    if (before.route !== 'preview' || !before.saved || !before.retained || g.hostedVrCalibration.session !== xr)
      throw Error('Expected measured Guest XR geometry at Preview');
    injectedProfile = JSON.stringify(JSON.parse(localStorage.getItem('aerobeat.calibration.guest.v1')).profiles.xr);
    g.hostedVrCalibration = null;
    return { description: 'Fault injection at Preview: cleared only game.hostedVrCalibration', before, after: read() };
  } };
}
let probe;
async function shot(name) {
  const { state, png } = await probe.evaluate((o, name) => o.capture(name), name);
  writeFileSync(join(out, `${name}.png`), Buffer.from(png, 'base64'));
  report.frames[name] = state;
  console.log(name, state.route, state.state, state.seconds);
  assert(state.sameXR && state.guest, 'Lost Guest XR context');
  return state;
}
async function candidateJourney() {
  async function screen(name, route, key) {
    await wait(([o, route, key]) => {
      const s = o.read(), x = window.__integration;
      return s.violation || s.preparation === 'error' || (s.route === route && !x.menu.moving && s.settled.includes(key)
        && (route !== 'setup-vr' || s.setup) && (route !== 'home' || x.content?.playlistOfTheDay?.maps?.length)
        && (route !== 'playing' || (s.state === 'playing' && s.audio && s.tracking)));
    }, [probe, route, key], route === 'playing' ? 180000 : 90000);
    const s = await shot(name);
    assert.equal(s.violation, null, 'Unexpected calibration or profile change after fault injection');
    assert(s.route === route && s.settled.includes(key), `Expected ${route} with ${key}`);
    assert.equal(s.setup, route === 'setup-vr');
    return s;
  }
  async function measure(name, home, key) {
    const before = await screen(name, 'setup-vr', 'calibration-header');
    await page.evaluate(() => {
      for (const hand of ['left', 'right']) {
        const c = window.__xrDevice.controllers[hand];
        c.position.set(hand === 'left' ? -.8 : .8, 1.4, -.05);
        c.quaternion.set(0, 0, 0, 1);
        c.updateButtonValue('squeeze', 1);
      }
    });
    await wait(seq => window.__integration.game.bodyCalibrationSequence > seq, before.sequence);
    await page.evaluate(() => {
      for (const hand of ['left', 'right']) {
        const c = window.__xrDevice.controllers[hand];
        c.updateButtonValue('squeeze', 0);
        // Keep the resting hand from stealing hover from the pointing hand.
        c.quaternion.set(0, 1, 0, 0);
        c.position.set(hand === 'left' ? -.18 : .18, 1.25, -.25);
      }
    });
    const after = await screen(home, 'home', key);
    assert(after.saved && after.retained && after.retainedSequence === after.sequence && after.sequence > before.sequence,
      'Expected a new measurement and automatic Home');
  }
  await measure('calibration', 'home', 'v2-utility-calibrate');
  await select('v2-utility-calibrate');
  await measure('recalibration', 'home-return', 'v2-hero');
  await select('v2-hero');
  const preview = await screen('preview', 'preview', 'preview-workout-cta');
  assert(preview.daily && preview.playlist === preview.daily, 'Not the daily playlist');
  report.faultInjection = await probe.evaluate(o => o.dropNativeGeometry());
  console.log(report.faultInjection.description);
  const { after } = report.faultInjection;
  assert(!after.retained && after.profileUnchanged && after.route === 'preview');
  await select('preview-workout-cta');
  const loading = await screen('loading', 'between', 'between-progress');
  assert.equal(loading.preparation, 'loading');
  const start = await screen('playing', 'playing', 'hud-pause');
  assert(start.session && start.map && start.source && Number.isFinite(start.seconds));
  await page.waitForTimeout(1500);
  const later = await screen('playing-later', 'playing', 'hud-pause');
  for (const s of [start, later]) {
    assert(s.audio && s.state === 'playing' && s.estimated && !s.measuredRig && s.tracking, 'Expected live unmeasured VR playback');
    assert(!s.retained && s.profileUnchanged, 'Expected missing native geometry and unchanged Guest profile');
    assert(s.session === start.session && s.map === start.map && s.source === start.source, 'Workout identity changed');
  }
  assert(later.seconds > start.seconds + .5, 'Song clock did not advance');
}
try {
  if (checkCovers) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    report.cpuRate = 4;
    await page.addInitScript(observeCovers);
  }
  await page.addInitScript({ content: `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest2); d.installRuntime({forceInstall:true}); window.__xrDevice=d; })();` });
  assert((await page.goto(url, { waitUntil: 'load', timeout: 90000 }))?.ok());
  await wait(() => window.__integration?.round5?.route === 'setup' && window.__integration.menu.xr.available, null, 90000);
  report.build = await page.evaluate(() => window.__integration.build);
  if (checkCovers) {
    report.renderer = await page.evaluate(() => {
      const gl = window.__integration.menu.app.graphicsDevice.gl;
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      return gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
    });
    assert.match(report.renderer, /SwiftShader/i, 'Cover capture requires SwiftShader, including on connected browsers');
  }
  await select('setup-vr'); // Trusted click also requests the session. No second entry or Continue.
  await wait(() => window.__integration.menu.app.xr.active && window.__integration.round5.route === 'setup-vr');
  await page.evaluate(candidate => {
    const d = window.__xrDevice;
    d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
    for (const hand of ['left', 'right']) {
      const c = d.controllers[hand], side = hand === 'left' ? -1 : 1;
      if (candidate) c.position.set(side * .18, 1.25, -.25);
      else c.position.set(side * .8, 1.4, -.05);
      c.quaternion.set(0, 0, 0, 1);
    }
  }, candidate);
  probe = await page.evaluateHandle(observer, candidate);
  if (candidate) await candidateJourney();
  else await pauseJourney();
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.failure = String(error);
  if (!candidate) report.actor ??= await page.evaluate(stopIwerFlowActor).catch(() => null);
  if (probe) await shot('failure').catch(() => {});
  else await page.screenshot({ path: join(out, 'failure.png'), timeout: 5000 }).catch(() => {});
  throw error;
} finally {
  if (checkCovers) {
    // Keep partial evidence on journey failures. A pause-flow pass isn't a cover verdict.
    report.covers = await page.evaluate(() => window.__playCovers()).catch(() => null);
    report.missingCompressedCovers = ['between', 'playing', 'paused'].filter(route =>
      !report.covers?.samples.some(s => s.route === route && s.visible && s.upload?.calls > 0 &&
        s.width === s.expectedEdge && s.height === s.expectedEdge));
  }
  try {
    await context.close();
    if (video) {
      report.video = join(out, candidate ? 'vr-calibration-journey.webm' : 'pause-flow.webm');
      await video.saveAs(report.video);
      await video.delete();
    }
  } finally {
    writeFileSync(join(out, 'pause-flow.json'), JSON.stringify(report, null, 2));
    await browser.close();
  }
}

async function pauseJourney() {
  await page.waitForTimeout(600);
  await shot('calibration');
  await page.evaluate(() => { for (const hand of ['left', 'right']) window.__xrDevice.controllers[hand].updateButtonValue('squeeze', 1); });
  await wait(() => {
    const c = window.__integration.game.getBodyCalibrationSnapshot();
    // Auto-return can release the live tracker before the next observer poll.
    const saved = JSON.parse(localStorage.getItem('aerobeat.calibration.guest.v1'))?.profiles?.xr;
    return (c.source === 'xr' && c.status === 'measured' && c.fresh && c.tracking && !!c.calibrationId)
      || (window.__integration.round5.route === 'home' && !!saved);
  });
  await page.evaluate(() => { for (const hand of ['left', 'right']) window.__xrDevice.controllers[hand].updateButtonValue('squeeze', 0); });
  await wait(() => {
    const x = window.__integration, p = x.content?.playlistOfTheDay;
    return x.round5.route === 'home' && !x.menu.moving && p?.source !== 'loading' && p?.maps?.length > 0;
  }, null, 90000);
  await page.waitForTimeout(1500);
  await shot('home');
  await select('v2-hero');
  await wait(() => window.__integration.round5.route === 'preview' && !window.__integration.menu.moving);
  await shot('preview');
  await select('preview-workout-cta');
  await wait(([o, covers]) => {
    const s = o.read();
    return s.route === 'playing' || (s.route === 'between' && (!covers || s.visible.includes('between-song')));
  }, [probe, checkCovers]);
  await shot('workout-start');
  if (process.env.VR_SYSTEM_MENU) {
    await wait(o => o.read().reason === 'initial_start', probe, 180000);
    await page.evaluate(() => {
      const a = -Math.PI / 8;
      const d = window.__xrDevice;
      d.quaternion.set(0, Math.sin(a), 0, Math.cos(a));
      for (const side of [-1, 1]) {
        const c = d.controllers[side < 0 ? 'left' : 'right'];
        c.position.set((.3 + side * .2) / Math.SQRT2, 1.1, (-.3 + side * .2) / Math.SQRT2);
      }
    });
    await shot('turned');
  }
  await wait(o => {
    const s = o.read(); return s.preparation === 'error' || (s.state === 'playing' && s.audio && s.visible.includes('hud-pause'));
  }, probe, 180000);
  const initial = await shot('playing');
  assert(initial.state === 'playing' && initial.session && initial.map && initial.source, 'Daily playback unavailable');
  assert.equal(initial.hudInteractive, false, 'XR pause indicator still accepts ray input');
  if (process.env.VR_SYSTEM_MENU) {
    const interrupted = [];
    for (const state of ['visible-blurred', 'visible']) {
      await page.evaluate(v => window.__xrDevice.updateVisibilityState(v), state);
      await page.waitForTimeout(2000);
      interrupted.push(await shot(state));
    }
    await page.waitForTimeout(2500);
    const after = await shot('returned');
    assert.equal(after.visibility, 'visible');
    for (const s of [...interrupted, after]) {
      assert(s.sameXR && s.session === initial.session && !s.audio && s.state === 'paused_manual');
      assert(!s.visible.includes('between-progress') && s.visible.includes('pause-resume'));
      assert(Math.abs(s.seconds - after.seconds) < .05);
    }
    assert(Math.abs(initial.world + initial.lane + 45) < 2, 'Playfield not ahead at song start');
    await select('pause-resume');
    await wait(o => o.read().reason === 'manual_resume', probe);
    await page.evaluate(() => window.__xrDevice.quaternion.set(0, 0, 0, 1));
    await wait(([o, seconds]) => { const s = o.read(); return s.state === 'playing' && s.audio && s.seconds > seconds + .5; }, [probe, after.seconds]);
    const resumed = await shot('resumed');
    assert(resumed.sameXR && resumed.session === initial.session && resumed.source === initial.source);
    assert(!resumed.visible.includes('between-progress') && Math.abs(resumed.world - initial.world) < .1);
    return;
  }
  // Keep swinging through both stick gestures so intervening notes can score too.
  await page.evaluate(installIwerFlowActor);
  const waitForCombo = () => wait(o => {
    const s = o.read();
    return s.state === 'playing' && s.score > 0 && s.combo >= 2 && /^[x×][248]$/.test(s.multiplier);
  }, probe, 90000);
  await waitForCombo();
  report.scored = await probe.evaluate(o => o.read());
  await button('thumbstick', 1);
  await wait(o => o.read().pressed && o.read().progress > 0, probe, 1500);
  report.short = await probe.evaluate(o => o.read());
  await button('thumbstick', 0);
  await page.waitForTimeout(1100);
  const cancelled = await shot('released');
  assert(cancelled.pressed === false && cancelled.progress === 0 && cancelled.state === 'playing' && cancelled.seconds > initial.seconds);
  await waitForCombo();
  await button('thumbstick', 1);
  await wait(o => o.read().progress >= .25, probe, 4000);
  const holding = await shot('holding');
  assert(holding.pressed && holding.progress > 0 && holding.progress < 1 && holding.state === 'playing');
  assert(holding.score > 0 && holding.combo >= 2 && /^[x×][248]$/.test(holding.multiplier), 'Missing earned combo in holding frame');
  await wait(o => o.read().state === 'paused_manual', probe, 8000);
  report.actor = await page.evaluate(stopIwerFlowActor);
  assert(!report.actor.error && report.actor.rows.some(row => row.map === initial.map &&
    row.judgements.some(j => j.result === 'hit' && row.attempted.includes(j.eventId))), 'No confirmed controller hit');
  await button('thumbstick', 0);
  await wait(o => o.read().route === 'paused' && o.read().visible.includes('pause-resume'), probe);
  await page.waitForTimeout(600);
  const paused = await shot('paused');
  await page.waitForTimeout(600);
  const still = report.still = await probe.evaluate(o => o.read());
  assert(paused.state === 'paused_manual' && still.state === 'paused_manual' && !paused.audio && !still.audio && Math.abs(still.seconds - paused.seconds) < .05);
  await select('pause-resume');
  for (const n of [3, 2, 1]) {
    await wait(([o, n]) => { const s = o.read(); return s.digit === n && s.visible.includes('resume-countdown'); }, [probe, n], 5000);
    const s = await shot(`resume-${n}`);
    assert(s.digit === n && s.state === 'countdown' && s.reason === 'manual_resume' && s.visible.includes('resume-countdown'));
    assert(!s.visible.some(k => k === 'pause-panel' || k === 'pause-resume'), 'Pause panel overlaps countdown');
  }
  await wait(([o, before]) => { const s = o.read(); return s.state === 'playing' && s.audio && s.seconds > before; }, [probe, paused.seconds]);
  const resumed = await shot('resumed');
  await page.waitForTimeout(800);
  const later = report.later = await probe.evaluate(o => o.read());
  for (const s of [cancelled, holding, paused, still, resumed, later]) {
    assert(s.sameXR && s.guest && s.map === initial.map && s.session === initial.session && s.source === initial.source, 'Workout identity changed');
  }
  assert(later.audio && later.state === 'playing' && later.seconds > resumed.seconds + .25 && later.seconds > paused.seconds);
}
