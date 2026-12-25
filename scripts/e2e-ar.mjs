// VR_RECORD_VIDEO=1 node scripts/e2e-ar.mjs <integration.html URL> <output directory> [--guest|--retry|--preshell]
// Use --guest for Latest. Pro requires a local fixture build.
// Simulated stereo XR, not physical passthrough. No account or entitlement changes.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { assertArPhase, readSurroundingsState } from './surroundings-journey.mjs';

const [, , url, out, journey] = process.argv;
assert(process.argv.length <= 5 && [undefined, '--guest', '--retry', '--preshell'].includes(journey), 'Choose one journey');
const guest = journey === '--guest', retry = journey === '--retry', preshell = journey === '--preshell';
assert(url && out, 'Supply local Pro integration.html URL and capture directory');
const bundle = readFileSync(process.env.AEROBEAT_IWER || new URL(import.meta.resolve('iwer/build/iwer.min.js')), 'utf8');
mkdirSync(out, { recursive: true });
const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
const browser = ws ? await chromium.connect(ws) : await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || process.env.CHROME_BIN,
  args: ['--disable-background-networking', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const viewport = { width: 1280, height: 720 };
const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
const page = await context.newPage();
const report = { profile: 'IWER Quest 3 stereo', frames: {}, errors: [], passed: false };
page.on('pageerror', e => report.errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') console.error(m.text().slice(0, 500)); });
const utility = 'v2-utility-surroundings', modeButton = 'v2-utility-mode';
report.journey = journey?.slice(2) ?? 'pro';
const wait = (fn, arg, timeout = 60000) => page.waitForFunction(fn, arg, { polling: 50, timeout });
const button = (name, value) => page.evaluate(([key, v]) => window.__xrDevice.controllers.right.updateButtonValue(key, v), [name, value]);
const state = () => page.evaluate(readSurroundingsState);

function install(retry) {
  const d = window.__xrDevice = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true });
  d.installRuntime({ forceInstall: true });
  d.position.set(0, 1.6, 0);
  const rec = window.__xrRec = { calls: [], ends: 0, endsAtRequest: [] };
  // After startup refuse every automatic attempt (including VR's local fallback).
  // Only a trusted click on the matching retry button grants one more request.
  let tapped = null;
  if (retry) window.addEventListener('click', event => {
    if (event.isTrusted && rec.ends) tapped = event.composedPath().find(el => el instanceof HTMLButtonElement)?.textContent.trim();
  }, true);
  const request = navigator.xr.requestSession.bind(navigator.xr);
  navigator.xr.requestSession = async (mode, options) => {
    rec.calls.push(mode);
    rec.endsAtRequest.push(rec.ends);
    if (retry && rec.ends) {
      if (tapped !== `Tap to enter ${mode.slice(-2).toUpperCase()}`)
        throw new DOMException('Transient user activation required', 'SecurityError');
      tapped = null;
    }
    const session = await request(mode, options);
    session.addEventListener('end', () => rec.ends++, { once: true });
    return session;
  };
}

// IWER's immersive output is not in the browser page recording. Capture the
// actual stereo buffer and mirror the browser's audio destination instead.
function installRecording() {
  const mix = new AudioContext(), dest = mix.createMediaStreamDestination();
  const connect = AudioNode.prototype.connect;
  const taps = new Map();
  AudioNode.prototype.connect = function (node, ...args) {
    const result = connect.call(this, node, ...args);
    if (node === this.context.destination && this.context !== mix) {
      if (!taps.has(this.context)) {
        const tap = this.context.createMediaStreamDestination();
        mix.createMediaStreamSource(tap.stream).connect(dest);
        taps.set(this.context, tap);
      }
      connect.call(this, taps.get(this.context), ...args);
    }
    return result;
  };
  window.startRecording = async () => {
    await mix.resume();
    const app = window.__integration.menu.app, gl = app.graphicsDevice.gl;
    const canvas = document.createElement('canvas');
    const { framebufferWidth: w, framebufferHeight: h } = app.xr.session.renderState.baseLayer;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h), data = new Uint8Array(w * h * 4);
    const stream = canvas.captureStream(12);
    stream.addTrack(dest.stream.getAudioTracks()[0]);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' }), chunks = [];
    recorder.ondataavailable = event => chunks.push(event.data);
    let last = 0;
    function draw() {
      const layer = app.xr.session?.renderState.baseLayer;
      if (!layer || performance.now() - last < 80) return;
      last = performance.now();
      const previous = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layer.framebuffer);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, previous);
      for (let i = 0; i < h; i++) image.data.set(data.subarray(i*w*4, (i+1)*w*4), (h-1-i)*w*4);
      ctx.putImageData(image, 0, 0);
    }
    app.on('postrender', draw);
    recorder.start();
    window.stopRecording = () => new Promise(resolve => {
      app.off('postrender', draw);
      recorder.onstop = () => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(new Blob(chunks));
      };
      recorder.stop();
    });
  };
}

// Adapted from pause-flow-xr: project native targets for trusted flat input;
// in XR point the controller, verify native hover, then press the trigger.
async function target(key) {
  return (await wait(([key, allowLocked]) => {
    const x = window.__integration, m = x.menu;
    const p = [...x.round5.kit.items].find(p => p.key === key && p.alive && !p.removing && !p.hidden && p.root.enabled);
    if (m.moving || !p?.target?.live || p.disabled || (p.locked && !allowLocked) || p.show < .99 || p.want !== 1) return false;
    if (m.xr.active) return { id: p.id };
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    const t = m.context.camera.camera.worldToScreen(p.root.getPosition()), r = m.hands.targetsOnScreen()[p.id];
    if (r && t.x >= r.left && t.x <= r.right && t.y >= r.top && t.y <= r.bottom)
      return { x: b.left + t.x * b.width / canvas.width, y: b.top + t.y * b.height / canvas.height };
  }, [key, guest && key === utility])).jsonValue();
}
async function select(key) {
  console.log('Selecting', key);
  const hit = await target(key);
  if (hit.id == null) {
    assert.equal(key, preshell ? 'setup-ar' : 'setup-vr', 'Only initial XR setup may use a flat canvas click');
    assert(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y) === window.__integration.menu.app.graphicsDevice.canvas, hit), `${key}: menu canvas is covered`);
    await page.mouse.click(hit.x, hit.y, { delay: 100 });
    return;
  }
  await point(hit);
  await button('trigger', 1);
  await page.waitForTimeout(180);
  await button('trigger', 0);
  await pointAway();
}
const pointAway = () => page.evaluate(() => { window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0); });
async function point(hit) {
  if (hit.id == null) return page.mouse.move(hit.x, hit.y);
  await page.evaluate(id => {
    const x = window.__integration, d = window.__xrDevice, c = d.controllers.right;
    const r = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + .18, h.y - .35, h.z - .25);
    const t = [...x.round5.kit.items].find(p => p.id === id).root.getPosition();
    const dx = t.x - r.x - c.position.x, dy = t.y - r.y - c.position.y, dz = t.z - r.z - c.position.z;
    const q = [dy, -dx, 0, Math.hypot(dx, dy, dz) - dz], norm = Math.hypot(...q);
    c.quaternion.set(...q.map(v => v / norm));
  }, hit.id);
  await wait(id => window.__integration.menu.hands.targets.some(t => t.name === id && t.hovered), hit.id);
}
async function checkNavigation(frame, mode) {
  const keys = [utility, modeButton, 'v2-utility-calibrate', 'v2-utility-sound'];
  const controls = frame.controls = await page.evaluate(() => [...window.__integration.round5.kit.items]
    .filter(p => p.key?.startsWith('v2-utility-') && p.alive && !p.removing && !p.hidden && p.root.enabled)
    .map(p => {
      // The selected gold outline crosses the top center of the otherwise clear icon margin.
      const c = p.canvas, ctx = c.getContext('2d');
      const edgeAlpha = ctx.getImageData(Math.floor(c.width / 2), 1, 1, 1).data[3];
      return { key: p.key, x: p.x, edgeAlpha, live: p.target?.live && !p.disabled && p.show >= .99 && p.want === 1 };
    }).sort((a, b) => a.x - b.x));
  assert.deepEqual(controls.map(p => p.key), keys, `${mode}: utility order`);
  assert(controls.every((p, i) => p.live && (!i || p.x > controls[i - 1].x)), `${mode}: missing or overlapping utilities`);
  for (const control of controls.slice(0, 2)) {
    assert.equal(control.edgeAlpha, 0, `${mode}: unexpected selection border on ${control.key}`);
    await point(await target(control.key));
    control.tip = await (await wait(key => {
      const parts = [...window.__integration.round5.kit.items];
      if (!parts.some(p => p.key === key && p.alive && !p.removing && p.target?.hover)) return false;
      const tip = parts.find(p => p.key === 'v2-tooltip' && p.alive && !p.hidden && p.root.enabled && p.fade >= .99);
      if (!tip) return false;
      // Read the live tooltip as in round5-checkpoint-witness, without mutating the kit.
      const ctx = document.createElement('canvas').getContext('2d'), labels = [];
      ctx.fillText = text => labels.push(text);
      tip.draw(ctx, tip.w, tip.h, tip);
      return labels.join(' ');
    }, control.key)).jsonValue();
    if (mode === 'flat') await page.mouse.move(0, 0);
    else await pointAway();
    await wait(() => ![...window.__integration.round5.kit.items].some(p => p.key === 'v2-tooltip' && p.alive && !p.hidden));
  }
  assert.deepEqual(controls.slice(0, 2).map(p => p.tip),
    [mode === 'ar' ? 'Exit AR' : 'Enter AR', mode === 'vr' ? 'Exit VR' : 'Enter VR'], `${mode}: XR tips`);
}
async function home(mode) {
  await wait(mode => {
    const x = window.__integration;
    return x.menu.xr.active && !x.menu.xr.starting && x.menu.xr.mode === mode && x.round5.route === 'home';
  }, mode);
  await target(utility);
}
async function establishPrimaryHand() {
  // Establish primary hand without pointing at an action.
  await page.evaluate(() => { window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0); });
  await button('trigger', 1);
  await page.waitForTimeout(180);
  await button('trigger', 0);
}
async function switchXR(mode) {
  const before = await state();
  assert(before.active && before.mode !== mode);
  await select(mode === 'ar' ? utility : modeButton);
  const calls = [...before.calls], request = `immersive-${mode}`;
  if (retry) {
    const label = `Tap to enter ${mode.toUpperCase()}`;
    const tap = page.getByRole('button', { name: label, exact: true });
    await tap.waitFor({ state: 'visible' });
    assert.equal((await tap.textContent()).trim(), label);
    const flat = await state();
    assert(!flat.active && !flat.starting && flat.blend === null && flat.route === 'home');
    assert.equal(flat.ends, before.ends + 1);
    calls.push(request);
    if (mode === 'vr') calls.push(request); // local-floor, then local
    assert.deepEqual(flat.calls, calls);
    report.frames[`retry-${mode}`] = { state: flat, label };
    await page.screenshot({ path: join(out, `retry-${mode}.png`) });
    await tap.click();
    await tap.waitFor({ state: 'hidden' });
  }
  await home(mode);
  const after = await state();
  assert.deepEqual(after.calls, [...calls, request]);
  assert.equal(after.ends, before.ends + 1);
  report.endsAtRequest = await page.evaluate(() => window.__xrRec.endsAtRequest);
  assert.equal(report.endsAtRequest.at(-1), after.ends, 'Previous session must end before requesting the next');
}

// Both eyes from one rendered XR frame. Count original bytes before encoding.
function capture(session) {
  const x = window.__integration, app = x.menu.app;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { app.off('postrender', frame); reject(Error('No XR frame')); }, 30000);
    function frame() {
      clearTimeout(timer);
      try {
        if (!session || session !== app.xr.session) throw Error('XR session changed');
        const gl = app.graphicsDevice.gl, eyes = {};
        const prev = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pack = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
        try {
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, session.renderState.baseLayer.framebuffer);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          for (const eye of ['left', 'right']) {
            const { x, y, z: w, w: h } = app.xr.views.list.find(v => v.eye === eye).viewport;
            const data = new Uint8Array(w * h * 4);
            gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
            const s = { w, h, clear: 0, visible: 0, border: 0, borderClear: 0, borderColor: 0, center: 0, solid: 0, featherRows: 0 };
            for (let j = 0; j < h; j++) {
              let partial = 0, run = 0;
              for (let i = 0; i < w; i++) {
                const k = 4 * (j * w + i), a = data[k + 3], lit = Math.max(data[k], data[k + 1], data[k + 2]) > 3;
                const dx = Math.abs(i / w - .5), dy = Math.abs(j / h - .5);
                if (!a) s.clear++;
                if (a > 100 && lit) s.visible++;
                if (dx > .42 || dy > .42) { s.border++; if (!a) s.borderClear++; if (lit) s.borderColor++; }
                if (dx < .06 && dy < .06) { s.center++; if (a >= 245 && lit) s.solid++; }
                run = a > 8 && a < 247 ? run + 1 : 0;
                partial = Math.max(partial, run);
              }
              if (partial >= Math.max(3, w * .005)) s.featherRows++;
            }
            const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h), row = w * 4;
            for (let i = 0; i < h; i++) image.data.set(data.subarray(i * row, (i + 1) * row), (h - 1 - i) * row);
            // Only opaque VR ignores framebuffer alpha. Keep AR alpha intact.
            if (session.environmentBlendMode === 'opaque') for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
            ctx.putImageData(image, 0, 0);
            eyes[eye] = { stats: s, png: canvas.toDataURL().split(',')[1] };
          }
        } finally {
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, prev);
        }
        const g = x.game, native = g.graph.gameplay.getSnapshot().session, clock = g.graph.audio.getClockSnapshot();
        resolve({ eyes, route: x.round5.route, phase: x.menu.arEnvironment.phase, native: native?.state,
          session: native?.sessionId, map: x.state.run?.map?.id, source: g.graph.audio.getSource()?.id,
          playing: clock.playing, seconds: clock.positionSeconds });
      } catch (error) { reject(error); }
    }
    app.once('postrender', frame);
  });
}
const session = () => page.evaluateHandle(() => window.__integration.menu.app.xr.session);
async function shot(name, xr, route, phase = null) {
  const { eyes, ...frame } = await page.evaluate(capture, xr);
  const s = await state();
  report.frames[name] = { ...frame, state: s, left: eyes.left.stats, right: eyes.right.stats };
  for (const [eye, data] of Object.entries(eyes)) writeFileSync(join(out, `${name}-${eye}.png`), Buffer.from(data.png, 'base64'));
  console.log(name, frame.route, frame.phase, frame.seconds, eyes.left.stats);
  assert.equal(frame.route, route); assert.equal(s.route, route); assert.equal(frame.phase, phase);
  if (phase) assertArPhase(s, phase);
  else assert(s.active && s.type === 'immersive-vr' && s.blend === 'opaque' && s.phase === null && s.environment === false && s.sky);
  for (const [eye, { stats: p }] of Object.entries(eyes)) {
    const label = `${name} ${eye}`;
    if (!phase) { assert(p.borderColor > p.border * .5, `${label}: missing VR background`); continue; }
    assert(p.borderClear > p.border * .5 && p.clear > p.w * p.h * .1, `${label}: missing transparent surroundings`);
    assert(p.visible > p.w * p.h * .001, `${label}: missing foreground`);
    if (phase === 'gameplay') {
      assert(p.solid > p.center * .5, `${label}: missing opaque lane center`);
      assert(p.featherRows > p.h * .05, `${label}: missing sustained partial alpha`);
    }
  }
  return report.frames[name];
}

try {
  await page.addInitScript({ content: `${bundle}\n;(${install.toString()})(${retry});` });
  if (process.env.VR_RECORD_VIDEO === '1') await page.addInitScript(installRecording);
  // The Daily API allows localhost:5173. Route only this browser's static
  // requests to our isolated port, without binding another owner's port.
  const entry = new URL(url);
  if (entry.hostname === 'localhost' && entry.port !== '5173') {
    await page.route('http://localhost:5173/**', route => route.continue({ url: route.request().url().replace('localhost:5173', entry.host) }));
  }
  assert((await page.goto(url.replace(entry.host, entry.hostname === 'localhost' ? 'localhost:5173' : entry.host), { waitUntil: 'load', timeout: 90000 }))?.ok());
  await wait(() => window.__integration?.round5?.route === 'setup' && window.__integration.menu.xr.available);
  report.build = await page.evaluate(() => window.__integration.build);
  if (preshell) {
    // Computers start without AR; headsets already show it.
    if (await page.evaluate(() => [...window.__integration.round5.kit.items].some(p => p.key === 'setup-show-all' && p.alive))) {
      const more = await target('setup-show-all');
      await page.mouse.click(more.x, more.y, { delay: 100 });
    }
    await target('setup-ar');
    await page.screenshot({ path: join(out, 'preshell.png') });
  }
  await select(preshell ? 'setup-ar' : 'setup-vr');
  await wait(() => window.__integration.menu.app.xr.active && window.__integration.round5.route === 'setup-vr' && window.__integration.game.bodyCalibration?.running);
  const seq = await page.evaluate(() => {
    for (const side of ['left', 'right']) {
      const c = window.__xrDevice.controllers[side];
      c.position.set(side === 'left' ? -.8 : .8, 1.4, -.05);
      c.updateButtonValue('squeeze', 1);
    }
    return window.__integration.game.bodyCalibrationSequence ?? 0;
  });
  await wait(seq => window.__integration.game.bodyCalibrationSequence > seq, seq);
  await page.evaluate(() => {
    for (const side of ['left', 'right']) {
      const c = window.__xrDevice.controllers[side];
      c.updateButtonValue('squeeze', 0); c.quaternion.set(0, 1, 0, 0);
      c.position.set(side === 'left' ? -.18 : .18, 1.25, -.25);
    }
  });
  await home(preshell ? 'ar' : 'vr');
  await establishPrimaryHand();
  await page.evaluate(() => window.startRecording?.());
  const first = preshell ? await shot('ar-start', await session(), 'home', 'menu') : await shot('vr-before', await session(), 'home');
  const before = first.state;
  if (preshell) {
    assert.deepEqual(before.calls, ['immersive-ar']);
    assert.equal(before.ends, 0);
    await checkNavigation(first, 'ar');
  } else if (guest) {
    assert(!before.signedIn && before.available && before.utility?.locked);
    await select(utility);
    await page.waitForTimeout(750);
    const after = report.afterLockedSelect = await state();
    assert(after.active && after.mode === 'vr' && after.ends === 0);
    assert.deepEqual(after.calls, ['immersive-vr']);
  } else await exercisePro(before);
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.failure = String(error);
  report.lastState = await state().catch(() => null);
  console.error(report.lastState);
  throw error;
} finally {
  writeFileSync(join(out, 'ar.json'), JSON.stringify(report, null, 2));
  const video = await page.evaluate(() => window.stopRecording?.());
  if (video) writeFileSync(join(out, 'stereo.webm'), Buffer.from(video, 'base64'));
  await context.close();
  await browser.close();
}

async function exercisePro(before) {
  assert(before.available && before.utility && !before.utility.locked && !before.utility.disabled, 'Expected unlocked Pro AR fixture');
  await checkNavigation(report.frames['vr-before'], 'vr');
  await switchXR('ar');
  const ar = await session();
  const arHome = await shot('ar-home', ar, 'home', 'menu');
  await establishPrimaryHand();
  await checkNavigation(arHome, 'ar');
  if (!retry) await exerciseWorkout(ar);
  await switchXR('vr');
  const restored = (await shot('vr-restored', await session(), 'home')).state;
  assert.equal(restored.clearAlpha, before.clearAlpha);
  assert.equal(restored.sky, before.sky);
  assert.deepEqual(restored.calls, retry
    ? ['immersive-vr', 'immersive-ar', 'immersive-ar', 'immersive-vr', 'immersive-vr', 'immersive-vr']
    : ['immersive-vr', 'immersive-ar', 'immersive-vr']);
  assert.equal(restored.ends, 2);
  await establishPrimaryHand();
  await checkNavigation(report.frames['vr-restored'], 'vr');
  await exitVR(restored);
}

async function exerciseWorkout(ar) {
  await wait(() => window.__integration.content?.playlistOfTheDay?.maps?.length);
  await select('v2-hero');
  await target('preview-workout-cta');
  await shot('ar-preview', ar, 'preview', 'menu');
  await select('preview-workout-cta');
  await wait(() => {
    const x = window.__integration, g = x.game.graph;
    return x.round5.route === 'playing' && g.gameplay.getSnapshot().session?.state === 'playing' && g.audio.getClockSnapshot().playing
      && [...x.round5.kit.items].some(p => p.key === 'hud-pause' && p.alive && !p.hidden && p.show >= .99);
  }, null, 180000);
  const start = await shot('ar-playing', ar, 'playing', 'gameplay');
  await wait(t => window.__integration.game.graph.audio.getClockSnapshot().positionSeconds > t + .5, start.seconds);
  const later = await shot('ar-playing-later', ar, 'playing', 'gameplay');
  for (const key of ['session', 'map', 'source']) assert(start[key] && start[key] === later[key], `Missing or changed ${key}`);
  assert(start.playing && later.playing && start.native === 'playing' && later.native === 'playing' && later.seconds > start.seconds + .5);
  await button('thumbstick', 1);
  await wait(() => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual');
  await button('thumbstick', 0);
  await target('pause-exit');
  await shot('ar-paused', ar, 'paused', 'menu');
  await select('pause-exit');
  await select('results-home');
  await home('ar');
  await shot('ar-return', ar, 'home', 'menu');
}

async function exitVR(restored) {
  // The preshell enters VR automatically. Exit without refreshing to keep that input choice.
  await select(modeButton);
  await wait(() => {
    const x = window.__integration;
    return !x.menu.xr.active && !x.menu.xr.starting && !x.menu.app.xr.session && x.round5.route === 'home';
  });
  await target(utility);
  const flat = report.frames.flat = { state: await state() };
  await page.screenshot({ path: join(out, 'flat.png') });
  assert.deepEqual(flat.state.calls, restored.calls);
  assert.equal(flat.state.ends, 3);
  await checkNavigation(flat, 'flat');
}
