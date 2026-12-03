// @ts-check
// End-to-end tests of the one-scene hosted journeys (Beads aerobeat-web-assembly-m5ix.19, m5ix.20) on the BUILT
// review page design/vr-menu-handoff (frutiger-aqua menu + the built game in one document). Binding rules:
// .plans/2026-11-30-aerobeat-verification-standard.md. Real BeatSaver imports (short maps, so songs end quickly).
//
//   advance (VR, emulated Quest 3 via IWER): Enter VR on the menu; Play a two-song playlist (?maps=a,b);
//           song 1 imports inside VR, T-pose -> countdown -> plays to the end; ~1.5 s later the game ends the hosted
//           run inside the session (aerobeat-hosted-play-end {reason:"completed"}); the page calls playInHostedVr
//           again: song 2 imports in VR and starts WITHOUT a T-pose prompt (calibration kept); the gameplay world is
//           reused (renderer hosted.worldBuilds 1, worldReuses 1), no PlayCanvas application is created at the end of
//           song 1 (applicationsCreated unchanged), and no long frame (> max(250 ms, 2.5 x the run's median frame))
//           across the full end-to-next-ready boundary; requestSession = 1 and session ends = 0 until the user exits; then exactly one end.
// --reduced-motion uses the existing browser preference for stable visual comparisons; normal-motion profiles remain separate.
//   flat    (no headset): Play on the flat menu -> the game draws inside the menu's application and canvas
//           (game.playInHosted, purpose visual_test): one canvas, one PlayCanvas application, the menu's sky in view,
//           the song's gameplay world in front of the menu camera; the run plays to its end, the world is parked
//           and the menu comes back (aerobeat-hosted-play-end {reason:"completed", hosted:"flat"}). Golden: hosted-flat-playing.
//   race    (no headset, m5ix.24): hosted flat starts while the library selection is moving. r1: a BeatSaver map
//           imported by playInHosted({maps}) starts once its selection settles (no "Download Music first.").
//           r2: playInHosted({collectionId, packageId}) tapped while another difficulty's selection is still pending.
//           r3: a difficulty selection lands while the hosted start is in flight (fired right after startSession is
//           entered): the start must wait for the new selection and play it (before the fix: the start was cancelled,
//           hosted_start_failed, hostedFlat false). Each run is hosted (hostedFlat), started and playing the selected chart.
//
// Usage: node scripts/e2e-hosted-scene.mjs [--journey=advance|flat|race|all] [--maps=1d436,268df] [--update-candidates] [--update-reason="..."]
// Serves design/ locally (no CSP) at /review/. Output: PASS/FAIL per step, final ORACLE line, screenshots under .tmp/hosted-e2e/.
// Profiling (no product mutation): --quest2 --cpu-rate=4 --profile --out-dir=.tmp/kpb9.
// Live integration front door: --url=https://www.aerobeat-workouts.com/ --integration --maps=daily
//   --song-timeout-ms=600000 --stop-after-next-start. Records actual embedded source tuple and daily maps.
// Optional --lead-in-map=1d436 substitutes ONLY the first song for a short diagnostic run; not exact daily-pair proof.
// CPU slowdown plus SwiftShader is host emulation, not Quest GPU/hardware acceptance. Profile spans overlap.
// Phase JSON, native XR frame intervals, long tasks and Chrome trace are saved by --profile. Frozen service
// interfaces are not replaced; outer game phases, native decode and worker messages observe those boundaries.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
// Spark-local bootstrap may point at the existing read-only installed runtime; no install or node_modules edit.
const { chromium } = await import(process.env.AEROBEAT_PLAYWRIGHT ?? 'playwright');

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const flag = (name) => { const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`)); return hit === undefined ? undefined : hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : true; };
const journeyFlag = String(flag('journey') ?? 'all');
const journeys = journeyFlag === 'all' ? ['advance', 'flat', 'race'] : journeyFlag.split(',');
const maps = String(flag('maps') ?? '1d436,268df');
const SONG1_TIMEOUT = Number(flag('song-timeout-ms') ?? 120000);
const LONG_FRAME_MS = Number(flag('long-frame-ms') ?? 250), LONG_FRAME_FACTOR = Number(flag('long-frame-factor') ?? 2.5);
const viewport = { width: 1280, height: 720 };
const outDir = path.resolve(repo, String(flag('out-dir') ?? '.tmp/hosted-e2e')); mkdirSync(outDir, { recursive: true });
const goldensDir = path.join(repo, 'design/vr-visual-test-goldens');
const iwerPath = process.env.AEROBEAT_IWER ?? path.resolve(repo, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
if (!existsSync(iwerPath)) { console.log(`FAIL setup :: IWER not found at ${iwerPath}`); process.exit(1); }
const iwer = readFileSync(iwerPath, 'utf8');

const results = [];
const consoleLines = [];
const step = (name, pass, detail = '') => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); return pass; };
class StepFailure extends Error {}
const must = (name, pass, detail = '') => { if (!step(name, pass, detail)) throw new StepFailure(name); };

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf' };
const root = path.resolve(repo, String(flag('integration-build') ?? 'design'));
const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://local');
  const file = path.normalize(path.join(root, decodeURIComponent(pathname.replace(/^\/review\//u, ''))));
  if (!pathname.startsWith('/review/') || !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(Number(flag('local-port') ?? flag('port') ?? 0), '127.0.0.1', () => resolve(undefined)); });
const port = /** @type {import('node:net').AddressInfo} */ (server.address()).port;
const pageUrl = (query) => {
  const url = new URL(String(flag('url') ?? (flag('integration-build') ? `http://localhost:${port}/review/integration.html` : `http://127.0.0.1:${port}/review/vr-menu-handoff/index.html`)));
  url.searchParams.set('maps', maps); return `${url.href}${query}`;
};
const profile = Boolean(flag('profile'));
const performanceOnly = Boolean(flag('performance-only'));
const stopAfterNextPlayable = Boolean(flag('stop-after-next-playable'));
const playableDiagnosticOnly = Boolean(flag('playable-diagnostic-only'));
const captureSongSeconds = flag('capture-song-seconds') ? String(flag('capture-song-seconds')).split(',').map(Number) : [];
// Visual own-start capture may align the existing PRESTART scene seam; never gate performance with it.
if (captureSongSeconds.length && (captureSongSeconds.length !== 2 || captureSongSeconds.some((s) => !Number.isFinite(s) || s <= 0) || !profile || performanceOnly || stopAfterNextPlayable)) throw new Error('--capture-song-seconds requires two positive own-AudioClock positions, --profile, screenshots and no athlete performance-only stop; optional --capture-scene-starts aligns PRESTART only');
if (playableDiagnosticOnly && !stopAfterNextPlayable) throw new Error('--playable-diagnostic-only requires the natural --stop-after-next-playable measurement');
if (performanceOnly && (!profile || flag('capture-scene-starts'))) throw new Error('Plain live-preparation performance requires --profile and no visual clock barrier');
if (stopAfterNextPlayable && (!performanceOnly || flag('stop-after-next-start'))) throw new Error('--stop-after-next-playable requires --performance-only --profile, no capture barrier and no countdown stop');
const profileRows = [];
// Observational wrappers only: invoke original methods with unchanged arguments/results.
function installPhaseProfile() {
  const w = window, g = w.__game, rows = w.__phaseRows = [];
  g.addEventListener('aerobeat-hosted-play-end', (event) => rows.push({ phase: 'event.hostedPlayEnd', start: performance.now(), song: w.__run?.index ?? -1, reason: event.detail?.reason }));
  const foreground = () => {
    const content = g.graph?.content?.getSnapshot?.(), session = g.graph?.gameplay?.getSnapshot?.()?.session;
    return { packageId: content?.packageId, variantId: content?.selectedVariant?.variantId, sessionPackageId: session?.packageId, sessionGeneration: g.sessionGeneration, audioSourceId: g.graph?.audio?.getSource?.()?.id, frameTimer: g.frameTimer, state: session?.state };
  };
  const wrap = (object, key, label) => {
    const original = object?.[key]; if (typeof original !== 'function' || Object.isFrozen(object)) return;
    object[key] = function (...args) {
      const row = { phase: label, start: performance.now(), song: w.__run?.index ?? -1 };
      if (label === 'game.nextPackageFamily') row.foregroundBefore = foreground();
      rows.push(row);
      const end = () => {
        row.end = performance.now(); row.ms = row.end - row.start;
        if (label === 'game.nextPackageFamily') {
          row.foregroundAfter = foreground();
          row.foregroundUnchanged = ['packageId', 'variantId', 'sessionPackageId', 'sessionGeneration', 'audioSourceId', 'frameTimer'].every((key) => row.foregroundBefore[key] === row.foregroundAfter[key]);
        }
        if (label === 'game.ensureEquipmentConfigIdentity' && row.song === 1) w.__rec.nextExpected = { packageId: g.graph.content.getSnapshot().packageId, sessionGeneration: g.sessionGeneration };
        if (label === 'game.startSession' && row.song === 0) w.__rec.firstSessionStarted = row.end;
        if (label === 'game.playInHostedVr' && row.song === 1 && g.hostedVr && !g.xrLoadingLabel && ['countdown', 'playing'].includes(g.graph.gameplay.getSnapshot().session?.state)) w.__rec.nextActivationReady = row.end;
      };
      try { const value = original.apply(this, args); if (value?.then) return value.then((v) => { end(); return v; }, (e) => { end(); row.error = String(e); throw e; }); end(); return value; }
      catch (e) { end(); row.error = String(e); throw e; }
    };
  };
  wrap(g, Symbol.for('aerobeat.web-assembly.internal-next-package-family'), 'game.nextPackageFamily');
  wrap(g, 'finishAdaptiveSong', 'game.finishAdaptiveSong');
  const render = g.renderGameplay, display = g.runDisplayFrame;
  let inDisplay = false;
  g.runDisplayFrame = function (...args) { inDisplay = true; try { return display.apply(this, args); } finally { inDisplay = false; } };
  g.renderGameplay = function (...args) {
    const value = render.apply(this, args), r = w.__rec, expected = r.nextExpected;
    if (inDisplay && !r.firstValidNextFrame && expected && this.frameTimer === 1 && this.sessionGeneration === expected.sessionGeneration) {
      const session = this.graph.gameplay.getSnapshot().session;
      if (session?.packageId === expected.packageId && ['countdown', 'playing'].includes(session.state)) r.nextRendered = { t: performance.now(), packageId: session.packageId, sessionGeneration: this.sessionGeneration, frameTimer: this.frameTimer };
    }
    return value;
  };
  for (const key of ['ensureEquipmentConfigIdentity', 'endHostedPlay', 'playInHostedVr', 'importBeatSaverById', 'requestLibrarySelection', 'selectLibraryPackage', 'prepareAdaptiveSong', 'loadSelectedAudio', 'startSession', 'performSelectContent', 'performSelectVariant', 'configureGameplayFromContent', 'refreshLibrary']) wrap(g, key, `game.${key}`);
  for (const [name, methods] of Object.entries({ authoring: ['loadPackage', 'reprocessBoxing', 'importBeatSaver'], content: ['loadPackage', 'loadSiblingPackages'], audio: ['load'], renderer: ['attachHosted', 'parkHosted', 'startXrPresentation'] })) for (const key of methods) wrap(g.graph[name], key, `${name}.${key}`);
  wrap(AudioContext.prototype, 'decodeAudioData', 'audio.decodeAudioData');
  wrap(OfflineAudioContext.prototype, 'decodeAudioData', 'audio.offlineDecodeAudioData');
  wrap(g, 'importAuthoredPackages', 'game.importAuthoredPackages');
  wrap(Response.prototype, 'arrayBuffer', 'network.readBody');
  const post = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function (...args) {
    const request = args[0];
    if (request?.schema === 'aerobeat/authoring_worker_request') {
      const row = { phase: 'worker.convert', start: performance.now(), song: w.__run?.index ?? -1, jobId: request.jobId, difficulty: request.manifest?.selectedDifficulty, bytes: request.difficultyBytes?.byteLength, progress: [] }; rows.push(row);
      const listener = (event) => {
        const m = event.data; if (m?.jobId !== row.jobId) return;
        if (m.kind === 'progress') row.progress.push({ phase: m.phase, t: performance.now() });
        else { row.end = performance.now(); row.ms = row.end - row.start; row.result = m.kind; this.removeEventListener('message', listener); }
      };
      this.addEventListener('message', listener);
    }
    return post.apply(this, args);
  };
  const observer = new PerformanceObserver((list) => { for (const entry of list.getEntries()) rows.push({ phase: 'longtask', start: entry.startTime, ms: entry.duration, song: w.__run?.index ?? -1 }); });
  observer.observe({ entryTypes: ['longtask'] });
}

/** Optional observation only. Music EOF is bracketed by real AudioClock reads, never hostedPlayEnd.
 * No exact onended timestamp is exposed by the audio service: preserve that uncertainty, and gate
 * the worst-case latency. This is an AudioClock/IWER scene observation, not acoustic output proof.
 */
function installPlayableMeasurement({ capturePositions = [] } = {}) {
  const w = window, g = w.__game, r = w.__rec;
  const m = r.athleteTransition = { definition: 'music AudioClock EOF → completed N1 PLAYING scene with advancing matching audio', audioEnd: null, firstPlayableNextFrame: null, capturePositions, ownStartCaptures: [] };
  let baseline = null, beforeEnd = null, previousNext = null, rendered = null, inDisplay = false, captureRendered = null;
  const previousCapture = [];
  const sample = () => {
    const beforeMs = performance.now(), graph = g.graph;
    const clock = graph.audio.getClockSnapshot(), status = graph.audio.getStatus(), source = graph.audio.getSource();
    const session = graph.gameplay.getSnapshot().session, content = graph.content.getSnapshot();
    return { beforeMs, afterMs: performance.now(), clock, status, sourceId: source?.id, musicDurationSeconds: source?.durationSeconds, packageId: session?.packageId, contentPackageId: content?.packageId, sessionGeneration: g.sessionGeneration, state: session?.state, timelinePositionMs: session?.timelinePositionMs, frameTimer: g.frameTimer };
  };
  const sameWorld = (song = 1) => {
    const d = g.graph.renderer.describe();
    return baseline && g.graph === baseline.graph && g.hostedVr?.app === baseline.app && g.hostedVr?.app?.xr?.session === baseline.xrSession && g.xrPresentation?.body === baseline.body && g.xrPresentation?.playCalibrationId != null && g.xrPresentation?.recentred === true && r.calls === 1 && r.ends === 0 && d.applicationsCreated === 1 && d.hosted?.worldBuilds === 1 && d.hosted?.worldReuses === song;
  };
  const matchesNext = (s) => {
    // Activation readiness is a timestamp; identity comes from the existing completed native frame.
    const expected = r.firstValidNextFrame;
    return w.__run?.index === 1 && Number.isFinite(r.nextActivationReady) && expected?.t >= r.nextActivationReady && Number.isFinite(expected.submittedAt) && expected.frameTimer === 1 && sameWorld() && s.packageId === expected.packageId && s.contentPackageId === expected.packageId && s.sessionGeneration === expected.sessionGeneration && s.frameTimer === 1 && s.sourceId === `${expected.packageId}:audio` && s.status.sourceId === s.sourceId;
  };
  const matchesCapture = (s, song) => song === 1 ? matchesNext(s) : w.__run?.index === 0 && sameWorld(0) && s.packageId === baseline.packageId && s.contentPackageId === baseline.packageId && s.sessionGeneration === baseline.sessionGeneration && s.frameTimer === 1 && s.sourceId === `${baseline.packageId}:audio` && s.status.sourceId === s.sourceId && s.status.generation === baseline.audioGeneration;
  const advancing = (s, rendered, prior) => prior && s.state === 'playing' && rendered.state === 'playing' && s.clock.playing && rendered.clock.playing && s.status.state === 'playing' && rendered.status.state === 'playing' && s.status.contextState === 'running' && rendered.status.contextState === 'running' && s.timelinePositionMs > 0 && prior.status.generation === s.status.generation && rendered.status.generation === s.status.generation && s.clock.contextTimeSeconds > prior.clock.contextTimeSeconds && rendered.clock.positionSeconds > prior.clock.positionSeconds && s.clock.positionSeconds >= rendered.clock.positionSeconds;
  const observeEnd = () => {
    if (m.audioEnd || (!baseline && w.__run?.index !== 0)) return;
    const s = sample();
    if (!baseline && s.state === 'playing' && s.clock.playing && s.status.state === 'playing' && g.xrPresentation?.body && g.xrPresentation?.playCalibrationId != null && g.hostedVr?.app?.xr?.session) baseline = { graph: g.graph, app: g.hostedVr.app, xrSession: g.hostedVr.app.xr.session, body: g.xrPresentation.body, sourceId: s.sourceId, audioGeneration: s.status.generation, packageId: s.packageId, sessionGeneration: s.sessionGeneration };
    // The host may advance its index before another display frame. N0 identity does not change.
    if (!baseline || g.graph !== baseline.graph || s.sourceId !== baseline.sourceId || s.status.sourceId !== baseline.sourceId || s.packageId !== baseline.packageId || s.contentPackageId !== baseline.packageId || s.status.generation !== baseline.audioGeneration || s.sessionGeneration !== baseline.sessionGeneration || !Number.isFinite(s.clock.contextTimeSeconds) || !Number.isFinite(s.clock.positionSeconds) || !Number.isFinite(s.musicDurationSeconds) || !(s.musicDurationSeconds > 0)) return;
    const running = s.state === 'playing' && s.frameTimer === 1 && s.clock.playing && s.status.state === 'playing' && s.status.contextState === 'running';
    // Four rounded clock additions/subtractions, bounded by their operand scale, not a time allowance.
    const roundoffSeconds = 4 * Number.EPSILON * Math.max(1, Math.abs(s.clock.contextTimeSeconds), Math.abs(beforeEnd?.clock.contextTimeSeconds ?? 0), s.musicDurationSeconds, Math.abs(s.clock.positionSeconds));
    // A running clock must actually cross. Only natural stopped clocks can retain a rounded EOF.
    const reached = s.clock.positionSeconds >= s.musicDurationSeconds - (running ? 0 : roundoffSeconds);
    if (running && !reached) beforeEnd = s;
    else if (beforeEnd && beforeEnd.musicDurationSeconds === s.musicDurationSeconds && reached && (running || (['playing', 'completed'].includes(s.state) && s.status.state === 'stopped' && !s.clock.playing && ['running', 'suspended'].includes(s.status.contextState))) && s.clock.contextTimeSeconds > beforeEnd.clock.contextTimeSeconds && s.clock.contextTimeSeconds - beforeEnd.clock.contextTimeSeconds >= s.musicDurationSeconds - beforeEnd.clock.positionSeconds - roundoffSeconds) {
      m.audioEnd = { method: 'authoritative AudioClock music-EOF crossing bracket (not hosted event)', earliestMs: beforeEnd.beforeMs, latestMs: s.afterMs, uncertaintyMs: s.afterMs - beforeEnd.beforeMs, roundoffSeconds, contextEndSeconds: beforeEnd.clock.contextTimeSeconds + beforeEnd.musicDurationSeconds - beforeEnd.clock.positionSeconds, before: beforeEnd, crossing: s };
    } else if (!running) beforeEnd = null;
  };
  const observe = (fn) => { try { fn(); } catch (error) { m.observationError ??= String(error); } };
  const display = g.runDisplayFrame;
  g.runDisplayFrame = function (...args) {
    const outer = inDisplay; inDisplay = true;
    try { observe(observeEnd); return display.apply(this, args); } finally { observe(observeEnd); inDisplay = outer; }
  };
  // Catch terminal audio before hosted teardown changes selection/calibration or advances the host.
  const endHostedPlay = g.endHostedPlay;
  if (typeof endHostedPlay === 'function') g.endHostedPlay = function (...args) { observe(observeEnd); return endHostedPlay.apply(this, args); };
  const render = g.renderGameplay;
  g.renderGameplay = function (...args) {
    const result = render.apply(this, args);
    if (inDisplay && (!m.firstPlayableNextFrame || capturePositions.length)) observe(() => { const s = sample(); if (matchesNext(s)) rendered = s; if (capturePositions.length) captureRendered = s; });
    return result;
  };
  // Called by the existing native XR recorder only AFTER the original callback returns.
  r.finishPlayableFrame = (callbackStartedAt, xrTime) => observe(() => {
    const song = w.__run?.index, target = capturePositions[song];
    if (Number.isFinite(target) && !m.ownStartCaptures[song] && captureRendered?.beforeMs >= callbackStartedAt) {
      const s = sample(), prior = previousCapture[song]; previousCapture[song] = s;
      if (matchesCapture(s, song) && matchesCapture(captureRendered, song) && prior && matchesCapture(prior, song) && advancing(s, captureRendered, prior) && captureRendered.clock.positionSeconds >= target) m.ownStartCaptures[song] = { basis: 'own production AudioClock playback position; first matching completed native PLAYING render at or after target', song, targetSeconds: target, lateByMs: (captureRendered.clock.positionSeconds - target) * 1000, ...captureRendered, sceneSeconds: Number.isFinite(w.__menu?.context?.time) ? w.__menu.context.time : null, submittedAt: performance.now(), xrTime, previousAudio: prior, completedAudio: s };
    }
    if (m.firstPlayableNextFrame || !rendered || rendered.beforeMs < callbackStartedAt) return;
    const s = sample(), prior = previousNext; previousNext = s;
    if (!matchesNext(s) || !matchesNext(rendered)) { previousNext = null; return; }
    if (prior && matchesNext(prior) && advancing(s, rendered, prior)) {
      m.firstPlayableNextFrame = { ...rendered, submittedAt: performance.now(), xrTime, previousAudio: prior, completedAudio: s, guards: { sameGraphWorldXrCalibration: true, correctPackageGenerationTimer: true, matchingAdvancingAudio: true } };
    }
  });
}

function summarizePlayableMeasurement({ diagnosticOnly = false } = {}) {
  const r = window.__rec, m = r.athleteTransition, end = m.firstPlayableNextFrame?.submittedAt;
  m.gateApplied = !diagnosticOnly;
  if (!m.audioEnd) m.unavailableReason = 'No matching running AudioClock pre-EOF/crossing pair; hostedPlayEnd is NOT an audio-end substitute';
  else if (!Number.isFinite(end)) m.unavailableReason = 'No completed correct N1 PLAYING render with advancing matching audio and graph/XR/calibration guards';
  else {
    const start = m.audioEnd.earliestMs - 1500;
    const intervals = r.xrFrames.filter((f) => f.t >= start && f.t - f.dt <= end);
    m.boundary = { start, end, count: intervals.length, longest: Math.max(0, ...intervals.map((f) => f.dt)) };
    m.latencyMs = { lower: end - m.audioEnd.latestMs, upper: end - m.audioEnd.earliestMs };
    m.passes = diagnosticOnly ? undefined : intervals.length > 0 && m.boundary.longest <= 250 && m.latencyMs.lower >= 0 && m.latencyMs.upper <= 5500;
  }
  return m;
}

// Protocol eligibility only: the Coordinator must separately designate a genuinely good baseline.
function ownStartReferenceMatches(clock, song, target, expectedMaps) {
  const eligible = (s) => s?.actualMapIds?.join(',') === expectedMaps && s?.playlistSource === 'aerobeat-api' && s?.ownStartCapture?.song === song && s.ownStartCapture.targetSeconds === target && s.ownStartCapture.state === 'playing' && s.ownStartCapture.clock?.playing === true && s.ownStartCapture.clock.positionSeconds >= target && s.state === 'playing' && s.audioClock?.playing === true && s.audioClock.positionSeconds >= s.ownStartCapture.clock.positionSeconds && s.sourceId === s.ownStartCapture.sourceId && s.packageId === s.ownStartCapture.packageId;
  return eligible(clock?.before) && eligible(clock?.after) && clock.after.audioClock.positionSeconds >= clock.before.audioClock.positionSeconds;
}

/** Test-only recorder: every navigator.xr.requestSession, XRSession "end", and each rAF frame time. */
function recorder() {
  const rec = { calls: 0, ends: 0, frames: [], xrFrames: [] };
  /** @type {any} */ (window).__rec = rec;
  const dispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (event) { if (event?.type === 'end' && 'session' in event) rec.ends++; return dispatch.call(this, event); };
  if (navigator.xr) {
    const request = navigator.xr.requestSession.bind(navigator.xr);
    navigator.xr.requestSession = async (m, o) => {
      rec.calls++; const session = await request(m, o), raf = session.requestAnimationFrame.bind(session); let last = null, lastTime = null;
      session.requestAnimationFrame = (callback) => raf((time, frame) => {
        const now = performance.now(); if (lastTime !== time) { if (last !== null) rec.xrFrames.push({ t: now, dt: now - last }); last = now; lastTime = time; }
        callback(time, frame);
        if (rec.firstSongReady == null && rec.firstSessionStarted != null) {
          const g = window.__game, state = g?.graph.gameplay.getSnapshot().session?.state;
          if (g?.hostedVr && ['countdown', 'playing'].includes(state)) rec.firstSongReady = now;
        }
        // First completed native render callback whose activation was already ready.
        // No snapshot work on every frame, synthetic frame, or assigned song clock.
        if (!rec.firstValidNextFrame && rec.nextRendered?.t >= now) rec.firstValidNextFrame = { t: now, submittedAt: performance.now(), xrTime: time, ...rec.nextRendered };
        rec.finishPlayableFrame?.(now, time);
      });
      return session;
    };
  }
}

const browser = flag('browser-ws') ? await chromium.connect(String(flag('browser-ws'))) : await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const pageErrors = [];
const captures = [];

async function open(journey, query, xr) {
  const context = await browser.newContext({ viewport, reducedMotion: process.argv.includes('--reduced-motion') ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  page.on('pageerror', (e) => pageErrors.push(`[${journey}] ${e.message}`));
  // Every console message is collected; warnings and errors are reported as page errors.
  page.on('console', (m) => { const kind = m.type(), text = m.text(); consoleLines.push(`[${journey}] ${kind}: ${text.slice(0, 300)}`); if (['warning', 'error'].includes(kind) && !/T-pose calibration/u.test(text)) pageErrors.push(`[${journey}] ${kind}: ${text.slice(0, 300)}`); if (/T-pose calibration/u.test(text)) console.log(`  console: ${text}`); });
  await page.addInitScript({ content: `${xr ? `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.${flag('quest2') ? 'metaQuest2' : 'metaQuest3'}); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();\n` : ''};(${recorder.toString()})();` });
  const cdp = await context.newCDPSession(page);
  if (flag('cpu-rate')) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flag('cpu-rate')) });
  // Opt-in native task detail for the measured 292 ms renderer gap; normal traces and all timing gates stay unchanged.
  if (profile) await cdp.send('Tracing.start', { categories: 'devtools.timeline,v8,blink.user_timing,disabled-by-default-v8.cpu_profiler' + (flag('native-task-profile') ? ',toplevel,renderer.scheduler' : ''), transferMode: 'ReturnAsStream' });
  const response = await page.goto(pageUrl(query), { waitUntil: 'load', timeout: 90000 });
  if (flag('integration')) {
    await page.waitForFunction(() => window.__integration?.menu, null, { timeout: 90000 });
    await page.evaluate(async (leadIn) => {
      const w = window, i = w.__integration; await i.contentShown;
      Object.defineProperties(w, { __menu: { get: () => i.menu }, __game: { get: () => i.game }, __run: { get: () => ({ index: i.state.run?.position ?? 1, done: i.state.mode === 'menu' }) } });
      w.AEROBEAT_PROTOTYPE = { playlistOfTheDay: i.content.playlistOfTheDay };
      w.__withTestMaps = (p) => { const ids = new URLSearchParams(location.search).get('maps'); return ids === 'daily' ? (leadIn ? { ...p, maps: [{ id: leadIn, songName: leadIn }, p.maps[1]] } : p) : { ...p, maps: ids.split(',').map((id) => ({ id })) }; };
      w.__playHere = (p, xr) => i.startRun('play', p, p.maps, xr);
    }, flag('lead-in-map') ? String(flag('lead-in-map')) : null);
  } else await page.waitForFunction(() => /** @type {any} */ (window).__compReady === true, null, { timeout: 90000 });
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return Boolean(g?.graph && g.lifecycle === 'connected'); }, null, { timeout: 90000 });
  await page.waitForFunction(() => !(/** @type {any} */ (window).__menu?.moving), null, { timeout: 30000 }).catch(() => {});
  if (profile) await page.evaluate(installPhaseProfile);
  if (stopAfterNextPlayable || captureSongSeconds.length) await page.evaluate(installPlayableMeasurement, { capturePositions: captureSongSeconds });
  // Visual-only: the awaited identity seam is AFTER adaptive preparation and BEFORE requestStart.
  // Its post-await barrier aligns the actual advancing scene clock even when adaptive cache cost differs.
  // Never assign a clock, freeze animation, synthesize a render, or use this mode for latency acceptance.
  if (flag('capture-scene-starts')) await page.evaluate((targets) => {
    const w = window, game = w.__game, original = game.ensureEquipmentConfigIdentity;
    w.__captureBarriers = [];
    game.ensureEquipmentConfigIdentity = async function (...args) {
      const result = await original.apply(this, args), song = w.__run.index, target = targets[song];
      if (Number.isFinite(target)) {
        const ready = w.__menu?.context?.time;
        const row = { song, target, seam: 'ensureEquipmentConfigIdentity', ready: Number.isFinite(ready) ? ready : null, released: null, alignment: 'unavailable' };
        w.__captureBarriers.push(row);
        while (Number.isFinite(w.__menu?.context?.time) && w.__menu.context.time < target) await new Promise((resolve) => requestAnimationFrame(resolve));
        const released = w.__menu?.context?.time;
        row.released = Number.isFinite(released) ? released : null;
        if (row.ready !== null && row.released !== null) row.alignment = row.ready > target ? 'missed' : 'reached';
      }
      return result;
    };
  }, String(flag('capture-scene-starts')).split(',').map(Number));
  const actualClock = () => page.evaluate(() => {
    const w = window, g = w.__game, session = g.graph.gameplay.getSnapshot().session, m = w.__rec?.athleteTransition;
    const pose = (o) => o ? { position: { x: o.position.x, y: o.position.y, z: o.position.z }, quaternion: { x: o.quaternion.x, y: o.quaternion.y, z: o.quaternion.z, w: o.quaternion.w } } : null;
    return { sceneSeconds: w.__menu.context.time, wallMs: performance.now(), songMs: session?.timelinePositionMs, hud: g.graph.renderer.describe().xr.hud?.lines, barriers: w.__captureBarriers ?? [], ...(m?.capturePositions?.length ? { ownStartCapture: m.ownStartCaptures[w.__run.index], actualMapIds: w.__rec.actualMapIds, playlistSource: w.__rec.playlistSource, build: w.__integration?.build, audioClock: g.graph.audio.getClockSnapshot(), audioStatus: g.graph.audio.getStatus(), sourceId: g.graph.audio.getSource()?.id, packageId: session?.packageId, state: session?.state, sessionGeneration: g.sessionGeneration, frameTimer: g.frameTimer, poses: { head: pose(w.__xrDevice), left: pose(w.__xrDevice.controllers.left), right: pose(w.__xrDevice.controllers.right) } } : {}) };
  });
  const shot = async (state) => {
    if (performanceOnly) return;
    const song = ['hosted-advance-song1', 'hosted-advance-song2'].indexOf(state);
    if (captureSongSeconds.length && song >= 0) await page.waitForFunction((song) => Boolean(window.__rec?.athleteTransition?.ownStartCaptures[song]), song, { timeout: SONG1_TIMEOUT });
    const before = await actualClock(), buf = await page.screenshot(), after = await actualClock();
    writeFileSync(path.join(outDir, `${state}-clock.json`), JSON.stringify({ before, after }, null, 2)); writeFileSync(path.join(outDir, `${state}.png`), buf); captures.push({ state, buf });
  };
  const close = async () => {
    if (profile) {
      const data = await page.evaluate(() => ({ url: location.href, proof: document.querySelector('meta[name="aerobeat-release-proof"]')?.content, build: window.__integration?.build, playlist: window.AEROBEAT_PROTOTYPE?.playlistOfTheDay, scripts: [...document.scripts].map((s) => s.src).filter(Boolean), rows: window.__phaseRows, frames: window.__rec?.frames, xrFrames: window.__rec?.xrFrames, firstSongReady: window.__rec?.firstSongReady, nextActivationReady: window.__rec?.nextActivationReady, firstValidNextFrame: window.__rec?.firstValidNextFrame, livePreparation: window.__rec?.livePreparation, athleteTransition: window.__rec?.athleteTransition, ends: window.__ends }));
      profileRows.push(data); writeFileSync(path.join(outDir, 'phase-profile.json'), JSON.stringify(profileRows, null, 2));
      const completed = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve)); await cdp.send('Tracing.end');
      // Native-task traces can exceed V8's string limit. Persist the existing CDP stream after the measured endpoint, without retaining one giant string.
      const { stream } = await completed, tracePath = path.join(outDir, `${journey}-trace.json`); writeFileSync(tracePath, '');
      for (;;) { const chunk = await cdp.send('IO.read', { handle: stream }); writeFileSync(tracePath, chunk.base64Encoded ? Buffer.from(chunk.data, 'base64') : chunk.data, { flag: 'a' }); if (chunk.eof) break; } await cdp.send('IO.close', { handle: stream });
      console.log(`PROFILE ${journey}: ${JSON.stringify(data.rows?.filter((r) => r.song === 1 && r.phase !== 'longtask'))}`);
    }
    await context.close();
  };
  return { context: { close }, page, ok: response?.ok() === true, shot, sleep: (ms) => page.waitForTimeout(ms) };
}

const gameState = (page) => page.evaluate(() => { const g = /** @type {any} */ (document.querySelector('aero-game')), s = g.graph.gameplay.getSnapshot(), d = g.graph.renderer.describe(); return { state: s.session?.state ?? null, purpose: s.session?.purpose ?? null, presenting: d.xr.presenting, hud: [...(d.xr.hud?.lines ?? [])], hosted: d.hosted, apps: d.applicationsCreated, hostedVr: Boolean(g.hostedVr), hostedFlat: Boolean(g.hostedFlat) }; });

async function journeyAdvance() {
  const j = 'advance';
  const { page, context, ok, shot, sleep } = await open(j, '', true);
  try {
    must(`${j} 1 open the handoff page (maps: ${maps})`, ok);
    if (flag('expected-maps')) {
      const actual = await page.evaluate(() => window.__withTestMaps(window.AEROBEAT_PROTOTYPE.playlistOfTheDay).maps.slice(0, 2).map((m) => String(m.id).toLowerCase()).join(','));
      must(`${j} 1a actual playlist matches requested map pair before long playback`, actual === String(flag('expected-maps')).toLowerCase(), JSON.stringify({ expected: flag('expected-maps'), actual }));
    }
    const grips = (l, r) => page.evaluate(([a, b]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...a); d.controllers.right.position.set(...b); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [l, r]);
    await page.waitForFunction(() => /** @type {any} */ (window).__menu.xr.available, null, { timeout: 15000 }).catch(() => {});
    await page.locator('button.aerobeat-vr-button').click();
    await page.waitForFunction(() => /** @type {any} */ (window).__menu.xr.active, null, { timeout: 15000 }).catch(() => {});
    must(`${j} 2 Enter VR on the menu`, await page.evaluate(() => /** @type {any} */ (window).__menu.xr.active));
    // Play the playlist of the day (its maps replaced by the two short ones) exactly as onPlay does in VR.
    await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
    const apps0 = (await gameState(page)).apps;
    await page.evaluate(() => { const w = /** @type {any} */ (window); w.__ends = []; w.__game.addEventListener('aerobeat-hosted-play-end', (e) => w.__ends.push({ ...e.detail, t: performance.now() })); const selected = w.__withTestMaps(w.AEROBEAT_PROTOTYPE.playlistOfTheDay); w.__rec.actualMapIds = selected.maps.slice(0, 2).map((m) => String(m.id)); w.__rec.playlistSource = selected.source; w.__playHere(selected, true); });
    // Song 1: imports in VR, then the T-pose prompt.
    await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.gameplay.getSnapshot().session?.state === 'calibrating' && g.graph.renderer.describe().xr.hud.lines.join(' ').includes('T-pose'); }, null, { timeout: flag('capture-scene-starts') ? 300000 : 120000 }).catch(() => {});
    let s = await gameState(page);
    must(`${j} 3 song 1 imported inside VR, calibrating with the T-pose prompt (hosted)`, s.presenting && s.hostedVr && s.state === 'calibrating', JSON.stringify(s));
    await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
    await page.waitForFunction(() => ['countdown', 'playing', 'completed'].includes((/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state), null, { timeout: 15000 }).catch(() => {});
    await grips([-0.25, 1.2, -0.35], [0.25, 1.2, -0.35]);
    s = await gameState(page);
    must(`${j} 4 T-pose held: song 1 counts down / plays`, ['countdown', 'playing', 'completed'].includes(String(s.state)), JSON.stringify(s));
    await shot('hosted-advance-song1');
    // Start sampling frame times; wait for song 1 to end inside the session.
    await page.evaluate(() => { const rec = /** @type {any} */ (window).__rec; rec.frames = []; let last = performance.now(); const tick = () => { const now = performance.now(); rec.frames.push({ t: now, dt: now - last }); last = now; rec.raf = requestAnimationFrame(tick); }; rec.raf = requestAnimationFrame(tick); });
    await page.waitForFunction(() => (/** @type {any} */ (window)).__ends.length >= 1, null, { timeout: SONG1_TIMEOUT }).catch(() => {});
    const end1 = await page.evaluate(() => (/** @type {any} */ (window)).__ends[0] ?? null);
    const afterEnd = await gameState(page), rec1 = await page.evaluate(() => { const r = /** @type {any} */ (window).__rec; return { calls: r.calls, ends: r.ends }; });
    must(`${j} 5 song 1 completes and ends inside VR (hosted-play-end completed; requestSession 1, session ends 0; no new PlayCanvas app)`, end1?.reason === 'completed' && rec1.calls === 1 && rec1.ends === 0 && afterEnd.apps === apps0, JSON.stringify({ end1, rec1, apps: [apps0, afterEnd.apps], state: afterEnd, audio: await page.evaluate(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); const c = g.graph.audio.getClockSnapshot?.(); return { status: JSON.stringify(g.graph.audio.getStatus?.()), clock: JSON.stringify(g.graph.audio.getClockSnapshot?.()), src: g.graph.audio.getSource?.()?.id ?? null, pos: c?.positionSeconds, dur: g.graph.content.getSnapshot().song?.durationSeconds ?? null, timeline: g.graph.gameplay.getSnapshot().session.timelinePositionMs, completedAt: g.hostedCompletedAtMs, attach: g.hostedAttachSessionGeneration, gen: g.sessionGeneration, err: g.lastError?.message ?? null }; }) }));
    // Song 2 starts from the page's hosted-play-end handler (playInHostedVr again in the same session). It passes
    // through calibrating for a frame or two (no prompt) while the kept T-pose is applied, then counts down.
    await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); const st = g.graph.gameplay.getSnapshot().session?.state; return /** @type {any} */ (window).__run.index === 1 && g.hostedVr && ['countdown', 'playing'].includes(st) && !g.xrLoadingLabel; }, null, { timeout: flag('capture-scene-starts') ? 300000 : 120000 }).catch(() => {});
    if (performanceOnly) await page.waitForFunction(() => Boolean(window.__rec?.firstValidNextFrame), null, { timeout: 15000 }).catch(() => {});
    if (stopAfterNextPlayable) await page.waitForFunction(() => Boolean(window.__rec?.athleteTransition?.firstPlayableNextFrame), null, { timeout: SONG1_TIMEOUT }).catch(() => {});
    const transition = await page.evaluate((endT) => { const r = /** @type {any} */ (window).__rec, frames = r.xrFrames?.length ? r.xrFrames : r.frames; const ready = performance.now(), around = frames.filter((f) => f.t >= endT - 1500 && f.t - f.dt <= ready), all = frames.filter((f) => f.t < endT - 1500).map((f) => f.dt).sort((a, b) => a - b), median = all[Math.floor(all.length / 2)] ?? 0; return { count: around.length, median: Math.round(median), longest: Math.max(0, ...around.map((f) => f.dt)), long: around.filter((f) => f.dt > 0).map((f) => Math.round(f.dt)).sort((a, b) => b - a).slice(0, 5) }; }, end1?.t ?? 0);
    s = await gameState(page);
    const ss = await page.evaluate(() => (/** @type {any} */ (window)).__run);
    // The emulated headset renders with SwiftShader on a loaded machine (~7 fps): a "long" frame is relative to this run's own median frame.
    const limit = Math.max(LONG_FRAME_MS, LONG_FRAME_FACTOR * transition.median);
    console.log(`  frames from 1.5 s before song 1 end through song 2 readiness: ${transition.count}, median frame ${transition.median} ms, longest ${Math.round(transition.longest)} ms (top ${transition.long.join(', ')})`);
    if (!playableDiagnosticOnly) step(`${j} 6 the transition has no long frame (> ${Math.round(limit)} ms = max(${LONG_FRAME_MS}, ${LONG_FRAME_FACTOR} x median) from 1.5 s before song 1 end through song 2 readiness)`, transition.count > 0 && transition.longest <= limit, JSON.stringify(transition));
    must(`${j} 7 song 2 starts in the same session: hosted again, world reused (builds 1, reuses 1), no T-pose prompt (calibration kept)`, s.hostedVr && s.presenting && s.hosted.worldBuilds === 1 && s.hosted.worldReuses === 1 && s.state !== 'calibrating' && !s.hud.join(' ').includes('T-pose') && ss.index === 1, JSON.stringify({ s, run: ss }));
    if (performanceOnly) {
      const live = await page.evaluate(({ endT, playable }) => {
        const r = window.__rec, start = r.firstSongReady, end = playable ? r.athleteTransition?.firstPlayableNextFrame?.submittedAt : r.firstValidNextFrame?.submittedAt;
        const intervals = (r.xrFrames ?? []).filter((f) => f.t >= start && f.t - f.dt <= end);
        return r.livePreparation = { start, end, firstValidNextFrame: r.firstValidNextFrame, endToFirstValidMs: (playable ? r.firstValidNextFrame?.submittedAt : end) - endT, ...(playable ? { endpoint: 'completed N1 PLAYING', firstPlayableNextFrame: r.athleteTransition?.firstPlayableNextFrame, hostedEndToPlayableDiagnosticMs: end - endT } : {}), count: intervals.length, longest: Math.max(0, ...intervals.map((f) => f.dt)), top: intervals.map((f) => f.dt).sort((a, b) => b - a).slice(0, 10) };
      }, { endT: end1?.t ?? 0, playable: stopAfterNextPlayable });
      if (stopAfterNextPlayable) {
        const athlete = await page.evaluate(summarizePlayableMeasurement, { diagnosticOnly: playableDiagnosticOnly });
        console.log(`PROFILE natural audio-end/playable-scene (clock bracket, not acoustic; ${playableDiagnosticOnly ? 'DIAGNOSTIC ONLY, no timing gates' : 'daily athlete timing gates'}): ${JSON.stringify(athlete)}`);
        if (!playableDiagnosticOnly) step(`${j} 7d COMPLETE natural boundary <=250ms AND music AudioClock EOF→completed PLAYING scene worst-case <=5500ms`, athlete.passes === true, JSON.stringify(athlete));
      }
      if (flag('expect-family-warm')) {
        const warm = await page.evaluate(() => window.__phaseRows.filter((r) => r.phase === 'game.nextPackageFamily'));
        step(`${j} 7c validated next family finishes during current song without foreground mutation`, warm.some((r) => r.song === 0 && !r.error && r.end <= end1.t && r.foregroundUnchanged && ['countdown', 'playing'].includes(r.foregroundBefore?.state) && ['countdown', 'playing'].includes(r.foregroundAfter?.state)), JSON.stringify(warm));
      }
      console.log(`PROFILE actual full live-preparation/native-first-frame: ${JSON.stringify(live)}`);
      if (!playableDiagnosticOnly) step(`${j} 7b EVERY native XR interval throughout first live song and next preparation is <=250ms`, live.count > 0 && Number.isFinite(live.endToFirstValidMs) && live.endToFirstValidMs >= 0 && live.longest <= 250, JSON.stringify(live));
    }
    await shot('hosted-advance-song2');
    if (stopAfterNextPlayable) {
      // Execute the existing UI producer regression only AFTER the fixed timed endpoint.
      const hudRegressionSource = flag('ui-hud-regression-source');
      if (hudRegressionSource) {
        const source = readFileSync(path.resolve(repo, hudRegressionSource), 'utf8');
        const marker = '  const stableHudEvidence = await page.evaluate(';
        const begin = source.indexOf(marker), end = source.indexOf('\n  assert(Object.values(stableHudEvidence)', begin);
        if (begin < 0 || end < 0) throw new Error('Existing stable-HUD regression body not found');
        const body = source.slice(begin + marker.length, end).trim();
        if (!body.endsWith(');')) throw new Error('Existing stable-HUD regression body is incomplete');
        const evidence = await page.evaluate(`(() => { const startedAt = performance.now(); const checks = (${body.slice(0, -2)})(); return { startedAt, finishedAt: performance.now(), checks }; })()`);
        writeFileSync(path.join(outDir, 'ui-hud-identity.json'), JSON.stringify({ source: hudRegressionSource, afterMeasuredEndpoint: true, ...evidence }, null, 2));
        step(`${j} 8 existing UI HUD identity/value/lifecycle regression AFTER measured endpoint`, Object.keys(evidence.checks).length === 11 && Object.values(evidence.checks).every((value) => value === true), JSON.stringify(evidence));
      }
      console.log('PROFILE bounded natural run: stopped after PLAYING endpoint observation (or recorded missing observation); hosted-end/countdown timing is diagnostic ONLY, not athlete acceptance; final-song/exit assertions not run'); return;
    }
    if (flag('stop-after-next-start')) { console.log(captureSongSeconds.length ? 'PROFILE bounded VISUAL run: stopped after completed own-audio-point song2 capture; NOT athlete timing acceptance; final-song/exit assertions not run' : 'PROFILE bounded run: stopped after observing next-song countdown; final-song/exit assertions not run'); return; }
    const rec2 = await page.evaluate(() => { const r = /** @type {any} */ (window).__rec; return { calls: r.calls, ends: r.ends }; });
    must(`${j} 8 still one session (requestSession 1, ends 0) and one PlayCanvas application for the whole playlist`, rec2.calls === 1 && rec2.ends === 0 && s.apps === apps0, JSON.stringify({ rec2, apps: [apps0, s.apps] }));
    // Song 2 ends; the run is over, the menu comes back inside VR; then the user leaves VR: exactly one end.
    await page.waitForFunction(() => (/** @type {any} */ (window)).__ends.length >= 2, null, { timeout: 120000 }).catch(() => {});
    await sleep(800);
    const back = await page.evaluate(() => { const w = /** @type {any} */ (window); return { ends: w.__ends.map((e) => e.reason), done: Boolean(w.__run.done), hidden: w.__menu.hidden, active: w.__menu.xr.active }; });
    must(`${j} 9 song 2 completes; the run ends and the menu comes back inside VR`, back.ends.join(',') === 'completed,completed' && back.done && back.hidden === false && back.active, JSON.stringify(back));
    await page.evaluate(() => /** @type {any} */ (window).__menu.xr.end()); await sleep(1500);
    const rec3 = await page.evaluate(() => { const r = /** @type {any} */ (window).__rec; return { calls: r.calls, ends: r.ends }; });
    must(`${j} 10 the user leaves VR: exactly one session end`, rec3.calls === 1 && rec3.ends === 1, JSON.stringify(rec3));
  } finally { await context.close(); }
}

async function journeyFlat() {
  const j = 'flat';
  const { page, context, ok, shot, sleep } = await open(j, '&flat=visual_test', false);
  try {
    must(`${j} 1 open the handoff page without a headset`, ok);
    const apps0 = (await gameState(page)).apps;
    await page.evaluate(() => { const w = /** @type {any} */ (window); w.__ends = []; w.__game.addEventListener('aerobeat-hosted-play-end', (e) => w.__ends.push({ ...e.detail, t: performance.now() })); w.__playHere(w.__withTestMaps(w.AEROBEAT_PROTOTYPE.playlistOfTheDay), false); });
    await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.hostedFlat && g.graph.gameplay.getSnapshot().session?.state === 'playing'; }, null, { timeout: 120000 }).catch(() => {});
    await sleep(1200);
    const scene = await page.evaluate(() => {
      const w = /** @type {any} */ (window), g = w.__game, r = g.graph.renderer, m = w.__menu, cam = m.context.camera, track = r.worldRoot?.findByName('track-0');
      const tp = track?.getPosition(), cp = cam.getPosition(), fwd = cam.forward;
      const toTrack = tp ? [tp.x - cp.x, tp.y - cp.y, tp.z - cp.z] : null;
      return { sameApp: r.app === m.app, sameCanvas: r.canvas === document.getElementById('c'), canvases: [...document.querySelectorAll('canvas')].filter((c) => c.getBoundingClientRect().width > 0 && getComputedStyle(c).visibility !== 'hidden' && getComputedStyle(c.closest('#game') ?? c).visibility !== 'hidden').length,
        worldParent: r.worldRoot?.parent?.name ?? null, sky: Boolean(m.app.root.findByName('sky')?.enabled), track: Boolean(track?.enabled), trackAhead: toTrack ? toTrack[0] * fwd.x + toTrack[1] * fwd.y + toTrack[2] * fwd.z : null, trackAboveSea: tp ? tp.y : null,
        hosted: r.describe().hosted, state: g.graph.gameplay.getSnapshot().session.state, purpose: g.graph.gameplay.getSnapshot().session.purpose, menuHidden: m.hidden };
    });
    must(`${j} 2 gameplay draws in the menu's PlayCanvas application and canvas, from the menu camera (hosted flat)`, scene.sameApp && scene.sameCanvas && scene.hosted.active && scene.hosted.flat && scene.worldParent === 'athlete', JSON.stringify(scene));
    must(`${j} 3 the menu's world stays (sky in view, targets hidden); the track lies ahead of the camera above the sea`, scene.sky && scene.menuHidden && scene.track && Number(scene.trackAhead) > 0 && Number(scene.trackAboveSea) > 0, JSON.stringify(scene));
    must(`${j} 4 a Visual Test is running (frames from the menu app's update)`, scene.purpose === 'visual_test' && scene.state === 'playing', JSON.stringify(scene));
    await shot('hosted-flat-playing');
    const apps1 = (await gameState(page)).apps;
    step(`${j} 5 no PlayCanvas application was created for the run`, apps1 === apps0, JSON.stringify({ apps0, apps1 }));
    // Song 1 ends -> song 2 plays in the same scene (world reused) -> song 2 ends -> the run is over.
    await page.waitForFunction(() => (/** @type {any} */ (window)).__ends.length >= 1, null, { timeout: 150000 }).catch(() => {});
    await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return /** @type {any} */ (window).__run.index === 1 && g.hostedFlat && g.graph.gameplay.getSnapshot().session?.state === 'playing'; }, null, { timeout: 150000 }).catch(() => {});
    const song2 = await gameState(page);
    must(`${j} 6 song 1 ends, song 2 plays in the same scene: the hosted world is reused (builds 1, reuses 1), no app created`, song2.hostedFlat && song2.state === 'playing' && song2.hosted.worldBuilds === 1 && song2.hosted.worldReuses === 1 && song2.apps === apps0, JSON.stringify(song2));
    await page.waitForFunction(() => (/** @type {any} */ (window)).__run.done === true, null, { timeout: 150000 }).catch(() => {});
    await sleep(600);
    const end = await page.evaluate(() => { const w = /** @type {any} */ (window), g = w.__game, r = g.graph.renderer, cam = w.__menu.context.camera, p = cam.getLocalPosition(); return { ends: w.__ends.map((e) => ({ reason: e.reason, hosted: e.hosted })), runIndex: w.__run.index, menuHidden: w.__menu.hidden, hosted: r.describe().hosted, apps: r.describe().applicationsCreated, camLocal: [p.x, p.y, p.z].map((v) => +v.toFixed(4)), fov: +cam.camera.fov.toFixed(3) }; });
    must(`${j} 7 the playlist ends: hosted-play-end {completed, flat} x2, the world is parked, the menu is back, the menu camera's pose is back, no app created`, end.ends.length === 2 && end.ends.every((e) => e.reason === 'completed' && e.hosted === 'flat') && end.hosted.parked && end.menuHidden === false && end.apps === apps0 && end.camLocal.every((v) => v === 0), JSON.stringify(end));
  } finally { await context.close(); }
}

async function journeyRace() {
  const j = 'race';
  const { page, context, ok } = await open(j, '&flat=visual_test', false);
  try {
    must(`${j} 1 open the handoff page without a headset`, ok);
    // One hosted flat start; resolves with what the game shows right after playInHosted settles.
    const run = (body) => page.evaluate(async (src) => {
      const g = /** @type {any} */ (document.querySelector('aero-game')), m = /** @type {any} */ (window).__menu, host = { app: m.app, camera: m.context.camera, parent: m.rig };
      const errors = []; const onError = (e) => { if (['error'].includes(e.detail?.type)) errors.push(String(e.detail.payload?.message ?? '')); }; g.addEventListener('aero-game-event', onError);
      const play = (selection) => g.playInHosted(host, selection, { purpose: 'visual_test' });
      // Test-only: run fn right after the next startSession call is entered (the start is in flight, not committed).
      const duringStart = (fn) => { const own = g.startSession; g.startSession = function (...a) { g.startSession = own; const started = own.apply(g, a); fn(); return started; }; };
      const settle = async () => { await g.importBeatSaverById(new URLSearchParams(location.search).get('maps').split(',')[0]); for (let i = 0; i < 200 && (g.pendingLibrarySelection || !g.downloadedPlayable()); i++) await new Promise((r) => setTimeout(r, 50)); };
      let outcome = 'ok', extra = {};
      try { extra = (await (0, eval)(`(${src})`)({ g, play, duringStart, settle })) ?? {}; } catch (e) { outcome = String(e?.message ?? e); }
      for (let i = 0; i < 100 && g.hostedFlat && g.graph.gameplay.getSnapshot().session?.state !== 'playing'; i++) await new Promise((r) => setTimeout(r, 100));
      const s = g.graph.gameplay.getSnapshot().session, c = g.graph.content.getSnapshot();
      const out = { outcome, ...extra, hostedFlat: Boolean(g.hostedFlat), started: Boolean(g.sessionStartRequested), state: s?.state ?? null, purpose: s?.purpose ?? null, playing: c.packageId, selected: g.libraryView.selectedPackageId, errors };
      g.removeEventListener('aero-game-event', onError);
      if (g.hostedFlat) await g.endHostedPlay('host');
      return out;
    }, body.toString());
    const good = (r, pkg) => r.outcome === 'ok' && r.hostedFlat && r.started && r.state === 'playing' && r.purpose === 'visual_test' && r.playing === r.selected && (pkg === undefined || r.playing === pkg) && !r.errors.some((e) => /Download Music first|hosted_start_failed/u.test(e));
    const r1 = await run(async ({ g, play }) => { await play({ maps: [{ id: new URLSearchParams(location.search).get('maps').split(',')[0] }] }); return {}; });
    must(`${j} r1 playInHosted({maps}) imports the map and starts once its selection settles: hosted, started, playing the selected chart`, good(r1), JSON.stringify(r1));
    const r2 = await run(async ({ g, play, settle }) => {
      await settle();
      const c = g.libraryView.collections[0], other = c.difficulties.find((d) => d.packageId !== g.libraryView.selectedPackageId) ?? c.difficulties[0];
      void g.requestLibrarySelection(c.collectionId, other.packageId);
      const pendingAtTap = Boolean(g.pendingLibrarySelection);
      await play({ collectionId: c.collectionId, packageId: other.packageId });
      return { pendingAtTap, want: other.packageId };
    });
    must(`${j} r2 tap while another difficulty's selection is pending: playInHosted({collectionId, packageId}) waits and plays that chart (hostedFlat)`, r2.pendingAtTap && good(r2, r2.want), JSON.stringify(r2));
    const r3 = await run(async ({ g, play, duringStart, settle }) => {
      await settle();
      const c = g.libraryView.collections[0], from = g.libraryView.selectedPackageId, other = c.difficulties.find((d) => d.packageId !== from) ?? c.difficulties[0];
      let raced = false;
      duringStart(() => { raced = Boolean(g.pendingSessionAction); void g.requestLibrarySelection(c.collectionId, other.packageId); });
      await play({ collectionId: c.collectionId, packageId: from });
      return { raced, want: other.packageId, from };
    });
    must(`${j} r3 a difficulty selection lands while the hosted start is in flight: the start waits for it and plays the new chart (no hosted_start_failed / "Download Music first.")`, r3.raced && good(r3, r3.want), JSON.stringify(r3));
  } finally { await context.close(); }
}

try {
  for (const journey of journeys) {
    console.log(`--- journey: ${journey} ---`);
    try { if (journey === 'advance') await journeyAdvance(); else if (journey === 'race') await journeyRace(); else await journeyFlat(); }
    catch (error) { if (!(error instanceof StepFailure)) step(`${journey} unexpected error`, false, error instanceof Error ? error.stack?.split('\n').slice(0, 3).join(' | ') : String(error)); }
  }
  // Goldens: compared against existing candidates (loose, 1/8 box-averaged, 5%); --update-candidates rewrites them.
  const manifestPath = path.join(goldensDir, 'manifest.json'), manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const page = await browser.newPage();
  for (const { state, buf } of captures) {
    const golden = flag('compare-dir') ? path.resolve(repo, String(flag('compare-dir')), `${state}.png`) : path.join(goldensDir, 'candidates', `${state}.png`);
    if (captureSongSeconds.length) {
      const song = ['hosted-advance-song1', 'hosted-advance-song2'].indexOf(state), clockPath = golden.replace(/\.png$/u, '-clock.json');
      const eligible = flag('compare-dir') && !flag('update-candidates') && existsSync(golden) && existsSync(clockPath) && ownStartReferenceMatches(JSON.parse(readFileSync(clockPath, 'utf8')), song, captureSongSeconds[song], String(flag('expected-maps')));
      if (!eligible) { step(`golden ${state} genuine matching own-start expected reference available`, false, 'REFERENCE GAP: actual capture saved ONLY in output; no default countdown reference reuse, candidate copy, rebaseline or timing/visual acceptance'); continue; }
    }
    if (flag('compare-dir') && !existsSync(golden)) throw new Error(`Actual comparison capture missing: ${golden}`);
    if (flag('update-candidates') || !existsSync(golden)) {
      writeFileSync(golden, buf);
      const states = manifest.states, index = states.findIndex((e) => e.state === state), entry = index >= 0 ? states[index] : null, date = new Date().toISOString().slice(0, 10);
      const what = state === 'hosted-flat-playing' ? 'Flat hosted play (no headset): a Visual Test drawn in the frutiger-aqua menu world from the menu camera, one canvas and one PlayCanvas application' : state === 'hosted-advance-song1' ? 'VR playlist advance: song 1 of a two-map playlist counting down inside the menu scene (emulated Quest 3 left eye)' : 'VR playlist advance: song 2 counting down in the same session and scene, no T-pose prompt (calibration kept)';
      const next = { state, viewport: `${viewport.width}x${viewport.height}`, build: 'hosted scene (renderer c0a94f3)', date, status: 'candidate', compare: 'loose', masks: [], what, source: 'e2e-hosted-scene', history: [...(entry?.history ?? []), { date, change: String(flag('update-reason') ?? 'New hosted-scene state (m5ix.19/.20)') }] };
      if (index >= 0) states[index] = next; else states.push(next);
      console.log(`  candidate written: ${state}`); continue;
    }
    const ratio = await page.evaluate(async ({ a, g }) => { const load = async (b) => createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()); const [ia, ig] = await Promise.all([load(a), load(g)]); const w = Math.ceil(ia.width / 8), h = Math.ceil(ia.height / 8); const px = (img) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }; const pa = px(ia), pg = px(ig); let d = 0; for (let i = 0; i < pa.length; i += 4) if (Math.max(Math.abs(pa[i] - pg[i]), Math.abs(pa[i + 1] - pg[i + 1]), Math.abs(pa[i + 2] - pg[i + 2])) > 25) d++; return d / (w * h); }, { a: buf.toString('base64'), g: readFileSync(golden).toString('base64') });
    step(`golden ${state} within 5%`, ratio <= 0.05, `${(ratio * 100).toFixed(2)}% differ`);
  }
  if (!captureSongSeconds.length) writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
} finally { await browser.close(); server.close(); }
if (pageErrors.length) console.log(`page errors:\n  ${pageErrors.slice(0, 10).join('\n  ')}`);
const failed = results.filter((r) => !r.pass);
console.log(`ORACLE hosted-scene-e2e ${failed.length === 0 && results.length > 0 ? 'PASS' : 'FAIL'} (${results.length - failed.length}/${results.length} steps; journeys ${journeys.join(',')})`);
process.exit(failed.length ? 1 : 0);
