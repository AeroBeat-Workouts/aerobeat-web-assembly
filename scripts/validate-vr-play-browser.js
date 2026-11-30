// @ts-check
// VR slice 3 emulator probe: camera-free Play from VR controllers on the real <aero-game>
// (IWER-emulated Meta Quest 3; test-only). A song is selected through the fixture library, then:
//   - "Play in VR" (menu) enters VR and starts Play with an audio-only lease: no camera, no CV;
//   - the run waits in calibrating with an in-world HUD until a controller T-pose is held 1 s;
//   - the countdown then plays and gameplay starts; a controller swing scores a real Flow hit
//     into an XR score partition (webcam partitions are separate);
//   - B pauses, A resumes (in-world HUD shows Paused); controller loss pauses for a fresh T-pose.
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
  const state = () => game.evaluate((element) => { const g = element.graph.gameplay.getSnapshot(); return { state: g.session.state, purpose: g.session.purpose, countdown: g.countdown?.value ?? null, hud: element.graph.renderer.describe().xr.hud, presenting: element.graph.renderer.describe().xr.presenting, partitions: g.scorePartitions.map((p) => ({ id: p.partitionId.slice(-9), score: p.score, hits: p.hits })) }; });
  const grips = (left, right, leftQ = [0, 0, 0, 1], rightQ = [0, 0, 0, 1]) => page.evaluate(([l, r, lq, rq]) => { const d = window.__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(...lq); d.controllers.right.quaternion.set(...rq); }, [left, right, leftQ, rightQ]);
  const button = (hand, id, value) => page.evaluate(([h, b, v]) => window.__xrDevice.controllers[h].updateButtonValue(b, v), [hand, id, value]);

  // One left down note at 8 s (placement 5 = column 1, middle row) in a Flow chart.
  await game.evaluate(async (element) => {
    const { installScoredPlayHarness } = await import('/scripts/fixtures/scored-play-browser-harness.js');
    const event = { schema: 'aerobeat/resolved_content_event', version: 3, eventId: 'vr-play-down', centerTimestampMs: 8000, sourceEventIds: ['vr'], appearanceColor: '#2693ff', authoredBeat: { type: 'note', hand: 'left', placement: 5, direction: 'down', requiresDirection: true } };
    const harness = await installScoredPlayHarness(element, { events: [event], mode: 'flow', songDurationMs: 30000 });
    await harness.waitForAssets(); await harness.selectChart();
    element.setMenuOpen(true); element.renderPresenters(); element.syncVrButton();
    window.__vr = { element, harness, cameraRequests: () => element.__scoredPlayFixtureState?.cameraRequests };
  });
  await page.waitForFunction(() => window.__vr.element.graph.renderer.isXrAvailable(), null, { timeout: 8000 }).catch(() => {});
  const playButton = game.locator('[data-role="vr-play-button"]');
  ok(await playButton.isVisible(), 'Play in VR shown in the menu once a song is ready', await playButton.textContent());
  // Hands at the sides (not a T-pose) while entering.
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  await playButton.click();
  await page.waitForFunction(() => window.__vr.element.graph.renderer.describe().xr.presenting && window.__vr.element.sessionStartRequested, null, { timeout: 10000 }).catch(() => {});
  let s = await state();
  const media = await game.evaluate((element) => ({ lease: element.leaseSnapshotForGameplay().resources, camera: Boolean(element.graph.video.getRetainedCameraStream()), cv: element.graph.cv.running, input: element.sessionInputKind, menu: element.menuOpen }));
  ok(s.presenting && s.purpose === 'play' && media.input === 'xr', 'Play in VR: presenting, Play purpose, XR input', JSON.stringify({ s: s.state, media }));
  ok(JSON.stringify(media.lease) === '["audio"]' && !media.camera && !media.cv, 'camera-free: audio-only lease, no camera, no CV', JSON.stringify(media));
  await sleep(500);
  s = await state();
  ok(s.state === 'calibrating' && s.hud.visible && s.hud.lines.join(' ').includes('T-pose'), 'waits in calibrating with an in-world T-pose prompt', JSON.stringify({ state: s.state, hud: s.hud }));
  await shot('vr-play-1-tpose-prompt.png');

  // Controller T-pose (IWER head at 1.6 m): arms out at 1.4 m, 1.6 m apart, held 1.2 s.
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  await sleep(1300);
  s = await state();
  ok(s.state === 'countdown' || s.state === 'playing', 'T-pose held 1 s: calibrated, countdown starts', JSON.stringify({ state: s.state, countdown: s.countdown, hud: s.hud.lines }));
  if (s.state === 'countdown') { ok(s.hud.lines.length === 1 && /^[123]$/.test(s.hud.lines[0]), 'in-world countdown numeral', JSON.stringify(s.hud)); await shot('vr-play-2-countdown.png'); }
  await grips([-0.2, 1.4, -0.45], [0.2, 1.4, -0.45]);
  await page.waitForFunction(() => window.__vr.element.graph.gameplay.getSnapshot().session.state === 'playing', null, { timeout: 8000 }).catch(() => {});
  s = await state();
  ok(s.state === 'playing' && s.hud.lines[0].startsWith('Score'), 'playing with in-world score HUD', JSON.stringify({ state: s.state, hud: s.hud.lines }));
  const cal = await game.evaluate((element) => element.xrPresentation.calibration);
  ok(Math.abs(cal.armSpanM - 1.6) < 0.02 && Math.abs(cal.shoulderHeightM - 1.4) < 0.03, 'calibration from the T-pose: span 1.6 m, shoulders 1.4 m', JSON.stringify(cal));

  // Swing the left saber down through the 8 s note (column 1, row 1 => 0.2 m left of centre at shoulder height).
  const cell = cal.armSpanM / 4, sx = (j) => cal.bodyCentreM.x + (j - 1.5) * cell, hz = cal.bodyCentreM.z - cal.hitPlaneDistanceM;
  const pitchQ = (deg) => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
  await game.evaluate((element) => { window.__pulses = []; const r = element.graph.renderer, original = r.pulseXrHaptics.bind(r); r.pulseXrHaptics = (hand, i, ms) => { window.__pulses.push({ hand, i, ms }); return original(hand, i, ms); }; });
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    await game.evaluate(async (element, ms) => { await element.graph.audio.seek(ms / 1000); }, 7850 + t * 300);
    await grips([sx(1), cal.shoulderHeightM + 0.35 - t * 0.7, hz], [sx(2), cal.shoulderHeightM, hz], pitchQ(60), [0, 0, 0, 1]);
    await sleep(35);
  }
  await game.evaluate(async (element) => { await element.graph.audio.seek(9.5); });
  await sleep(300);
  const judged = await game.evaluate((element) => ({ judgements: element.graph.gameplay.getJudgements().map((j) => ({ id: j.eventId, result: j.result })), pulses: window.__pulses, partitions: element.graph.gameplay.getSnapshot().scorePartitions.map((p) => ({ xr: p.partitionId.endsWith('|input:xr'), score: p.score, hits: p.hits })) }));
  ok(judged.judgements.some((j) => j.id === 'vr-play-down' && j.result !== 'miss' && j.result !== 'ignored'), 'controller swing scores a real hit in VR Play', JSON.stringify(judged.judgements));
  ok(judged.partitions.length > 0 && judged.partitions.every((p) => p.xr) && judged.partitions.some((p) => p.score > 0), 'score recorded in the XR partition', JSON.stringify(judged.partitions));
  ok(judged.pulses.some((p) => p.hand === 'left'), 'haptic pulse on the hitting hand', JSON.stringify(judged.pulses));
  await shot('vr-play-3-after-hit.png');

  // B pauses, A resumes.
  await button('right', 'b-button', 1); await sleep(250); await button('right', 'b-button', 0); await sleep(300);
  s = await state();
  ok(s.state === 'paused_manual' && s.hud.lines[0] === 'Paused', 'B button pauses; in-world Paused HUD', JSON.stringify({ state: s.state, hud: s.hud.lines }));
  await shot('vr-play-4-paused.png');
  await button('right', 'a-button', 1); await sleep(250); await button('right', 'a-button', 0);
  await page.waitForFunction(() => ['countdown', 'playing'].includes(window.__vr.element.graph.gameplay.getSnapshot().session.state), null, { timeout: 6000 }).catch(() => {});
  s = await state();
  ok(s.state === 'countdown' || s.state === 'playing', 'A button resumes (countdown or playing)', s.state);
  await page.waitForFunction(() => window.__vr.element.graph.gameplay.getSnapshot().session.state === 'playing', null, { timeout: 6000 }).catch(() => {});

  // Controller loss pauses for a fresh T-pose.
  await page.evaluate(() => { window.__xrDevice.controllers.left.connected = false; });
  await sleep(700);
  s = await state();
  ok(s.state === 'paused_tracking' && s.hud.lines.join(' ').includes('T-pose'), 'controller lost: tracking pause, T-pose prompt', JSON.stringify({ state: s.state, hud: s.hud.lines }));
  await page.evaluate(() => { window.__xrDevice.controllers.left.connected = true; });
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  await sleep(1300);
  s = await state();
  ok(s.state === 'countdown' || s.state === 'playing', 'fresh T-pose recovers', s.state);

  // Exit VR mid-run pauses Play.
  await game.locator('[data-role="vr-button"]').dispatchEvent('click');
  await page.waitForFunction(() => !window.__vr.element.graph.renderer.describe().xr.presenting, null, { timeout: 8000 }).catch(() => {});
  await sleep(400);
  s = await state();
  ok(!s.presenting && s.state === 'paused_manual', 'Exit VR pauses camera-free Play', s.state);
  ok(errors.length === 0, 'no page errors', errors.join(' | '));
} finally {
  await browser.close(); await vite.close();
}
console.log(failed ? 'ORACLE vr-play FAIL' : 'ORACLE vr-play PASS');
process.exit(failed ? 1 : 0);
