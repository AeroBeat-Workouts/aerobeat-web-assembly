// @ts-check
// Source-only measurement regressions. These fixtures are NOT athlete/build/physical acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const runner = readFileSync(new URL('../scripts/e2e-hosted-scene.mjs', import.meta.url), 'utf8');
const probe = runner.slice(runner.indexOf('function installPlayableMeasurement()'), runner.indexOf('/** Test-only recorder:'));
function fixture() {
  let now = 0, draws = 0;
  const clock = { contextTimeSeconds: 19.9, positionSeconds: 9.9, durationSeconds: 12, playing: true };
  const status = { sourceId: 'n0:audio', generation: 1, state: 'playing', contextState: 'running' };
  const source = { id: 'n0:audio', durationSeconds: 10 };
  const session = { packageId: 'n0', state: 'playing', timelinePositionMs: 9900 };
  const content = { packageId: 'n0' }, description = { applicationsCreated: 1, hosted: { worldBuilds: 1, worldReuses: 0 } };
  const graph = { audio: { getClockSnapshot: () => ({ ...clock }), getStatus: () => ({ ...status }), getSource: () => ({ ...source }) }, gameplay: { getSnapshot: () => ({ session: { ...session } }) }, content: { getSnapshot: () => ({ ...content }) }, renderer: { describe: () => description } };
  const game = { graph, sessionGeneration: 2, frameTimer: 1, hostedVr: { app: { xr: { session: {} } } }, xrPresentation: { body: {}, playCalibrationId: 'kept-tpose', recentred: true }, renderGameplay(...args) { draws++; assert.deepEqual(args, ['unchanged']); return 17; }, runDisplayFrame(...args) { assert.equal(this.renderGameplay(...args), 17); return 23; } };
  const rec = { calls: 1, ends: 0, xrFrames: [] }, run = { index: 0 };
  const window = { __game: game, __rec: rec, __run: run, __ends: [{ t: 999999 }] };
  const context = vm.createContext({ window, performance: { now: () => (now += 0.01) } });
  vm.runInContext(`${probe}\ninstallPlayableMeasurement();`, context);
  const frame = (at, beforeComplete = () => {}) => { now = at; assert.equal(game.runDisplayFrame('unchanged'), 23); beforeComplete(); rec.finishPlayableFrame(at, at - 0.5); };
  const endMusic = () => { frame(1000); clock.contextTimeSeconds = 20.1; clock.positionSeconds = 10.1; frame(1100); };
  const next = () => { run.index = 1; game.sessionGeneration = 4; session.packageId = content.packageId = 'n1'; session.state = 'countdown'; session.timelinePositionMs = 0; source.id = status.sourceId = 'n1:audio'; source.durationSeconds = 20; status.generation = 2; status.state = 'paused'; clock.playing = false; clock.positionSeconds = 0; clock.contextTimeSeconds = 25; description.hosted.worldReuses = 1; rec.nextActivationReady = { packageId: 'n1', sessionGeneration: 4 }; frame(3000); };
  const playing = (position = 0.2) => { session.state = status.state = 'playing'; session.timelinePositionMs = position * 1000; clock.playing = true; clock.positionSeconds = position; clock.contextTimeSeconds = 25 + position; };
  return { game, graph, clock, status, source, session, content, description, rec, run, frame, endMusic, next, playing, summarize: (options) => { context.options = options; return vm.runInContext('summarizePlayableMeasurement(options)', context); }, draws: () => draws };
}

test('music EOF uses authoritative AudioClock crossing with uncertainty, not scoring tail or hosted end', () => {
  const f = fixture(); f.endMusic();
  const end = f.rec.athleteTransition.audioEnd;
  assert.ok(end.earliestMs >= 1000 && end.earliestMs < 1001);
  assert.ok(end.latestMs >= 1100 && end.latestMs < 1101);
  assert.ok(end.uncertaintyMs > 99 && end.uncertaintyMs < 101);
  assert.equal(end.contextEndSeconds, 20);
  assert.equal(end.before.musicDurationSeconds, 10);
  assert.equal(end.before.clock.durationSeconds, 12, 'music EOF can precede scoring-tail EOF');
  assert.equal(f.session.state, 'playing');
  assert.equal(f.clock.playing, true, 'observer does not stop/seek/mutate audio');
});

test('countdown and frozen audio do not qualify; completed PLAYING render with matching advance does', () => {
  const f = fixture(); f.endMusic(); f.next();
  assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null);
  f.playing(0); f.frame(3100);
  assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null);
  f.playing(); f.frame(3200, () => assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null, 'not complete until native callback returns'));
  const first = f.rec.athleteTransition.firstPlayableNextFrame;
  assert.equal(first.state, 'playing'); assert.equal(first.packageId, 'n1'); assert.equal(first.sessionGeneration, 4); assert.equal(first.frameTimer, 1);
  assert.ok(first.submittedAt >= 3200); assert.ok(first.completedAudio.clock.positionSeconds > first.previousAudio.clock.positionSeconds);
  assert.equal(first.guards.sameGraphWorldXrCalibration, true);
});

test('wrong identities, timer, audio, graph, XR, calibration or rebuilt world cannot qualify', () => {
  const mutations = [
    (f) => { f.session.packageId = 'wrong'; }, (f) => { f.content.packageId = 'wrong'; },
    (f) => { f.game.sessionGeneration++; }, (f) => { f.game.frameTimer = 0; },
    (f) => { f.source.id = 'n0:audio'; }, (f) => { f.status.sourceId = 'n0:audio'; },
    (f) => { f.status.generation++; }, (f) => { f.clock.playing = false; },
    (f) => { f.status.contextState = 'suspended'; }, (f) => { f.game.graph = { ...f.graph }; },
    (f) => { f.game.hostedVr.app.xr.session = {}; }, (f) => { f.game.xrPresentation.body = {}; },
    (f) => { f.game.xrPresentation.playCalibrationId = null; }, (f) => { f.game.xrPresentation.recentred = false; },
    (f) => { f.description.hosted.worldBuilds++; }, (f) => { f.description.applicationsCreated++; },
    (f) => { f.rec.ends++; }, (f) => { f.rec.calls++; }
  ];
  for (const mutate of mutations) { const f = fixture(); f.endMusic(); f.next(); f.playing(); mutate(f); f.frame(3200); assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null, mutate.toString()); }
});

test('render outside display/native callback is not a completed playable scene', () => {
  const f = fixture(); f.endMusic(); f.next(); f.playing(); f.game.renderGameplay('unchanged');
  f.rec.finishPlayableFrame(3200, 3199);
  assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null);
});

test('missing EOF bracket is explicit, never synthesized from hosted event', () => {
  const f = fixture(); f.next(); f.playing(); f.frame(3200);
  const result = f.summarize();
  assert.equal(result.audioEnd, null); assert.equal(result.passes, undefined);
  assert.match(result.unavailableReason, /hostedPlayEnd is NOT an audio-end substitute/);
});

test('5500 gate uses worst-case latency, not late EOF observation or predicted exact timestamp', () => {
  const f = fixture(); f.endMusic(); f.next(); f.playing(); f.frame(3200);
  const m = f.rec.athleteTransition;
  m.audioEnd.earliestMs = 1000; m.audioEnd.latestMs = 1100; m.firstPlayableNextFrame.submittedAt = 6501;
  f.rec.xrFrames = [{ t: 2000, dt: 100 }];
  const result = f.summarize();
  assert.equal(result.latencyMs.lower, 5401); assert.equal(result.latencyMs.upper, 5501); assert.equal(result.passes, false);
  m.firstPlayableNextFrame.submittedAt = 6500;
  assert.equal(f.summarize().passes, true, 'source-only arithmetic check, NOT product acceptance');
});

test('complete boundary retains inclusive straddling intervals through completed playable callback', () => {
  const f = fixture(); f.endMusic(); f.next(); f.playing(); f.frame(3200);
  const m = f.rec.athleteTransition; m.audioEnd.earliestMs = 2000; m.audioEnd.latestMs = 2100; m.firstPlayableNextFrame.submittedAt = 4000;
  f.rec.xrFrames = [{ t: 600, dt: 200 }, { t: 4200, dt: 300 }, { t: 4500, dt: 100 }];
  const result = f.summarize();
  assert.equal(result.boundary.start, 500); assert.equal(result.boundary.end, 4000); assert.equal(result.boundary.count, 2); assert.equal(result.boundary.longest, 300); assert.equal(result.passes, false);
});

test('cold natural diagnostic preserves measurements but cannot assert athlete timing acceptance', () => {
  const f = fixture(); f.endMusic(); f.next(); f.playing(); f.frame(3200);
  f.rec.athleteTransition.firstPlayableNextFrame.submittedAt = 20000;
  f.rec.xrFrames = [{ t: 2000, dt: 1000 }];
  const result = f.summarize({ diagnosticOnly: true });
  assert.equal(result.gateApplied, false); assert.equal(result.passes, undefined);
  assert.ok(result.latencyMs.upper > 5500); assert.equal(result.boundary.longest, 1000);
  assert.match(runner, /playableDiagnosticOnly && !stopAfterNextPlayable/);
  for (const name of ['6 the transition', '7b EVERY native', '7d COMPLETE natural']) assert.ok(runner.includes('if (!playableDiagnosticOnly) step(`${j} ' + name), name);
});

test('new mode is optional, natural/no-shot/no-barrier; old countdown stop and visual identity seam remain separate', () => {
  assert.match(runner, /if \(stopAfterNextPlayable && \(!performanceOnly \|\| flag\('stop-after-next-start'\)\)\)/);
  assert.match(runner, /performanceOnly && \(!profile \|\| flag\('capture-scene-starts'\)\)/);
  assert.match(runner, /if \(stopAfterNextPlayable\) await page\.evaluate\(installPlayableMeasurement\)/);
  assert.match(runner, /rec\.finishPlayableFrame\?\.\(now, time\)/);
  assert.match(runner, /if \(flag\('stop-after-next-start'\)\).*next-song countdown/);
  assert.match(runner, /ensureEquipmentConfigIdentity/);
  assert.match(runner, /athleteTransition: window\.__rec\?\.athleteTransition/);
  assert.match(runner, /playable \? r\.athleteTransition\?\.firstPlayableNextFrame\?\.submittedAt : r\.firstValidNextFrame\?\.submittedAt/);
});
