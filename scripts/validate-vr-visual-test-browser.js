// @ts-check
// VR slices 1-2 emulator probe: the real <aero-game> Visual Test on an emulated Meta Quest 3
// (IWER, the Immersive Web Emulation Runtime, injected before page scripts; test-only).
//   - Enter VR appears only in Visual Test and starts an immersive local-floor session;
//   - the XR session (not window rAF) drives one runDisplayFrame per XRFrame;
//   - the gameplay world sits under a rig scaled by 1/cellMetres: the grid is at standing height;
//   - nose parallax, fixed camera pose and fit-to-aspect are off; head tracking moves the camera;
//   - (slice 2) controller grips drive both sabers/gloves, a real Flow hit scores and pulses haptics;
//   - Exit VR restores the flat camera, canvas size and window loop.
// Screenshots: AEROBEAT_VR_SHOTS (default .tmp/vr-shots). Exit 1 on any failure.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer as createViteServer } from 'vite';

const iwerPath = process.env.AEROBEAT_IWER ?? path.resolve('../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
assert(existsSync(iwerPath), `IWER emulator not found at ${iwerPath} (set AEROBEAT_IWER)`);
const iwer = readFileSync(iwerPath, 'utf8');
const shots = path.resolve(process.env.AEROBEAT_VR_SHOTS ?? '.tmp/vr-shots');
mkdirSync(shots, { recursive: true });
const slice2 = process.env.AEROBEAT_VR_SLICE !== '1';
const mode = process.env.AEROBEAT_VR_MODE === 'boxing' ? 'boxing' : 'flow';
const tag = mode === 'boxing' ? 'boxing-' : '';

const vite = await createViteServer({ appType: 'spa', configFile: 'vite.config.js', logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
await vite.listen();
const url = vite.resolvedUrls?.local?.[0];
assert(url, 'vite URL unavailable');
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = false;
const ok = (cond, label, detail = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${label}${detail ? ': ' + detail : ''}`); if (!cond) failed = true; };
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript({ content: iwer + `
    ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  await page.goto(url, { waitUntil: 'networkidle' });
  const game = page.locator('aero-game');
  await game.waitFor();
  const sleep = (ms) => page.waitForTimeout(ms);
  const shot = async (file) => { for (let i = 0; i < 8; i++) { const buf = await page.screenshot({ path: path.join(shots, file) }); if (buf.length > 15000) return; await sleep(80); } console.log(`  (${file}: only blank frames captured)`); };

  // One left down note at 6 s in a Flow chart (placement 5 = column 1, middle row).
  const setup = await game.evaluate(async (element, mode) => {
    const { installScoredPlayHarness } = await import('/scripts/fixtures/scored-play-browser-harness.js');
    const event = mode === 'boxing' ? { schema: 'aerobeat/resolved_content_event', version: 3, eventId: 'vr-hit', centerTimestampMs: 6000, sourceEventIds: ['vr'], authoredBeat: { type: 'straight_left', spatialTarget: { targetCell: 5, acceptedSubcells: [], sourceCell: -1 } } } : { schema: 'aerobeat/resolved_content_event', version: 3, eventId: 'vr-hit', centerTimestampMs: 6000, sourceEventIds: ['vr'], appearanceColor: '#2693ff', authoredBeat: { type: 'note', hand: 'left', placement: 5, direction: 'down', requiresDirection: true } };
    const harness = await installScoredPlayHarness(element, { events: [event], mode, songDurationMs: 30000 });
    await harness.waitForAssets(); await harness.selectChart();
    await element.startSession('visual_test', { requireDownloaded: false });
    element.setMenuOpen(false, { freshSession: true }); await element.menuPauseTail;
    window.__vr = { element, harness };
    const session = element.graph.gameplay.getSnapshot().session;
    return { purpose: session.purpose, state: session.state, error: element.lastError?.message ?? null };
  }, mode);
  assert.equal(setup.purpose, 'visual_test'); assert.equal(setup.state, 'playing'); assert.equal(setup.error, null);
  await page.waitForFunction(() => window.__vr.element.graph.renderer.isXrAvailable(), null, { timeout: 8000 }).catch(() => {});
  const button = game.locator('[data-role="vr-button"]');
  ok(await button.isVisible(), 'Enter VR button shown in Visual Test', await button.textContent());
  const flat = await game.evaluate((element) => { const c = element.canvasElement(); const p = element.graph.renderer.cameraEntity.getPosition(); return { w: c.width, h: c.height, loop: Boolean(element.frameLoop), parent: element.graph.renderer.cameraEntity.parent?.name, pos: [p.x, p.y, p.z] }; });
  await shot(`vr-${tag}0-flat-test.png`);

  await button.click();
  await page.waitForFunction(() => window.__vr.element.graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
  const xr = await game.evaluate((element) => element.graph.renderer.describe().xr);
  ok(xr.presenting, 'VR session presenting', JSON.stringify(xr));
  ok(xr.space === 'local-floor', 'local-floor reference space', String(xr.space));
  ok((await button.textContent()) === 'Exit VR', 'button now reads Exit VR');
  const frames0 = await game.evaluate((element) => element.displayFrameCount);
  await sleep(600);
  const s = await game.evaluate((element) => {
    const r = element.graph.renderer, cam = r.cameraEntity, rig = cam.parent, p = cam.getPosition(), sc = rig.getLocalScale();
    return { frames: element.displayFrameCount, windowLoop: Boolean(element.frameLoop), frameTimer: element.frameTimer, parent: rig.name, scale: sc.x, camY: p.y, camZ: p.z, clearA: cam.camera.clearColor.a, manual: r.describe().manualRendering, cal: element.xrPresentation?.calibration, parallax: r.gameplayVisualExperimentConfig.noseCameraParallax };
  });
  ok(s.frames - frames0 > 10 && !s.windowLoop && s.frameTimer === 1, 'XR session drives display frames (window loop stopped)', `${s.frames - frames0} frames in 0.6 s`);
  ok(s.parent === 'aero-xr-rig' && Math.abs(s.scale - 1 / s.cal.cellMetres) < 1e-6, 'camera under the VR rig scaled 1/cellMetres (Flow: Beat Saber 0.6 m lanes)', `${s.parent} ${s.scale}`);
  // IWER's headset stands at 1.6 m: eyes 25 cm above the shoulders => shoulders (judge Y = 1) at 1.35 m.
  ok(Math.abs(s.camY - (1 + 0.25 / s.cal.cellMetres)) < 0.05, 'head sits 25 cm above shoulder row (row 1) in world units', s.camY.toFixed(3));
  ok(Math.abs(s.camZ - s.cal.hitPlaneDistanceM / s.cal.cellMetres) < 0.05, 'hit plane at the mode hit distance in front of the head', s.camZ.toFixed(3));
  ok(s.clearA === 1 && s.manual === false, 'opaque clear, PlayCanvas-owned loop');
  await shot(`vr-${tag}1-enter.png`);

  // Head tracking: turn the head; the camera follows. The parallax offset stays at zero.
  const look = async (yawDeg, pitchDeg) => {
    await page.evaluate(([y, p]) => { const r = Math.PI / 180, cy = Math.cos(y * r / 2), sy = Math.sin(y * r / 2), cp = Math.cos(p * r / 2), sp = Math.sin(p * r / 2); window.__xrDevice.quaternion.set(sp * cy, cp * sy, -sp * sy, cp * cy); }, [yawDeg, pitchDeg]);
    await sleep(300);
    return game.evaluate((element) => { const f = element.graph.renderer.cameraEntity.forward; return [f.x, f.y, f.z]; });
  };
  let f = await look(-60, 0); ok(f[0] > 0.8, 'head turned right: camera turns right', f.map((v) => v.toFixed(2)).join(','));
  await shot(`vr-${tag}2-look-right.png`);
  f = await look(0, -30); ok(f[1] < -0.4 && f[2] < -0.8, 'head pitched down: camera looks down the track', f.map((v) => v.toFixed(2)).join(','));
  await shot(`vr-${tag}3-look-down.png`);
  f = await look(0, 0);

  if (slice2) {
    // Controllers: place both grips in front of the shoulders and check the sabers follow.
    const placeGrips = (left, right, leftQ = [0, 0, 0, 1], rightQ = [0, 0, 0, 1]) => page.evaluate(([l, r, lq, rq]) => { const d = window.__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(...lq); d.controllers.right.quaternion.set(...rq); }, [left, right, leftQ, rightQ]);
    await placeGrips([-0.2, 1.35, -0.45], [0.2, 1.35, -0.45]);
    await sleep(300);
    const eq = await game.evaluate((element) => ({ poses: element.currentEquipmentPoses.map((p) => ({ role: p.role, mode: p.mode, x: +p.anchor.x.toFixed(3), y: +p.anchor.y.toFixed(3) })), staged: element.graph.renderer.describe().equipment }));
    const tol = mode === 'boxing' ? 0.1 : 0.06; // gloves sit 6 cm forward of the (tilted) grip
    const L = eq.poses.find((p) => p.role === 'left_wrist'), R = eq.poses.find((p) => p.role === 'right_wrist');
    ok(Boolean(L && R) && Math.abs(L.x - 1) < tol && Math.abs(R.x - 2) < tol && Math.abs(L.y - 1) < tol && Math.abs(R.y - 1) < tol, `both ${mode === 'boxing' ? 'gloves' : 'sabers'} follow the controller grips (judge columns 1 and 2, row 1; within ${tol * 40} cm)`, JSON.stringify(eq.poses));
    ok(eq.staged.instanceCount === 2 && eq.staged.modes.every((m) => m.endsWith(`:${mode}`)), `two ${mode} equipment pieces staged in VR`, JSON.stringify(eq.staged.modes));
    await shot(`vr-${tag}4-sabers.png`);
    // Swing the left saber down through the 6 s note (column 1, row 1) and check a real scored hit + haptics.
    await game.evaluate((element) => { window.__pulses = []; const r = element.graph.renderer, original = r.pulseXrHaptics.bind(r); r.pulseXrHaptics = (hand, intensity, ms) => { window.__pulses.push({ hand, intensity, ms }); return original(hand, intensity, ms); }; });
    const pitchQ = (deg) => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, songMs = 5850 + t * 300;
      await game.evaluate(async (element, ms) => { await element.graph.audio.seek(ms / 1000); }, songMs);
      if (mode === 'boxing') { const out = t < 0.45 ? t / 0.45 : t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; await placeGrips([-0.08 - 0.12 * out, 1.03 + 0.32 * out, -0.2 - 0.4 * out], [0.1, 1.05, -0.2]); }
      else await placeGrips([-0.2, 1.35 + 0.35 - t * 0.7, -0.45], [0.2, 1.35, -0.45], pitchQ(60), [0, 0, 0, 1]);
      await sleep(35);
    }
    await game.evaluate(async (element) => { await element.graph.audio.seek(7.5); });
    await sleep(300);
    const judged = await game.evaluate((element) => ({ judgements: element.graph.gameplay.getJudgements().map((j) => ({ id: j.eventId, result: j.result, diagnostics: j.diagnostics })), pulses: window.__pulses, feedback: element.testAutomaticFeedbackEnabled }));
    ok(judged.feedback === false, 'VR Test scores real controller input (automatic feedback off)');
    ok(judged.judgements.some((j) => j.id === 'vr-hit' && j.result !== 'miss' && j.result !== 'ignored'), `controller ${mode === 'boxing' ? 'punch' : 'swing'} scores a real ${mode} hit`, JSON.stringify(judged.judgements));
    ok(judged.pulses.length > 0 && judged.pulses.every((p) => p.hand === 'left' && p.intensity > 0), 'haptic pulse on the hitting hand', JSON.stringify(judged.pulses));
    await shot(`vr-${tag}5-after-hit.png`);
  }

  await button.dispatchEvent('click');
  await page.waitForFunction(() => !window.__vr.element.graph.renderer.describe().xr.presenting, null, { timeout: 8000 }).catch(() => {});
  await sleep(300);
  const after = await game.evaluate((element) => { const c = element.canvasElement(), cam = element.graph.renderer.cameraEntity, p = cam.getPosition(); return { presenting: element.graph.renderer.describe().xr.presenting, w: c.width, h: c.height, loop: Boolean(element.frameLoop), parent: cam.parent?.name, pos: [p.x, p.y, p.z], label: element.shadowRoot.querySelector('[data-role="vr-button"]').textContent, manual: element.graph.renderer.describe().manualRendering }; });
  ok(!after.presenting && after.label === 'Enter VR', 'Exit VR: session ended, button reads Enter VR');
  ok(after.loop === flat.loop && after.parent === flat.parent && after.manual === true, 'window display loop and flat camera restored', JSON.stringify({ loop: after.loop, parent: after.parent }));
  ok(after.w === flat.w && after.h === flat.h, 'flat canvas size restored', `${after.w}x${after.h} vs ${flat.w}x${flat.h}`);
  ok(Math.abs(after.pos[2] - 5) < 0.01 && Math.abs(after.pos[1] - (mode === 'boxing' ? 2 : 1)) < 0.01, 'camera back at the gameplay design pose', after.pos.map((v) => v.toFixed(2)).join(','));
  await shot(`vr-${tag}6-exit.png`);
  ok(errors.length === 0, 'no page errors', errors.join(' | '));
} finally {
  await browser.close(); await vite.close();
}
console.log(failed ? 'ORACLE vr-visual-test FAIL' : 'ORACLE vr-visual-test PASS');
process.exit(failed ? 1 : 0);
