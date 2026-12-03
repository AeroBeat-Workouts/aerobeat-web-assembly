// @ts-check
// Source-only measurement regressions. These fixtures are NOT athlete/build/physical acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const runner = readFileSync(new URL('../scripts/e2e-hosted-scene.mjs', import.meta.url), 'utf8');

test('actual close persists each CDP trace chunk without one giant string and preserves base64 bytes', async () => {
  const begin = runner.indexOf('const close = async () => {');
  const end = runner.indexOf('  return { context: { close }, page', begin);
  assert.ok(begin >= 0 && end > begin);
  const writes = [], calls = [];
  const chunks = [{ data: '{"traceEvents":[' }, { data: Buffer.from('{"name":"native-ß"}').toString('base64'), base64Encoded: true }, { data: ']}', eof: true }];
  let complete, closed = 0;
  const cdp = { once(event, callback) { assert.equal(event, 'Tracing.tracingComplete'); complete = callback; }, async send(method, params) {
    calls.push(method);
    if (method === 'Tracing.end') complete({ stream: 'actual-stream' });
    else if (method === 'IO.read') { assert.equal(params.handle, 'actual-stream'); assert.ok(chunks.length); return chunks.shift(); }
    else assert.equal(method, 'IO.close');
  } };
  await vm.runInNewContext(`(async () => { ${runner.slice(begin, end)} await close(); })()`, {
    profile: true, page: { evaluate: async () => ({ rows: [] }) }, profileRows: [],
    writeFileSync(file, data, options) { writes.push({ file, data: Buffer.isBuffer(data) ? data.toString('utf8') : data, options }); },
    path: { join: (...parts) => parts.join('/') }, outDir: 'out', journey: 'advance', cdp, Buffer,
    context: { close: async () => { closed++; } }, console: { log() {} },
  });
  assert.equal(writes[0].file, 'out/phase-profile.json', 'save measured endpoint before draining trace');
  const trace = writes.filter((w) => w.file === 'out/advance-trace.json');
  assert.equal(trace.length, 4, 'truncate once, then write every chunk separately instead of concatenating');
  assert.equal(trace[0].data, '');
  assert.ok(trace.slice(1).every((w) => w.options?.flag === 'a'));
  assert.deepEqual(JSON.parse(trace.map((w) => w.data).join('')), { traceEvents: [{ name: 'native-ß' }] });
  assert.deepEqual(calls, ['Tracing.end', 'IO.read', 'IO.read', 'IO.read', 'IO.close']);
  assert.equal(closed, 1);
});
const probe = runner.slice(runner.indexOf('function installPlayableMeasurement('), runner.indexOf('/** Test-only recorder:'));
function fixture(measurementOptions) {
  let now = 0, draws = 0;
  const clock = { contextTimeSeconds: 19.9, positionSeconds: 9.9, durationSeconds: 12, playing: true };
  const status = { sourceId: 'n0:audio', generation: 1, state: 'playing', contextState: 'running' };
  const source = { id: 'n0:audio', durationSeconds: 10 };
  const session = { packageId: 'n0', state: 'playing', timelinePositionMs: 9900 };
  const content = { packageId: 'n0' }, description = { applicationsCreated: 1, hosted: { worldBuilds: 1, worldReuses: 0 } };
  const graph = { audio: { getClockSnapshot: () => ({ ...clock }), getStatus: () => ({ ...status }), getSource: () => ({ ...source }) }, gameplay: { getSnapshot: () => ({ session: { ...session } }) }, content: { getSnapshot: () => ({ ...content }) }, renderer: { describe: () => description } };
  const game = { graph, sessionGeneration: 2, frameTimer: 1, hostedVr: { app: { xr: { session: {} } } }, xrPresentation: { body: {}, playCalibrationId: 'kept-tpose', recentred: true }, endHostedPlay(reason) { assert.equal(reason, 'completed'); run.index = 1; return 29; }, renderGameplay(...args) { draws++; assert.deepEqual(args, ['unchanged']); return 17; }, runDisplayFrame(...args) { assert.equal(this.renderGameplay(...args), 17); return 23; } };
  const rec = { calls: 1, ends: 0, xrFrames: [] }, run = { index: 0 };
  const menu = { context: { time: 90 } };
  const window = { __game: game, __rec: rec, __run: run, __menu: menu, __ends: [{ t: 999999 }] };
  const context = vm.createContext({ window, measurementOptions, performance: { now: () => (now += 0.01) } });
  vm.runInContext(`${probe}\ninstallPlayableMeasurement(measurementOptions);`, context);
  const frame = (at, beforeComplete = () => {}) => { now = at; assert.equal(game.runDisplayFrame('unchanged'), 23); beforeComplete(); rec.finishPlayableFrame(at, at - 0.5); };
  const endMusic = () => { frame(1000); clock.contextTimeSeconds = 20.1; clock.positionSeconds = 10.1; frame(1100); };
  const next = () => { run.index = 1; game.sessionGeneration = 4; session.state = 'countdown'; session.timelinePositionMs = 0; source.durationSeconds = 20; status.generation = 2; status.state = 'paused'; clock.playing = false; clock.positionSeconds = 0; clock.contextTimeSeconds = 25; description.hosted.worldReuses = 1; rec.nextActivationReady = 2990; rec.firstValidNextFrame = { t: 2995, submittedAt: 2999, xrTime: 2990, packageId: 'ab-songpkg-sandstorm-7dfda3d3aaf3-easy', sessionGeneration: 4, frameTimer: 1 }; session.packageId = content.packageId = rec.firstValidNextFrame.packageId; source.id = status.sourceId = `${session.packageId}:audio`; frame(3000); };
  const playing = (position = 0.2) => { session.state = status.state = 'playing'; session.timelinePositionMs = position * 1000; clock.playing = true; clock.positionSeconds = position; clock.contextTimeSeconds = 25 + position; };
  return { game, graph, clock, status, source, session, content, description, rec, run, menu, frame, endMusic, next, playing, summarize: (options) => { context.options = options; return vm.runInContext('summarizePlayableMeasurement(options)', context); }, draws: () => draws };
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

// Reproduce the actual N0 final shape, including one-ULP clock arithmetic and terminal frameTimer0.
function naturalTerminal(f) {
  f.source.durationSeconds = f.clock.durationSeconds = 233.7359375;
  f.clock.contextTimeSeconds = 312.9; f.clock.positionSeconds = 233.6; f.frame(1000);
  f.clock.contextTimeSeconds = 313.1306666666667; f.clock.positionSeconds = 233.73593749999998;
  f.clock.playing = false; f.status.state = 'stopped'; f.status.contextState = 'suspended';
  f.session.state = 'completed'; f.game.frameTimer = 0;
}

test('real rounded stopped/suspended EOF is bracketed even after host index advances, without mutating clocks', () => {
  const f = fixture(); naturalTerminal(f); f.run.index = 1;
  const original = structuredClone(f.clock); f.frame(1100);
  const end = f.rec.athleteTransition.audioEnd;
  assert.ok(end); assert.deepEqual(f.clock, original);
  assert.ok(end.earliestMs >= 1000 && end.earliestMs < 1001);
  assert.ok(end.latestMs >= 1100 && end.latestMs < 1101);
  assert.ok(end.roundoffSeconds < 1e-10);
  assert.ok(end.crossing.clock.positionSeconds < end.crossing.musicDurationSeconds);
  assert.equal(end.crossing.status.contextState, 'suspended');
});

test('existing endHostedPlay observation catches EOF before teardown without borrowing its timestamp', () => {
  const f = fixture(); naturalTerminal(f);
  assert.equal(f.game.endHostedPlay('completed'), 29);
  assert.equal(f.run.index, 1);
  const end = f.rec.athleteTransition.audioEnd;
  assert.ok(end); assert.ok(end.earliestMs < end.latestMs);
  assert.notEqual(end.latestMs, 999999);
});

test('terminal EOF rejects pause, early/manual stop, missing context progression, identity and duration changes', () => {
  const mutations = [
    (f) => { f.status.state = 'paused'; },
    (f) => { f.clock.positionSeconds = 233.7; },
    (f) => { f.clock.positionSeconds = 0; }, // audio.stop rewinds, unlike natural completion
    (f) => { f.clock.contextTimeSeconds = 312.95; }, // advanced, but insufficient to reach music EOF
    (f) => { f.clock.contextTimeSeconds = 312.9; },
    (f) => { f.status.generation++; }, (f) => { f.status.sourceId = 'wrong'; },
    (f) => { f.source.id = 'wrong'; }, (f) => { f.content.packageId = 'wrong'; },
    (f) => { f.game.sessionGeneration++; }, (f) => { f.source.durationSeconds += 1; }
  ];
  for (const mutate of mutations) { const f = fixture(); naturalTerminal(f); mutate(f); f.frame(1100); assert.equal(f.rec.athleteTransition.audioEnd, null, mutate.toString()); }
  const f = fixture(); f.clock.playing = false; f.status.state = 'stopped'; f.session.state = 'completed'; f.frame(1100);
  assert.equal(f.rec.athleteTransition.audioEnd, null, 'no real running pre-EOF evidence');
});

test('roundoff is not an early-running crossing or a bridge over observed pause', () => {
  const f = fixture(); naturalTerminal(f);
  f.session.state = 'playing'; f.game.frameTimer = 1; f.status.state = 'playing'; f.status.contextState = 'running'; f.clock.playing = true; f.frame(1100);
  assert.equal(f.rec.athleteTransition.audioEnd, null, 'still-running sub-EOF position is not a crossing');
  f.clock.playing = false; f.status.state = 'paused'; f.status.contextState = 'suspended'; f.frame(1150);
  f.status.state = 'stopped'; f.session.state = 'completed'; f.clock.contextTimeSeconds += 0.1; f.frame(1200);
  assert.equal(f.rec.athleteTransition.audioEnd, null, 'observed pause invalidates earlier pre-EOF pair');
});

test('real numeric activation timestamp and completed countdown identity lead to PLAYING only after advancing native render', () => {
  const f = fixture(); f.endMusic(); f.next();
  f.rec.nextActivationReady = 323621;
  Object.assign(f.rec.firstValidNextFrame, { t: 323637.29999923706, submittedAt: 323653.29999923706, xrTime: 323624.29999923706 });
  f.frame(323700); assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null);
  f.playing(0); f.frame(326700); assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null);
  f.playing(0.2); f.frame(326900);
  assert.equal(f.rec.athleteTransition.firstPlayableNextFrame.state, 'playing');
  assert.ok(f.rec.athleteTransition.firstPlayableNextFrame.submittedAt >= 326900);
});

test('missing/mismatched completed identity and nonnumeric readiness cannot qualify', () => {
  for (const mutate of [
    (f) => { f.rec.firstValidNextFrame = null; },
    (f) => { f.rec.firstValidNextFrame.packageId = 'wrong'; },
    (f) => { f.rec.firstValidNextFrame.sessionGeneration++; },
    (f) => { f.rec.firstValidNextFrame.frameTimer = 0; },
    (f) => { f.rec.firstValidNextFrame.t = 1; },
    (f) => { f.rec.nextActivationReady = { packageId: f.session.packageId, sessionGeneration: 4 }; }
  ]) { const f = fixture(); f.endMusic(); f.next(); mutate(f); f.playing(); f.frame(3200); assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null, mutate.toString()); }
});

test('countdown and frozen audio do not qualify; completed PLAYING render with matching advance does', () => {
  const f = fixture(); f.endMusic(); f.next();
  assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null);
  f.playing(0); f.frame(3100);
  assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null);
  f.playing(); f.frame(3200, () => assert.equal(f.rec.athleteTransition.firstPlayableNextFrame, null, 'not complete until native callback returns'));
  const first = f.rec.athleteTransition.firstPlayableNextFrame;
  assert.equal(first.state, 'playing'); assert.equal(first.packageId, 'ab-songpkg-sandstorm-7dfda3d3aaf3-easy'); assert.equal(first.sessionGeneration, 4); assert.equal(first.frameTimer, 1);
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

test('both visual points use each own production AudioClock+1s and completed advancing PLAYING callback, not scene time', () => {
  const f = fixture({ capturePositions: [1, 1] });
  f.clock.positionSeconds = 0.9; f.clock.contextTimeSeconds = 10.9; f.session.timelinePositionMs = 900; f.frame(900);
  assert.equal(f.rec.athleteTransition.ownStartCaptures[0], undefined);
  f.clock.positionSeconds = 1.02; f.clock.contextTimeSeconds = 11.02; f.session.timelinePositionMs = 1020;
  f.frame(1020, () => assert.equal(f.rec.athleteTransition.ownStartCaptures[0], undefined));
  const first = f.rec.athleteTransition.ownStartCaptures[0];
  assert.equal(first.targetSeconds, 1); assert.equal(first.packageId, 'n0'); assert.equal(first.clock.positionSeconds, 1.02);
  assert.ok(Math.abs(first.lateByMs - 20) < 0.001); assert.ok(first.submittedAt >= 1020);
  f.endMusic(); f.next(); f.playing(0.8); f.frame(3800);
  assert.ok(f.rec.athleteTransition.firstPlayableNextFrame); assert.equal(f.rec.athleteTransition.ownStartCaptures[1], undefined);
  f.playing(1.03); f.frame(4030, () => assert.equal(f.rec.athleteTransition.ownStartCaptures[1], undefined));
  const second = f.rec.athleteTransition.ownStartCaptures[1];
  assert.equal(second.targetSeconds, 1); assert.equal(second.packageId, 'ab-songpkg-sandstorm-7dfda3d3aaf3-easy'); assert.equal(second.clock.positionSeconds, 1.03);
  assert.equal(second.state, 'playing'); assert.equal(second.sessionGeneration, 4); assert.ok(second.previousAudio.clock.positionSeconds < 1);
  assert.equal(f.clock.positionSeconds, 1.03, 'capture observes real clock, never assigns/freezes it');
});

test('own-start capture rejects wrong N0 content and wrong N1 world, without a clock/barrier workaround', () => {
  const f = fixture({ capturePositions: [1, 1] });
  f.clock.positionSeconds = 0.9; f.clock.contextTimeSeconds = 10.9; f.frame(900);
  f.content.packageId = 'wrong'; f.clock.positionSeconds = 1.02; f.clock.contextTimeSeconds = 11.02; f.frame(1020);
  assert.equal(f.rec.athleteTransition.ownStartCaptures[0], undefined);
  f.content.packageId = 'n0'; f.endMusic(); f.next(); f.playing(0.8); f.frame(3800);
  f.description.hosted.worldBuilds++; f.playing(1.03); f.frame(4030);
  assert.equal(f.rec.athleteTransition.ownStartCaptures[1], undefined);
  assert.match(runner, /captureSongSeconds.length && song >= 0.*page.waitForFunction/);
  assert.match(runner, /optional --capture-scene-starts aligns PRESTART only/);
});

test('own-start scene phase is observed AFTER native callback, not at wrapped gameplay render or from XR/audio time', () => {
  const f = fixture({ capturePositions: [1, 1] });
  f.clock.positionSeconds = 0.9; f.clock.contextTimeSeconds = 10.9; f.frame(900);
  f.clock.positionSeconds = 1.02; f.clock.contextTimeSeconds = 11.02; f.session.timelinePositionMs = 1020;
  f.menu.context.time = 101;
  f.frame(1020, () => { f.menu.context.time = 101.04; }); // native theme update/render/frameend after gameplay display
  const point = f.rec.athleteTransition.ownStartCaptures[0];
  assert.equal(point.sceneSeconds, 101.04); assert.notEqual(point.sceneSeconds, point.xrTime / 1000);
  assert.equal(point.clock.positionSeconds, 1.02); assert.equal(point.targetSeconds, 1);
  assert.equal(f.menu.context.time, 101.04, 'observation does not assign/freeze scene time');
  const missing = fixture({ capturePositions: [1, 1] });
  missing.clock.positionSeconds = 0.9; missing.clock.contextTimeSeconds = 10.9; missing.frame(900);
  missing.clock.positionSeconds = 1.02; missing.clock.contextTimeSeconds = 11.02; missing.session.timelinePositionMs = 1020;
  missing.menu.context.time = NaN; missing.frame(1020);
  assert.equal(missing.rec.athleteTransition.ownStartCaptures[0].sceneSeconds, null, 'unavailable phase is not borrowed from another clock');
});

test('actual CLI guards allow profiled own-start + PRESTART scene alignment only outside performance modes', () => {
  const guards = runner.slice(runner.indexOf('const profile = Boolean'), runner.indexOf('const profileRows ='));
  const check = (flags) => vm.runInNewContext(guards, { flag: (name) => flags[name] });
  const visual = { profile: true, 'capture-song-seconds': '1,1', 'capture-scene-starts': '100,400', 'stop-after-next-start': true };
  assert.doesNotThrow(() => check(visual));
  for (const flags of [{ ...visual, profile: false }, { ...visual, 'performance-only': true }, { ...visual, 'stop-after-next-playable': true }]) assert.throws(() => check(flags), /capture-song-seconds requires/);
  assert.throws(() => check({ profile: true, 'performance-only': true, 'capture-scene-starts': '100,400' }), /no visual clock barrier/);
  assert.doesNotThrow(() => check({ profile: true, 'performance-only': true, 'stop-after-next-playable': true }), 'natural performance without visual flags unchanged');
});

test('existing PRESTART seam waits only before start, preserving return/args and reporting missed/unavailable alignment', async () => {
  const start = runner.indexOf("if (flag('capture-scene-starts')) await page.evaluate(") + "if (flag('capture-scene-starts')) await page.evaluate(".length;
  const installer = runner.slice(start, runner.indexOf("}, String(flag('capture-scene-starts'))", start) + 1);
  for (const [ready, expected] of [[99.9, 'reached'], [101, 'missed'], [NaN, 'unavailable']]) {
    let rafCalls = 0, originalCalls = 0;
    const menu = { context: { time: ready } };
    const game = { async ensureEquipmentConfigIdentity(...args) { originalCalls++; assert.deepEqual(args, ['untouched']); return 17; } };
    const window = { __game: game, __run: { index: 0 }, __menu: menu };
    vm.runInNewContext(`(${installer})([100,400])`, { window, requestAnimationFrame: (callback) => { rafCalls++; menu.context.time = 100.02; callback(); } });
    assert.equal(await game.ensureEquipmentConfigIdentity('untouched'), 17);
    assert.equal(originalCalls, 1); assert.equal(rafCalls, expected === 'reached' ? 1 : 0);
    const row = window.__captureBarriers[0];
    assert.equal(row.alignment, expected); assert.equal(row.target, 100);
    assert.equal(row.released, expected === 'unavailable' ? null : menu.context.time);
    assert.ok(!runner.slice(start, runner.indexOf('const actualClock', start)).includes('ownStartCaptures'), 'no post+1 phase search');
  }
});

test('old cold absolute-scene/countdown reference is ineligible; no automatic candidate-to-expected write in relative mode', () => {
  const matches = (clock) => vm.runInNewContext(`${probe}\nownStartReferenceMatches(clock, 1, 1, '155,849a')`, { clock });
  assert.equal(matches({ before: { sceneSeconds: 190, songMs: 0 }, after: { sceneSeconds: 191, songMs: 0 } }), false);
  const sample = { actualMapIds: ['155', '849a'], playlistSource: 'aerobeat-api', ownStartCapture: { song: 1, targetSeconds: 1, state: 'playing', clock: { playing: true, positionSeconds: 1.02 }, packageId: 'n1', sourceId: 'n1:audio' }, state: 'playing', audioClock: { playing: true, positionSeconds: 1.1 }, packageId: 'n1', sourceId: 'n1:audio' };
  const good = { before: structuredClone(sample), after: structuredClone(sample) };
  assert.equal(matches(good), true, 'protocol eligible ONLY; Coordinator still designates genuine-good baseline');
  for (const mutate of [(s) => { s.actualMapIds[0] = '1d436'; }, (s) => { s.ownStartCapture.targetSeconds = 2; }, (s) => { s.state = 'countdown'; }, (s) => { s.sourceId = 'wrong'; }]) { const wrong = structuredClone(good); mutate(wrong.before); assert.equal(matches(wrong), false); }
  assert.match(runner, /if \(!eligible\).*REFERENCE GAP.*continue;/);
  assert.match(runner, /if \(!captureSongSeconds.length\) writeFileSync\(manifestPath/);
});

test('new mode is optional, natural/no-shot/no-barrier; old countdown stop and visual identity seam remain separate', () => {
  assert.match(runner, /if \(stopAfterNextPlayable && \(!performanceOnly \|\| flag\('stop-after-next-start'\)\)\)/);
  assert.match(runner, /performanceOnly && \(!profile \|\| flag\('capture-scene-starts'\)\)/);
  assert.match(runner, /if \(stopAfterNextPlayable \|\| captureSongSeconds\.length\) await page\.evaluate\(installPlayableMeasurement, \{ capturePositions: captureSongSeconds \}\)/);
  assert.match(runner, /rec\.finishPlayableFrame\?\.\(now, time\)/);
  assert.match(runner, /if \(flag\('stop-after-next-start'\)\).*next-song countdown/);
  assert.match(runner, /ensureEquipmentConfigIdentity/);
  assert.match(runner, /athleteTransition: window\.__rec\?\.athleteTransition/);
  assert.match(runner, /playable \? r\.athleteTransition\?\.firstPlayableNextFrame\?\.submittedAt : r\.firstValidNextFrame\?\.submittedAt/);
});
