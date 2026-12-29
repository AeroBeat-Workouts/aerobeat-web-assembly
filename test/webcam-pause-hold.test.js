// @ts-check
// Source-only: real native input, actual Root methods and presentation adapter.
// No physical webcam/head-motion/pixels or installed acceptance is claimed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { EventEmitter } from 'node:events';
import vm from 'node:vm';
import * as pc from 'playcanvas';
import { createAeroBodyGridService } from '@aerobeat/web-input';
import { createWebcamPauseHold } from '../src/webcam-pause-hold.js';
import { lockWebcamHud } from '../src/integration/webcam-hud.js';

const source = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
function method(name, imports = {}) {
  const start = [source.indexOf(`\n  ${name}(`), source.indexOf(`\n  async ${name}(`)].find(i => i >= 0);
  assert.ok(start >= 0, name);
  const sibling = source.slice(start + 1).search(/\n  (?:async )?[\w$]+\(/);
  const end = Math.min(...[source.indexOf('\n  /**', start + 1), sibling < 0 ? -1 : start + 1 + sibling].filter(i => i >= 0));
  return Function(...Object.keys(imports), `return ({${source.slice(start, end).trim()}}).${name}`)(...Object.values(imports));
}
function frame(timestampMs, tpose = true, sourceId = 'camera') {
  const points = { nose: [.5, .3], left_shoulder: [.6, .4], right_shoulder: [.4, .4],
    left_elbow: [.7, tpose ? .4 : .52], right_elbow: [.3, tpose ? .4 : .52],
    left_wrist: [.8, tpose ? .4 : .55], right_wrist: [.2, tpose ? .4 : .55] };
  return { timestampMs, sourceId, mirrored: true,
    landmarks: Object.entries(points).map(([name, [x, y]]) => ({ name, x, y, confidence: .95 })) };
}
function calibrated(t) {
  const input = createAeroBodyGridService(); t.after(() => input.destroy());
  for (let n = 0; n <= 2000; n += 100) input.processPoseSample(frame(n));
  assert.ok(input.captureBodyMetrics()); input.setMidGameRecalibrationEnabled(false);
  input.setCalibrationCaptureEnabled(false);
  return input;
}

test('native qualified hold reaches configured duration, fires once, requires release and never mutates metrics', t => {
  const input = calibrated(t), hold = createWebcamPauseHold();
  const metrics = input.captureBodyMetrics(), id = input.getSnapshot().calibration.calibrationId;
  const duration = input.getSnapshot().calibration.holdDurationMs;
  let fires = 0;
  for (let now = 2100; now <= 2100 + duration + 700; now += 100) {
    input.processPoseSample(frame(now));
    if (hold.advance({ enabled: true, sessionId: 1, input: input.getSnapshot(), now })) { fires++; hold.suspend(); }
  }
  assert.equal(fires, 1);
  assert.deepEqual(input.captureBodyMetrics(), metrics);
  assert.equal(input.getSnapshot().calibration.calibrationId, id);
  input.processPoseSample(frame(5000, false));
  assert.equal(hold.advance({ enabled: true, sessionId: 1, input: input.getSnapshot(), now: 5000 }), false);
  for (let now = 5100; now <= 5100 + duration; now += 100) {
    input.processPoseSample(frame(now));
    if (hold.advance({ enabled: true, sessionId: 1, input: input.getSnapshot(), now })) { fires++; hold.suspend(); }
  }
  assert.equal(fires, 2);
  assert.deepEqual(input.captureBodyMetrics(), metrics);
});

test('measurement clock, stale/future/gap/backward/source/session/state guards reset incomplete holds', t => {
  const input = calibrated(t), duration = input.getSnapshot().calibration.holdDurationMs;
  for (const interrupt of ['stale', 'future', 'gap', 'backward', 'source', 'producer', 'session', 'inactive', 'suspend', 'unqualified']) {
    const hold = createWebcamPauseHold(); let snap = structuredClone(input.getSnapshot()), producer = {};
    const advance = (measuredAt, now = measuredAt, patch = {}) => {
      snap.calibrationChecklist.measuredAt = measuredAt;
      return hold.advance({ enabled: true, sessionId: 1, input: snap, now, source: producer, ...patch });
    };
    for (let n = 0; n <= duration / 2; n += 100) advance(10000 + n);
    assert.ok(hold.progress > 0 && hold.progress < 1, 'interruption starts from a partially completed native hold');
    // Repeated animation frames do not advance measurement hold time.
    const progress = hold.progress; advance(10000 + duration / 2, 10001 + duration / 2);
    assert.equal(hold.progress, progress);
    if (interrupt === 'suspend') hold.suspend();
    if (interrupt === 'stale') advance(10000 + duration / 2, 10600 + duration / 2);
    if (interrupt === 'future') advance(20000, 10000 + duration / 2);
    if (interrupt === 'gap') advance(20000);
    if (interrupt === 'backward') advance(9999);
    if (interrupt === 'producer') { producer = {}; advance(10001 + duration / 2); }
    if (interrupt === 'source') { snap.sourceIdentity = { sourceId: 'replacement' }; advance(10001 + duration / 2); }
    if (interrupt === 'session') advance(10001 + duration / 2, undefined, { sessionId: 2 });
    if (interrupt === 'inactive') advance(10001 + duration / 2, undefined, { enabled: false });
    if (interrupt === 'unqualified') { snap.calibrationChecklist.qualified = false; advance(10001 + duration / 2); snap.calibrationChecklist.qualified = true; }
    assert.equal(advance(10000 + duration), false, interrupt);
  }
});

function pauseHarness({ hidden = false, hosted = true, inputKind = 'camera' } = {}) {
  const events = [], doc = { hidden }, session = { purpose: 'play', state: 'playing', timestampMs: 1 };
  const video = { paused: false }, graph = {
    cv: { running: true, async stop() { events.push('cv.stop'); this.running = false; } },
    audio: { async pause() { events.push('audio.pause'); } },
    video: { pause() { events.push('video.pause'); video.paused = true; }, getRetainedCameraStream: () => ({}) },
    gameplay: { getSnapshot: () => ({ session }), pause(_time, reason) { session.state = 'paused_manual'; events.push(['pause', reason]); },
      resume() { session.state = 'playing'; events.push('resume'); }, setLeaseSnapshot() {} }
  };
  const game = { graph, connectedGeneration: 1, sessionGeneration: 1, sessionInputKind: inputKind,
    hostedFlat: hosted ? {} : null, activeCvSource: {}, leaseParticipant: {},
    frameTimer: 1,
    assertConnected() {}, invalidateVisualTestInteraction() {}, stopFrameLoop() { this.frameTimer = 0; events.push('loop.stop'); },
    detachPrivateCameraPresentation() { events.push('private.detach'); }, videoElement: () => video,
    isCurrent: () => true, isSessionCurrent: () => true, getSnapshot: () => ({ session }), synchronizePausedClock() {},
    syncContentPlayback() {}, publish() {}, syncAudioForGameplay() {}, startFrameLoop() { events.push('loop.start'); },
    attachRetainedCamera() { assert.fail('retained live pause feed must not reattach or change source identity'); },
    startCv() { assert.fail('retained live pause feed must not restart inference'); }
  };
  const imports = { document: doc, performance: { now: () => 10 }, boundedString: x => x,
    aeroGameMediaLeaseCoordinator: { snapshot: () => ({ generation: 1 }), requestActionResources: async () => ({ generation: 1 }) } };
  game.pause = method('pause', imports); game.resume = method('resume', imports);
  return { game, graph, events, doc, session };
}

test('display frame renders a synchronous webcam T-pose pause without advancing the stale frame, then advances after resume', t => {
  const { game, graph, session, doc } = pauseHarness();
  const input = calibrated(t), calls = [], noop = () => {};
  let now = 2100;
  Object.assign(graph, { input });
  Object.assign(graph.cv, { getLatestPoseFrame: () => frame(now), getStatus: () => graph.cv });
  Object.assign(graph.video, { describeSurface: () => ({}) });
  Object.assign(graph.audio, { getClockSnapshot: () => ({ playing: true }), getStatus: () => ({ state: 'playing' }) });
  Object.assign(graph.gameplay, {
    getSnapshot: () => ({ session: { ...session } }),
    advance: ({ timestampMs }) => calls.push(['advance', timestampMs])
  });
  Object.assign(game, {
    updateWebcamPauseHold: method('updateWebcamPauseHold', { document: doc, createWebcamPauseHold }),
    async pause(reason) { session.state = 'paused_manual'; session.timestampMs = now + 1; calls.push(['pause', reason]); },
    syncKneeCalibrationRequirement: noop, updateCameraIdentity: noop, adaptiveFrame: noop,
    holdCountdownForHostedWarm: () => false,
    authoredSessionAt: s => s, bindPreparedKneeContent: noop, rendererFrame: noop, resolveEquipmentPoses: () => [],
    equipmentModeForSession: () => null, leaseSnapshotForGameplay: noop, playMovementFrameContext: noop,
    observeEnvironmentLoad: noop, syncCameraPresentation: noop, privatePerformance: { record: noop },
    renderGameplay: () => calls.push(['render', session.state]), handleError(error) { throw error; },
    syncDebugCameraControlState: noop, renderVisualTestTransport: noop, syncAbDownloadButton: noop,
    container: { devicePixelRatio: 1 }, renderRuntimePresentation: noop, syncAthleteDevOverlay: noop
  });
  const display = method('runDisplayFrame', { performance: { now: () => now }, currentDpr: () => 1,
    cameraPerformanceFormat: noop, authoredFrameSongMs: () => 0, workoutEquipmentPosesMatch: () => false,
    createFrameSplineEquipmentProjector: noop, muffleNewBombContacts: noop });
  const deadline = now + input.getSnapshot().calibration.holdDurationMs;
  for (; now < deadline; now += 100) display.call(game);
  calls.length = 0;
  display.call(game);
  assert.deepEqual(calls, [['pause', 'tpose'], ['render', 'paused_manual']]);
  session.state = 'playing'; now += 100; calls.length = 0;
  display.call(game);
  assert.deepEqual(calls, [['advance', now], ['render', 'playing']]);
});

test('native measured T-pose freezes the real encoded Audio owner before the same-frame transport sync can restart it', async t => {
  const { createAeroWebAudioService } = await import('@aerobeat/web-audio');
  const { createAeroGameplaySessionCoordinator } = await import('@aerobeat/web-gameplay');
  const { createHash } = await import('node:crypto');
  // Portable default exercises the encoded-media owner, not a PCM clock. The
  // retained-original run supplies real Ogg bytes; neither port decodes sound.
  const bytes = process.env.AEROBEAT_PAUSE_SOURCE_AUDIO
    ? await readFile(process.env.AEROBEAT_PAUSE_SOURCE_AUDIO) : Buffer.from('OggS');
  const digest = createHash('sha256').update(bytes).digest('hex');
  let releaseSuspend, media, now = 3000;
  const context = { state: 'running', currentTime: 0, destination: {},
    async resume() { this.state = 'running'; },
    suspend() { this.state = 'suspended'; return new Promise(resolve => { releaseSuspend = resolve; }); },
    async decodeAudioData() { return { duration: 180, sampleRate: 48000, numberOfChannels: 2, length: 8640000 }; },
    createMediaElementSource() { return { connect() {}, disconnect() {} }; },
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; }
  };
  const audio = createAeroWebAudioService({ audioContext: context, initialLeaseActive: true,
    hashBytes: async value => createHash('sha256').update(new Uint8Array(value)).digest('hex'),
    mediaElementFactory() {
      const listeners = new Map();
      media = { currentTime: 0, playbackRate: 1, preservesPitch: true, paused: true, ended: false, seeking: false, readyState: 4,
        async play() { this.paused = false; this.emit('playing'); }, pause() { this.paused = true; }, load() {}, removeAttribute() {},
        addEventListener(name, listener) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(listener); },
        removeEventListener(name, listener) { listeners.get(name)?.delete(listener); },
        emit(name) { for (const listener of listeners.get(name) ?? []) listener(); }
      }; return media;
    }
  });
  const gameplay = createAeroGameplaySessionCoordinator({ sessionId: 'encoded-tpose-pause' });
  const input = calibrated(t), f = pauseHarness(); f.graph.audio = audio; f.graph.gameplay = gameplay; f.graph.input = input;
  t.after(() => { releaseSuspend?.(); audio.destroy(); gameplay.destroy(); });
  const hash = value => ({ schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value: value.repeat(64) });
  gameplay.configureContent({ packageId: 'original-a83b', selectedVariant: { variantId: 'flow', chartId: 'flow-chart', mode: 'flow', rulesetId: 'flow_colliders_v1', recipeId: null, ranked: false, localOnly: true, modifierIds: [], mapHash: hash('a'), scoreIdentityHash: hash('b') }, resolvedEvents: [] });
  const readyInput = { calibration: { calibrationId: 'measured', readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  const frozen = { contextTimeSeconds: 0, positionSeconds: 0, playing: false };
  gameplay.advance({ timestampMs: 0, clock: frozen, input: readyInput }); gameplay.requestStart(0);
  for (now of [1000, 2000, 3000]) gameplay.advance({ timestampMs: now, clock: frozen });
  assert.equal(gameplay.getSnapshot().session.state, 'playing');
  await audio.load({ id: 'original-a83b:audio', label: 'original encoded song', kind: 'array-buffer', arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), expectedHash: { algorithm: 'SHA-256', value: digest }, playbackTransform: { leadSeconds: 1.3, gainDb: -2 } });
  await audio.seek(12); await audio.play();
  assert.equal(media.paused, false);
  const imports = { document: f.doc, performance: { now: () => now }, boundedString: value => value,
    audioClockAlignedWithGameplay: (session, clock) => session.timelinePositionMs === clock.positionSeconds * 1000 };
  f.game.pause = method('pause', imports); f.game.syncAudioForGameplay = method('syncAudioForGameplay', imports);
  f.game.pauseAudioForGameplay = method('pauseAudioForGameplay', imports); f.game.synchronizePausedClock = method('synchronizePausedClock', imports);
  f.game.updateWebcamPauseHold = method('updateWebcamPauseHold', { document: f.doc, createWebcamPauseHold });
  f.game.handleError = error => { throw error; };
  let pause;
  const nativePause = f.game.pause;
  f.game.pause = (...args) => { pause = nativePause.apply(f.game, args); return pause; };
  for (now = 3100; now <= 7000 && !pause; now += 100) {
    input.processPoseSample(frame(now)); media.currentTime = 10.7; context.currentTime += .1;
    f.game.updateWebcamPauseHold(f.graph, now);
    // Exact order inside runDisplayFrame: gesture starts async Pause, then
    // gameplay/audio reconciliation runs before AudioContext.suspend settles.
    f.game.syncAudioForGameplay();
  }
  assert.ok(pause, 'real measured hold must reach the actual Root pause method');
  await new Promise(resolve => setImmediate(resolve));
  releaseSuspend(); await pause; await f.game.audioSyncTail;
  assert.deepEqual({ chart: gameplay.getSnapshot().session.state, audio: audio.getStatus().state, nativePaused: media.paused },
    { chart: 'paused_manual', audio: 'paused', nativePaused: true }, 'paused chart must not coexist with the still-playing original encoded source');
  assert.equal(audio.getClockSnapshot().positionSeconds, 12);
  assert.equal(gameplay.getSnapshot().session.timelinePositionMs, 12000);
  context.currentTime += 30;
  assert.equal(audio.getClockSnapshot().positionSeconds, 12, 'wall time while paused cannot move the original-song clock');
  const { AeroGameMediaLeaseCoordinator } = await import('../src/media-lease-coordinator.js');
  const lease = new AeroGameMediaLeaseCoordinator();
  f.game.resume = method('resume', { ...imports, aeroGameMediaLeaseCoordinator: {
    snapshot: () => lease.snapshot(), requestActionResources: async () => lease.snapshot()
  } });
  await f.game.resume();
  assert.equal(gameplay.getSnapshot().session.state, 'countdown');
  assert.equal(media.paused, true, 'Resume countdown keeps the primary original-audio owner frozen');
  for (const timestampMs of [now + 1000, now + 2000, now + 3000]) gameplay.advance({ timestampMs, clock: audio.getClockSnapshot() });
  assert.equal(gameplay.getSnapshot().session.state, 'playing');
  f.game.syncAudioForGameplay(); await f.game.audioSyncTail;
  assert.equal(media.paused, false);
  assert.equal(media.currentTime, 10.7, 'the original 1.3-second lead maps back to the same native-media position, with no rewind');
  assert.equal(audio.getClockSnapshot().positionSeconds, 12);
  assert.equal(gameplay.getSnapshot().session.timelinePositionMs, 12000);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
  assert.deepEqual(audio.getSource().playbackTransform, { leadSeconds: 1.3, gainDb: -2 });
});

test('native manual and T-pose Pause retain one visible hosted raw feed; Resume never reattaches/restarts it', async () => {
  for (const reason of ['manual', 'tpose']) {
    const f = pauseHarness(); await f.game.pause(reason);
    assert.equal(f.graph.cv.running, true); assert.equal(f.session.state, 'paused_manual');
    assert.deepEqual(f.events, ['loop.stop', ['pause', reason], 'audio.pause']);
    await f.game.resume(); assert.equal(f.session.state, 'playing');
    assert.deepEqual(f.events.slice(-2), ['resume', 'loop.start']);
  }
});

test('paused hosted updates render the world but never process body-grid samples or mutate metrics', async t => {
  const f = pauseHarness(), input = calibrated(t), before = input.captureBodyMetrics();
  f.graph.input = input;
  f.game.runDisplayFrame = () => assert.fail('paused raw frames must never enter display input processing');
  let rendered = 0;
  f.game.observeEnvironmentLoad = () => {}; f.game.renderGameplay = () => { rendered++; }; f.game.updateHostedCompletion = () => {};
  f.game.runHostedFlatFrame = method('runHostedFlatFrame', { document: f.doc });
  await f.game.pause('round5_pause');
  for (let n = 0; n < 10; n++) f.game.runHostedFlatFrame(f.graph, 1);
  assert.equal(rendered, 10); assert.equal(f.graph.cv.running, true);
  assert.deepEqual(input.captureBodyMetrics(), before);
});

test('hidden, standalone, XR and ending Pause preserve native stop behavior', async () => {
  for (const options of [{ hidden: true }, { hosted: false }, { inputKind: 'xr' }, { ending: true }]) {
    const f = pauseHarness(options); if (options.ending) f.game.hostedPlayEnding = true;
    await f.game.pause(); assert.equal(f.graph.cv.running, false);
    assert.ok(f.events.includes('video.pause')); assert.ok(f.events.includes('private.detach'));
  }
});

test('actual native gesture method is scoped to visible hosted flat webcam Play and calls only existing Pause', t => {
  const input = calibrated(t), calls = [], doc = { hidden: false };
  const session = { purpose: 'play', state: 'playing' }, game = { hostedFlat: {}, sessionInputKind: 'camera', sessionGeneration: 1,
    graph: { input, cv: { running: true }, gameplay: { getSnapshot: () => ({ session }) } },
    pause: async reason => { calls.push(reason); }, handleError: error => { throw error; } };
  game.update = method('updateWebcamPauseHold', { document: doc, createWebcamPauseHold });
  const metrics = input.captureBodyMetrics();
  for (const denied of ['hidden', 'xr', 'countdown', 'paused_manual', 'preparing', 'menu', 'cvStopped', 'standalone', 'visual_test']) {
    doc.hidden = denied === 'hidden'; game.sessionInputKind = denied === 'xr' ? 'xr' : 'camera';
    game.hostedFlat = denied === 'standalone' ? null : { preparing: denied === 'preparing' };
    game.menuOpen = denied === 'menu'; game.graph.cv.running = denied !== 'cvStopped';
    session.state = ['countdown', 'paused_manual'].includes(denied) ? denied : 'playing';
    session.purpose = denied === 'visual_test' ? 'visual_test' : 'play';
    for (let now = 2100; now <= 5000; now += 100) { input.processPoseSample(frame(now)); game.update(game.graph, now); }
    assert.deepEqual(calls, [], denied);
  }
  doc.hidden = false; game.hostedFlat = {}; game.menuOpen = false; game.graph.cv.running = true; session.purpose = 'play';
  for (let now = 5100; now <= 8000; now += 100) { input.processPoseSample(frame(now)); game.update(game.graph, now); }
  assert.deepEqual(calls, ['tpose']); assert.deepEqual(input.captureBodyMetrics(), metrics);
});

test('capture-disabled real native T-pose reaches actual Root Pause without replacing metrics or calibration ID',async t=>{
  const f=pauseHarness(),input=calibrated(t),game=f.game;
  f.graph.input=input;
  Object.assign(game,{menuOpen:false,handleError:error=>{throw error;}});
  game.updateWebcamPauseHold=method('updateWebcamPauseHold',{document:f.doc,createWebcamPauseHold});
  const metrics=input.captureBodyMetrics(),id=input.getSnapshot().calibration.calibrationId;
  for(let now=2100;now<=6000;now+=100){
    input.processPoseSample(frame(now));
    game.updateWebcamPauseHold(f.graph,now);
    await Promise.resolve();
  }
  assert.equal(f.session.state,'paused_manual');
  assert.deepEqual(f.events,['loop.stop',['pause','tpose'],'audio.pause'],'one hold invokes the actual Root Pause once');
  assert.equal(f.graph.cv.running,true,'same hosted raw feed remains live');
  assert.deepEqual(input.captureBodyMetrics(),metrics);
  assert.equal(input.getSnapshot().calibration.calibrationId,id);
});

test('actual runtime wrist rendering keeps flat and XR cursors in final UI above plates and hides fallback wrists', async () => {
  const runtime = await readFile(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
  const start = runtime.indexOf('  function placeWrists(dt) {'), end = runtime.indexOf('\n  /**', start);
  const renders = [], marks = [0, 1].map(() => {
    const render = { layers: [pc.LAYERID_WORLD], meshInstances: [{ material: { depthTest: true, depthWrite: true }, drawOrder: 200 }] };
    renders.push(render);
    return { rim: 1, entity: { enabled: false, findComponents: () => [render], setPosition() {}, setRotation() {}, setLocalScale() {} } };
  });
  // Actual RC2 shape: the SDK owns a custom panel layer after standard UI.
  const nativeUi = { id: 14 }, worldLayer = { id: pc.LAYERID_WORLD };
  const panel = { layers: [nativeUi.id], meshInstances: [{ drawOrder: 9 }, { drawOrder: 8 }] };
  const layerList = [12, 0, 1, 2, 4, 3].map(id => id === worldLayer.id ? worldLayer : { id }); layerList.push(nativeUi);
  const context = vm.createContext({ pc, marks, renders, selectorsVisible: true, screen: { id: 'home' }, xr: { active: false },
    app: { scene: { layers: { layerList } } }, worldLayer, beams: [], beamCount: 0,
    hands: { targets: [{ entity: { findComponents: () => [panel] } }] },
    wristLayers: new WeakMap(), device: { clientRect: { height: 1000 } }, DH: 1000, DEG: Math.PI / 180,
    cam: { getWorldTransform: () => new pc.Mat4() }, fwd: new pc.Vec3(),
    camera: { layers: layerList.map(layer => layer.id), fov: 60, screenToWorld: (_x, _y, _d, out) => out.set(0, 0, -1) },
    wrists: [{ x: 800, y: 500 }, { x: 810, y: 500 }], rayTmp: new pc.Vec3(), CAM_POS: new pc.Vec3(), CAM_ROT: new pc.Quat(),
    WRIST_DEPTH: .6, WRIST_DIAMETER: 56, armingName: null, world: { context: {} }, theme: { wrist: { update() {} } },
    placeRayCursor() { context.rayPlaced = true; } });
  vm.runInContext(`${runtime.slice(start, end)}\nplaceWrists(.016);`, context);
  for (const render of renders) {
    assert.equal(render.layers[0], nativeUi.id); assert.equal(render.meshInstances[0].drawOrder, 1000);
    assert.equal(render.meshInstances[0].material.depthTest, false);
  }
  assert.ok(marks.every(m => m.entity.enabled));
  vm.runInContext('selectorsVisible=false; placeWrists(.016);', context);
  assert.ok(marks.every(m => !m.entity.enabled), 'simulated mouse wrists are hidden too');
  vm.runInContext('selectorsVisible=true; placeWrists(.016);', context); assert.ok(marks.every(m => m.entity.enabled));
  vm.runInContext('xr.active=true; placeWrists(.016);', context); assert.equal(context.rayPlaced, true);
  for (const render of renders) { assert.equal(render.layers[0], nativeUi.id); assert.equal(render.meshInstances[0].drawOrder, 1000); assert.equal(render.meshInstances[0].material.depthTest, false); }
  // XR-first entry must not rely on a previous desktop frame to configure layers.
  context.wristLayers = new WeakMap(); context.rayPlaced = false;
  for (const render of renders) { render.layers = [pc.LAYERID_WORLD]; render.meshInstances[0].drawOrder = 200; render.meshInstances[0].material.depthTest = true; }
  vm.runInContext('placeWrists(.016);', context); assert.equal(context.rayPlaced, true);
  for (const render of renders) { assert.equal(render.layers[0], nativeUi.id); assert.equal(render.meshInstances[0].drawOrder, 1000); assert.equal(render.meshInstances[0].material.depthTest, false); }
  // A recreated public kit gets a different native layer and may use higher orders.
  context.camera.layers = context.camera.layers.filter(id => id !== nativeUi.id);
  nativeUi.id = 47; panel.layers = [nativeUi.id]; panel.meshInstances[0].drawOrder = 1900;
  context.camera.layers.push(nativeUi.id);
  // The invisible hit layer is not a painter domain even if it follows all UI.
  layerList.push({ id: 99 });
  context.hands.targets.push({ entity: { findComponents: () => [{ layers: [99], meshInstances: [{ drawOrder: 9000 }] }] } });
  vm.runInContext('placeWrists(.016);', context);
  for (const render of renders) { assert.equal(render.layers[0], nativeUi.id); assert.equal(render.meshInstances[0].drawOrder, 1901); assert.equal(render.meshInstances[0].material.depthTest, false); }
  assert.equal(panel.meshInstances[0].drawOrder, 1900, 'borrowed panel rendering is unchanged');
});

const vec = (x = 0, y = 0, z = 0) => ({ x, y, z, clone() { return vec(this.x, this.y, this.z); }, set(x, y, z) { Object.assign(this, { x, y, z }); } });
test('flat HUD cancels camera translation without moving gameplay or feedback, and unsubscribes', () => {
  const app = new EventEmitter(), position = vec(0, 1.6, 0), eye = vec(0, 1.6, 0), world = vec(0, .89, -14);
  const p = { base: vec(2, 3, -20), root: { setPosition(x, y, z) {
    this.position = typeof x === 'object' ? { x: x.x, y: x.y, z: x.z } : { x, y, z };
  } } };
  const kit = { ctx: { camera: { getPosition: () => position }, cameraPosition: eye }, menu: { app, xr: { active: false } } };
  const off = lockWebcamHud(kit, [p]);
  for (const [x, base] of [[-.25, [2, 3, -20]], [.5, [2, 3, -20]], [0, [2, 3, -20]], [.4, [4, 5, -12]]]) {
    // The final supplied base models a layout/scroll update, not a native pose injection.
    p.base.set(...base);
    position.x = x; position.y = 1.6 + x / 2; position.z = x / 3; app.emit('prerender');
    assert.deepEqual([p.base.x, p.base.y, p.base.z], base, 'camera compensation never changes supplied layout');
    assert.deepEqual(p.root.position, { x: base[0] + position.x - eye.x,
      y: base[1] + position.y - eye.y, z: base[2] + position.z - eye.z }, 'rendered root uses exact camera offset');
    assert.ok(Math.abs(p.root.position.x - position.x - base[0]) < 1e-12);
    assert.ok(Math.abs(p.root.position.y - position.y - (base[1] - eye.y)) < 1e-12);
    assert.deepEqual([world.x, world.y, world.z], [0, .89, -14]);
  }
  const lastRoot = { ...p.root.position }; app.emit('prerender');
  assert.deepEqual(p.root.position, lastRoot, 'repeated frames do not accumulate offsets');
  assert.deepEqual([p.base.x, p.base.y, p.base.z], [4, 5, -12]);
  off(); assert.equal(app.listenerCount('prerender'), 0);
  kit.menu.xr.active = true; lockWebcamHud(kit, [p]); assert.equal(app.listenerCount('prerender'), 0);
});
