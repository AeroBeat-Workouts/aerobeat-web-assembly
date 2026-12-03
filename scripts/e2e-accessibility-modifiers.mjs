// @ts-check
// Remote-only built-game check, parent Beads 2i8p / 4go3. NEVER launches a browser/server.
// Run only in the parent's assigned browser slot. No menu/tier or installed acceptance claim.
// Required: AEROBEAT_TEST_URL and AEROBEAT_E2E_BROWSER_WS (Playwright server),
// or AEROBEAT_BROWSER_CDP (CDP HTTP/WS endpoint). Optional AEROBEAT_PLAYWRIGHT_MODULE.
// AEROBEAT_FIXTURE_ZIP: existing genuine Beat Saber ZIP on this controlling host;
// otherwise imports the existing project fixture map 1dcf4 over the real network.
// AEROBEAT_MAP_ID / AEROBEAT_MAP_VERSION can pin that acquisition instead.
// Remote browser must already have fake-camera/autoplay/WebGL flags and any Y4M file.
// AEROBEAT_INPUTS=flat,vr AEROBEAT_MODES=flow,boxing AEROBEAT_HANDS=left,right
// AEROBEAT_POSE_MODE=landmarks: explicit opt-in, real fakecam+CV; synthetic CV OUTPUT only.
// AEROBEAT_POSE_MODE=camera (default): untouched CV, parent recording must calibrate;
// controlled missing-hand tests are reported as gaps, never simulated passes.
// AEROBEAT_IWER points at the project's iwer.min.js; screenshots/results in AEROBEAT_OUT.
// Adapted from e2e-vr-visual-test.mjs (IWER setup, genuine map import, webcam CV seam).
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;
const url = env.AEROBEAT_TEST_URL;
const ws = env.AEROBEAT_E2E_BROWSER_WS ?? env.AEROBEAT_BROWSER_WS;
const cdp = env.AEROBEAT_BROWSER_CDP;
const inputs = (env.AEROBEAT_INPUTS ?? 'flat,vr').split(',');
const modes = (env.AEROBEAT_MODES ?? 'flow,boxing').split(',');
const hands = (env.AEROBEAT_HANDS ?? 'left,right').split(',');
const poseMode = env.AEROBEAT_POSE_MODE ?? 'camera';
const defaults = { seated: false, oneHanded: null, speed: 1, mirror: false };
const out = path.resolve(env.AEROBEAT_OUT ?? path.join(repo, '.tmp', `accessibility-${Date.now()}`));
mkdirSync(out, { recursive: true });
const report = { evidence: 'unexecuted', installedAcceptance: false, url, poseMode, fixture: env.AEROBEAT_FIXTURE_ZIP ?? `beatsaver:${env.AEROBEAT_MAP_ID ?? '1dcf4'}`, cases: [], gaps: [], setupError: null };
let browser;
const contexts = new Set();
const writeReport = () => writeFileSync(path.join(out, 'results.json'), JSON.stringify(report, null, 2));
const check = (row, name, pass, actual) => {
  row.checks.push({ name, pass: Boolean(pass), actual });
  if (!pass) throw new Error(name);
};
const snapshot = (game) => game.evaluate(g => ({
  modifiers: g.getWorkoutModifiersSnapshot(),
  session: g.graph.gameplay.getSnapshot().session,
  clock: g.graph.audio.getClockSnapshot(), rate: g.graph.audio.getPlaybackRate?.(),
  content: g.graph.content.getSnapshot(), input: g.graph.input.getSnapshot(),
  equipment: g.xrEquipment?.frame?.equipmentPoses?.map(p => ({ role: p.role })) ?? null,
  error: g.lastError ?? null,
}));
const stateWait = (page, states, timeout = 30000) => page.waitForFunction(expected => expected.includes(document.querySelector('aero-game')?.graph?.gameplay.getSnapshot().session?.state), states, { timeout });

// This is NOT a replacement camera/CV/audio/content service. Only getLatestPoseFrame
// is adapted at the existing runner's CV-output seam. Missing wrists are omitted,
// not granted confidence or manufactured by the input/calibration service.
async function installLandmarkFeed(game) {
  await game.evaluate(g => {
    const parent = g.parentNode, original = g.serviceGraphFactory;
    const feed = window.__accessibilityPose = { mode: 'tpose', missing: null, frames: 0 };
    g.remove();
    g.serviceGraphFactory = options => {
      const graph = original(options), real = graph.cv, cv = {};
      for (const key of Object.getOwnPropertyNames(real)) {
        const desc = Object.getOwnPropertyDescriptor(real, key);
        if (desc.get) Object.defineProperty(cv, key, { get: () => real[key], enumerable: true });
        else cv[key] = typeof desc.value === 'function' ? (...args) => real[key](...args) : desc.value;
      }
      cv.getLatestPoseFrame = () => {
        if (!real.running) return undefined;
        const y = feed.mode === 'tpose' ? .4 : .58;
        const points = { nose: [.5, .2], left_shoulder: [.35, .4], right_shoulder: [.65, .4], left_elbow: [.2, y], right_elbow: [.8, y], left_wrist: [.05, y], right_wrist: [.95, y], left_hip: [.43, .68], right_hip: [.57, .68] };
        feed.frames++;
        return Object.freeze({ sourceId: 'aero.mediapipe.live', timestampMs: performance.now(), mirrored: true,
          landmarks: Object.freeze(Object.entries(points).filter(([name]) => name !== `${feed.missing}_wrist` && name !== `${feed.missing}_elbow`).map(([name, [x, y]]) => Object.freeze({ name, x, y, confidence: .99 }))) });
      };
      return Object.freeze({ ...graph, cv: Object.freeze(cv) });
    };
    parent.append(g);
  });
}

async function setMissing(page, input, hand, missing) {
  if (input === 'flat') return page.evaluate(value => { window.__accessibilityPose.missing = value; }, missing ? hand : null);
  return page.evaluate(({ hand, missing }) => { window.__xrDevice.controllers[hand].connected = !missing; }, { hand, missing });
}

async function importFixture(game, page) {
  if (env.AEROBEAT_FIXTURE_ZIP) {
    const bytes = [...readFileSync(env.AEROBEAT_FIXTURE_ZIP)];
    await game.evaluate((g, bytes) => g.importLocalZip(new Uint8Array(bytes)), bytes);
  } else {
    await game.evaluate((g, fixture) => g.importBeatSaverById(fixture.id, fixture.version), { id: env.AEROBEAT_MAP_ID ?? '1dcf4', version: env.AEROBEAT_MAP_VERSION });
  }
  await page.waitForFunction(() => { const g = document.querySelector('aero-game'); return g.downloadedPlayable() && !g.pendingLibrarySelection; }, null, { timeout: 180000 });
}

function chartChecks(row, data, base, settings) {
  const c = data.content, v = c.selectedVariant, events = c.resolvedEvents ?? [];
  check(row, 'real imported nonempty chart', events.length > 0 && Boolean(c.song?.audio?.filePath), { packageId: c.packageId, variant: v, events: events.length, audio: c.song?.audio });
  check(row, 'modified identity differs, unranked and local-only', v.ranked === false && v.localOnly === true && JSON.stringify(v.scoreIdentityHash) !== JSON.stringify(base.selectedVariant.scoreIdentityHash), v);
  const expected = ['seated', `one_handed_${settings.oneHanded}`, 'mirror', settings.speed === .75 ? 'speed_slow' : 'speed_fast'];
  check(row, 'all selected modifiers reach derived content', expected.every(id => v.modifierIds.includes(id)), v.modifierIds);
  const bad = [], times = [];
  let targetCount = 0;
  for (const e of events) {
    const b = e.authoredBeat ?? e;
    const type = b.type ?? e.type;
    const cells = [b.placement, b.startPlacement, b.endPlacement, b.tailPlacement, (e.spatialTarget ?? b.spatialTarget)?.targetCell].filter(Number.isInteger);
    if (/^(knee_|squat$|weave_|obstacle$|bomb$|guard$|arc$|burst$)/u.test(type)) bad.push({ eventId: e.eventId, type });
    if (b.hand && b.hand !== settings.oneHanded || /_(left|right)$/u.test(type) && !type.endsWith(`_${settings.oneHanded}`)) bad.push({ eventId: e.eventId, hand: b.hand, type });
    targetCount += cells.length;
    if (cells.some(cell => cell !== (settings.oneHanded === 'left' ? 5 : 6))) bad.push({ eventId: e.eventId, cells });
    times.push({ start: e.centerTimestampMs, end: e.intervalEndTimestampMs ?? e.centerTimestampMs });
  }
  check(row, 'seated reach and chosen physical hand, no two-hand/avoidance demands', targetCount > 0 && bad.length === 0, { targetCount, errors: bad.slice(0, 20) });
  times.sort((a, b) => a.start - b.start);
  const crowded = times.filter((t, i) => i > 0 && t.start < times[i - 1].end + 400 - .001);
  check(row, 'one-hand intervals retain at least 400 song-ms recovery', crowded.length === 0, crowded.slice(0, 20));
}

// Controller-only subset of installSwingDriver in e2e-vr-visual-test.mjs:452–560.
// Same calibration transform, 60-degree Flow blade and existing minimum-jerk
// Boxing kinematics. No judgement, time, score or controller connectivity injection.
async function installSwingDriver(game) {
  await game.evaluate(g => {
    const w = window;
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
    const yawQ = yaw => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const pitchQ = deg => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
    w.__swing = {
      plan: null, frameMs: 0, lastPoses: null, lastPoseMs: null,
      toMetres(c, jx, jy, depthM = 0) { const right = (jx - 1.5) * c.cellMetres, up = c.shoulderHeightM + (jy - 1) * c.cellMetres, f = c.hitPlaneDistanceM + depthM, s = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad); return [c.bodyCentreM.x + right * co - f * s, up, c.bodyCentreM.z - right * s - f * co]; },
      pose(hand, jx, jy, pitchDeg, depthM = 0) {
        const c = g.xrPresentation.calibration, p = this.toMetres(c, jx, jy, depthM), q = mul(yawQ(c.facingYawRad), pitchQ(pitchDeg));
        const d = w.__xrDevice.controllers[hand]; d.position.set(...p); d.quaternion.set(...q);
      },
      direction(beat) { return DIRS[typeof beat.direction === 'number' ? NAMES[beat.direction] : beat.direction] ?? DIRS.down; },
      watchFrames() {
        const poses = g.currentEquipmentPoses; if (!poses || poses === this.lastPoses) return;
        const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
        if (this.lastPoseMs !== null && now > this.lastPoseMs && now - this.lastPoseMs < 400) this.frameMs = this.frameMs ? this.frameMs * .9 + (now - this.lastPoseMs) * .1 : now - this.lastPoseMs;
        this.lastPoses = poses; this.lastPoseMs = now;
      },
      athlete() { return w.__vrBoxing.athlete(w.__xrDevice.position.y / .936); },
      kinPose(p, now) {
        const c = g.xrPresentation.calibration, sample = p.motion.at(now - p.atMs + p.leadMs), grip = w.__vrBoxing.bodyToGrip(p.athlete, p.hand, sample);
        const s = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad), r = grip.position.x, f = -grip.position.z;
        const d = w.__xrDevice.controllers[p.hand]; d.position.set(c.bodyCentreM.x + r * co - f * s, grip.position.y, c.bodyCentreM.z - r * s - f * co);
        d.quaternion.set(...mul(yawQ(c.facingYawRad), [grip.orientation.x, grip.orientation.y, grip.orientation.z, grip.orientation.w]));
      },
      tick() {
        this.watchFrames();
        const p = this.plan; if (!p || !g.xrPresentation) return;
        const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
        if (p.kind === 'kin') this.kinPose(p, now);
        else { const t = Math.max(0, Math.min(1, (now - (p.atMs - p.durationMs / 2)) / p.durationMs)), s = (t - .5) * p.lengthCells; this.pose(p.hand, p.jx + p.dir[0] * s, p.jy + p.dir[1] * s, 60); }
        // Unlike the two-hand runner, never move or reconnect the inactive hand.
      },
      targets() {
        return g.graph.content.getSnapshot().resolvedEvents.flatMap(e => {
          const b = e.authoredBeat;
          if (b?.type === 'note' && ['left', 'right'].includes(b.hand) && Number.isInteger(b.placement)) return [{ event: e, hand: b.hand, kind: 'swing' }];
          if (/^(straight|hook|uppercut)_(left|right)$/u.test(b?.type ?? '') && Number.isInteger(e.spatialTarget?.targetCell ?? b?.spatialTarget?.targetCell)) return [{ event: e, hand: b.type.endsWith('_left') ? 'left' : 'right', kind: 'punch' }];
          return [];
        });
      },
      punchTarget(target) {
        const e = target.event, b = e.authoredBeat, cell = e.spatialTarget?.targetCell ?? b.spatialTarget.targetCell, row = Math.floor(cell / 4), family = b.type.slice(0, b.type.indexOf('_'));
        const tuning = typeof g.boxingHeightTuning === 'function' ? g.boxingHeightTuning(g.graph) : null, setup = g.activeSessionSetup ?? g.desiredGameSetup ?? {};
        const jy = tuning ? tuning.shoulderWorldY + (tuning.offsets?.[family] ?? 0) : row === 0 ? 1 + (setup.topRowReachWU ?? .25) : row === 2 ? 1 - (setup.bottomRowReachWU ?? .25) : 1;
        return { jx: cell % 4, jy, family };
      },
      aim(target) {
        const e = target.event, b = e.authoredBeat;
        if (target.kind === 'punch') {
          const { jx, jy, family } = this.punchTarget(target), c = g.xrPresentation.calibration, a = this.athlete();
          const tb = { right: (jx - 1.5) * c.cellMetres, up: c.shoulderHeightM + (jy - 1) * c.cellMetres };
          const motion = w.__vrBoxing.punchMotion(a, family, target.hand, tb, c.hitPlaneDistanceM, 4);
          this.plan = { kind: 'kin', family, eventId: e.eventId, hand: target.hand, athlete: a, motion, atMs: e.centerTimestampMs, leadMs: Math.min(150, this.frameMs), strokeMs: Math.round(motion.strokeMs), aimMissM: +motion.aimDistanceM.toFixed(3) };
        } else this.plan = { kind: 'swing', eventId: e.eventId, hand: b.hand, jx: b.placement % 4, jy: 2 - Math.floor(b.placement / 4), dir: this.direction(b), atMs: e.centerTimestampMs, durationMs: 360, lengthCells: 2.4 };
        this.tick();
        return { ...this.plan, motion: undefined };
      }
    };
    clearInterval(w.__swingTimer);
    w.__swingTimer = setInterval(() => w.__swing.tick(), 4);
  });
}

// Adapted hitRealNote: 20 wall seconds total, selected hand only, no audio seek,
// no assumed verdict. Read real non-shadow judgement and XR partition delta.
async function hitSelectedVrTarget(page, game, hand) {
  const deadline = Date.now() + 20000, tried = [], attempts = [];
  const scoreState = () => game.evaluate(g => g.graph.gameplay.getSnapshot().scorePartitions.map(p => ({ partitionId: String(p.partitionId), score: Number(p.score ?? 0), combo: p.combo })));
  const before = await scoreState();
  await installSwingDriver(game);
  let hit = null;
  try {
    while (Date.now() < deadline && !hit) {
      const next = await game.evaluate((g, options) => {
        const clock = g.graph.audio.getClockSnapshot(), now = clock.positionSeconds * 1000;
        if (!clock.playing) return null;
        const swing = window.__swing;
        const pick = swing.targets().find(t => t.hand === options.hand && t.event.centerTimestampMs > now + 900 && t.event.centerTimestampMs < now + options.remainingMs * g.graph.audio.getPlaybackRate() - 700 && !options.tried.includes(t.event.eventId));
        if (!pick) return null;
        return { eventId: pick.event.eventId, hand: pick.hand, kind: pick.kind, atMs: pick.event.centerTimestampMs, plan: swing.aim(pick) };
      }, { hand, tried, remainingMs: deadline - Date.now() });
      if (!next) { await page.waitForTimeout(Math.min(100, Math.max(0, deadline - Date.now()))); continue; }
      tried.push(next.eventId);
      const attempt = { ...next, judgement: null };
      attempts.push(attempt);
      while (Date.now() < deadline) {
        const judged = await game.evaluate((g, id) => g.graph.gameplay.getJudgements().find(j => j.eventId === id && !j.shadow) ?? null, next.eventId);
        if (judged) { attempt.judgement = judged; if (judged.result === 'hit') hit = { ...judged, hand: next.hand, kind: next.kind }; break; }
        await page.waitForTimeout(Math.min(100, Math.max(0, deadline - Date.now())));
      }
    }
  } finally {
    await game.evaluate(() => { window.__swing.plan = null; clearInterval(window.__swingTimer); });
  }
  return { hand, hit, attempts, before, after: await scoreState(), elapsedMs: 20000 - Math.max(0, deadline - Date.now()), connections: await page.evaluate(() => Object.fromEntries(['left', 'right'].map(h => [h, window.__xrDevice.controllers[h].connected]))) };
}

async function runCase(input, mode, hand, iwer) {
  const row = { id: `${input}-${mode}-${hand}`, input, mode, hand, evidence: input === 'vr' ? 'actual built game, IWER controller input' : poseMode === 'landmarks' ? 'actual built game + real fakecam/CV; synthetic landmark-output seam (not camera-tracking proof)' : 'actual built game + remote browser camera fixture, untouched CV', checks: [], errors: [], screenshots: [], failure: null };
  report.cases.push(row);
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['camera'] });
  contexts.add(context);
  const page = await context.newPage(), game = page.locator('aero-game');
  page.setDefaultTimeout(30000);
  const shot = async label => { const file = path.join(out, `${row.id}-${label}.png`); await page.screenshot({ path: file }); row.screenshots.push(file); };
  page.on('pageerror', error => row.errors.push(error.stack ?? error.message));
  page.on('console', message => { if (message.type() === 'error') row.errors.push(message.text()); });
  try {
    // Observe native source nodes without replacing audio or its clock.
    await page.addInitScript(() => {
      window.__accessibilitySources = [];
      const prototype = window.AudioBufferSourceNode?.prototype;
      if (!prototype) return;
      const start = prototype.start;
      prototype.start = function (...args) { window.__accessibilitySources.push(this); return start.apply(this, args); };
    });
    if (input === 'vr') {
      const kinematics = readFileSync(path.join(repo, 'scripts/vr-boxing-kinematics.js'), 'utf8').replace(/^export /gmu, '');
      await page.addInitScript({ content: `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest2); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();\n;window.__vrBoxing = (() => { ${kinematics}; return { athlete, tposeGrips, headPose, guardPoint, punchMotion, bodyToGrip }; })();` });
    }
    const response = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    check(row, 'built URL responds', response?.ok(), response?.status());
    await page.waitForFunction(() => document.querySelector('aero-game')?.graph, null, { timeout: 60000 });
    check(row, 'public full-record modifier API exists', await game.evaluate(g => typeof g.getWorkoutModifiersSnapshot === 'function' && typeof g.setWorkoutModifiers === 'function'));
    // Signed friend builds expose the actual module URL, not an optional version.json endpoint.
    row.build = await page.evaluate(() => ({ scripts: [...document.querySelectorAll('script[type=module][src]')].map(s => s.src), version: null }));
    if (input === 'flat' && poseMode === 'landmarks') {
      await installLandmarkFeed(game);
      await page.waitForFunction(() => document.querySelector('aero-game')?.graph);
    }
    await game.evaluate((g, value) => g.setWorkoutModifiers(value), defaults);
    await importFixture(game, page);
    const ruleset = mode === 'flow' ? 'flow_colliders_v1' : input === 'vr' ? 'boxing_collider_vr_v1' : 'boxing_collider_v1';
    const variantId = await game.evaluate((g, ruleset) => g.graph.content.getSnapshot().variants.find(v => v.rulesetId === ruleset && !(v.modifierIds?.length))?.variantId ?? null, ruleset);
    check(row, 'fixture offers requested real input/mode variant (no fallback)', Boolean(variantId), { ruleset });
    await game.evaluate((g, id) => g.selectVariant(id), variantId);
    const base = (await snapshot(game)).content;
    // Test mirror alone, before combining with hand remapping, so the combination
    // cannot hide a no-op mirror. Compare the actual authored beat projections.
    await game.evaluate((g, value) => g.setWorkoutModifiers(value), { ...defaults, mirror: true });
    const reflected = (await snapshot(game)).content;
    const projected = base.resolvedEvents.filter(e => e.authoredBeat);
    const flipped = reflected.resolvedEvents.filter(e => e.authoredBeat);
    const reflectCell = cell => Math.floor(cell / 4) * 4 + 3 - cell % 4;
    const reflectDirection = direction => typeof direction === 'number' ? [0, 1, 3, 2, 5, 4, 7, 6, 8][direction] : direction.replace(/left|right/gu, hand => hand === 'left' ? 'right' : 'left');
    let comparedTargets = 0;
    const mirrorBad = projected.flatMap((e, index) => {
      const a = e.authoredBeat, b = flipped[index]?.authoredBeat;
      if (!b) return [{ eventId: e.eventId, reason: 'missing mirrored projection' }];
      const bad = [];
      for (const key of ['placement', 'startPlacement', 'endPlacement', 'tailPlacement']) if (Number.isInteger(a[key])) {
        comparedTargets++;
        if (b[key] !== reflectCell(a[key])) bad.push(key);
      }
      if (a.spatialTarget?.targetCell >= 0) {
        comparedTargets++;
        if (b.spatialTarget?.targetCell !== reflectCell(a.spatialTarget.targetCell)) bad.push('spatialTarget');
      }
      if (['left', 'right'].includes(a.hand) && b.hand !== (a.hand === 'left' ? 'right' : 'left')) bad.push('hand');
      if (b.type !== a.type.replace(/_(left|right)$/u, side => side === '_left' ? '_right' : '_left')) bad.push('type');
      for (const key of ['direction', 'startDirection', 'endDirection']) if (a[key] !== undefined && b[key] !== reflectDirection(a[key])) bad.push(key);
      return bad.length ? [{ eventId: e.eventId, fields: bad }] : [];
    });
    check(row, 'mirror alone reflects real chart cells, physical demand and directions', comparedTargets > 0 && flipped.length === projected.length && mirrorBad.length === 0, { comparedTargets, errors: mirrorBad.slice(0, 20) });
    const settings = { seated: true, oneHanded: hand, speed: hand === 'left' ? .75 : 1.25, mirror: true };
    const applied = await game.evaluate((g, value) => g.setWorkoutModifiers(value), settings);
    check(row, 'public setter returns entire selected record, unlocked', !applied.locked && Object.entries(settings).every(([k, v]) => applied[k] === v), applied);
    chartChecks(row, await snapshot(game), base, settings);
    const controlled = input === 'vr' || poseMode === 'landmarks';
    const inactive = hand === 'left' ? 'right' : 'left';
    if (controlled) await setMissing(page, input, inactive, true);
    const menuButton = game.locator('[data-role="menu-button"]');
    if (await menuButton.getAttribute('data-menu-state') !== 'open') await menuButton.click();
    if (input === 'vr') {
      await page.evaluate(() => {
        const d = window.__xrDevice;
        d.position.set(0, 1.2, 0);
        d.controllers.left.position.set(-.7, .95, -.05);
        d.controllers.right.position.set(.7, .95, -.05);
      });
      await game.locator('[data-role="vr-play-button"]').click();
    } else await game.locator('aero-session-actions').getByRole('button', { name: 'Start', exact: true }).click();
    await stateWait(page, ['calibrating', 'countdown', 'playing'], 90000);
    const locked = await game.evaluate(async (g, value) => { let rejected = false; try { await g.setWorkoutModifiers(value); } catch { rejected = true; } return { rejected, snapshot: g.getWorkoutModifiersSnapshot() }; }, defaults);
    check(row, 'Start locks choices through calibration/play', locked.rejected && locked.snapshot.locked, locked);
    if (input === 'flat' && poseMode === 'landmarks') {
      await page.waitForFunction(() => Boolean(document.querySelector('aero-game').graph.input.getSnapshot().calibration.calibrationId), null, { timeout: 30000 });
      await page.evaluate(() => { window.__accessibilityPose.mode = 'rest'; });
    }
    await stateWait(page, ['playing'], 45000);
    const started = await snapshot(game);
    if (input === 'vr') {
      row.xrCalibration = await game.evaluate(g => ({ calibration: g.xrPresentation?.calibration ?? null, head: { x: window.__xrDevice.position.x, y: window.__xrDevice.position.y, z: window.__xrDevice.position.z } }));
      const shoulder = row.xrCalibration.calibration?.shoulderHeightM;
      check(row, 'seated XR calibration captures measured .95m arm height, not standing eye ratio', Number.isFinite(shoulder) && Math.abs(shoulder - .95) < .025 && Math.abs(shoulder - row.xrCalibration.head.y * .874) > .05 && Math.abs(row.xrCalibration.head.y - 1.2) < .001 && Math.abs(row.xrCalibration.head.z) < .001, row.xrCalibration);
    }
    chartChecks(row, started, base, settings);
    check(row, 'real transport plays the intended input', started.session.purpose === 'play' && await game.evaluate((g, input) => g.sessionInputKind === (input === 'vr' ? 'xr' : 'camera'), input), started.session);
    row.nativeSources = await page.evaluate(() => window.__accessibilitySources.map(node => ({ duration: node.buffer?.duration, loop: node.loop, rate: node.playbackRate.value })));
    check(row, 'native music source playbackRate matches selected speed', row.nativeSources.some(node => !node.loop && node.duration > .01 && Math.abs(node.rate - settings.speed) < .001), row.nativeSources);
    row.media = await game.evaluate(g => ({ camera: g.graph.video.getRetainedCameraStream()?.getVideoTracks().map(t => ({ label: t.label, state: t.readyState })), cv: g.graph.cv.getStatus(), presenting: g.graph.renderer.describe().xr.presenting, lease: g.leaseSnapshotForGameplay()?.resources }));
    if (input === 'flat') {
      row.measuredPose = await game.evaluate(g => ({ frame: g.graph.cv.getLatestPoseFrame(), calibration: g.graph.input.getSnapshot().calibration, visibility: g.graph.input.getSnapshot().visibility, equipmentRoles: g.currentEquipmentPoses.map(p => p.role) }));
      check(row, 'real fakecam track and real CV running', row.media.camera?.some(t => t.state === 'live') && row.media.cv.lifecycleState === 'running', row.media);
    }
    else check(row, 'IWER presents without camera lease', row.media.presenting && !row.media.lease.includes('camera'), row.media);
    if (controlled) check(row, 'missing inactive hand does not block calibration/play', started.session.state === 'playing', { equipment: started.equipment, inactive });
    const a = await game.evaluate(g => g.graph.audio.getClockSnapshot());
    await page.waitForTimeout(1500);
    const b = await game.evaluate(g => g.graph.audio.getClockSnapshot());
    check(row, 'real clock exposes finite contextTimeSeconds and positionSeconds', [a, b].every(clock => Number.isFinite(clock.contextTimeSeconds) && Number.isFinite(clock.positionSeconds) && typeof clock.playing === 'boolean'), { a, b });
    const contextDelta = b.contextTimeSeconds - a.contextTimeSeconds;
    const measuredRate = (b.positionSeconds - a.positionSeconds) / contextDelta;
    check(row, 'real AudioContext song clock advances at selected rate', contextDelta > .5 && a.playing && b.playing && Math.abs(measuredRate - settings.speed) < .03 && started.rate === settings.speed, { a, b, measuredRate, apiRate: started.rate });
    await shot('playing');
    if (input === 'vr') {
      row.scoredHit = await hitSelectedVrTarget(page, game, hand);
      const xrScore = partitions => partitions.filter(p => p.partitionId.endsWith('|input:xr')).reduce((sum, p) => sum + p.score, 0);
      check(row, 'selected controller hits a genuine authored target with inactive hand disconnected', row.scoredHit.hit?.result === 'hit' && row.scoredHit.hit.hand === hand && row.scoredHit.connections[hand] === true && row.scoredHit.connections[inactive] === false, row.scoredHit);
      check(row, 'real XR score becomes positive and rises after selected-hand hit', xrScore(row.scoredHit.after) > 0 && xrScore(row.scoredHit.after) > xrScore(row.scoredHit.before), { before: row.scoredHit.before, after: row.scoredHit.after });
      await shot('selected-hand-hit');
    } else report.gaps.push(`${row.id}: no webcam hit driver; untouched recording is not assumed to hit authored targets`);
    await game.evaluate(g => g.pause());
    const paused = await game.evaluate(async (g, value) => { let rejected = false; try { await g.setWorkoutModifiers(value); } catch { rejected = true; } return { rejected, clock: g.graph.audio.getClockSnapshot(), modifiers: g.getWorkoutModifiersSnapshot() }; }, defaults);
    check(row, 'manual pause retains run lock and freezes clock', paused.rejected && paused.modifiers.locked && !paused.clock.playing, paused);
    // Start/resume uses the real lifecycle, not a session snapshot injection.
    await game.evaluate(g => g.resume());
    await stateWait(page, ['playing'], 30000);
    if (controlled) {
      await setMissing(page, input, hand, true);
      await stateWait(page, ['paused_tracking', 'calibrating'], 15000);
      const missing = await snapshot(game);
      check(row, 'selected-hand loss pauses safety and audio', missing.session.state !== 'playing' && !missing.clock.playing, { session: missing.session, clock: missing.clock, equipment: missing.equipment });
      await shot('selected-hand-missing');
    } else report.gaps.push(`${row.id}: untouched-camera fixture cannot deterministically remove a selected hand; missing-hand check not run`);
    await game.evaluate(g => g.stop());
    const reset = await game.evaluate((g, value) => g.setWorkoutModifiers(value), defaults);
    const resetState = await snapshot(game);
    check(row, 'Stop permits full default reset and normal speed', !reset.locked && Object.entries(defaults).every(([k, v]) => reset[k] === v) && resetState.rate === 1 && !(resetState.content.selectedVariant.modifierIds ?? []).some(id => /^(seated|one_handed_|speed_|mirror)/u.test(id)), { reset, rate: resetState.rate, variant: resetState.content.selectedVariant });
    await shot('reset');
    check(row, 'no browser page/console errors', row.errors.length === 0, row.errors);
  } catch (error) {
    row.failure = error.stack ?? String(error);
    row.lastState = await snapshot(game).catch(e => ({ unavailable: String(e) }));
    await shot('failure').catch(e => row.errors.push(`screenshot unavailable: ${e}`));
  } finally {
    writeReport();
    await context.close(); contexts.delete(context);
  }
}

try {
  assert.ok(url && /^https?:\/\//u.test(url), 'AEROBEAT_TEST_URL must name the actual built game; no default/dev server');
  assert.ok(Boolean(ws) !== Boolean(cdp), 'Supply exactly one remote Playwright WS or CDP endpoint; no local launch');
  assert.ok(inputs.every(x => ['flat', 'vr'].includes(x)) && modes.every(x => ['flow', 'boxing'].includes(x)) && hands.every(x => ['left', 'right'].includes(x)) && ['camera', 'landmarks'].includes(poseMode), 'Unsupported case selection');
  const { chromium } = await import(env.AEROBEAT_PLAYWRIGHT_MODULE ? pathToFileURL(path.resolve(env.AEROBEAT_PLAYWRIGHT_MODULE)).href : 'playwright');
  const iwerPath = env.AEROBEAT_IWER ?? path.resolve(repo, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
  assert.ok(!inputs.includes('vr') || existsSync(iwerPath), `IWER unavailable: set AEROBEAT_IWER (${iwerPath})`);
  const iwer = inputs.includes('vr') ? readFileSync(iwerPath, 'utf8') : '';
  browser = ws ? await chromium.connect(ws) : await chromium.connectOverCDP(cdp);
  report.evidence = 'actual remote built-game execution; see each case input provenance';
  for (const input of inputs) for (const mode of modes) for (const hand of hands) await runCase(input, mode, hand, iwer);
} catch (error) {
  report.setupError = error.stack ?? String(error);
} finally {
  for (const context of contexts) await context.close().catch(() => {});
  if (browser) await browser.close().catch(error => report.gaps.push(`Remote disconnect failed: ${error}`));
  writeReport();
}
const failed = report.setupError || report.cases.some(row => row.failure);
console.log(JSON.stringify({ result: failed ? 'FAIL' : 'PASS', cases: report.cases.length, gaps: report.gaps, results: path.join(out, 'results.json') }));
process.exitCode = failed ? 1 : 0;
