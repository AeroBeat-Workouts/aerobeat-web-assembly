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
// AEROBEAT_GUEST=1: normal Free Flow controls, Seated/chosen hand, speed 1.
// Paid modes/modifiers/pitch and paid knee editing are gaps, never guest passes.
// Set AEROBEAT_OUT to the parent's assigned output volume before executing.
// AEROBEAT_POSE_MODE=landmarks: explicit opt-in, real fakecam+CV; synthetic CV OUTPUT only.
// AEROBEAT_POSE_MODE=camera (default): untouched CV, parent recording must calibrate;
// controlled missing-hand tests are reported as gaps, never simulated passes.
// AEROBEAT_CAMERA_LOSS=1: opt-in native track.enabled=false black-frame safety
// check after manual pause/resume; FULL CAMERA LOSS, never isolated wrist proof.
// Always restores the native track's prior enabled value; no service/frame injection.
// AEROBEAT_CAMERA_MOTION=1: opt-in 45s calibration/play untouched-CV observation using
// held5-then-real-opposite-swings6.y4m (11s loop). No pose/clock injection.
// MediaStream modulo time is NOT file phase. A tiny raw-pixel/RVFC observer
// requires >=1.5s unchanged frames then a cut; only .75–4.5s after that cut qualifies.
// AEROBEAT_STANDING_PRO=1: exclusively assigned Pico account, fresh genuine login
// and verified sign-out per case; caller holds .standing-pro.lock + .browser.lock.
// Use RAM browser temp profile; no DEBUG/PWDEBUG, trace or disk storageState.
// AEROBEAT_GHOST_NOTES=1: optional paid Flow/Boxing native Ghost toggle + run-lock,
// Stop retention and read-only live model/material fade observation. Mixed, guards,
// knees and hazards remain explicit gaps in this seated/one-hand chart journey.
// Missing live fade evidence reports INCOMPLETE (exit 2), never PASS.
// AEROBEAT_STORAGE_STATE: optional existing Playwright storage-state file supplied
// by the authorized account owner. Never writes it or records its contents.
// The public menu still enforces sign-in/setup/tier requirements; no entitlement injection.
// Native webcam/VR first-setup is driven through the normal tracking/calibration
// controls below; real frames/poses must qualify. No readiness/profile injection.
// AEROBEAT_IWER points at the project's iwer.min.js; screenshots/results in AEROBEAT_OUT.
// Adapted from e2e-vr-visual-test.mjs (IWER setup, genuine map import, webcam CV seam).
// Observes native imported-song clocks, playback rate and preservesPitch only.
// Measured pitch belongs to the existing isolated audio regression, not this journey.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { signInStandingPro } from './standing-pro-auth.mjs';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;
const url = env.AEROBEAT_TEST_URL;
const ws = env.AEROBEAT_E2E_BROWSER_WS ?? env.AEROBEAT_BROWSER_WS;
const cdp = env.AEROBEAT_BROWSER_CDP;
const guest = env.AEROBEAT_GUEST === '1';
const ghostNotes = env.AEROBEAT_GHOST_NOTES === '1';
// AEROBEAT_NATIVE_COMFORT=1: one Guest/Free Flow VR hand, native Daily Preview
// straight to Start. No fixture import or modifier API writes, including lock probes.
const nativeComfort = env.AEROBEAT_NATIVE_COMFORT === '1';
// AEROBEAT_NATIVE_PRO_BOXING=1: ONE standing-Pro VR Daily, native Lane Changes
// Off + difficulty Auto. No imports, modifier API writes or progression driver.
const nativeProBoxing = env.AEROBEAT_NATIVE_PRO_BOXING === '1';
const nativeDaily = nativeComfort || nativeProBoxing;
// AEROBEAT_NATIVE_STOP=1: Free native comfort LEFT only. Stop through the paused
// menu before selected-controller loss; no API fallback, reconnect or recovery claim.
const nativeStop = env.AEROBEAT_NATIVE_STOP === '1';
// AEROBEAT_VIDEO=1: CDP JPEG screencast -> local ffmpeg silent MP4. Starts after
// genuine Pro sign-in (or verified unauthenticated Free admission), never login.
// No audio source/track is captured. Fixed 10fps encoding is visual evidence only,
// not wall-clock timing, audible pause, measured pitch or headset acceptance.
const videoRequested = env.AEROBEAT_VIDEO === '1';
const inputs = (env.AEROBEAT_INPUTS ?? 'flat,vr').split(',');
const requestedModes = (env.AEROBEAT_MODES ?? (guest ? 'flow' : 'flow,boxing')).split(',');
const modes = guest ? requestedModes.filter(mode => mode === 'flow') : requestedModes;
const hands = (env.AEROBEAT_HANDS ?? 'left,right').split(',');
const poseMode = env.AEROBEAT_POSE_MODE ?? 'camera';
const defaults = { seated: false, oneHanded: null, speed: 1, mirror: false };
const out = path.resolve(env.AEROBEAT_OUT ?? path.join(repo, '.tmp', `accessibility-${Date.now()}`));
mkdirSync(out, { recursive: true });
const report = { evidence: 'unexecuted', installedAcceptance: false, guest, nativeComfort, nativeProBoxing, nativeStop, videoRequested, url, poseMode, fixture: nativeDaily ? 'native API Daily; original CDN source audio' : env.AEROBEAT_FIXTURE_ZIP ?? `beatsaver:${env.AEROBEAT_MAP_ID ?? '1dcf4'}`, cases: [], gaps: [], setupError: null };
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
const nativeMusicSample = game => game.evaluate(g => ({
  observedAtMs: performance.now(), session: g.graph.gameplay.getSnapshot().session,
  modifiers: g.getWorkoutModifiersSnapshot(),
  clock: g.graph.audio.getClockSnapshot(), apiRate: g.graph.audio.getPlaybackRate(), sourceId: g.graph.audio.getSource()?.id,
  playbackTransform: g.graph.audio.getSource()?.playbackTransform ?? null,
  media: (window.__accessibilityMedia ?? []).map((record, index) => ({ index,
    contextTimeSeconds: record.context.currentTime, contextState: record.context.state,
    mediaPositionSeconds: record.element.currentTime, rate: record.element.playbackRate,
    preservesPitch: record.element.preservesPitch, duration: record.element.duration,
    paused: record.element.paused, ended: record.element.ended, readyState: record.element.readyState,
    localBlob: record.element.src.startsWith('blob:'), errorCode: record.element.error?.code ?? null
  }))
}));
const activeMedia = sample => sample.media.filter(media => !media.paused && !media.ended && media.contextState === 'running');

// Five read-only samples over one second; retain the existing .005s freeze
// tolerance (full-camera loss check below), also applied to the real media element.
async function observeComfortFreeze(page, game, row, label, states, settings) {
  const samples = row.nativeComfort[label] = [];
  const mediaIndex = activeMedia(row.nativeMusic)[0]?.index;
  for (let i = 0; i < 5; i++) {
    if (i) await page.waitForTimeout(250);
    samples.push(await nativeMusicSample(game));
  }
  const first = samples[0], mediaStart = first.media.find(m => m.index === mediaIndex);
  check(row, `${label}: sustained native session, song clock and audio position freeze`,
    samples.at(-1).observedAtMs - first.observedAtMs >= 1000 && Boolean(mediaStart) && Boolean(first.sourceId)
      && samples.every(sample => {
        const media = sample.media.find(m => m.index === mediaIndex);
        return states.includes(sample.session.state) && !sample.clock.playing
          && sample.modifiers.locked && Object.entries(settings).every(([key, value]) => sample.modifiers[key] === value)
          && sample.sourceId === first.sourceId && activeMedia(sample).length === 0
          && [sample.clock.positionSeconds, sample.session.timelinePositionMs, media?.mediaPositionSeconds].every(Number.isFinite)
          && media.paused && !media.ended && !media.errorCode
          && Math.abs(sample.clock.positionSeconds - first.clock.positionSeconds) <= .005
          && Math.abs(sample.session.timelinePositionMs - first.session.timelinePositionMs) <= 5
          && Math.abs(media.mediaPositionSeconds - mediaStart.mediaPositionSeconds) <= .005;
      }), samples);
}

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
  let result;
  if (env.AEROBEAT_FIXTURE_ZIP) {
    const bytes = [...readFileSync(env.AEROBEAT_FIXTURE_ZIP)];
    result = await game.evaluate((g, bytes) => g.importLocalZip(new Uint8Array(bytes)), bytes);
  } else {
    result = await game.evaluate((g, fixture) => g.importBeatSaverById(fixture.id, fixture.version), { id: env.AEROBEAT_MAP_ID ?? '1dcf4', version: env.AEROBEAT_MAP_VERSION });
  }
  await page.waitForFunction(() => { const g = document.querySelector('aero-game'); return g.downloadedPlayable() && !g.pendingLibrarySelection; }, null, { timeout: 180000 });
  if (env.AEROBEAT_DIFFICULTY !== undefined) {
    const matches = result?.packages?.filter(entry => entry.difficultyId === env.AEROBEAT_DIFFICULTY) ?? [];
    if (matches.length !== 1) throw new Error(`Requested exact difficulty ${JSON.stringify(env.AEROBEAT_DIFFICULTY)} is unavailable or ambiguous; imported: ${JSON.stringify(result?.packages?.map(entry => entry.difficultyId) ?? [])}`);
    const { packageId } = matches[0];
    // Normal library selection also updates downloaded-playable bookkeeping;
    // selectContent(handle) alone leaves that selection pointing at the default.
    await game.evaluate((g, target) => g.requestLibrarySelection(target.collectionId, target.packageId), { collectionId: result.collection.collectionId, packageId });
    await page.waitForFunction(packageId => { const g = document.querySelector('aero-game'); return g.downloadedPlayable() && !g.pendingLibrarySelection && g.graph.content.getSnapshot().packageId === packageId; }, packageId, { timeout: 180000 });
  }
}

function chartChecks(row, data, base, settings) {
  const c = data.content, v = c.selectedVariant, events = c.resolvedEvents ?? [];
  check(row, nativeDaily ? 'native Daily provides a real nonempty chart' : 'real imported nonempty chart', events.length > 0 && Boolean(c.song?.audio?.filePath), { packageId: c.packageId, variant: v, events: events.length, audio: c.song?.audio });
  if (nativeDaily) check(row, 'native comfort chart is unranked and local-only', v.ranked === false && v.localOnly === true, v);
  else check(row, 'modified identity differs, unranked and local-only', v.ranked === false && v.localOnly === true && JSON.stringify(v.scoreIdentityHash) !== JSON.stringify(base.selectedVariant.scoreIdentityHash), v);
  const expected = ['seated', `one_handed_${settings.oneHanded}`, ...(settings.speed === 1 ? [] : [settings.speed === .75 ? 'speed_slow' : 'speed_fast'])];
  check(row, 'legal seated/one-hand/speed modifiers reach content without mirror', expected.every(id => v.modifierIds.includes(id)) && !v.modifierIds.includes('mirror') && (!guest || v.modifierIds.every(id => expected.includes(id))), v.modifierIds);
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

// Observe actual commit notifications locally; remote polling can arrive seconds late.
// MediaStream modulo time is never an authority for the fixture's recording cut.
async function observeCameraMotion(page, game, hand) {
  return game.evaluate((g, hand) => new Promise(resolve => {
    const started = performance.now();
    let finished = false, unsubscribe = () => {}, callbackId = null, video = null;
    let anchor = null, lastFrame = null, lastPixels = null, stableSince = null, events = null;
    const result = { hand, observer: 'synchronous gameplay.subscribe', beforeScore: 0, afterScore: 0, observations: [], freshHit: null, continuousMotionHit: null, pixelAnchors: [], pixelError: null, observerError: null, phaseLimitation: 'No actual stable-pixels-to-motion cut anchor yet; continuous-motion phase unknown.', last: null };
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      try { unsubscribe(); } catch (error) { result.observerError = String(error); }
      try { if (callbackId !== null && video) video.cancelVideoFrameCallback(callbackId); } catch (error) { result.pixelError = String(error); }
      result.firstMiss ??= { unavailable: 'No new native miss observed during this motion observer' };
      result.elapsedMs = performance.now() - started;
      resolve(result);
    };
    const timeout = setTimeout(finish, 45000);
    const sample = (state = g.graph.gameplay.getSnapshot()) => {
    const input = g.graph.input.getSnapshot();
    let getter = null, surfaceError = null;
    try {
      const surface = g.getCameraPreviewSurface?.();
      video = surface instanceof HTMLVideoElement ? surface : surface?.videoElement ?? surface?.video ?? null;
      if (video) getter = 'getCameraPreviewSurface';
      if (!(video instanceof HTMLVideoElement) && typeof g.videoElement === 'function') { video = g.videoElement(); getter = 'videoElement'; }
    } catch (error) { surfaceError = String(error); }
    const hasTime = video instanceof HTMLVideoElement && Number.isFinite(video.currentTime);
    const secondsSinceObservedCut = anchor && lastFrame ? lastFrame.mediaTime - anchor.mediaTime : null;
    const frameFresh = lastFrame && performance.now() - lastFrame.observedAtMs <= 500;
    return { observedAtMs: performance.now(), session: state.session, clock: g.graph.audio.getClockSnapshot(), rate: g.graph.audio.getPlaybackRate(),
      score: state.scorePartitions.filter(p => !String(p.partitionId).endsWith('|input:xr')).reduce((n, p) => n + Number(p.score ?? 0), 0),
      judgements: state.judgements.filter(j => !j.shadow),
      events: events ??= g.graph.content.getSnapshot().resolvedEvents.map(e => ({ eventId: e.eventId, authoredBeat: e.authoredBeat })),
      media: { getter, surfaceError, currentTime: hasTime ? video.currentTime : null, duration: Number.isFinite(video?.duration) ? video.duration : null,
        sourceKind: video?.srcObject ? 'MediaStream (file-loop offset unknown)' : video?.currentSrc ? 'file-backed' : 'unavailable',
        lastVideoFrame: lastFrame ? { ...lastFrame } : null, pixelCutAnchor: anchor ? { ...anchor } : null, secondsSinceObservedCut,
        safePhase: Boolean(anchor && frameFresh && secondsSinceObservedCut >= .75 && secondsSinceObservedCut <= 4.5) },
      cv: { status: g.graph.cv.getStatus(), frame: g.graph.cv.getLatestPoseFrame() },
      input: { calibration: input.calibration, tracking: input.tracking, latestEvidence: input.latestEvidence },
      equipment: g.currentEquipmentPoses ?? null };
    };
    let before;
    try { before = sample(); } catch (error) { result.observerError = String(error); finish(); return; }
    const seen = new Set(before.judgements.map(j => `${j.eventId}:${j.result}`));
    result.beforeScore = result.afterScore = before.score;
    // Raw readback only: no source/video/pose/clock values are changed.
    try {
      if (!(video instanceof HTMLVideoElement) || typeof video.requestVideoFrameCallback !== 'function') throw new Error('Actual video frame callback unavailable');
      const canvas = new OffscreenCanvas(80, 45), pixels = canvas.getContext('2d', { willReadFrequently: true });
      if (!pixels) throw new Error('Raw pixel readback unavailable');
      pixels.imageSmoothingEnabled = false;
      const onFrame = (now, metadata) => {
        if (finished) return;
        try {
          pixels.drawImage(video, 0, 0, 80, 45);
          const data = pixels.getImageData(0, 0, 80, 45).data, mediaTime = metadata.mediaTime;
          const gap = lastFrame ? mediaTime - lastFrame.mediaTime : null;
          const dense = lastFrame && gap > 0 && gap <= .5 && now - lastFrame.observedAtMs <= 500;
          const same = dense && lastPixels && data.every((value, index) => value === lastPixels[index]);
          if (!dense) { stableSince = mediaTime; anchor = null; result.phaseLimitation = 'Video callback gap/rollback prevents a current certified pixel-cut phase.'; }
          else if (same) stableSince ??= lastFrame.mediaTime;
          else {
            if (stableSince !== null && lastFrame.mediaTime - stableSince >= 1.5) {
              anchor = { mediaTime, observedAtMs: now, stableSeconds: lastFrame.mediaTime - stableSince, transitionUncertaintySeconds: gap };
              result.pixelAnchors.push(anchor);
              result.phaseLimitation = 'Pixel-observed cut exists; no qualifying fresh selected hit in its .75–4.5s window yet.';
            }
            stableSince = null;
          }
          lastPixels = data;
          lastFrame = { mediaTime, observedAtMs: now, presentedFrames: metadata.presentedFrames };
          callbackId = video.requestVideoFrameCallback(onFrame);
        } catch (error) { result.pixelError = String(error); anchor = null; }
      };
      callbackId = video.requestVideoFrameCallback(onFrame);
    } catch (error) { result.pixelError = String(error); }
    try { unsubscribe = g.graph.gameplay.subscribe(state => {
      if (finished) return;
      try {
    const current = sample(state), previousScore = result.afterScore;
    result.afterScore = current.score;
    result.last = { session: current.session, media: current.media, score: current.score };
    for (const judgement of current.judgements) {
      const key = `${judgement.eventId}:${judgement.result}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const evidenceAgeMs = Number.isFinite(judgement.evidenceTimestampMs) ? current.observedAtMs - judgement.evidenceTimestampMs : null;
      const committedAgeMs = Number.isFinite(judgement.committedTimelinePositionMs) && current.rate > 0 ? (current.session.timelinePositionMs - judgement.committedTimelinePositionMs) / current.rate : null;
      const beat = current.events.find(e => e.eventId === judgement.eventId)?.authoredBeat;
      const selectedTarget = beat?.hand === hand || (typeof beat?.type === 'string' && beat.type.endsWith(`_${hand}`));
      const fresh = evidenceAgeMs !== null && evidenceAgeMs >= 0 && evidenceAgeMs <= 500 && committedAgeMs !== null && committedAgeMs >= 0 && committedAgeMs <= 500;
      const safePhase = current.media.safePhase;
      const observation = { judgement, firstSeenAtMs: current.observedAtMs, evidenceAgeMs, committedAgeMs, selectedTarget, fresh, media: current.media, score: current.score, previousScore };
      result.observations.push(observation);
      if (judgement.result === 'miss' && !result.firstMiss) {
        try {
          const s = g.graph.input.getSnapshot();
          result.firstMiss = structuredClone({ ...observation, session: current.session, clock: current.clock,
            selectedWrist: s.anchors?.filter(a => a.anchor === `${hand}_wrist`) ?? null,
            evidence: s.latestEvidence, equipment: current.equipment?.filter(p => p.role === `${hand}_wrist`) ?? null,
            target: g.graph.content.getSnapshot().resolvedEvents.find(e => e.eventId === judgement.eventId) ?? null,
            contactLimitation: 'Snapshot at native miss publication, not historical contact geometry; rejected contact/swept samples are not exposed by this observer.' });
        } catch (error) { result.firstMiss = { unavailable: String(error) }; }
      }
      if (judgement.result === 'hit') {
        const captured = structuredClone({ ...observation, cv: current.cv, input: current.input, equipment: current.equipment, session: current.session, clock: current.clock });
        observation.hitEvidence = captured; // Preserve genuine hits even if freshness/phase fails.
        const roles = (current.equipment ?? []).map(p => p.role).filter(role => /_wrist$/u.test(role));
        const selectedOnly = roles.length === 1 && roles[0] === `${hand}_wrist`;
        if (selectedTarget && selectedOnly && fresh && current.input.latestEvidence?.provenance === 'measured' && current.session.state === 'playing' && current.score > 0 && current.score > previousScore) {
          result.freshHit ??= captured;
          if (safePhase) { result.continuousMotionHit = captured; result.phaseLimitation = null; }
        }
      }
    }
    if (current.session.state === 'playing') result.sawPlaying = true;
    if (result.continuousMotionHit || result.sawPlaying && current.session.state !== 'playing') finish();
      } catch (error) { result.observerError = String(error); finish(); }
    });
    if (finished) unsubscribe(); // subscribe may deliver its initial snapshot immediately.
    } catch (error) { result.observerError = String(error); finish(); }
  }), hand);
}

// Current RC menus are native kit parts, not the hidden aero-game drawer.
// Resolve real rendered parts and route pointer/controller input through menu.hands.
// Never invoke callbacks, change routes or call the integration startRun test hook.
function previewChoices(page, hand = 'right') {
  const read = () => page.evaluate(() => window.__integration.round5.previewSnapshot);
  const choice = async id => (await read()).modifiers.find(m => m.id === id);
  const ready = key => page.evaluate(key => {
    const x = window.__integration;
    return [...x.round5.kit.items].some(p => p.key === key && p.alive && !p.removing && !p.hidden && p.show >= .99 && p.want === 1 && !p.disabled && !p.locked && p.target?.live === true) && !x.menu.moving;
  }, key);
  const press = async (id, setting = false) => {
    const key = setting ? `preview-${id}` : `preview-mod-${id}`;
    for (const direction of ['up', 'down']) {
      for (let i = 0; i < 12; i++) {
        if (await ready(key)) { await pressMenu(page, key, hand); return; }
        const arrow = `preview-${setting ? 'workout' : 'modifiers'}-${direction}`;
        if (!await ready(arrow)) break;
        await pressMenu(page, arrow, hand);
        await page.waitForTimeout(650);
      }
    }
    throw new Error(`Native Preview control not reachable: ${key}`);
  };
  const set = async (id, field, value, limit = 3) => {
    for (let i = 0; i < limit; i++) {
      if ((await choice(id))?.[field] === value) return;
      await press(id);
      await page.waitForTimeout(650);
    }
    assert.equal((await choice(id))?.[field], value, `Native Preview ${id}`);
  };
  const difficulty = () => page.evaluate(() => window.__integration.round5.difficulty);
  const setDifficultyAuto = async () => {
    for (let i = 0; i < 6; i++) {
      if (await difficulty() === 'auto') return;
      await press('difficulty', true);
      await page.waitForTimeout(650);
    }
    assert.equal(await difficulty(), 'auto', 'Native Preview difficulty Auto');
  };
  return { read, choice, set, difficulty, setDifficultyAuto };
}

async function configurePreview(page, row, settings) {
  await page.waitForFunction(() => window.__integration.round5.previewSnapshot && !window.__integration.menu.moving);
  await page.waitForTimeout(650); // Let newly revealed flat-native controls finish appearing.
  const { read, choice, set } = previewChoices(page);
  // Preserve a genuine editable knee choice through Seated transitions. Guest
  // knees are tier-gated: observe preservation only, never manufacture edit proof.
  row.seatedKnee = { before: await read() };
  if (!guest) await set('knees', 'selected', true);
  const kneeIntent = (await choice('knees')).selected;
  for (const seated of [true, false, true]) {
    await set('seated', 'selected', seated);
    check(row, `native Seated=${seated} preserves the staged knee choice`, (await choice('knees')).selected === kneeIntent, { kneeIntent, preview: await read() });
  }
  if (!guest) {
    await set('knees', 'selected', false);
    check(row, 'native knee choice remains editable while Seated', (await choice('seated')).selected && !(await choice('knees')).selected, await read());
  }
  await set('oneHanded', 'hand', settings.oneHanded);
  if (!guest) await set('speed', 'rate', settings.speed);
  row.seatedKnee.after = await read();
  check(row, 'normal Preview stages Seated/chosen-hand and intended speed', (await choice('seated')).selected && (await choice('oneHanded')).hand === settings.oneHanded && (await choice('speed')).rate === settings.speed, await read());
}

// Existing renderer state used by the native renderer checks: lastModel plus
// enabled asset-pool instances and their actual mesh materials. Never render,
// seek, replace materials or install a product observer to obtain a sample.
async function observeGhostFade(page, game, row) {
  const seen = new Map();
  row.ghostFade = { samples: [], pair: null, limitation: null };
  for (let i = 0; i < 100; i++) {
    const sample = await game.evaluate(g => {
      const r = g.graph.renderer, status = r.describe();
      if (!r.lastModel?.objects || !r.assetPools?.get || !r.assetMaterials?.get)
        return { unavailable: 'Existing renderer lastModel/assetPools/assetMaterials read boundary unavailable' };
      const objects = r.lastModel.objects.filter(o => o.kind === 'icon' && !o.removal && o.assetId !== 'bomb/urchin-v1');
      return { clock: g.graph.audio.getClockSnapshot(), state: g.graph.gameplay.getSnapshot().session.state,
        assets: status.gameplayAssets.state, frameCount: status.frameCount,
        icons: objects.map(o => {
          const entity = (r.assetPools.get(o.assetId) ?? []).find(e => e.enabled && e.name === o.id);
          return { id: o.id, targetId: o.targetId, assetId: o.assetId, alpha: o.alpha,
            materials: entity ? (r.assetMaterials.get(entity) ?? []).map(record => ({ name: record.name,
              baseOpacity: record.opacity, opacity: record.meshInstance.material.opacity,
              transparent: record.meshInstance.material.transparent, depthWrite: record.meshInstance.material.depthWrite })) : [] };
        }) };
    });
    row.ghostFade.samples.push(sample);
    if (sample.unavailable) { row.ghostFade.limitation = sample.unavailable; break; }
    if (sample.assets === 'error') check(row, 'Ghost fade observation has no terminal renderer asset error', false, sample);
    if (sample.state !== 'playing') { row.ghostFade.limitation = 'Native play ended/paused before fade observation completed'; break; }
    // Keep loading samples diagnostic, never as either endpoint of a fade pair.
    if (sample.assets !== 'ready') { await page.waitForTimeout(50); continue; }
    for (const icon of sample.icons) {
      const before = seen.get(icon.id);
      if (before && icon.alpha < before.icon.alpha - .05 && sample.clock.positionSeconds > before.clock.positionSeconds) {
        row.ghostFade.pair = { before, after: { icon, clock: sample.clock, assets: sample.assets, frameCount: sample.frameCount } };
        const a = before.icon.materials, b = icon.materials;
        check(row, 'Ghost approach reduces the same live note model alpha and every actual mesh material opacity',
          sample.assets === 'ready' && sample.frameCount > before.frameCount && a.length > 0 && a.length === b.length
            && a.some(m => Number.isFinite(m.opacity) && m.opacity > 0)
            && b.every((m, index) => m.name === a[index].name && m.baseOpacity === a[index].baseOpacity
              && m.transparent === true && m.depthWrite === false
              && Number.isFinite(m.opacity) && (a[index].opacity === 0 ? m.opacity === 0
                : m.opacity < a[index].opacity && Math.abs(m.opacity / a[index].opacity - icon.alpha / before.icon.alpha) < .001)), row.ghostFade.pair);
        return;
      }
      if (icon.materials.length && (!before || icon.alpha > before.icon.alpha)) seen.set(icon.id, { icon, clock: sample.clock, assets: sample.assets, frameCount: sample.frameCount });
    }
    await page.waitForTimeout(50);
  }
  row.ghostFade.limitation ??= row.ghostFade.samples.some(sample => sample.assets === 'ready')
    ? 'No same live note with two ready decreasing alpha/material samples in the bounded natural-clock window; fade is not proven'
    : `No ready renderer asset sample in the bounded natural-clock window (observed statuses: ${[...new Set(row.ghostFade.samples.map(sample => sample.assets))].join(', ')}); fade is not proven`;
  report.gaps.push(`${row.id}: ${row.ghostFade.limitation}`);
}

async function menuTarget(page, key) {
  await page.waitForFunction(key => {
    const x = window.__integration, m = x?.menu;
    const p = [...(x?.round5?.kit?.items ?? [])].find(p => (p.key === key || p.name === key) && p.alive && !p.removing && !p.hidden);
    if (!(p && p.show >= .99 && p.want === 1 && !p.disabled && !p.locked && p.target?.live === true && !m.moving)) return false;
    if (m.xr.active) return true;
    const point = m.context.camera.camera.worldToScreen(p.root.getPosition()), hit = m.hands.targetsOnScreen()[p.id];
    return Boolean(hit && point.x >= hit.left && point.x <= hit.right && point.y >= hit.top && point.y <= hit.bottom);
  }, key);
  return page.evaluate(key => {
    const x = window.__integration, m = x.menu;
    const p = [...x.round5.kit.items].find(p => (p.key === key || p.name === key) && p.alive && !p.removing && !p.hidden);
    const canvas = m.app.graphicsDevice.canvas, bounds = canvas.getBoundingClientRect();
    const point = m.context.camera.camera.worldToScreen(p.root.getPosition());
    const hit = m.hands.targetsOnScreen()[p.id];
    if (!m.xr.active && !(hit && point.x >= hit.left && point.x <= hit.right && point.y >= hit.top && point.y <= hit.bottom)) throw new Error(`Native hit rectangle does not contain ${key}`);
    return { id: p.id, xr: m.xr.active, x: bounds.left + point.x * bounds.width / canvas.width, y: bounds.top + point.y * bounds.height / canvas.height };
  }, key);
}

async function pressMenu(page, key, hand = 'right') {
  const target = await menuTarget(page, key);
  if (!target.xr) {
    await page.mouse.click(target.x, target.y);
    await page.mouse.move(2, 2);
    return;
  }
  // The same genuine IWER ray/trigger protocol as e2e-integration.mjs.
  await page.evaluate(hand => {
    const c = window.__xrDevice.controllers[hand];
    c.updateButtonValue('trigger', 0); c.quaternion.set(0, 1, 0, 0);
  }, hand);
  await page.waitForFunction(() => !window.__integration.menu.hands.targets.some(t => t.hovered));
  await page.evaluate(({ id, hand }) => {
    const x = window.__integration, d = window.__xrDevice, c = d.controllers[hand];
    const p = [...x.round5.kit.items].find(p => p.id === id);
    const R = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + (hand === 'left' ? -.18 : .18), h.y - .35, h.z - .25);
    const t = p.root.getPosition(), dx = t.x - R.x - c.position.x, dy = t.y - R.y - c.position.y, dz = t.z - R.z - c.position.z;
    const length = Math.hypot(dx, dy, dz), q = [dy / length, -dx / length, 0, 1 - dz / length], norm = Math.hypot(...q);
    c.quaternion.set(...q.map(value => value / norm));
  }, { id: target.id, hand });
  await page.waitForFunction(id => window.__integration.menu.hands.targets.find(t => t.name === id)?.hovered === true, target.id);
  await page.evaluate(hand => window.__xrDevice.controllers[hand].updateButtonValue('trigger', 1), hand);
  try { await page.waitForTimeout(650); }
  finally { await page.evaluate(hand => window.__xrDevice.controllers[hand].updateButtonValue('trigger', 0), hand); }
}

async function setupMenuInput(page, input) {
  let setupObservation;
  const route = input === 'vr' ? 'setup-vr' : 'setup-webcam';
  await page.waitForFunction(() => ['setup', 'setup-webcam', 'setup-vr', 'home'].includes(window.__integration?.round5?.route), null, { timeout: 90000 });
  if (await page.evaluate(route => !['setup', 'home', route].includes(window.__integration.round5.route), route)) await pressMenu(page, 'back');
  if (await page.evaluate(() => window.__integration.round5.route === 'setup')) await pressMenu(page, route);
  await page.waitForFunction(route => [route, 'home'].includes(window.__integration.round5.route), route);
  if (input === 'vr') {
    await page.waitForFunction(() => window.__integration.menu.xr.available);
    if (!await page.evaluate(() => window.__integration.menu.xr.active)) await pressMenu(page, 'enter-vr');
    await page.waitForFunction(() => window.__integration.menu.xr.active);
    await page.evaluate(() => {
      const d = window.__xrDevice;
      d.position.set(0, 1.2, 0); d.quaternion.set(0, 0, 0, 1);
      d.controllers.left.position.set(-.7, .95, -.05); d.controllers.right.position.set(.7, .95, -.05);
      for (const hand of ['left', 'right']) { d.controllers[hand].quaternion.set(0, 0, 0, 1); d.controllers[hand].updateButtonValue('squeeze', 1); }
    });
    try {
      await page.waitForFunction(() => {
        const x = window.__integration, c = x.game.getBodyCalibrationSnapshot();
        return c.source === 'xr' && ['measured', 'restored'].includes(c.status) && Boolean(c.measuredProfile)
          && (x.round5.route === 'home' || c.fresh && c.tracking && Boolean(c.calibrationId));
      }, null, { timeout: 30000 });
      setupObservation = await page.evaluate(() => window.__integration.game.getBodyCalibrationSnapshot());
    } finally { await page.evaluate(() => { for (const hand of ['left', 'right']) window.__xrDevice.controllers[hand].updateButtonValue('squeeze', 0); }); }
    if (!await page.evaluate(() => window.__integration.round5.route === 'home')) await pressMenu(page, 'enter-vr');
  } else {
    // Saved compatible geometry can restore and return Home without a Next
    // target. Wait for the real native outcome, not merely camera readiness.
    await page.waitForFunction(() => {
      const x = window.__integration, c = x.game.getBodyTrackingSnapshot();
      if (x.round5.route === 'home') return true;
      const p = [...x.round5.kit.items].find(p => p.key === 'camera-continue' && p.alive && !p.removing && !p.hidden);
      return c.state === 'ready' && !c.error && c.feed?.source.readyState >= 2 && c.feed.width > 0 && c.feed.height > 0 && Number.isFinite(c.feed.frameVersion)
        && p && p.show >= .99 && p.want === 1 && !p.disabled && !p.locked && p.target?.live === true && !x.menu.moving;
    }, null, { timeout: 120000 });
    if (!await page.evaluate(() => window.__integration.round5.route === 'home')) await pressMenu(page, 'camera-continue');
    await page.waitForFunction(() => {
      const x = window.__integration, c = x.game.getBodyCalibrationSnapshot();
      return x.round5.route === 'home' || c.source === 'webcam' && ['measured', 'restored'].includes(c.status) && c.fresh && c.tracking && Boolean(c.calibrationId);
    }, null, { timeout: 120000 });
    if (!await page.evaluate(() => window.__integration.round5.route === 'home')) await pressMenu(page, 'camera-continue');
  }
  await page.waitForFunction(input => {
    const x = window.__integration, c = x.game.getBodyCalibrationSnapshot();
    if (x.round5.route !== 'home' || x.menu.moving || c.source !== (input === 'vr' ? 'xr' : 'webcam') || !['measured', 'restored'].includes(c.status) || !c.measuredProfile) return false;
    // Native VR Continue deliberately cancels the pre-song live owner, while
    // retaining genuine measured geometry and the XR session for normal Play.
    if (input === 'vr') return x.menu.xr.active;
    if (!c.fresh || !c.tracking || !c.calibrationId) return false;
    // Native webcam calibration takes over the camera and retires the
    // preparation feed; c.fresh/tracking above observe the current owner.
    const t = x.game.getBodyTrackingSnapshot();
    return t.state === 'ready' && !t.error;
  }, input, { timeout: 120000 });
  return page.evaluate(setupObservation => ({ ...window.__integration.game.getBodyCalibrationSnapshot(), ...(setupObservation ? { setupObservation } : {}) }), setupObservation);
}

// CDP captures rendered pixels only. No tracing, protocol logging, auth/network
// events, audio or browser-context recordVideo (which would include login).
async function startSilentVideo(context, page, row) {
  const file = path.join(out, `${row.id}.mp4`);
  const encoder = spawn('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-f', 'image2pipe',
    '-framerate', '10', '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264',
    '-preset', 'ultrafast', '-crf', '28', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'ignore', 'ignore'] });
  let frames = 0, failed = false, stopping = false;
  const exited = new Promise(resolve => {
    encoder.once('error', () => { failed = true; resolve(null); });
    encoder.once('exit', code => resolve(code));
  });
  encoder.stdin.on('error', () => { failed = true; });
  let session;
  const onFrame = ({ data, sessionId }) => {
    frames++;
    encoder.stdin.write(Buffer.from(data, 'base64'), () => {
      if (!stopping) session.send('Page.screencastFrameAck', { sessionId }).catch(() => { if (!stopping) failed = true; });
    });
  };
  const stop = async () => {
    stopping = true;
    session?.off('Page.screencastFrame', onFrame); // No later auth pixels can enter the file.
    let stopTimer;
    try {
      if (session) await Promise.race([
        session.send('Page.stopScreencast').finally(() => session.detach()),
        new Promise(resolve => { stopTimer = setTimeout(() => { failed = true; resolve(); }, 5000); }),
      ]);
    } catch { failed = true; }
    finally { clearTimeout(stopTimer); encoder.stdin.end(); }
    const timer = setTimeout(() => { failed = true; encoder.kill('SIGKILL'); }, 10000);
    const code = await exited;
    clearTimeout(timer);
    row.video = { file, frames, pass: !failed && code === 0 && frames > 0, audio: false,
      startsAfter: guest ? 'verified Free guest admission; no login' : 'genuine signInStandingPro completed',
      limitation: 'Silent fixed-10fps CDP screencast; not timing or audible evidence. Stopped before sign-out.' };
    if (!row.video.pass) row.failure ??= 'Optional silent video capture failed';
  };
  try {
    await new Promise((resolve, reject) => { encoder.once('spawn', resolve); encoder.once('error', () => reject(new Error('Silent video requires local ffmpeg'))); });
    session = await context.newCDPSession(page);
    session.on('Page.screencastFrame', onFrame);
    await session.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 1280, maxHeight: 720, everyNthFrame: 6 });
    return stop;
  } catch (error) { await stop(); throw error; }
}

// Point-in-time observations, not universal visibility/clickability proof.
async function observeNativeVisuals(game, row, label, paused = false) {
  const sample = await game.evaluate(g => {
    const r = g.graph.renderer;
    if (!r.lastModel?.objects || !Object.hasOwn(r.lastModel.overlay ?? {}, 'countdown')
      || !r.assetPools?.get || !('xrDevPanelRequest' in r) || !('xrHudRequest' in r))
      return { unavailable: 'Existing renderer visual observation boundary unavailable' };
    const asset = 'directional-arrow/rounded-outline-v1';
    return { state: g.graph.gameplay.getSnapshot().session.state, devMode: g.devMode,
      flatDevPanel: Boolean(g.athleteDevOverlay && !g.athleteDevOverlay.hidden),
      xrDevPanel: r.xrDevPanelRequest, xrDevEnabled: Boolean(r.xrDevPanel?.entity.enabled),
      hud: r.xrHudRequest, overlay: r.lastModel.overlay,
      arrows: r.lastModel.objects.filter(o => o.assetId === asset),
      enabledArrowEntities: (r.assetPools.get(asset) ?? []).filter(e => e.enabled).map(e => e.name) };
  });
  (row.nativeVisuals ??= {})[label] = sample;
  check(row, `${label}: no developer panel or residual countdown at this observation`, !sample.unavailable
    && sample.state === (paused ? 'paused_manual' : 'playing')
    && sample.devMode === false && !sample.flatDevPanel && sample.xrDevPanel === null && !sample.xrDevEnabled
    && sample.hud?.emphasis !== 'countdown' && sample.overlay?.countdown == null, sample);
  if (paused) check(row, `${label}: no retained directional-arrow model or enabled arrow entity`,
    sample.state === 'paused_manual' && sample.arrows.length === 0 && sample.enabledArrowEntities.length === 0, sample);
}

async function runCase(input, mode, hand, iwer) {
  const row = { id: `${input}-${mode}-${hand}`, input, mode, hand, evidence: input === 'vr' ? 'actual built game, IWER controller input' : poseMode === 'landmarks' ? 'actual built game + real fakecam/CV; synthetic landmark-output seam (not camera-tracking proof)' : 'actual built game + remote browser camera fixture, untouched CV', checks: [], errors: [], screenshots: [], failure: null };
  report.cases.push(row);
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['camera'],
    ...(env.AEROBEAT_STORAGE_STATE ? { storageState: path.resolve(env.AEROBEAT_STORAGE_STATE) } : {}) });
  contexts.add(context);
  let standingPro, stopVideo;
  let authInProgress = false;
  const page = await context.newPage(), game = page.locator('aero-game');
  page.setDefaultTimeout(30000);
  const collectCalibrationTrace = async () => {
    if (input !== 'flat' || poseMode !== 'camera' || row.calibrationTrace) return;
    const trace = await page.evaluate(() => {
      const t = window.__accessibilityCalibrationTrace;
      if (!t) return null;
      clearTimeout(t.timer); t.unsubscribe?.(); delete window.__accessibilityCalibrationTrace;
      return { startedAt: t.startedAt, stoppedAt: t.stoppedAt ?? performance.now(),
        samples: t.samples, dropped: t.dropped, error: t.error };
    }).catch(error => ({ unavailable: String(error) }));
    if (trace) row.calibrationTrace = trace;
  };
  const shot = async label => { const file = path.join(out, `${row.id}-${label}.png`); await page.screenshot({ path: file }); row.screenshots.push(file); };
  page.on('pageerror', error => row.errors.push(authInProgress ? 'Browser page error during authentication (details not retained)' : error.stack ?? error.message));
  page.on('console', message => { if (message.type() === 'error') row.errors.push(authInProgress ? 'Browser console error during authentication (details not retained)' : message.text()); });
  try {
    // Pure observation: preserve native receiver, arguments and exact result.
    // No BufferSource fallback can satisfy the pitch-preserving music checks.
    await page.addInitScript(() => {
      window.__accessibilityMedia = [];
      for (const prototype of new Set([window.AudioContext?.prototype, window.webkitAudioContext?.prototype].filter(Boolean))) {
        const original = prototype.createMediaElementSource;
        if (typeof original !== 'function') continue;
        prototype.createMediaElementSource = function (...args) {
          const source = Reflect.apply(original, this, args);
          window.__accessibilityMedia.push({ context: this, element: args[0] });
          return source;
        };
      }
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
    if (env.AEROBEAT_STANDING_PRO === '1') {
      assert.ok(!guest && !env.AEROBEAT_STORAGE_STATE, 'Standing Pro requires paid, fresh contexts');
      authInProgress = true;
      try { standingPro = await signInStandingPro(page); }
      finally { authInProgress = false; }
      row.authentication = { genuinePaidNonDeveloper: true };
    }
    row.menuCalibration = await setupMenuInput(page, input);
    // Default cases require paid speed choices; the explicit guest lane does not.
    // Observe actual admission, never substitute a setter for menu entitlement.
    row.menuAdmission = await page.evaluate(() => ({ tier: window.__integration.state.athleteTier, guest: !window.__integration.auth.athlete, route: window.__integration.round5.route }));
    check(row, guest ? 'guest lane observes genuine Free admission without an athlete account' : 'normal menu has genuine Premium/Admin access for requested speed choices', guest ? row.menuAdmission.guest && !['paid', 'admin'].includes(row.menuAdmission.tier) : ['paid', 'admin'].includes(row.menuAdmission.tier), row.menuAdmission);
    if (videoRequested) {
      assert.ok(guest || standingPro, 'Paid video must follow genuine standing-Pro login');
      stopVideo = await startSilentVideo(context, page, row);
    }
    await page.waitForFunction(() => {
      const x = window.__integration, daily = x.content.playlistOfTheDay;
      return daily?.id && !['loading', 'empty'].includes(daily.source)
        && [...x.round5.kit.items].some(p => p.alive && !p.removing && !p.hidden && p.playlist?.id === daily.id);
    }, null, { timeout: 60000 });
    const dailyKey = await page.evaluate(() => {
      const x = window.__integration, id = x.content.playlistOfTheDay.id;
      return [...x.round5.kit.items].find(p => p.alive && !p.removing && !p.hidden && p.playlist?.id === id)?.key;
    });
    check(row, 'native Home exposes the actual Daily playlist', Boolean(dailyKey), dailyKey);
    await pressMenu(page, dailyKey);
    await page.waitForFunction(() => window.__integration.round5.route === 'preview');
    const previewBefore = await previewChoices(page).read();
    const modeChoice = previewBefore?.modes?.find(choice => choice.id === mode);
    check(row, 'native Preview exposes the requested mode selection', typeof modeChoice?.selected === 'boolean', modeChoice);
    if (!modeChoice.selected) await pressMenu(page, `preview-mode-${mode}`);
    const settings = { seated: true, oneHanded: hand, speed: guest || nativeProBoxing ? 1 : hand === 'left' ? .75 : 1.25, mirror: false };
    if (nativeProBoxing) {
      const choices = previewChoices(page);
      row.nativeProPreview = { before: await choices.read(), difficultyBefore: await choices.difficulty() };
      const lane = row.nativeProPreview.before.modifiers.find(choice => choice.id === 'lanes');
      check(row, 'native Preview exposes Lane Changes and difficulty', lane?.kind === 'lane-changes'
        && ['off', '90', '360'].includes(lane.lane)
        && ['auto', 1, 2, 3, 4, 5].includes(row.nativeProPreview.difficultyBefore), row.nativeProPreview);
      await choices.set('lanes', 'lane', 'off');
      await choices.setDifficultyAuto();
      await choices.set('seated', 'selected', true);
      await choices.set('oneHanded', 'hand', hand);
      await choices.set('speed', 'rate', settings.speed);
      row.nativeProPreview.after = await choices.read();
      row.nativeProPreview.difficultyAfter = await choices.difficulty();
      check(row, 'native Daily stages Lane Changes Off and difficulty Auto',
        row.nativeProPreview.after.modifiers.find(choice => choice.id === 'lanes')?.lane === 'off'
          && row.nativeProPreview.difficultyAfter === 'auto', row.nativeProPreview);
    } else await configurePreview(page, row, settings);
    if (ghostNotes) {
      const choices = previewChoices(page);
      const choice = await choices.choice('ghostNotes');
      row.ghostNotes = { initial: choice };
      check(row, 'genuine paid native Ghost Notes choice defaults off', row.menuAdmission.tier === 'paid' && choice?.selected === false, choice);
      // previewSnapshot projects selections only, not disabled/locked flags.
      // Prove editability through the live native kit target, then restore off.
      await choices.set('ghostNotes', 'selected', true);
      const on = await choices.choice('ghostNotes');
      await choices.set('ghostNotes', 'selected', false);
      const off = await choices.choice('ghostNotes');
      row.ghostNotes.editability = { on, off };
      check(row, 'native Ghost Notes choice is editable in both directions', on?.selected === true && off?.selected === false, row.ghostNotes.editability);
      await shot('ghost-default-off');
    }
    const controlled = input === 'vr' || poseMode === 'landmarks';
    const inactive = hand === 'left' ? 'right' : 'left';
    let base;
    if (nativeDaily) {
      row.nativeComfort = { preview: await page.evaluate(() => ({
        playlistId: window.__integration.round5.playlistId,
        daily: window.__integration.content.playlistOfTheDay,
        source: window.__integration.content.sources?.playlistOfTheDay,
        choices: window.__integration.round5.previewSnapshot,
        modifiers: window.__integration.game.getWorkoutModifiersSnapshot()
      })) };
      check(row, 'native comfort Preview is the actual API Daily',
        row.nativeComfort.preview.source === 'api-daily'
          && row.nativeComfort.preview.playlistId === row.nativeComfort.preview.daily.id,
        row.nativeComfort.preview);
      await shot('native-comfort-preview');
      if (controlled) await setMissing(page, input, inactive, true);
    } else {
    await pressMenu(page, 'v2-nav-library');
    await page.waitForFunction(() => window.__integration.round5.route === 'library');
    if (!guest) await game.evaluate((g, value) => g.setWorkoutModifiers(value), defaults);
    await importFixture(game, page);
    const ruleset = mode === 'flow' ? 'flow_colliders_v1' : input === 'vr' ? 'boxing_collider_vr_v1' : 'boxing_collider_v1';
    const variantId = await game.evaluate((g, ruleset) => g.graph.content.getSnapshot().variants.find(v => v.rulesetId === ruleset && !(v.modifierIds?.length))?.variantId ?? null, ruleset);
    check(row, 'fixture offers requested real input/mode variant (no fallback)', Boolean(variantId), { ruleset });
    await game.evaluate((g, id) => g.selectVariant(id), variantId);
    base = (await snapshot(game)).content;
    // Exercise independent comfort choices against genuine imported authored events.
    row.hazards = [];
    if (!guest) {
    for (const choice of [{ noObstacles: true }, { noBombs: true }, { noObstacles: true, noBombs: true }]) {
      await game.evaluate((g, value) => g.setWorkoutModifiers(value), { ...defaults, ...choice });
      const actual = (await snapshot(game)).content;
      const removed = event => choice.noObstacles && /^(obstacle$|squat$|weave_)/u.test(event.authoredBeat?.type ?? '') || choice.noBombs && mode === 'flow' && event.authoredBeat?.type === 'bomb';
      const expected = base.resolvedEvents.filter(event => !removed(event)).map(event => JSON.stringify(event.authoredBeat)).sort();
      const expectedIds = [...(choice.noObstacles ? ['no_obstacles'] : []), ...(choice.noBombs && mode === 'flow' ? ['no_bombs'] : [])];
      const evidence = { choice, mode, beforeCount: base.resolvedEvents.length, afterCount: actual.resolvedEvents.length, removedCount: base.resolvedEvents.filter(removed).length, modifierIds: actual.selectedVariant.modifierIds, ranked: actual.selectedVariant.ranked, localOnly: actual.selectedVariant.localOnly, identity: actual.selectedVariant.scoreIdentityHash };
      row.hazards.push(evidence);
      check(row, `actual ${mode} hazard choice preserves every retained authored target and timing ${JSON.stringify(choice)}`, JSON.stringify(actual.resolvedEvents.map(event => JSON.stringify(event.authoredBeat)).sort()) === JSON.stringify(expected) && expectedIds.every(id => actual.selectedVariant.modifierIds.includes(id)) && !actual.selectedVariant.modifierIds.some(id => !expectedIds.includes(id)) && (expectedIds.length ? actual.selectedVariant.ranked === false && actual.selectedVariant.localOnly === true && actual.selectedVariant.scoreIdentityHash.value !== base.selectedVariant.scoreIdentityHash.value : actual.selectedVariant.scoreIdentityHash.value === base.selectedVariant.scoreIdentityHash.value), evidence);
      if (expectedIds.length && evidence.removedCount === 0) report.gaps.push(`${row.id}: genuine imported chart has no applicable hazards for ${JSON.stringify(choice)}; identity/filter/reset exercised, actual removal not proven by this case`);
    }
    // Mirror is tested separately; combining it with one-handed mode is illegal.
    // Compare actual authored beat projections, not only the modifier ID.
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
    const conflict = await game.evaluate(async (g, hand) => {
      const before = { modifiers: g.getWorkoutModifiersSnapshot(), identity: g.graph.content.getSnapshot().selectedVariant.scoreIdentityHash, rate: g.graph.audio.getPlaybackRate() };
      let error = null;
      try { await g.setWorkoutModifiers({ seated: true, oneHanded: hand, speed: .75, mirror: true }); }
      catch (cause) { error = { name: cause.name, message: cause.message }; }
      return { error, before, after: { modifiers: g.getWorkoutModifiersSnapshot(), identity: g.graph.content.getSnapshot().selectedVariant.scoreIdentityHash, rate: g.graph.audio.getPlaybackRate() } };
    }, hand);
    check(row, 'mirror plus one-hand is rejected without partial modifier/content/rate mutation', conflict.error?.name === 'TypeError' && JSON.stringify(conflict.before) === JSON.stringify(conflict.after), conflict);
    }
    if (!guest) {
      const applied = await game.evaluate((g, value) => g.setWorkoutModifiers(value), settings);
      check(row, 'public setter returns entire selected record, unlocked', !applied.locked && Object.entries(settings).every(([k, v]) => applied[k] === v), applied);
      chartChecks(row, await snapshot(game), base, settings);
    }
    if (controlled) await setMissing(page, input, inactive, true);
    // Latest keeps imports under Your Workouts, separate from Recent activity.
    // Reach the actual native filter through its scroll arrows, not a route/state write.
    for (let step = 0; step < 12; step++) {
      const reachable = await page.evaluate(() => {
        const x = window.__integration;
        const p = [...x.round5.kit.items].find(p => p.key === 'search-radio-5' && p.alive && !p.removing && !p.hidden);
        return Boolean(p && p.show >= .99 && p.want === 1 && !p.disabled && !p.locked && p.target?.live === true && !x.menu.moving);
      });
      if (reachable) break;
      await pressMenu(page, 'search-filter-down', hand);
      await page.waitForTimeout(650);
    }
    await pressMenu(page, 'search-radio-5', hand);
    await menuTarget(page, 'search-result-0');
    row.nativeLibrarySelection = await page.evaluate(packageId => {
      const x = window.__integration;
      const source = x.game.libraryView.songs.find(s => (s.activePackageId ?? s.difficulties?.[0]?.packageId) === packageId);
      const part = [...x.round5.kit.items].find(p => p.key === 'search-result-0' && p.alive && !p.removing && !p.hidden);
      return { packageId, source: source ? { collectionId: source.collectionId,
        packageId: source.activePackageId ?? source.difficulties?.[0]?.packageId, title: source.songName || source.collectionId } : null,
        visible: part?.readPlaylist?.() ?? null };
    }, base.packageId);
    const selected = row.nativeLibrarySelection;
    check(row, 'Your Workouts visible card matches the exact imported package source',
      selected.source?.packageId === base.packageId && Boolean(selected.source.collectionId)
        && selected.visible?.name === selected.source.title && selected.visible?.hover?.songs?.length === 1
        && selected.visible.hover.songs[0].id === selected.source.collectionId, selected);
    await pressMenu(page, 'search-result-0', hand);
    await page.waitForFunction(() => window.__integration.round5.route === 'preview');
    check(row, 'native Preview retains the exact imported Library selection',
      await page.evaluate(collectionId => window.__integration.round5.playlistId === `library:${collectionId}`, selected.source.collectionId), selected);
    if (ghostNotes) {
      // Library navigation already uses the chosen hand; the other is disconnected.
      const choices = previewChoices(page, hand);
      const before = await snapshot(game);
      await choices.set('ghostNotes', 'selected', true);
      const after = await snapshot(game);
      row.ghostNotes.enabled = { choice: await choices.choice('ghostNotes'), modifiers: after.modifiers };
      check(row, 'native Ghost toggle stages true without changing authored chart, timing or score identity',
        row.ghostNotes.enabled.choice?.selected === true && !after.modifiers.locked
          && JSON.stringify(before.modifiers) === JSON.stringify(after.modifiers)
          && JSON.stringify(before.content.resolvedEvents) === JSON.stringify(after.content.resolvedEvents)
          && JSON.stringify(before.content.selectedVariant) === JSON.stringify(after.content.selectedVariant), row.ghostNotes.enabled);
      await shot('ghost-enabled-preview');
    }
    }
    if (input === 'vr') check(row, 'normal setup retains the genuine menu XR session for Library Play', await page.evaluate(() => window.__integration.menu.xr.active));
    if (input === 'flat' && poseMode === 'camera') await game.evaluate(g => {
      // Observe every native input publication; polling can miss disqualified CV
      // frames. This owns only diagnostic storage, never input/capture state.
      // Separate bounded lifecycle diagnostics survive the calibration trace's
      // collection at playing, so same-frame pause errors remain observable.
      const d = { startedAtMs: performance.now(), sessions: [], errors: [], dropped: 0,
        diagnosticError: null, firstTrackingTransition: null, previousInput: null, sawPlaying: false, cleanups: [] };
      window.__accessibilityNativeDiagnostics = d;
      const inputFlags = s => ({ observedAtMs: performance.now(), inputTimestampMs: s.timestampMs,
        tracking: s.tracking, calibration: s.calibration,
        checklist: s.calibrationChecklist ?? { unavailable: 'calibrationChecklist absent' },
        visibility: s.visibility ?? { unavailable: 'input.visibility absent; use checklist.visible and tracking' },
        evidence: s.latestEvidence ? { measurementTimestampMs: s.latestEvidence.measurementTimestampMs, provenance: s.latestEvidence.provenance } : null });
      const capture = fn => { try { fn(); } catch (error) { d.diagnosticError = String(error); } };
      let sessionKey = null;
      d.cleanups.push(g.graph.gameplay.subscribe(s => capture(() => {
        const key = JSON.stringify([s.session.state, s.session.pauseReason]);
        if (key !== sessionKey) {
          sessionKey = key;
          if (d.sessions.length < 32) d.sessions.push(structuredClone({ observedAtMs: performance.now(),
            session: s.session, clock: g.graph.audio.getClockSnapshot(), error: s.error ?? null,
            lastError: g.lastError ?? null, input: inputFlags(g.graph.input.getSnapshot()) }));
          else d.dropped += 1;
        }
        if (s.session.state === 'playing') d.sawPlaying = true;
      })));
      d.cleanups.push(g.graph.input.subscribe(s => capture(() => {
        if (!d.sawPlaying || d.firstTrackingTransition) return;
        const flags = inputFlags(s), t = s.tracking;
        if (t.gameplayPaused || t.freshCalibrationRequired || t.anchorsFrozen || t.allRequiredAnchorsVisible === false) {
          d.firstTrackingTransition = structuredClone({ previous: d.previousInput, current: flags,
            session: g.graph.gameplay.getSnapshot().session,
            limitation: 'First degraded native input publication after observed playing, not an inferred causal anchor.' });
        }
        d.previousInput = structuredClone(flags);
      })));
      const onEvent = event => capture(() => {
        if (event.detail?.type !== 'error') return;
        if (d.errors.length >= 16) { d.dropped += 1; return; }
        d.errors.push(structuredClone({ observedAtMs: performance.now(), event: event.detail,
          session: g.graph.gameplay.getSnapshot().session, clock: g.graph.audio.getClockSnapshot(),
          input: inputFlags(g.graph.input.getSnapshot()) }));
      });
      g.addEventListener('aero-game-event', onEvent);
      d.cleanups.push(() => g.removeEventListener('aero-game-event', onEvent));
      const trace = { samples: [], dropped: 0, error: null, unsubscribe: null,
        startedAt: null, stoppedAt: null, timer: null };
      window.__accessibilityCalibrationTrace = trace;
      trace.unsubscribe = g.graph.input.subscribe(s => {
        try {
          if (!g.sessionStartRequested) return;
          if (trace.startedAt === null) {
            trace.startedAt = performance.now();
            trace.timer = setTimeout(() => { trace.unsubscribe?.(); trace.stoppedAt = performance.now(); }, 13000);
          }
          if (trace.samples.length >= 4096) { trace.dropped += 1; return; }
          const c = s.calibration, q = s.calibrationChecklist;
          trace.samples.push({
            observedAt: performance.now(), inputTimestampMs: s.timestampMs,
            sourceIdentity: s.sourceIdentity, sessionState: g.graph.gameplay.getSnapshot().session.state,
            startRequested: g.sessionStartRequested, captureEnabled: g.webcamCalibrationCaptureEnabled,
            consumedPoseTimestampMs: g.latestPoseTimestampMs,
            latestCvPoseTimestampMs: g.graph.cv.getLatestPoseFrame()?.timestampMs ?? null,
            calibration: { state: c.state, readiness: c.readiness, calibrationId: c.calibrationId,
              invalidationReason: c.invalidationReason, holdProgressMs: c.holdProgressMs, holdDurationMs: c.holdDurationMs },
            freshCalibrationRequired: s.tracking.freshCalibrationRequired,
            checklist: { measuredAt: q.measuredAt, activeHand: q.activeHand,
              requiredAnchorNames: [...q.requiredAnchorNames], armsLevel: q.armsLevel,
              elbowsStraight: q.elbowsStraight, validSpan: q.validSpan, qualified: q.qualified }
          });
        } catch (error) { trace.error = String(error); }
      });
    });
    await pressMenu(page, 'preview-workout-cta', hand);
    if (input === 'vr') await page.evaluate(() => {
      const d = window.__xrDevice;
      d.controllers.left.position.set(-.7, .95, -.05);
      d.controllers.right.position.set(.7, .95, -.05);
      d.controllers.left.quaternion.set(0, 0, 0, 1);
      d.controllers.right.quaternion.set(0, 0, 0, 1);
    });
    // Library preparation can expose a calibrating graph before native Start.
    // Observe the actual commit/input, not the lock that this probe must test.
    // RC Between has no bound Start-now action; native readiness advances it.
    await page.waitForFunction(({ packageId, input, nativeDaily, dailyId }) => {
      const x = window.__integration, g = x.game, s = g.graph.gameplay.getSnapshot().session;
      const selected = nativeDaily
        ? x.state.run?.playlist?.id === dailyId && x.state.run?.map?.id === x.state.run?.playlist?.maps?.[0]?.id
          && Boolean(s.packageId) && s.packageId === g.graph.content.getSnapshot().packageId
        : x.state.run?.map?.library?.packageId === packageId;
      return x.state.mode === 'game' && selected
        && g.sessionStartRequested === true && g.sessionInputKind === (input === 'vr' ? 'xr' : 'camera')
        && s?.purpose === 'play' && ['calibrating', 'countdown', 'playing'].includes(s.state);
    }, { packageId: base?.packageId ?? null, input, nativeDaily, dailyId: row.nativeComfort?.preview.daily.id ?? null }, { timeout: 90000 });
    const locked = nativeDaily
      ? { snapshot: await game.evaluate(g => g.getWorkoutModifiersSnapshot()) }
      : await game.evaluate(async (g, value) => { let rejected = false; try { await g.setWorkoutModifiers(value); } catch { rejected = true; } return { rejected, snapshot: g.getWorkoutModifiersSnapshot() }; }, defaults);
    check(row, 'Start locks choices through calibration/play', (nativeDaily || locked.rejected) && locked.snapshot.locked, locked);
    if (nativeDaily) {
      row.nativeComfort.start = await snapshot(game);
      check(row, 'native Start propagates every staged comfort choice without API reapply',
        Object.entries(settings).every(([key, value]) => locked.snapshot[key] === value), locked.snapshot);
      await shot('native-comfort-start');
    }
    if (ghostNotes) check(row, 'Start rejects Ghost-off reset and retains frozen Ghost-on choice', locked.rejected && locked.snapshot.locked && locked.snapshot.ghostNotes === true, locked);
    let cameraMotionPromise = null;
    if (input === 'flat' && poseMode === 'camera' && env.AEROBEAT_CAMERA_MOTION === '1') {
      await page.waitForFunction(() => { const g = document.querySelector('aero-game'); return g?.graph?.cv.getStatus().running && g.videoElement?.()?.readyState >= 2; }, null, { timeout: 45000 });
      // Watch calibration's real held image before playback reaches the recording cut.
      cameraMotionPromise = observeCameraMotion(page, game, hand).catch(error => ({ freshHit: null, continuousMotionHit: null, phaseLimitation: String(error), observerError: String(error) }));
    }
    if (input === 'flat' && poseMode === 'landmarks') {
      await page.waitForFunction(() => Boolean(document.querySelector('aero-game').graph.input.getSnapshot().calibration.calibrationId), null, { timeout: 30000 });
      await page.evaluate(() => { window.__accessibilityPose.mode = 'rest'; });
    }
    try { await stateWait(page, ['playing'], 45000); }
    finally { await collectCalibrationTrace(); }
    const started = await snapshot(game);
    if (nativeDaily) {
      row.nativeComfort.playing = started;
      row.nativeComfort.run = await page.evaluate(() => {
        const run = window.__integration.state.run;
        return { playlistId: run.playlist.id, map: run.map, settings: run.settings, recipe: run.recipe };
      });
      if (nativeProBoxing) {
        check(row, 'native Daily run retains Boxing, Lane Changes Off and difficulty Auto',
          row.nativeComfort.run.settings?.difficulty === 'auto'
            && row.nativeComfort.run.recipe?.musicalVariants?.mode === 'boxing'
            && row.nativeComfort.run.recipe?.musicalVariants?.lane === 'off', row.nativeComfort.run);
        await observeNativeVisuals(game, row, 'playing');
      }
      check(row, 'playing retains native Preview comfort choices and run lock',
        started.modifiers.locked && Object.entries(settings).every(([key, value]) => started.modifiers[key] === value), started.modifiers);
    }
    if (input === 'vr') {
      row.xrCalibration = await game.evaluate(g => ({ calibration: g.xrPresentation?.calibration ?? null, head: { x: window.__xrDevice.position.x, y: window.__xrDevice.position.y, z: window.__xrDevice.position.z } }));
      const shoulder = row.xrCalibration.calibration?.shoulderHeightM;
      check(row, 'seated XR calibration captures measured .95m arm height, not standing eye ratio', Number.isFinite(shoulder) && Math.abs(shoulder - .95) < .025 && Math.abs(shoulder - row.xrCalibration.head.y * .874) > .05 && Math.abs(row.xrCalibration.head.y - 1.2) < .001 && Math.abs(row.xrCalibration.head.z) < .001, row.xrCalibration);
    }
    chartChecks(row, started, base, settings);
    check(row, 'real transport plays the intended input', started.session.purpose === 'play' && await game.evaluate((g, input) => g.sessionInputKind === (input === 'vr' ? 'xr' : 'camera'), input), started.session);
    row.nativeMusic = await nativeMusicSample(game);
    const actualMusic = activeMedia(row.nativeMusic);
    if (guest) check(row, 'guest native song plays at normal speed', actualMusic.length === 1 && actualMusic[0].localBlob && actualMusic[0].rate === 1 && row.nativeMusic.apiRate === 1, row.nativeMusic);
    else check(row, 'one actual playing native music element preserves pitch at selected speed', actualMusic.length === 1 && actualMusic[0].localBlob && actualMusic[0].preservesPitch === true && Number.isFinite(actualMusic[0].duration) && actualMusic[0].duration > .01 && Math.abs(actualMusic[0].rate - settings.speed) < .001 && row.nativeMusic.apiRate === settings.speed, row.nativeMusic);
    row.media = await game.evaluate(g => ({ camera: g.graph.video.getRetainedCameraStream()?.getVideoTracks().map(t => ({ label: t.label, state: t.readyState })), cv: g.graph.cv.getStatus(), presenting: g.graph.renderer.describe().xr.presenting, lease: g.leaseSnapshotForGameplay()?.resources }));
    if (input === 'flat') {
      row.measuredPose = await game.evaluate(g => ({ frame: g.graph.cv.getLatestPoseFrame(), calibration: g.graph.input.getSnapshot().calibration, visibility: g.graph.input.getSnapshot().visibility, equipmentRoles: g.currentEquipmentPoses.map(p => p.role) }));
      check(row, 'real fakecam track and real CV running', row.media.camera?.some(t => t.state === 'live') && row.media.cv.lifecycleState === 'running', row.media);
    }
    else check(row, 'IWER presents without camera lease', row.media.presenting && !row.media.lease.includes('camera'), row.media);
    if (controlled) check(row, 'missing inactive hand does not block calibration/play', started.session.state === 'playing', { equipment: started.equipment, inactive });
    if (!guest || nativeDaily) {
    const a = await nativeMusicSample(game);
    await page.waitForTimeout(1500);
    const b = await nativeMusicSample(game);
    check(row, 'real clock exposes finite contextTimeSeconds and positionSeconds', [a.clock, b.clock].every(clock => Number.isFinite(clock.contextTimeSeconds) && Number.isFinite(clock.positionSeconds) && typeof clock.playing === 'boolean'), { a, b });
    const first = activeMedia(a), second = activeMedia(b);
    check(row, 'same unambiguous native song source remains active during rate observation', first.length === 1 && second.length === 1 && first[0].index === second[0].index && a.sourceId === b.sourceId, { a, b });
    const mediaA = first[0], mediaB = second[0];
    const contextDelta = b.clock.contextTimeSeconds - a.clock.contextTimeSeconds;
    const measuredRate = (b.clock.positionSeconds - a.clock.positionSeconds) / contextDelta;
    const mediaRatio = (mediaB.mediaPositionSeconds - mediaA.mediaPositionSeconds) / (mediaB.contextTimeSeconds - mediaA.contextTimeSeconds);
    row.nativeRateObservation = { a, b, measuredRate, mediaRatio };
    check(row, 'native music position and public song clock advance together at selected speed', Number.isFinite(mediaRatio) && Number.isFinite(measuredRate) && contextDelta > .5 && a.clock.playing && b.clock.playing && Math.abs(measuredRate - settings.speed) < .03 && Math.abs(mediaRatio - settings.speed) < .03 && [a, b].every((sample, index) => { const media = index ? mediaB : mediaA; const lead = nativeDaily ? sample.playbackTransform?.leadSeconds ?? 0 : 0; return Number.isFinite(lead) && media.preservesPitch === true && media.rate === settings.speed && sample.apiRate === settings.speed && Math.abs(sample.clock.positionSeconds - (media.mediaPositionSeconds + lead)) < .05 && Math.abs(sample.clock.contextTimeSeconds - media.contextTimeSeconds) < .03; }), row.nativeRateObservation);
    }
    await shot('playing');
    if (ghostNotes) {
      check(row, 'playing run retains Ghost Notes on', started.modifiers.ghostNotes === true && started.modifiers.locked, started.modifiers);
      await observeGhostFade(page, game, row);
      await shot('ghost-approach-observed');
    }
    if (input === 'vr') {
      row.scoredHit = await hitSelectedVrTarget(page, game, hand);
      const xrScore = partitions => partitions.filter(p => p.partitionId.endsWith('|input:xr')).reduce((sum, p) => sum + p.score, 0);
      check(row, 'selected controller hits a genuine authored target with inactive hand disconnected', row.scoredHit.hit?.result === 'hit' && row.scoredHit.hit.hand === hand && row.scoredHit.connections[hand] === true && row.scoredHit.connections[inactive] === false, row.scoredHit);
      check(row, 'real XR score becomes positive and rises after selected-hand hit', xrScore(row.scoredHit.after) > 0 && xrScore(row.scoredHit.after) > xrScore(row.scoredHit.before), { before: row.scoredHit.before, after: row.scoredHit.after });
      await shot('selected-hand-hit');
    } else if (poseMode === 'camera' && env.AEROBEAT_CAMERA_MOTION === '1') {
      row.cameraMotion = await cameraMotionPromise;
      // Preserve raw results before a genuine failure throws. Unknown fake-file
      // phase is a gap, never a full continuous-motion pass even with raw hits.
      if (row.cameraMotion.phaseLimitation) report.gaps.push(`${row.id}: ${row.cameraMotion.phaseLimitation}`);
      writeReport();
      await shot('camera-motion-observed');
      check(row, 'untouched camera records a new <=500ms selected-hand authored hit with rising positive score', Boolean(row.cameraMotion.freshHit), row.cameraMotion);
      check(row, 'authored hit occurs .75–4.5s after actual pixel-observed held-image cut, excluding recording seam', Boolean(row.cameraMotion.continuousMotionHit), { phaseLimitation: row.cameraMotion.phaseLimitation, hit: row.cameraMotion.continuousMotionHit });
    } else report.gaps.push(`${row.id}: no webcam hit driver; untouched recording is not assumed to hit authored targets`);
    if (nativeDaily) {
      await pressMenu(page, 'hud-pause', hand);
      await stateWait(page, ['paused_manual'], 30000);
      row.nativeComfort.pauseControl = { key: 'hud-pause', hand };
    } else await game.evaluate(g => g.pause());
    const paused = nativeDaily
      ? await snapshot(game)
      : await game.evaluate(async (g, value) => { let rejected = false; try { await g.setWorkoutModifiers(value); } catch { rejected = true; } return { rejected, clock: g.graph.audio.getClockSnapshot(), modifiers: g.getWorkoutModifiersSnapshot() }; }, defaults);
    check(row, 'manual pause retains run lock and freezes clock', (nativeDaily || paused.rejected) && paused.modifiers.locked && !paused.clock.playing, paused);
    if (nativeDaily) {
      await observeComfortFreeze(page, game, row, 'manualPause', ['paused_manual'], settings);
      if (nativeProBoxing) await observeNativeVisuals(game, row, 'manualPause', true);
      await shot('native-comfort-paused');
    }
    if (ghostNotes) {
      check(row, 'paused run rejects Ghost-off reset and retains Ghost-on choice', paused.rejected && paused.modifiers.locked && paused.modifiers.ghostNotes === true, paused);
      await shot('ghost-paused');
    }
    // Native comfort uses the same selected controller after opposite-hand loss.
    if (nativeDaily) {
      await pressMenu(page, 'pause-resume', hand);
      row.nativeComfort.resumeControl = { key: 'pause-resume', hand };
    } else await game.evaluate(g => g.resume());
    await stateWait(page, ['playing'], 30000);
    if (nativeDaily) {
      row.nativeComfort.resumed = await snapshot(game);
      if (nativeProBoxing) await observeNativeVisuals(game, row, 'resumed');
      await shot('native-comfort-resumed');
    }
    if (nativeStop) {
      row.nativeComfort.selectedHandLoss = 'NOT exercised (native Stop slice)';
      report.gaps.push(`${row.id}: selected-hand loss NOT exercised; selected controller stays connected for native Stop. Recovery NOT exercised.`);
    } else if (controlled) {
      await setMissing(page, input, hand, true);
      await stateWait(page, ['paused_tracking', 'calibrating'], 15000);
      const missing = await snapshot(game);
      check(row, 'selected-hand loss pauses safety and audio', missing.session.state !== 'playing' && !missing.clock.playing, { session: missing.session, clock: missing.clock, equipment: missing.equipment });
      if (nativeDaily) await observeComfortFreeze(page, game, row, 'selectedHandLoss', ['paused_tracking', 'calibrating'], settings);
      await shot('selected-hand-missing');
    } else {
      report.gaps.push(`${row.id}: untouched-camera fixture cannot deterministically remove only the selected wrist; isolated selected-hand loss remains unproven`);
      if (poseMode === 'camera' && env.AEROBEAT_CAMERA_LOSS === '1') {
        const track = await game.evaluateHandle(g => { try { return g.videoElement?.()?.srcObject?.getVideoTracks?.()[0] ?? null; } catch { return null; } });
        const original = await track.evaluate(t => t instanceof MediaStreamTrack ? { enabled: t.enabled, readyState: t.readyState } : null);
        row.cameraTrackLoss = { kind: 'FULL CAMERA TRACK LOSS, not isolated selected-wrist removal', original, proof: false };
        try {
          if (!original || original.readyState !== 'live' || !original.enabled) {
            report.gaps.push(`${row.id}: live enabled native camera track unavailable; no full-camera loss proof`);
          } else {
            await track.evaluate(t => { t.enabled = false; }); // Native black video frames; untouched CV.
            try { await stateWait(page, ['paused_tracking', 'calibrating'], 15000); }
            catch (error) { row.cameraTrackLoss.waitError = String(error); }
            row.cameraTrackLoss.actual = await game.evaluate(g => ({ session: g.graph.gameplay.getSnapshot().session, clock: g.graph.audio.getClockSnapshot(), input: g.graph.input.getSnapshot(), cv: { status: g.graph.cv.getStatus(), frame: g.graph.cv.getLatestPoseFrame() }, equipment: g.currentEquipmentPoses ?? null }));
            await page.waitForTimeout(350);
            row.cameraTrackLoss.after = await snapshot(game);
            row.cameraTrackLoss.trackAfter = await track.evaluate(t => ({ enabled: t.enabled, readyState: t.readyState }));
            await shot('full-camera-track-loss');
            writeReport();
            if (row.cameraTrackLoss.trackAfter.readyState !== 'live') {
              report.gaps.push(`${row.id}: camera track ended during loss check; no controlled native-mute proof`);
            } else {
              const a = row.cameraTrackLoss.actual, b = row.cameraTrackLoss.after;
              const safe = ['paused_tracking', 'calibrating'].includes(a.session.state) && ['paused_tracking', 'calibrating'].includes(b.session.state) && !a.clock.playing && !b.clock.playing && Math.abs(b.clock.positionSeconds - a.clock.positionSeconds) <= .005;
              row.cameraTrackLoss.proof = safe;
            }
          }
        } finally {
          try { if (original) row.cameraTrackLoss.restored = await track.evaluate((t, enabled) => { t.enabled = enabled; return { enabled: t.enabled, readyState: t.readyState }; }, original.enabled); }
          finally { await track.dispose(); }
        }
        if (row.cameraTrackLoss.actual && row.cameraTrackLoss.trackAfter?.readyState === 'live' && row.cameraTrackLoss.restored?.readyState === 'live') {
          check(row, 'FULL CAMERA TRACK LOSS pauses safety and freezes real audio; not isolated wrist loss', row.cameraTrackLoss.proof, row.cameraTrackLoss);
        } else if (row.cameraTrackLoss.actual) {
          row.cameraTrackLoss.proof = false;
          report.gaps.push(`${row.id}: native camera track ended/unavailable before restoration; no full-camera loss proof`);
        }
      }
    }
    if (nativeStop) {
      const connections = () => page.evaluate(() => Object.fromEntries(['left', 'right'].map(h => [h, window.__xrDevice.controllers[h].connected])));
      row.nativeComfort.stopControl = { method: 'native ray/trigger', keys: ['hud-pause', 'pause-exit'], hand, before: await connections() };
      check(row, 'native Stop begins with selected controller connected and opposite disconnected',
        row.nativeComfort.stopControl.before[hand] === true && row.nativeComfort.stopControl.before[inactive] === false,
        row.nativeComfort.stopControl.before);
      check(row, 'native Stop pause uses active XR ray/trigger', await page.evaluate(() => window.__integration.menu.xr.active));
      await pressMenu(page, 'hud-pause', hand);
      await stateWait(page, ['paused_manual'], 30000);
      await shot('native-stop-paused');
      // Observe actual integration events; never invoke lifecycle callbacks. These
      // listeners survive hosted unmount, where the gameplay session may disappear.
      await page.evaluate(() => {
        const events = [];
        const listeners = ['aerobeat-integration-song-end', 'aerobeat-integration-run-end'].map(type => {
          const listener = event => events.push({ type, observedAtMs: performance.now(), end: type.endsWith('song-end') ? event.detail?.result?.end : event.detail?.end, index: event.detail?.index, map: event.detail?.map, playlist: event.detail?.playlist });
          window.addEventListener(type, listener);
          return () => window.removeEventListener(type, listener);
        });
        window.__accessibilityStopObserver = { events, cleanup: () => listeners.forEach(remove => remove()) };
      });
      check(row, 'native Stop exit uses active XR ray/trigger', await page.evaluate(() => window.__integration.menu.xr.active));
      await pressMenu(page, 'pause-exit', hand);
      await page.waitForFunction(() => {
        const events = window.__accessibilityStopObserver.events;
        return ['aerobeat-integration-song-end', 'aerobeat-integration-run-end'].every(type => events.some(event => event.type === type));
      }, null, { timeout: 30000 });
      await page.waitForFunction(() => window.__integration.round5.route === 'results', null, { timeout: 30000 });
      row.nativeComfort.nativeStop = await page.evaluate(() => ({
        events: window.__accessibilityStopObserver.events,
        route: window.__integration.round5.route,
        connections: Object.fromEntries(['left', 'right'].map(h => [h, window.__xrDevice.controllers[h].connected])),
        media: (window.__accessibilityMedia ?? []).map(record => ({ paused: record.element.paused, ended: record.element.ended, contextState: record.context.state }))
      }));
      const terminal = row.nativeComfort.nativeStop;
      check(row, 'native Stop emits stopped song and run end events and reaches actual results route',
        terminal.route === 'results' && ['aerobeat-integration-song-end', 'aerobeat-integration-run-end'].every(type => terminal.events.some(event => event.type === type && event.end === 'stopped')), terminal);
      check(row, 'native Stop keeps selected controller connected, opposite disconnected and native media off',
        terminal.connections[hand] === true && terminal.connections[inactive] === false && terminal.media.length > 0 && activeMedia(terminal).length === 0, terminal);
    } else {
      if (nativeDaily) {
        // Both controllers are now disconnected. Do not reconnect one just to
        // reach the native between-exit Cancel control or imply loss recovery.
        row.nativeComfort.stopControl = { method: 'public stop API', limitation: 'Both IWER controllers disconnected after selected-hand-loss check; native Cancel is not reachable by the existing ray/trigger helper.' };
        report.gaps.push(`${row.id}: ${row.nativeComfort.stopControl.limitation} Stop retention uses the public lifecycle API, not a native button.`);
      }
      await game.evaluate(g => g.stop());
    }
    if (ghostNotes) {
      row.ghostNotes.stopped = await snapshot(game);
      const stopped = row.ghostNotes.stopped;
      check(row, 'Stop unlocks and retains Ghost-on and every staged comfort choice before reset',
        !stopped.clock.playing && !stopped.modifiers.locked && stopped.modifiers.ghostNotes === true
          && Object.entries(settings).every(([key, value]) => stopped.modifiers[key] === value), stopped.modifiers);
      await shot('ghost-stopped-retained');
    }
    if (!guest && !nativeDaily) {
    const reset = await game.evaluate((g, value) => g.setWorkoutModifiers(value), defaults);
    const resetState = await snapshot(game);
    check(row, 'Stop permits full default reset and normal speed', !reset.locked && Object.entries(defaults).every(([k, v]) => reset[k] === v) && resetState.rate === 1 && !(resetState.content.selectedVariant.modifierIds ?? []).some(id => /^(seated|one_handed_|speed_|mirror)/u.test(id)), { reset, rate: resetState.rate, variant: resetState.content.selectedVariant });
    if (ghostNotes) check(row, 'between-run full reset returns Ghost Notes to default off', reset.ghostNotes === false && resetState.modifiers.ghostNotes === false, resetState.modifiers);
    await shot('reset');
    // Reset reconfigures content into calibration; retain the terminal Stop.
    await game.evaluate(g => g.stop());
    } else {
      const stopped = await snapshot(game);
      check(row, 'Free/native Daily Stop freezes native audio and releases run lock', !stopped.clock.playing && !stopped.modifiers.locked, stopped);
      if (nativeDaily) {
        row.nativeComfort.stopped = stopped;
        check(row, 'native Daily Stop retains every comfort choice and unlocks',
          Object.entries(settings).every(([key, value]) => stopped.modifiers[key] === value), stopped.modifiers);
      }
      await shot('stopped');
    }
    check(row, 'no browser page/console errors', row.errors.length === 0, row.errors);
  } catch (error) {
    if (error.code === 'STANDING_PRO_STOP') { row.failure = error.message; throw error; }
    row.failure = error.stack ?? String(error);
    row.lastState = await snapshot(game).catch(e => ({ unavailable: String(e) }));
    // Preserve the actual native setup predicates; graph calibration alone cannot
    // explain a pre-song owner or preparation/feed readiness failure.
    row.menuInputAtFailure = await page.evaluate(() => {
      const x = window.__integration, g = x.game;
      const t = g.getBodyTrackingSnapshot(), feed = t.feed;
      return {
        calibration: g.getBodyCalibrationSnapshot(),
        tracking: { ...t, feed: feed ? { frameVersion: feed.frameVersion, width: feed.width, height: feed.height, readyState: feed.source.readyState } : null },
        route: x.round5.route, menuMoving: x.menu.moving, xrActive: x.menu.xr.active,
        documentHidden: document.hidden, webcamCalibrationCaptureEnabled: g.webcamCalibrationCaptureEnabled
      };
    }).catch(e => ({ unavailable: String(e) }));
    // Early Start failures can precede the normal post-playing CV snapshot.
    if (input === 'flat' && poseMode === 'camera') row.cvAtFailure = await game.evaluate(g => g.graph.cv.getStatus()).catch(e => ({ unavailable: String(e) }));
    await shot('failure').catch(e => row.errors.push(`screenshot unavailable: ${e}`));
  } finally {
    try {
      if (nativeStop) {
        const observed = await page.evaluate(() => {
          const observer = window.__accessibilityStopObserver;
          if (!observer) return null;
          observer.cleanup();
          delete window.__accessibilityStopObserver;
          return observer.events;
        }).catch(() => null);
        if (observed) row.nativeComfort.stopEvents = observed;
      }
      // End pixels before sign-out; recording failure must never skip auth cleanup.
      try { if (stopVideo) await stopVideo(); }
      catch { row.failure ??= 'Optional silent video shutdown failed'; }
      try {
        authInProgress = true;
        if (standingPro) row.authentication.cleanup = await standingPro.close();
      } catch {
        row.failure = 'Standing Pro cleanup verification failed; account use stopped';
        throw new Error(row.failure);
      } finally { authInProgress = false; }
    await collectCalibrationTrace();
    if (input === 'flat' && poseMode === 'camera') row.nativeDiagnostics = await game.evaluate(g => {
      const d = window.__accessibilityNativeDiagnostics;
      if (!d) return { unavailable: 'Native diagnostic observer was not installed before failure' };
      for (const cleanup of d.cleanups) { try { cleanup(); } catch (error) { d.diagnosticError = String(error); } }
      delete window.__accessibilityNativeDiagnostics;
      return { startedAtMs: d.startedAtMs, stoppedAtMs: performance.now(), sessions: d.sessions,
        errors: d.errors, dropped: d.dropped, diagnosticError: d.diagnosticError,
        firstTrackingTransition: d.firstTrackingTransition ?? { unavailable: 'No degraded native input publication observed after playing' },
        final: { observedAtMs: performance.now(), session: g.graph.gameplay.getSnapshot().session, lastError: g.lastError ?? null },
        limitation: 'Native error events and state changes only; no thrown stack or historical collision/contact internals exposed.' };
    }).catch(error => ({ unavailable: String(error) }));
    } finally {
      writeReport();
      await context.close(); contexts.delete(context);
    }
  }
}

try {
  if (nativeStop) assert.ok(nativeComfort && !nativeProBoxing && guest && !ghostNotes
    && env.AEROBEAT_STANDING_PRO !== '1' && !env.AEROBEAT_STORAGE_STATE
    && inputs.length === 1 && inputs[0] === 'vr' && requestedModes.length === 1 && requestedModes[0] === 'flow'
    && hands.length === 1 && hands[0] === 'left' && poseMode === 'camera',
  'Native Stop requires explicit Free native comfort VR Flow LEFT only; no other lanes/auth/injection');
  if (videoRequested) assert.ok(nativeDaily && !env.DEBUG && !env.PWDEBUG && !env.AEROBEAT_STORAGE_STATE,
    'Silent video is opt-in native Daily only; no debug/trace/storage state');
  if (nativeProBoxing) {
    assert.ok(!guest && !nativeComfort && !ghostNotes && env.AEROBEAT_STANDING_PRO === '1' && !env.AEROBEAT_STORAGE_STATE
      && inputs.length === 1 && inputs[0] === 'vr' && requestedModes.length === 1 && requestedModes[0] === 'boxing'
      && hands.length === 1 && poseMode === 'camera',
    'Native Pro Boxing requires one fresh genuine standing-Pro VR Boxing Daily and one hand; no other lanes');
    report.gaps.push('Auto progression: not exercised (Derrick physical). No earned-step, rating mutation or multi-song driver.',
      'Native paid Daily: one seated/chosen-hand song segment only; no full song/playlist, Ghost, Mixed, physical headset, measured pitch or audible pause proof. No imports or modifier API writes/reset/rejection probes.');
  }
  if (nativeComfort) {
    assert.ok(guest && !ghostNotes && env.AEROBEAT_STANDING_PRO !== '1' && !env.AEROBEAT_STORAGE_STATE
      && inputs.length === 1 && inputs[0] === 'vr' && requestedModes.length === 1 && requestedModes[0] === 'flow'
      && hands.length === 1 && poseMode === 'camera',
    'Native comfort requires explicit Guest, one VR Flow mode and one chosen hand; no Pro/Ghost/auth/landmark lane');
    report.gaps.push('Native comfort: observes one Daily song only, not full-song/playlist completion, recovery, first-ever one-controller setup, paid modifiers or physical-headset acceptance. No API reset/rejection probe is attempted.');
  }
  report.gaps.push('Measured pitch is not proven by this native journey; the existing isolated audio regression owns that check. Imported-song clock/rate/preservesPitch observations are not measured pitch evidence.');
  if (ghostNotes) {
    assert.ok(!guest && poseMode !== 'landmarks', 'Ghost coverage requires genuine paid admission and no landmark injection');
    report.gaps.push(
      'Ghost Notes: Flow/Boxing only; Mixed sections are not exercised by this runner.',
      'Ghost Notes: paid admission/editing only; Free refusal/Pro-only enforcement is not exercised in this opt-in paid lane.',
      'Ghost Notes: Seated/one-hand removes guards, knees and hazards. Guard/all knee geometry fade, unchanged rendered walls/bombs and hazard collisions remain unproven.',
      'Ghost Notes: intended real hit/rising-score checks run with Ghost on only if reached after fade observation; see each case checks for reached coverage. No matched OFF/ON judgement or collision parity run is performed.',
      'Ghost Notes: paired model/material decrease does not prove the full fade timing envelope or complete disappearance; not pixel-golden or fairness/comfort acceptance.'
    );
  }
  if (env.AEROBEAT_STANDING_PRO === '1') assert.ok(!guest && !env.AEROBEAT_STORAGE_STATE && !env.DEBUG && !env.PWDEBUG, 'Standing Pro requires fresh paid contexts without debug/storage state');
  assert.ok(url && /^https?:\/\//u.test(url), 'AEROBEAT_TEST_URL must name the actual built game; no default/dev server');
  assert.ok(Boolean(ws) !== Boolean(cdp), 'Supply exactly one remote Playwright WS or CDP endpoint; no local launch');
  assert.ok(inputs.length && hands.length && modes.length && inputs.every(x => ['flat', 'vr'].includes(x)) && requestedModes.every(x => (guest ? ['flow', 'boxing', 'mixed'] : ['flow', 'boxing']).includes(x)) && hands.every(x => ['left', 'right'].includes(x)) && ['camera', 'landmarks'].includes(poseMode), 'Unsupported or empty case selection; guest requires Flow');
  if (guest) report.gaps.push(
    'Guest tier: Boxing and Mixed unavailable; neither mode is tested or passed.',
    'Guest tier: No Obstacles/No Bombs hazard filtering, Mirror/conflict and paid speed .75/1.25 omitted; no paid modifier/audio acceptance.',
    'Guest tier: knee editing is gated; Seated knee preservation observed only with the available off choice, not paid knee-on/edit coverage.',
    'Guest lane: between-run full-record reset probe omitted; only native Stop lock/audio safety is checked.'
  );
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
const ghostIncomplete = ghostNotes && (!report.cases.length || report.cases.some(row => !row.ghostFade?.pair || row.ghostFade.limitation));
console.log(JSON.stringify({ result: failed ? 'FAIL' : ghostIncomplete ? 'INCOMPLETE' : 'PASS', ghostNotesRequested: ghostNotes, cases: report.cases.length, gaps: report.gaps, results: path.join(out, 'results.json') }));
process.exitCode = failed ? 1 : ghostIncomplete ? 2 : 0;
