// @ts-check
// Source-only driver tests: no browser, server, integration config or supplier staging.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../scripts/e2e-integration.mjs', import.meta.url), 'utf8');
test('Guest smoke selects only a live API Daily and checks Preview identity', async () => {
  const start = source.indexOf('\n    }', source.indexOf("await sameWorld('Settings remount')")) + 6;
  const selection = source.slice(start, source.indexOf('// Flow may already be selected.', start));
  const tile = { alive: true, key: 'current', playlist: { id: 'today' }, target: { live: true } };
  async function run(origin = 'api-daily', playlistId = 'today') {
    const items = [{ ...tile, key: 'old', playlist: { id: 'yesterday' } }, ...[
      { hidden: true }, { removing: true }, { disabled: true }, { alive: false }, { target: { live: false } }
    ].map(change => ({ ...tile, key: 'invalid', ...change })), tile];
    const content = { playlistOfTheDay: tile.playlist, sources: { playlistOfTheDay: origin } };
    const selected = [];
    await vm.runInNewContext(`(async () => {${selection}})()`, {
      window: { __integration: { content, round5: { kit: { items }, playlistId } } }, vrSmoke: true, flag: () => undefined,
      ev: (fn, arg) => fn(arg), J: { j: 'guest' }, must: (label, ok) => assert.ok(ok, label),
      select: key => selected.push(key), route: () => true, probe: () => ({ mode: 'menu' })
    });
    assert.deepEqual(selected, ['current']);
  }
  await run();
  await assert.rejects(run('api-review'), /exact API daily/);
  await assert.rejects(run('api-daily', 'yesterday'), /Preview matches/);
});
const swingsStart = source.indexOf('function installVrSmokeSwings(');
const driver = source.slice(swingsStart, source.indexOf('// --daily-profile:', swingsStart));
test('Round5 observes real secondary edges on both hands and rejects pause, quit or missing input', async () => {
  const start = source.indexOf('  const checkSecondaryButtons =');
  const driver = source.slice(start, source.indexOf('  const select =', start));
  async function run(expected, fault = '') {
    const events = [], buttons = { left: { secondary: false }, right: { secondary: false } };
    const session = { purpose: 'play', state: expected }, state = { run: { xr: true, exiting: false } };
    const graph = { gameplay: { getSnapshot: () => ({ session }) }, renderer: { getXrButtons: () => buttons } };
    const controller = hand => ({ updateButtonValue(key, value) {
      events.push([hand, key, value]);
      if (fault !== 'missing') buttons[hand].secondary = Boolean(value);
      if (hand === 'left' && value && fault === 'pause') session.state = 'paused_manual';
      if (!value && fault === 'quit') state.run.exiting = true;
    } });
    const window = { __xrDevice: { controllers: { left: controller('left'), right: controller('right') } },
      __integration: { game: { graph }, state, menu: { xr: { active: true } }, round5: { route: expected === 'playing' ? 'playing' : 'paused' } } };
    await vm.runInNewContext(`${driver}\ncheckSecondaryButtons(expected)`, { window, expected, inputs: [], J: { j: 'VR' },
      ev: (fn, arg) => fn(arg), sleep: async () => {}, must: (name, ok) => assert.ok(ok, name) });
    return events;
  }
  for (const state of ['playing', 'paused_manual']) assert.deepEqual(await run(state), [
    ['right', 'b-button', 1], ['right', 'b-button', 0], ['left', 'y-button', 1], ['left', 'y-button', 0]]);
  await assert.rejects(run('playing', 'missing'), /tracked b-button/);
  await assert.rejects(run('playing', 'pause'), /tracked y-button/);
  await assert.rejects(run('paused_manual', 'quit'), /b-button release/);
  const journey = source.slice(source.lastIndexOf("await checkSecondaryButtons('playing')"), source.indexOf('results preserve actual run and single XR session'));
  assert.deepEqual([...journey.matchAll(/await select\('([^']+)'\)/g)].map(m => m[1]), ['hud-pause', 'pause-resume', 'hud-pause', 'pause-exit']);
  assert.match(journey, /await checkSecondaryButtons\('paused_manual'\)/);
});

function harness() {
  let tick, render, disposed = false;
  const poses = [], quaternions = [];
  const controller = hand => ({ position: { set: (...p) => poses.push({ hand, p }) }, quaternion: { set: (...q) => quaternions.push(q) } });
  const state = { session: { state: 'playing' }, judgements: [], scorePartitions: [{ score: 0 }] };
  const chart = Object.freeze({ resolvedEvents: Object.freeze([Object.freeze({ centerTimestampMs: 1000,
    authoredBeat: Object.freeze({ type: 'note', hand: 'right', placement: 6, direction: 'up' }) })]) });
  const renderer = { describe: () => ({ feedbackTextVisible: true }), feedbackPool: [{ root: { enabled: true, name: 'native:feedback:0' }, text: 'Good' }] };
  const hud = { key: 'hud-feedback', alive: true, removing: false, hidden: true, show: 1, feedbackLabel: '', canvas: { toDataURL: () => 'data:image/png;base64,aHVk' } };
  const app = { graphicsDevice: { canvas: { toDataURL: () => 'data:image/png;base64,eHI=' } },
    on: (name, fn) => { assert.equal(name, 'postrender'); render = fn; },
    off: (name, fn) => { assert.equal(name, 'postrender'); assert.equal(fn, render); disposed = true; } };
  const calibration = Object.freeze({ cellMetres: .6, shoulderHeightM: 1.4, hitPlaneDistanceM: .9,
    facingYawRad: 0, bodyCentreM: Object.freeze({ x: 0, z: 0 }) });
  const game = Object.freeze({ xrPresentation: Object.freeze({ calibration }), graph: Object.freeze({ renderer,
    gameplay: Object.freeze({ getSnapshot: () => state }), content: Object.freeze({ getSnapshot: () => chart }),
    audio: Object.freeze({ getClockSnapshot: () => Object.freeze({ positionSeconds: 1 }) }) }) });
  const window = { __integration: { game, menu: { app }, round5: { kit: { items: [hud] } } },
    __captureVrSmokeFrame: inRender => { assert.equal(inRender, true); return { canvasPng: 'data:image/png;base64,eHI=', leftEyePng: 'data:image/png;base64,bGVmdA==', nonblackPixels: 10 }; },
    __xrDevice: { controllers: { left: controller('left'), right: controller('right') } } };
  const context = vm.createContext({ window, setInterval: (fn, ms) => { assert.equal(ms, 4); tick = fn; return 42; },
    clearInterval: timer => assert.equal(timer, 42) });
  vm.runInContext(`${driver}\ninstallVrSmokeSwings();`, context);
  return { window, state, hud, renderer, poses, quaternions, tick: () => tick(), render: () => render(), disposed: () => disposed };
}

test('existing Flow formula moves only IWER controllers using real chart/audio/calibration reads', () => {
  const h = harness(); h.tick();
  assert.deepEqual(h.poses, [{ hand: 'right', p: [.3, 1.4, -.9] }]);
  assert.ok(Math.abs(Math.hypot(...h.quaternions[0]) - 1) < 1e-12);
  assert.equal(h.window.__vrSmokeSwings.hit, null);
  h.state.session.state = 'paused_manual'; h.tick();
  assert.equal(h.poses.length, 1, 'paused ticks cannot move controllers');
});

test('score and event-matched VR feedback are independent of the hidden flat HUD', () => {
  const h = harness(), o = h.window.__vrSmokeSwings;
  h.renderer.feedbackPool[0].root.enabled = false;
  h.state.judgements.push({ eventId: 'native', result: 'hit', shadow: false });
  h.state.scorePartitions[0].score = 100; h.render();
  assert.equal(o.scoredHit.scoreDelta, 100); assert.equal(o.hit, null);
  h.renderer.feedbackPool[0].root.enabled = true; h.render();
  const hit = o.hit;
  assert.equal(hit.eventId, 'native'); assert.equal(hit.score, 100);
  assert.equal(hit.label, 'Good'); assert.equal(hit.nativeWordsVisible, true);
  assert.equal(hit.nativeWordRootsVisible, 1); assert.equal(hit.flatWordVisible, false);
  assert.equal(hit.canvasPng, 'data:image/png;base64,eHI=');
  assert.equal(hit.feedbackCanvasPng, 'data:image/png;base64,aHVk');
  h.state.scorePartitions[0].score = 200; h.render();
  assert.equal(hit.score, 100, 'first observed frame remains unchanged');
  h.window.__vrSmokeSwings.dispose(); assert.equal(h.disposed(), true);
});

test('miss, shadow, stale and unscored judgements cannot establish a scored hit', () => {
  for (const [result, shadow, score] of [['miss', false, 100], ['hit', true, 100], ['hit', false, 0]]) {
    const h = harness(); h.state.judgements.push({ eventId: 'native', result, shadow });
    h.state.scorePartitions[0].score = score; h.render();
    h.state.scorePartitions[0].score += 50; h.render();
    assert.equal(h.window.__vrSmokeSwings.scoredHit, null); assert.equal(h.window.__vrSmokeSwings.hit, null);
  }
});

test('unrelated grades cannot satisfy the hit and duplicate words remain observable', () => {
  const h = harness(); h.hud.hidden = false; h.hud.feedbackLabel = 'Great';
  h.state.judgements.push({ eventId: 'note', result: 'hit' }); h.state.scorePartitions[0].score = 100; h.render();
  assert.equal(h.window.__vrSmokeSwings.hit, null);
  h.renderer.feedbackPool.push({ root: { enabled: true, name: 'note:feedback:0' }, text: 'Great' }); h.render();
  assert.equal(h.window.__vrSmokeSwings.hit.flatWordVisible, true);
  assert.equal(h.window.__vrSmokeSwings.hit.nativeWordRootsVisible, 1);
});

test('smoke is opt-in guest Flow only and preserves default journeys', () => {
  const config = source.slice(source.indexOf("const vrSmoke ="), source.indexOf('const quest2Thresholds'));
  const run = overrides => vm.runInNewContext(config, { flag: name => name === 'round5-vr-smoke' ? true : undefined,
    journeys: ['round5-first-vertical'], round5Mode: 'vr', round5PlayMode: 'flow', urlArg: 'http://built.invalid/integration.html',
    process: { env: { AEROBEAT_E2E_BROWSER_WS: 'ws://owned.invalid/browser' } }, ...overrides });
  assert.doesNotThrow(() => run({}));
  for (const overrides of [{ journeys: ['vr'] }, { journeys: ['round5-first-vertical', 'home'] }, { round5Mode: 'flat' }, { round5PlayMode: 'boxing' }]) assert.throws(() => run(overrides), /requires/);
  assert.throws(() => run({ urlArg: '' }), /no local server\/browser fallback/);
  assert.throws(() => run({ process: { env: {} } }), /no local server\/browser fallback/);
  assert.doesNotThrow(() => run({ flag: () => undefined, round5Mode: 'flat' }));
  assert.match(source, /const y4m = vrSmoke \|\| nativeBriefMenu \? null : fakeCamera\(\)/);
});

function frameHarness({ black = false, leftBlack = false, readError = false, webgl2 = true, defaultLayer = false } = {}) {
  const calls = [], canvases = [], viewport = { x: 1, y: 0, z: 2, w: 1 };
  let render, timeout, removed = 0;
  const gl = { FRAMEBUFFER: 1, FRAMEBUFFER_BINDING: 2, FRAMEBUFFER_COMPLETE: 3, RGBA: 4, UNSIGNED_BYTE: 5,
    ...(webgl2 ? { READ_FRAMEBUFFER: 6, READ_FRAMEBUFFER_BINDING: 7, PIXEL_PACK_BUFFER: 8, PIXEL_PACK_BUFFER_BINDING: 9 } : {}),
    getParameter: key => key === 9 ? 'old-pack' : 'old-read',
    bindFramebuffer: (...args) => calls.push(['bind', ...args]),
    bindBuffer: (...args) => calls.push(['pack', ...args]), checkFramebufferStatus: () => 3,
    readPixels: (x, y, w, h, format, type, out) => {
      calls.push(['read', x, y, w, h, format, type]);
      if (readError) throw new Error('read failed');
      for (let i = 0; i < out.length; i += 4) { out[i] = black || (leftBlack && (i === 4 || i === 8)) ? 0 : (i / 4 + 1) * 10; out[i + 3] = 255; }
    } };
  const app = { graphicsDevice: { gl }, xr: { active: true, session: { renderState: { baseLayer: {
    framebuffer: defaultLayer ? null : 'actual-xr', framebufferWidth: 4, framebufferHeight: 2 } } }, views: { list: [{ eye: 'left', viewport }] } },
    on: (name, fn) => { assert.equal(name, 'postrender'); render = fn; },
    off: (name, fn) => { assert.equal(name, 'postrender'); assert.equal(fn, render); removed++; } };
  const document = { createElement: name => {
    assert.equal(name, 'canvas');
    const canvas = { width: 0, height: 0, image: null, crop: null,
      getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData: image => { canvas.image = image; }, drawImage: (...args) => { canvas.crop = args; } }),
      toDataURL: () => 'data:image/png;base64,test' }; canvases.push(canvas); return canvas;
  } };
  const start = source.indexOf('function captureVrSmokeFrame('), end = source.indexOf('function installVrSmokeResumeObserver()', start);
  const capture = vm.runInNewContext(`(${source.slice(start, end).trim()})`, { window: { __integration: { menu: { app } } }, document,
    setTimeout: (fn, ms) => { assert.equal(ms, 10000); timeout = fn; return 9; }, clearTimeout: id => assert.equal(id, 9) });
  return { capture, calls, canvases, viewport, render: () => render(), timeout: () => timeout(), removed: () => removed };
}

test('XR pixels come from the public layer during postrender, flipped and cropped to the actual nonhalf viewport', async () => {
  const h = frameHarness(); const pending = h.capture();
  assert.equal(h.calls.length, 0, 'no asynchronous compositor/default Canvas read');
  h.render(); const frame = await pending;
  assert.equal(h.removed(), 1); assert.equal(frame.width, 4); assert.equal(frame.height, 2);
  assert.equal(frame.nonblackPixels, 8); assert.equal(frame.goldenApproval, false);
  assert.deepEqual(h.calls, [['bind', 6, 'actual-xr'], ['pack', 8, null], ['read', 0, 0, 4, 2, 4, 5], ['pack', 8, 'old-pack'], ['bind', 6, 'old-read']]);
  assert.deepEqual(Array.from(h.canvases[0].image.data).filter((_, i) => i % 4 === 0), [50, 60, 70, 80, 10, 20, 30, 40]);
  assert.deepEqual(h.canvases[1].crop.slice(1), [1, 1, 2, 1, 0, 0, 2, 1]);
  assert.equal(h.canvases[1].crop[0], h.canvases[0]);
});

test('XR capture rejects black/read errors and invalid viewport, restoring prior GL state even on failure', () => {
  for (const options of [{ black: true }, { leftBlack: true }, { readError: true }]) {
    const h = frameHarness(options);
    assert.throws(() => h.capture(true), options.readError ? /read failed/ : /all black/);
    assert.deepEqual(h.calls.slice(-2), [['pack', 8, 'old-pack'], ['bind', 6, 'old-read']]);
    assert.equal(h.canvases.length, 0, 'no fabricated replacement image');
  }
  const invalid = frameHarness(); invalid.viewport.x = 4;
  assert.throws(() => invalid.capture(true), /viewport outside/); assert.equal(invalid.calls.length, 0);
  const legacy = frameHarness({ webgl2: false, defaultLayer: true }); legacy.capture(true);
  assert.deepEqual(legacy.calls, [['bind', 1, null], ['read', 0, 0, 4, 2, 4, 5], ['bind', 1, 'old-read']]);
});

test('missing rendered XR frames fail and retire the one-shot listener', async () => {
  const h = frameHarness(); const pending = h.capture(); h.timeout();
  await assert.rejects(pending, /No rendered XR frame/); assert.equal(h.removed(), 1); assert.equal(h.calls.length, 0);
});

test('transient hit capture errors are surfaced once, not retried or replaced with a Canvas screenshot', () => {
  const h = harness(); let calls = 0;
  h.window.__captureVrSmokeFrame = () => { calls++; throw new Error('all black'); };
  h.state.scorePartitions[0].score = 100; h.state.judgements.push({ eventId: 'native', result: 'hit' });
  h.render(); h.render(); assert.equal(calls, 1); assert.match(h.window.__vrSmokeSwings.captureError, /all black/);
  assert.equal(h.window.__vrSmokeSwings.hit, null);
});

test('Resume observer subscribes read-only, retains bounded cause transitions and disposes without wrapping methods', () => {
  let listener, off = 0;
  const snapshot = Object.freeze({ session: Object.freeze({ state: 'playing', timestampMs: 10 }) });
  const gameplay = Object.freeze({ getSnapshot: () => snapshot, subscribe: fn => { listener = fn; return () => off++; } });
  const audio = Object.freeze({ getStatus: () => ({ state: 'paused' }), getClockSnapshot: () => ({ positionSeconds: 8, playing: false }) });
  const window = { __integration: { game: Object.freeze({ graph: Object.freeze({ gameplay, audio }), audioSyncPending: true }),
    round5: { route: 'playing' }, menu: { app: { xr: { session: { visibilityState: 'visible' } } } } } };
  const start = source.indexOf('function installVrSmokeResumeObserver()'), end = swingsStart;
  vm.runInNewContext(`${source.slice(start, end)}\ninstallVrSmokeResumeObserver();`, { window, document: { visibilityState: 'visible' }, performance: { now: () => 12 } });
  const o = window.__vrSmokeResumeBoundary; listener(snapshot); assert.equal(o.events.length, 1);
  listener(Object.freeze({ session: Object.freeze({ state: 'paused_manual', pauseReason: 'audio_clock_not_playing', timestampMs: 11 }) }));
  assert.equal(o.events[1].pauseReason, 'audio_clock_not_playing'); assert.equal(o.events[1].audioSyncPending, true);
  assert.ok(o.events[1].callsite.length <= 6); assert.equal(o.events[1].rayPressed, null);
  for (let i = 0; i < 40; i++) listener({ session: { state: i % 2 ? 'playing' : 'paused_manual', pauseReason: String(i) } });
  assert.equal(o.events.length, 32); assert.equal(o.truncated, true);
  assert.doesNotMatch(JSON.stringify(o.events), /positionM|quaternion|auth|token|chart/);
  o.dispose(); listener(snapshot); assert.equal(off, 1); assert.equal(o.events.length, 32);
  assert.equal(window.__integration.game.graph.gameplay, gameplay);
});

test('public Preview requires exact live selection; ruleset is checked only at calibrated gameplay', () => {
  assert.ok(source.includes("await pressPreview('preview-mode-' + round5PlayMode)"));
  assert.ok(source.includes("await pressPreview('preview-workout-cta')"));
  const start = source.indexOf('({ mode, playlist, id }) => {');
  const end = source.indexOf('}, { mode: round5PlayMode, playlist:', start) + 1;
  const p = { id: 'flow#1', key: 'preview-mode-flow', alive: true };
  const view = { modal: null, modes: [{ id: 'flow', selected: true }] };
  const round5 = { playlistId: 'daily', kit: { items: [p] }, previewSnapshot: view };
  const session = { state: 'playing', calibrationId: 'native' }, safety = { ready: true, freshCalibrationRequired: false };
  const game = { lastGameplayRulesetId: 'boxing_collider_v1', graph: { gameplay: { getSnapshot: () => ({ session, safety }) } } };
  const context = { window: { __integration: { state: { mode: 'menu' }, round5, game } } };
  const selected = vm.runInNewContext(`(${source.slice(start, end)})`, context);
  const args = { mode: 'flow', playlist: 'daily', id: p.id };
  assert.equal(selected(args), true);
  for (const change of [{ id: 'old' }, { key: 'mode-flow' }, { alive: false }, { disabled: true }, { hidden: true }, { removing: true }, { locked: true }]) {
    round5.kit.items = [{ ...p, ...change }]; assert.equal(selected(args), false);
  }
  round5.kit.items = [p]; view.modes[0].selected = false; assert.equal(selected(args), false);
  const play = source.indexOf('mode => {', source.indexOf('actual calibration reaches playing (never forced ready)'));
  const playing = vm.runInNewContext(`(${source.slice(play, source.indexOf('}, round5PlayMode, 120000)', play) + 1)})`, context);
  assert.equal(playing('flow'), false); assert.equal(playing('boxing'), true);
  game.lastGameplayRulesetId = 'flow_colliders_v1'; assert.equal(playing('flow'), true);
  safety.ready = false; assert.equal(playing('flow'), false);
});

test('early entry uses existing raw XR capture before sameWorld/probe and never invents missing Flow cue', async () => {
  const wait = source.indexOf('actual calibration reaches playing (never forced ready)');
  const start = source.indexOf('async () => {\n        const frame = await window.__captureVrSmokeFrame()', wait);
  const end = source.indexOf('\n      });', start) + 8;
  const sameWorld = source.indexOf("await sameWorld('hosted gameplay'", wait);
  assert.ok(start > wait && end < sameWorld);
  const body = source.slice(start, end);
  assert.doesNotMatch(body, /\.setTransition|\.renderGameplay|\.update\(|setTimeout|setInterval/);
  let captured = 0;
  const renderer = { transitionCueTimeline: { cues: [] }, transitionSign: null };
  const game = { graph: { renderer, gameplay: { getSnapshot: () => ({ session: { state: 'playing' } }) },
    audio: { getClockSnapshot: () => ({ positionSeconds: .17 }) } }, presentedAuthoredTransitions: null };
  const window = { __integration: { game }, __captureVrSmokeFrame: async () => { captured++; return { canvasPng: 'actual-full', leftEyePng: 'actual-eye', candidate: true }; } };
  const capture = vm.runInNewContext(`(${body})`, { window });
  const missing = await capture();
  assert.equal(captured, 1); assert.equal(missing.canvasPng, 'actual-full'); assert.equal(missing.leftEyePng, 'actual-eye');
  assert.equal(missing.nativeCue.preparedInitialFlow, null); assert.equal(missing.nativeCue.rendererInitialFlow, false);
  assert.equal(missing.nativeCue.activeKind, null); assert.equal(missing.nativeCue.signEnabled, false);
  const cue = Object.freeze({ kind: 'flow', startMs: 0, endMs: 2400 });
  game.presentedAuthoredTransitions = { timeline: { cues: [cue] } }; renderer.transitionCueTimeline.cues = [cue];
  renderer.transitionSign = { root: { enabled: true }, active: { cue, phase: .2 } };
  const actual = await capture();
  assert.equal(actual.nativeCue.preparedInitialFlow, true); assert.equal(actual.nativeCue.rendererInitialFlow, true);
  assert.equal(actual.nativeCue.activeKind, 'flow'); assert.equal(actual.nativeCue.activePhase, .2);
  assert.equal(actual.nativeCue.audioSecondsAfterReadback, .17);
  for (const name of ['playing-entry-canvas.png', 'playing-entry-left-eye.png', 'playing-entry-frame.json']) assert.ok(source.includes(name));
});

test('opt-in never calls camera fixture generation; default still calls its original helper', () => {
  const start = source.indexOf('const y4m =');
  const declaration = source.slice(start, source.indexOf(';', start) + 1);
  let calls = 0;
  const evaluate = (vrSmoke, nativeBriefMenu = false) => vm.runInNewContext(`${declaration}\ny4m`, { vrSmoke, nativeBriefMenu,
    fakeCamera: () => { calls++; if (vrSmoke || nativeBriefMenu) throw new Error('camera must not run in VR-only checks'); return 'existing-default-fixture'; } });
  assert.equal(evaluate(true), null); assert.equal(calls, 0);
  assert.equal(evaluate(false, true), null); assert.equal(calls, 0);
  assert.equal(evaluate(false), 'existing-default-fixture'); assert.equal(calls, 1);
});

test('smoke keeps genuine input, no writes/mocks, current Results and candidate-only capture boundary', () => {
  const smoke = source.slice(source.indexOf('    if (vrSmoke) {\n      const native'), source.indexOf("    if (process.argv.includes('--round5-between')) {", source.indexOf('    if (vrSmoke) {\n      const native')));
  assert.match(smoke, /await ev\(installVrSmokeSwings\)/);
  assert.match(smoke, /await select\('pause-resume'\)/);
  const gameplay = readFileSync(new URL('../src/integration/gameplay-v2.js', import.meta.url), 'utf8');
  assert.ok(gameplay.includes("resume: control('Resume'"));
  assert.ok(gameplay.includes("named(host, 'exitWorkout', 'end')"));
  assert.ok(gameplay.includes('present(createResultsScreen,'));
  assert.ok(gameplay.includes("label: 'Back Home'"));
  assert.ok(gameplay.includes("named(host, 'home')"));
  assert.ok(smoke.includes("p.key === 'results-panel' && p.alive && !p.removing && !p.hidden"));
  assert.match(smoke, /await select\('pause-exit'\)/);
  assert.doesNotMatch(smoke, /pause-quit/);
  assert.match(smoke, /await select\('results-home'\)/);
  assert.match(smoke, /Math\.abs\(still\.seconds - held\.seconds\) < \.1/);
  assert.match(smoke, /result\.end === 'stopped'/);
  assert.doesNotMatch(smoke, /result\.end === 'completed'|\['completed', 'stopped'\]\.includes\(result\.end\)/);
  assert.match(smoke, /!x\.state\.run && x\.state\.mode === 'menu' && x\.game\.graph\.audio\.getStatus\(\)\.state === 'stopped'/);
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const exit = app.slice(app.indexOf('async function exitActiveWorkout()'), app.indexOf('function endWorkout()'));
  assert.match(exit, /await stopHostedForNavigation\(run\)/);
  assert.match(exit, /songEnded\(run, "stopped", partition \?\? \{\}\)/);
  assert.match(app, /state\.lastResult = \{ purpose: run\.purpose, map: run\.map, playlist: run\.playlist, \.\.\.result/);
  assert.doesNotMatch(smoke + driver, /\.onSelect\(|\.pause\(|\.resume\(|\.setApiToken\(|forcedDifficulty|\.advance\(|\.startSession\(/);
  assert.match(source, /\['GET', 'HEAD', 'OPTIONS'\]\.includes\(route\.request\(\)\.method\(\)\)/);
  assert.match(source, /route\.abort\('blockedbyclient'\)/);
  assert.doesNotMatch(source.slice(source.indexOf('  if (vrSmoke) await context.route'), source.indexOf("  if (journey === 'quest2-legibility' || vrSmoke)")), /fulfill/);
  const ring = source.indexOf("await snapshot('setup-vr-native-ring')");
  assert.ok(ring > 0 && ring < source.indexOf('native pre-Home controller T-pose is measured and current'));
  assert.ok(ring < source.indexOf("await snapshot('setup-vr')", ring));
  assert.match(source, /v\.eye === 'left'/);
  assert.match(source, /physicalHeadset: false, candidate: true/);
  assert.match(source, /await ev\(\(\) => window\.__vrSmokeSwings\?\.dispose\(\)\)/);
  assert.match(source, /\$\{prefix\}-resume-boundary\.json/);
});
