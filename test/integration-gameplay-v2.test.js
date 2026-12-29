// @ts-check
// SOURCE ONLY: production adapters + normally installed public screens/menu-kit/Aqua.
// Synthetic host facts, canvas and menu doubles do not prove native playback or pixels.
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { portraitHudScale } from '../src/portrait-hud.js';
import { bindMenuTheme, setPalette, palette, menuMetrics, menuLayout, TEXT_MIN } from '@aerobeat/web-ui/menu-kit';
import * as aqua from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderPausedV2, renderBetweenV2, renderPlayingV2, renderResultsV2 } from '../src/integration/gameplay-v2.js';
bindMenuTheme(aqua);
const renderers = [renderPausedV2, renderBetweenV2, renderPlayingV2, renderResultsV2];
const cover = Object.freeze({ width: 640, height: 360 });
const songs = () => Array.from({ length: 8 }, (_, i) => ({ id: `host-song-${i}`, title: `Real song ${i}`, artist: `Artist ${i}`, durationSec: 120 + i, coverImage: cover }));
const base = () => ({ xr: false, busy: false, controlsBusy: false, disabled: false, playlistId: 'host-playlist', playlist: { id: 'host-playlist', name: 'Actual playlist', songs: songs() }, currentIndex: 2,
  score: 12345, positionSec: 30, durationSec: 120, volume: { music: 8, sfx: 10 }, nextSong: songs()[3], lastSong: songs()[2], nextSongIndex: 3,
  mode: 'flow', minutesSoFar: 4, hitsSoFar: 42, caloriesEstimate: 12, remainingSec: 2,
  nextReady: true, canNextSong: true, canRecalibrate: true, canRetry: true, canSkip: true, canCancel: true,
  canResume: true, canRestart: true, canEnd: true, canPlayAgain: true, canHome: true });
const freeze = obj => { if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) { Object.values(obj).forEach(freeze); Object.freeze(obj); } return obj; };
test('Playing paints a muted clock-following video in hud-song and releases it on change and exit', t => {
  const f = fixture(renderPlayingV2), videos = [], create = document.createElement;
  t.after(() => { document.createElement = create; });
  document.createElement = tag => {
    if (tag !== 'video') return create(tag);
    const media = { readyState: 0, videoWidth: 640, videoHeight: 360, currentTime: 0, paused: true, duration: 90,
      play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; },
      removeAttribute(key) { delete this[key]; }, load() { this.released = true; } };
    videos.push(media); return media;
  };
  const list = songs().map((song, i) => ({ ...song, video: `https://media.example.org/${i}.mp4` }));
  const view = { ...f.view, playlist: { ...f.view.playlist, songs: list }, playing: true };
  const images = () => f.draw('hud-song').images;
  f.screen.update(view);
  const [first] = videos;
  assert.equal(first.src, list[2].video);
  assert.ok(first.muted && first.playsInline && first.crossOrigin === 'anonymous');
  assert.deepEqual(images(), [cover]);
  first.readyState = 1; first.currentTime = 29.85; f.screen.update(view);
  assert.equal(first.currentTime, 30); assert.equal(first.paused, false);
  f.screen.update({ ...view, positionSec: 31 });
  assert.equal(first.currentTime, 30); assert.deepEqual(images(), [cover]);
  // A late first decoded frame must join the current cut, not the initial snapshot.
  first.readyState = 3;
  f.screen.update({ ...view, positionSec: 32 });
  assert.equal(images()[0], first);
  assert.equal(first.currentTime, 32);
  first.currentTime = 32.059;
  f.screen.update({ ...view, positionSec: 32.5 });
  assert.equal(first.currentTime, 32.5);
  first.currentTime = 33.059;
  f.screen.update({ ...view, positionSec: 33 });
  assert.equal(first.currentTime, 33.059);
  first.currentTime = 33.35;
  f.screen.update({ ...view, positionSec: 33.5 });
  assert.equal(first.currentTime, 33.5);
  first.currentTime = 34.15;
  f.screen.update({ ...view, positionSec: 34 });
  assert.equal(first.currentTime, 34);
  f.screen.update({ ...view, playing: false, positionSec: 12 });
  assert.equal(first.paused, true); assert.equal(first.currentTime, 12);
  f.screen.update({ ...view, positionSec: 1 });
  assert.equal(first.paused, false); assert.equal(first.currentTime, 1);
  f.screen.update({ ...view, currentIndex: 3 });
  assert.ok(first.paused && first.released && !first.src); assert.deepEqual(images(), [cover]);
  videos[1].error = {}; f.screen.update({ ...view, currentIndex: 3 });
  assert.ok(videos[1].released); assert.deepEqual(images(), [cover]);
  f.screen.update(view); f.screen.remove(); assert.ok(videos[2].released);
});

let now = 0;
mock.method(performance, 'now', () => now);
function vector(x = 0, y = 0, z = 0) {
  return { x, y, z, setCalls: [], clone() { return vector(this.x, this.y, this.z); },
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; },
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; },
    set(x, y, z) { this.setCalls.push([x, y, z]); Object.assign(this, { x, y, z }); return this; } };
}
function paintPart(p) {
  const painted = [], texts = [], images = [], arcs = [], strokes = [], fills = [], outlines = []; let shape;
  const g = new Proxy({ measureText(s) { return { width: String(s).length * 7 }; },
    fillText(s, x, y) { painted.push(String(s)); texts.push({ text: String(s), x, y, ink: this.fillStyle, font: this.font }); },
    strokeText(text, x, y) { outlines.push({ text: String(text), x, y, ink: this.strokeStyle, width: this.lineWidth, font: this.font }); },
    drawImage(img) { images.push(img); }, arc(...args) { arcs.push(args); },
    beginPath() { shape = undefined; }, roundRect(...args) { shape = args; },
    fill() { fills.push({ shape, ink: this.fillStyle }); }, fillRect(...args) { fills.push({ shape: args, ink: this.fillStyle }); },
    moveTo(...args) { strokes.push(['moveTo', ...args]); }, lineTo(...args) { strokes.push(['lineTo', ...args]); },
    stroke() { strokes.push(['stroke', this.strokeStyle]); },
    createConicGradient() { return { addColorStop() {} }; },
    createLinearGradient() { return { addColorStop() {} }; }, createRadialGradient() { return { addColorStop() {} }; } },
  { get: (obj, key) => key in obj ? obj[key] : () => {} });
  // Node has no Path2D; retain actual supplied SVG bytes in a minimal native double.
  // Diagnosis: Pause's public calibrate glyph reaches drawCalibrationIcon, whose
  // Path2D constructor is absent in Node (not an adapter or supplier defect).
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'Path2D');
  if (!prior) Object.defineProperty(globalThis, 'Path2D', { configurable: true, value: class { constructor(svg) { this.svg = svg; } } });
  try { p.draw?.(g, p.w, p.h, p); }
  finally { if (!prior) delete globalThis.Path2D; }
  return { painted, texts, images, arcs, strokes, fills, outlines };
}
function fixture(render, patch = {}, callbacks = {}, { eager = false, camera = false } = {}) {
  globalThis.innerWidth = 1600; globalThis.innerHeight = 1000;
  globalThis.document = { createElement: () => ({ getContext: () => new Proxy({ measureText: s => ({ width: String(s).length * 7 }) },
    { get: (o, key) => key in o ? o[key] : () => {} }) }) };
  const items = new Set(), calls = [], removed = [], reveals = [], disposals = [], listeners = new Set(); let serial = 0;
  const eye = vector(0, 0, 0), position = vector(0, 0, 0);
  const ctx = { cameraRotation: { x: 0, y: 0, z: 0, w: 1 }, worldAt: (x, y) => vector(x, y), rayAt(x, y) {
    const vx = (x - 800) / 1000, vy = (500 - y) / 1000, length = Math.hypot(vx, vy, 1);
    return vector(vx / length, vy / length, -1 / length);
  }, ...(camera ? { cameraPosition: eye, camera: { getPosition: () => position } } : {}) };
  const menu = { xr: { active: Boolean(patch.xr) }, hands: { targets: [] }, context: ctx,
    addTarget(name, root, options) { const target = { name, root, ...options }; this.hands.targets.push(target); return target; },
    app: { on(event, fn) { listeners.add({ event, fn }); }, off(event, fn) { for (const entry of listeners) if (entry.event === event && entry.fn === fn) listeners.delete(entry); } } };
  const snapshot = p => ({ disabled: p.disabled, label: p.label, fade: p.fade, hidden: p.hidden, output: paintPart(p) });
  const kit = { menu, ctx, items, onDispose(fn) { disposals.push(fn); },
    add(spec) {
      const p = { ...spec, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1, mats: [], redraws: 0, sets: 0,
        paints: [], redraw() { this.redraws++; if (eager) this.paints.push(snapshot(this)); },
        set(next) { this.sets++; Object.assign(this, next); },
        base: vector(spec.x, spec.y), inner: { scaleCalls: [], scale: [1, 1, 1],
          setLocalScale(x, y, z) { this.scale = [x, y, z]; this.scaleCalls.push(this.scale); } },
        root: { enabled: true, setRotation(q) { this.rotation = { ...q }; }, setLocalScale(x, y, z) { this.scale = [x, y, z]; }, positionCalls: [], position: null, setPosition(x, y, z) {
          this.position = typeof x === 'object' ? [x.x, x.y, x.z] : [x, y, z]; this.positionCalls.push(this.position);
        } } };
      if (spec.sweep) p.nativePlateMat = { setParameter(name, value) { assert.equal(name, 'uSweep'); p.sweepValue = value; } };
      if (spec.onSelect) p.target = menu.addTarget(p.id, p.root, { onSelect: spec.onSelect });
      items.add(p); if (eager) p.paints.push(snapshot(p)); return p;
    },
    remove(p) { removed.push(p); p.alive = false; items.delete(p); menu.hands.targets = menu.hands.targets.filter(t => t.name !== p.id); },
    reveal(parts, options) { reveals.push({ parts: [...parts], options }); },
  };
  Object.defineProperties(kit, { metrics: { get: () => menuMetrics(menu) }, layout: { get: () => menuLayout(menu) } });
  const actions = Object.fromEntries(['resume', 'restart', 'nextSong', 'recalibrate', 'end', 'volume', 'next', 'retry', 'skip', 'pause', 'again', 'home']
    .map(name => [name, (...args) => calls.push([name, ...args])]));
  Object.assign(actions, callbacks);
  const view = freeze({ ...base(), ...patch }), screen = render(kit, view, actions);
  const find = name => [...items].find(p => p.name === name);
  const tick = (ms = 16) => { now += ms; for (const { fn } of [...listeners]) fn(); };
  // Traverse the actual public scroll controls; never force a clipped target enabled.
  function expose(name) {
    for (let n = 0; n < 20; n++) {
      const p = find(name); assert.ok(p, name);
      const v = p.scrollViewports?.[0];
      if (!v || (!p.hidden && p.y - p.h / 2 >= v.y - .01 && p.y + p.h / 2 <= v.y + v.h + .01)) return p;
      const prefix = render === renderPausedV2 ? 'pause-body' : render === renderBetweenV2 ? 'between-body' : render === renderPlayingV2 ? 'hud' : 'results';
      const arrow = find(`${prefix}-${p.y - p.h / 2 < v.y ? 'up' : 'down'}`);
      assert.ok(arrow && !arrow.disabled, `reachable ${name}`); arrow.onSelect(arrow, 'native-test');
      for (let i = 0; i < 25; i++) tick();
    }
    assert.fail(`cannot expose ${name}`);
  }
  return { screen, kit, menu, items, calls, removed, reveals, view, find, actions, listeners, position, tick, expose,
    press(name) { const p = expose(name); if (!p.hidden && !p.disabled && !p.target?.disabled) p.onSelect?.(p, 'native-test'); },
    raw(name) { const p = find(name); assert.ok(p, name); p.onSelect?.(p, 'native-test'); },
    counts() { return new Map([...items].map(p => [p, [p.sets, p.redraws]])); },
    // Named-part drawing observes source copy even when its page is offscreen;
    // it is not a visibility assertion or a browser screenshot.
    draw(only) {
      const output = { painted: [], texts: [], images: [], arcs: [], strokes: [], fills: [], outlines: [] };
      for (const p of only ? [find(only)] : items) if (p) {
        const next = paintPart(p); for (const key of Object.keys(output)) output[key].push(...next[key]);
      }
      return output;
    },
    cleanup() { screen.remove(); disposals.forEach(fn => fn()); },
  };
}
function unchanged(f, before, predicate = () => true) {
  for (const [p, counts] of before) if (predicate(p)) assert.deepEqual([p.sets, p.redraws], counts, `redundant work: ${p.name}`);
  assert.deepEqual([...f.items], [...before.keys()], 'stable parts');
}
function guarded(f, names) {
  for (const name of names) { assert.equal(f.find(name).disabled, true, name); f.raw(name); }
  assert.deepEqual(f.calls, []);
}
const pauseActions = ['pause-resume', 'pause-restart', 'pause-next', 'pause-recalibrate', 'pause-exit'];
const audio = ['pause-audio-0-left', 'pause-audio-0-right', 'pause-audio-1-left', 'pause-audio-1-right'];

test('adapters consume actual public screens, not a parallel renderer or private/design imports', () => {
  const source = readFileSync(new URL('../src/integration/gameplay-v2.js', import.meta.url), 'utf8');
  assert.match(source, /from\s*['"]@aerobeat\/web-ui\/screens['"]/);
  for (const name of ['createPlayingScreen', 'createPauseScreen', 'createBetweenScreen', 'createResultsScreen']) assert.match(source, new RegExp(`\\b${name}\\b`));
  assert.doesNotMatch(source, /(?:from\s*|import\s*\()['"][^'"]*(?:round5-gameplay|\/src\/menu|web-ui\/src|node_modules|design\/menu-layouts)/);
  assert.doesNotMatch(source, /function\s+(?:progressBar|screen)\s*\(/, 'no old body implementation');
});

for (const xr of [false, true]) test(`${xr ? 'XR' : 'flat'} Resume replaces Pause with one non-interactive filling circle`, () => {
  const f = fixture(renderPausedV2, { xr }), old = f.find('pause-resume');
  try {
    const update = (label, progress) => f.screen.update({ ...base(), xr, busy: true, resumeCountdown: { label, progress } });
    update(null, 0);
    const circle = f.find('resume-countdown');
    assert.deepEqual([...f.items], [circle]); assert.equal(circle.target, undefined);
    assert.deepEqual(f.draw().painted, []);
    old.onSelect(old, 'stale'); assert.deepEqual(f.calls, []);
    for (const [label, progress] of [['3', .15], ['2', .5], ['1', .95]]) {
      update(label, progress);
      assert.equal(f.find('resume-countdown'), circle);
      const { painted, arcs } = f.draw();
      assert.deepEqual(painted, [label]);
      assert.ok(arcs.some(([, , , start, end]) => Math.abs(end - start - 2 * Math.PI * progress) < 1e-6));
    }
    f.screen.update({ ...base(), xr });
    assert.ok(f.find('pause-resume')); assert.equal(f.find('resume-countdown'), undefined);
  } finally { f.cleanup(); }
});

test('Pause uses public split header/song/audio parts and real host copy/artwork', () => {
  for (const xr of [false, true]) {
    const f = fixture(renderPausedV2, { xr });
    try {
      for (const name of ['pause-panel', 'pause-header', 'pause-song', ...pauseActions, 'pause-audio-0', 'pause-audio-1', ...audio]) assert.ok(f.find(name), name);
      for (const text of ['Actual playlist', 'Paused', '12,345', 'Real song 2', 'Artist 2', '0:30 / 2:00', 'Song 3 of 8', 'Resume', 'Restart song', 'Next song', 'Recalibrate', 'Exit workout', 'Music', 'SFX'])
        assert.ok(f.draw().painted.includes(text), text);
      assert.deepEqual(f.draw('pause-song').images, [cover]);
      assert.deepEqual(f.calls, []);
      for (const p of f.items) if (p.onSelect) assert.ok(p.w >= f.kit.metrics.TARGET_MIN && p.h >= f.kit.metrics.TARGET_MIN, p.name);
    } finally { f.cleanup(); }
  }
});

test('Workout Interrupted: title, one main action and End workout; webcam waits without a tap (icydw)', () => {
  for (const [kind, label] of [['vr', 'Re-enter VR'], ['ar', 'Re-enter AR'], ['webcam', 'Waiting for camera…']]) {
    const f = fixture(renderPausedV2, { xr: kind !== 'webcam', interruption: { kind }, canRejoin: kind !== 'webcam' });
    try {
      const painted = f.draw().painted;
      for (const text of ['Workout Interrupted', label, 'End workout']) assert.ok(painted.includes(text), `${kind}: ${text}`);
      for (const text of ['Actual playlist', 'Paused', 'Restart song', 'Next song', 'Recalibrate', 'Exit workout']) assert.ok(!painted.includes(text), `${kind}: no ${text}`);
      for (const name of ['pause-restart', 'pause-next', 'pause-recalibrate']) assert.equal(f.find(name), undefined, `${kind}: ${name}`);
      f.press('pause-resume'); f.press('pause-exit');
      assert.deepEqual(f.calls, kind === 'webcam' ? [['end']] : [['resume'], ['end']], kind);
    } finally { f.cleanup(); }
  }
});

test('Pause legacy actions wrap named public intents, use latest handlers and never mutate host facts', () => {
  const f = fixture(renderPausedV2);
  try {
    pauseActions.forEach(name => f.press(name));
    assert.deepEqual(f.calls, [['resume'], ['restart'], ['nextSong'], ['recalibrate'], ['end']]); f.calls.length = 0;
    f.actions.nextSong = (...args) => f.calls.push(['latest next', ...args]); f.screen.update(f.view); f.press('pause-next');
    assert.deepEqual(f.calls, [['latest next']]); assert.equal(f.view.currentIndex, 2);
  } finally { f.cleanup(); }
});

test('Pause requires strict host capabilities, clear busy/unavailable and actual handlers even for raw native callbacks', () => {
  const map = { 'pause-resume': ['canResume', 'resume'], 'pause-restart': ['canRestart', 'restart'], 'pause-next': ['canNextSong', 'nextSong'],
    'pause-recalibrate': ['canRecalibrate', 'recalibrate'], 'pause-exit': ['canEnd', 'end'] };
  for (const [name, [cap, action]] of Object.entries(map)) for (const bad of [undefined, false, 1]) {
    const f = fixture(renderPausedV2, { [cap]: bad });
    try { guarded(f, [name]); } finally { f.cleanup(); }
  }
  for (const [patch, callbacks] of [[{ busy: true }, {}], [{ unavailable: Object.fromEntries([...Object.values(map).map(x => [x[1], 'Host unavailable']), ['volume', 'Host unavailable']]) }, {}],
    [{}, Object.fromEntries([...Object.values(map).map(x => [x[1], undefined]), ['volume', undefined]])]]) {
    const f = fixture(renderPausedV2, patch, callbacks);
    try { guarded(f, [...pauseActions, ...audio]); } finally { f.cleanup(); }
  }
});

test('Music/SFX public arrows request one host step within 0..10 without local value mutation', () => {
  const f = fixture(renderPausedV2, { volume: { music: 1, sfx: 9 } });
  try {
    f.press(audio[0]); f.press(audio[3]); f.press(audio[1]); f.press(audio[2]);
    assert.deepEqual(f.calls, [['volume', 'music', 0], ['volume', 'sfx', 10], ['volume', 'music', 2], ['volume', 'sfx', 8]]);
    assert.ok(f.draw('pause-audio-0-value').painted.includes('1')); assert.ok(f.draw('pause-audio-1-value').painted.includes('9'));
    f.calls.length = 0; f.screen.update({ ...f.view, volume: { music: 0, sfx: 10 } }); guarded(f, [audio[0], audio[3]]);
    f.screen.update({ ...f.view, volume: { music: undefined, sfx: NaN } }); guarded(f, audio);
    assert.ok(!f.draw('pause-audio-0-value').painted.includes('0'));
  } finally { f.cleanup(); }
});

test('Pause complete replacement drops old metadata, preserves known zero and updates only owning public part', () => {
  const f = fixture(renderPausedV2), replacement = Object.freeze({ width: 800, height: 800 });
  try {
    let before = f.counts(); f.screen.update({ ...f.view, positionSec: 31 }); unchanged(f, before, p => p.name !== 'pause-song');
    f.screen.update({ ...f.view, score: 0, positionSec: 0, playlist: { ...f.view.playlist, songs: f.view.playlist.songs.map((s, i) => i === 2 ? { ...s, coverImage: replacement } : s) } });
    assert.deepEqual(f.draw('pause-song').images, [replacement]); assert.ok(f.draw('pause-header').painted.includes('0')); assert.ok(f.draw('pause-song').painted.includes('0:00 / 2:00'));
    f.screen.update({}); const p = f.draw(); assert.deepEqual(p.images, []);
    for (const stale of ['Actual playlist', 'Real song 2', 'Artist 2', '12,345', '0:00 / 2:00']) assert.ok(!p.painted.includes(stale), stale);
    guarded(f, [...pauseActions, ...audio]);
  } finally { f.cleanup(); }
});

test('missing actual playlist/song identities never authorize Pause or Playing', () => {
  for (const render of [renderPausedV2, renderPlayingV2]) for (const patch of [{ playlist: { ...base().playlist, id: undefined } },
    { playlist: { ...base().playlist, songs: songs().map(s => ({ ...s, id: undefined })) } }, { currentIndex: undefined }]) {
    const f = fixture(render, { ...patch, canPause: true });
    try { guarded(f, render === renderPlayingV2 ? ['hud-pause'] : pauseActions); } finally { f.cleanup(); }
  }
});

test('Between uses public song/status/stat parts and retires old phase callbacks', () => {
  const f = fixture(renderBetweenV2);
  try {
    for (const name of ['between-panel', 'between-header', 'between-song', 'between-progress', 'between-exit']) assert.ok(f.find(name), name);
    assert.equal(f.find('between-next'), undefined, 'Up Next has no Start now');
    assert.deepEqual(f.draw('between-song').images, [cover]); assert.ok(f.draw('between-song').painted.includes('Real song 3'));
    for (const caloriesEstimate of [undefined, null, -1, NaN, Infinity]) {
      f.screen.update({ ...f.view, error: 'Load failed', caloriesEstimate });
      const { painted } = f.draw();
      for (const text of ['Workout so far', 'Hits', '42', '4']) assert.ok(painted.includes(text), text);
      assert.ok(!painted.some(text => /Calories|Unavailable/.test(text)));
    }
    f.screen.update(f.view);
    assert.ok(f.draw().painted.includes('Calories (est.)'));
    f.screen.update({ ...f.view, error: 'Raw private backend failure' });
    for (const name of ['between-retry', 'between-skip', 'between-exit']) assert.ok(f.find(name), name);
    const retry = f.find('between-retry'); f.screen.update(f.view); retry.onSelect(retry, 'native-test'); assert.deepEqual(f.calls, []);
    assert.equal(new Set([...f.items].map(p => p.name)).size, f.items.size);
  } finally { f.cleanup(); }
});

test('Between explains XR tracking and gives T-pose and grip instructions only when needed', () => {
  const f = fixture(renderBetweenV2, { preparing: true, xr: true, loadingPhase: 'body-readiness', needsPose: false });
  try {
    const tracking = f.draw('between-progress').painted.join(' ');
    assert.match(tracking, /controllers/i); assert.doesNotMatch(tracking, /T-pose|body-readiness/);
    f.screen.update({ ...f.view, needsPose: true });
    assert.match(f.draw('between-progress').painted.join(' '), /T-pose.*grips/i);
  } finally { f.cleanup(); }
});

test('Between keeps moving below the next milestone during long imports and resets for retry', async () => {
  const { createSongPreparation } = await import('../src/integration/song-preparation.js');
  const f = fixture(renderBetweenV2, { preparing: true, loadingProgress: 0 });
  const bar = () => {
    const [track, fill] = f.draw('between-progress').fills;
    return fill ? fill.shape[2] / track.shape[2] : 0;
  };
  const op = createSongPreparation({ onProgress: p => f.screen.update({ ...f.view, loadingPhase: p.phase,
    loadingProgress: op.loadingProgress, loadingProgressLimit: op.loadingProgressLimit }) });
  try {
    await op.run(({ onProgress }) => {
      onProgress({ phase: 'request' });
      const first = op.loadingProgress;
      f.tick(); assert.ok(bar() > 0 && bar() < first);
      for (const phase of ['package', 'download', 'convert', 'import']) {
        const mid = bar(), limit = op.loadingProgressLimit;
        onProgress({ phase });
        assert.equal(op.loadingProgress, limit);
        assert.equal(bar(), mid);
        for (let frame = 0; frame < 11; frame++) f.tick(100);
        assert.ok(bar() > limit && bar() < op.loadingProgressLimit, phase);
        if (phase === 'download') {
          onProgress({ loadedBytes: 50, totalBytes: 100 });
          assert.ok(op.loadingProgress > limit);
          onProgress({ loadedBytes: 100 });
          f.tick(5000);
          assert.ok(bar() > op.loadingProgress && bar() < op.loadingProgressLimit);
        }
      }
      const observed = op.loadingProgress;
      for (let second = 2; second <= 74; second += 2) {
        const previous = bar();
        onProgress({ phase: 'import' });
        f.tick(2000);
        assert.ok(bar() > previous && bar() < op.loadingProgressLimit, `${second}s`);
        assert.equal(op.loadingProgress, observed);
      }
      assert.ok(!f.draw().painted.some(s => s.includes('%')));
      const previous = bar();
      onProgress({ phase: 'Preparing next song' });
      f.tick(123);
      assert.ok(bar() > previous && bar() < op.loadingProgress);
      assert.ok(bar() - previous <= 0.062, 'Batched stages must not leap across the bar in 123 ms');
      const beforeStall = bar();
      f.tick(530);
      assert.ok(bar() > beforeStall && bar() - beforeStall <= .04001, 'Bound the first paint after a blocked frame');
      f.kit.reducedMotion = true;
      f.tick(5000); assert.ok(Math.abs(bar() - op.loadingProgress) < 1e-6);
      const before = f.counts(); f.tick(5000); unchanged(f, before, () => true);
      f.kit.reducedMotion = false;
      onProgress({ phase: 'body-readiness' });
      f.tick(5000); assert.ok(Math.abs(bar() - op.loadingProgress) < 1e-6 && bar() < 1);
      f.screen.update(f.view); f.tick(); assert.equal(bar(), 0);
    });
  } finally { f.cleanup(); }
});

test('Between translates XR package and other technical phases without exposing raw tags', () => {
  const f = fixture(renderBetweenV2, { preparing: true, xr: true, loadingPhase: 'package' });
  try {
    const labels = () => f.draw('between-progress').painted;
    assert.ok(labels().includes('Opening your song') && !labels().includes('package'));
    for (const [expected, phases] of [
      ['Getting your song ready', ['Preparing song', 'Preparing next song', 'unknown-internal-phase']],
      ['Preparing your workout', ['Preparing song on server…', 'queued']],
      ['Loading your song', ['Loading saved song', 'download', 'metadata', 'acquiring']],
      ['Opening your song', ['import', 'inspecting']],
      ['Creating your moves', ['convert', 'converting', 'validating', 'persisting']],
      ['Setting your workout mode', ['Applying workout mode']],
      ['Loading your moves', ['Applying prepared chart']],
      ['Starting your workout', ['Starting workout', 'host-attach', 'xr-presentation', 'selection-settling',
        'session-start', 'camera-acquisition', 'video-readiness', 'tracking-model']],
    ]) {
      for (const loadingPhase of phases) {
        f.screen.update({ ...f.view, loadingPhase });
        const text = labels();
        assert.ok(text.includes(expected) && !text.includes(loadingPhase), loadingPhase);
      }
    }
    f.screen.update({ ...f.view, xr: false, loadingPhase: 'body-readiness' });
    assert.ok(labels().includes('Step into camera view'));
  } finally { f.cleanup(); }
});

test('Between progress uses only explicit finite0..100 percent, never bytes or timer as readiness', () => {
  const f = fixture(renderBetweenV2, { preparing: true, loadingPhase: 'download', loadedBytes: 0, totalBytes: 12345 });
  try {
    const p = f.draw('between-progress'); assert.ok(p.painted.includes('Loading your song')); assert.ok(p.painted.some(s => /\b0\b/.test(s) && s.replaceAll(',', '').includes('12345')));
    assert.ok(!p.painted.some(s => s.includes('%')));
    for (const progressPercent of [0, 25, 100]) { f.screen.update({ ...f.view, progressPercent }); assert.ok(f.draw('between-progress').painted.includes(`${progressPercent}%`)); }
    for (const progressPercent of [-1, 101, NaN, Infinity, undefined]) { f.screen.update({ ...f.view, progressPercent }); assert.ok(!f.draw('between-progress').painted.some(s => s.includes('%'))); }
    f.screen.update({ ...f.view, loadedBytes: undefined }); assert.ok(!f.draw('between-progress').painted.some(s => s.replaceAll(',', '').includes('12345')));
    assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('Up Next/loading never shows a Flow fallback note; a stray fallbackNote is ignored', () => {
  const note = "Playing in Flow — Mixed isn't ready for this song";
  const f = fixture(renderBetweenV2, { preparing: true, loadingPhase: 'download', loadedBytes: 10, totalBytes: 100, fallbackNote: note });
  try {
    assert.ok(!f.draw().painted.some(s => s.includes('Playing in Flow')) && !f.draw('between-progress').painted.some(s => s.includes('Playing in Flow')));
    assert.ok(f.draw('between-progress').painted.some(s => s.replaceAll(',', '').includes('10 / 100 bytes')));
  } finally { f.cleanup(); }
});

test('Between pending displays genuine last-observed state/time and Check/Cancel, not raw errors or fake readiness', () => {
  const f = fixture(renderBetweenV2, { preparing: true, conversionPending: true, pendingState: 'leased', pendingObservedAt: 1234, remainingSec: 5 });
  try {
    const p = f.draw().painted; assert.ok(p.includes('Server conversion pending')); assert.ok(p.some(s => s.startsWith('Last seen: leased')));
    assert.ok(!p.some(s => s.includes("Couldn't load") || s.includes('Ready') || s.includes('starting in') || s.includes('%')));
    assert.ok(f.draw('between-retry').painted.includes('Check')); assert.ok(f.draw('between-exit').painted.includes('Cancel'));
    f.press('between-retry'); f.press('between-exit'); assert.deepEqual(f.calls, [['retry'], ['end']]);
    f.calls.length = 0; f.screen.update({ ...f.view, pendingObservedAt: undefined }); assert.ok(!f.draw().painted.some(s => s.startsWith('Last seen:')));
  } finally { f.cleanup(); }
});

test('Between In Queue state: heading Up next, conversion label, queue hint and Skip/Return home (ly76e)', () => {
  const label = 'In line for AeroBeat conversion, please wait or try later', converting = 'AeroBeat conversion in progress, please wait or try later';
  const f = fixture(renderBetweenV2, { preparing: true, busy: true, loadingPhase: 'Preparing song on server…', loadingProgress: .1, notConverted: true, queueState: 'queued' });
  try {
    const p = f.draw().painted, joined = () => f.draw('between-progress').painted.join(' ');
    assert.ok(p.includes('Up next')); assert.equal(joined(), label);
    assert.ok(!p.some(s => s.includes('Not converted')) && !p.includes('In the queue') && !p.includes('Preparing your workout') && !p.some(s => s.startsWith('#') || s.startsWith('about')));
    assert.ok(f.draw('between-skip').painted.includes('Skip song')); assert.ok(f.draw('between-exit').painted.includes('Return home'));
    assert.deepEqual(f.draw('between-retry').painted, [], 'no Retry/Check in the not-converted footer');
    f.press('between-skip'); f.press('between-exit'); assert.deepEqual(f.calls, [['skip'], ['end']]);
    f.screen.update({ ...f.view, queueState: 'leased' }); assert.ok(f.draw().painted.includes('Up next')); assert.equal(joined(), `${converting} Converting now`);
    f.screen.update({ ...f.view, queueState: 'queued' });
    for (const [facts, hint] of [[{ queuePosition: 3, etaSecondsMin: 240, etaSecondsMax: 420 }, '#3 • about 4–7 min'], [{ queuePosition: 2 }, '#2 in line'],
      [{ etaSeconds: 300 }, 'about 5 min'], [{ queuePosition: 1, etaSeconds: 20 }, '#1 • about 1 min'],
      [{ queuePosition: 1, etaSecondsMin: 240, etaSecondsMax: 720, etaOverdue: false }, '#1 • about 4–12 min'],
      [{ queuePosition: 1, etaSecondsMin: 240, etaSecondsMax: 720, etaOverdue: true }, '#1 • taking longer than usual'],
      [{ etaOverdue: true, etaSeconds: 300 }, 'taking longer than usual'],
      [{ queueState: 'leased', queuePosition: 1, etaSecondsMin: 120, etaSecondsMax: 300 }, 'Converting now • about 2–5 min'],
      [{ queueState: 'leased', etaSeconds: 300, etaOverdue: true }, 'Converting now • taking longer than usual'],
      [{ queueState: 'leased', queuePosition: 1 }, 'Converting now']]) {
      f.screen.update({ ...f.view, ...facts }); assert.ok(f.draw().painted.includes(hint), `${hint}: ${f.draw().painted}`); assert.ok(f.draw().painted.includes('Up next'));
    }
    // A later poll with no times leaves none of the old ones on screen.
    f.screen.update({ ...f.view, queuePosition: 1, etaSecondsMin: 240, etaSecondsMax: 720 });
    f.screen.update({ ...f.view, queuePosition: 1, etaSecondsMin: undefined, etaSecondsMax: undefined });
    assert.ok(f.draw().painted.includes('#1 in line')); assert.ok(!f.draw().painted.some(s => s.includes('min')));
    f.screen.update({ ...f.view, queuePosition: undefined });
    assert.ok(!f.draw().painted.some(s => s.startsWith('#') || s.startsWith('about') || s.startsWith('taking')), 'no position and no times: no hint');
    f.screen.update({ ...f.view, notConverted: false, queuePosition: undefined, etaSeconds: undefined });
    assert.ok(f.draw().painted.includes('Up next'));
  } finally { f.cleanup(); }
});

test('Between offers explicit sign-in only for an authentication refusal', () => {
  const f = fixture(renderBetweenV2, { preparing: true, error: 'private', signInRequired: true });
  try {
    assert.ok(f.draw().painted.includes('Sign in to play this song.'));
    assert.ok(f.draw('between-retry').painted.includes('Sign in'));
    assert.deepEqual(f.calls, []);
    f.press('between-retry'); assert.deepEqual(f.calls, [['retry']]);
    f.screen.update({ ...f.view, signInRequired: false });
    assert.ok(f.draw('between-retry').painted.includes('Retry'));
  } finally { f.cleanup(); }
});

test('Between error uses generic copy and public Retry/Skip/Exit with strict native guards', () => {
  const f = fixture(renderBetweenV2, { error: 'Secret raw error details', remainingSec: 5 });
  try {
    const p = f.draw().painted; assert.ok(p.includes("Couldn't load the next song."));
    assert.ok(!p.some(s => s.includes('Secret raw') || s.includes('starting in') || s.includes('Starts in')));
    for (const id of ['between-retry', 'between-skip', 'between-exit']) f.press(id);
    assert.deepEqual(f.calls, [['retry'], ['skip'], ['end']]); f.calls.length = 0;
    f.screen.update({ ...f.view, controlsBusy: true }); guarded(f, ['between-retry', 'between-skip', 'between-exit']);
    f.screen.update({ ...f.view, canRetry: 1, canSkip: 1, canCancel: 1 }); guarded(f, ['between-retry', 'between-skip', 'between-exit']);
    f.screen.update({ ...f.view, unavailable: { retry: 'Unavailable', skip: 'Unavailable', end: 'Unavailable' } }); guarded(f, ['between-retry', 'between-skip', 'between-exit']);
    f.actions.retry = f.actions.skip = f.actions.end = undefined; f.screen.update(f.view); guarded(f, ['between-retry', 'between-skip', 'between-exit']);
  } finally { f.cleanup(); }
});

test('Up Next has no Start now in flat or VR, ready or loading, with a single centred Exit', () => {
  for (const patch of [{}, { xr: true }, { preparing: true }, { xr: true, preparing: true }]) {
    const f = fixture(renderBetweenV2, patch);
    try {
      assert.equal(f.find('between-next'), undefined);
      assert.ok(!f.draw().painted.includes('Start now'));
      const exit = f.find('between-exit'), panel = f.find('between-panel');
      assert.ok(exit); assert.equal(Math.round(exit.x), Math.round(panel.x));
      assert.equal([...f.items].filter(p => p.target && !/between-body-/.test(p.name)).length, 1);
    } finally { f.cleanup(); }
  }
});

test('Between full replacement preserves known zero and removes unknown song/cover/stats/progress', () => {
  const f = fixture(renderBetweenV2, { progressPercent: 42 });
  try {
    f.screen.update({ ...f.view, minutesSoFar: 0, hitsSoFar: 0, caloriesEstimate: 0 }); assert.ok(f.draw().painted.filter(s => s === '0').length >= 3);
    f.screen.update({}); const p = f.draw();
    for (const stale of ['Actual playlist', 'Real song 3', 'Artist 3', '42%', '12,345']) assert.ok(!p.painted.some(s => s.includes(stale)), stale);
    assert.deepEqual(p.images, []); assert.ok(!p.painted.some(s => s.includes('%'))); guarded(f, ['between-exit']);
  } finally { f.cleanup(); }
});

test('Between byte/percent changes repaint only public status, not unrelated song/header/stats/footer', () => {
  const f = fixture(renderBetweenV2, { preparing: true, loadingPhase: 'Downloading', loadedBytes: 0 });
  try {
    const before = f.counts(); f.screen.update({ ...f.view, loadedBytes: 12, progressPercent: 25 });
    unchanged(f, before, p => p.name !== 'between-progress'); assert.ok(f.find('between-progress').redraws > before.get(f.find('between-progress'))[1]);
  } finally { f.cleanup(); }
});

test('Between incoming index and ready countdown are display-only actual facts', () => {
  const f = fixture(renderBetweenV2, { currentIndex: 7, nextSongIndex: 1, remainingSec: 0, countdownPaused: false });
  try {
    assert.ok(f.draw('between-header').painted.some(s => s.startsWith('Song 2 of 8')));
    assert.ok(f.draw('between-progress').painted.includes('Ready · starting in 0'));
    f.screen.update({ ...f.view, nextSongIndex: undefined, remainingSec: undefined });
    assert.ok(!f.draw('between-header').painted.some(s => /Song [0-9]/.test(s))); assert.ok(!f.draw().painted.some(s => s.includes('starting in')));
    f.screen.update({ ...f.view, preparing: true }); assert.ok(!f.draw('between-progress').painted.some(s => s.includes('starting in')));
    assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('Playing model passes the nullable native multiplier unchanged, separately from combo count', () => {
  const source = readFileSync(new URL('../src/integration/gameplay-v2.js', import.meta.url), 'utf8');
  const playingModel = Function('portraitHudScale', `${source.replace(/^import .*;$/gm, '').replace(/^export /gm, '')}\nreturn playingModel;`)(portraitHudScale);
  for (const multiplier of ['x1', 'x2', 'x4', 'x8', null, undefined]) {
    const model = playingModel({ ...base(), combo: 17, multiplier }, {});
    assert.equal(model.multiplier, multiplier ?? null);
    assert.equal(model.combo, '×17', 'existing combo-count formatting is unchanged');
  }
  assert.equal(playingModel({ ...base(), combo: 8 }, {}).multiplier, null, 'never infer a multiplier from adapter combo');
});

test('Playing paints initial score, combo and multiplier on start and restart', () => {
  const f = fixture(renderPlayingV2, { score: 0, combo: 0, multiplier: 'x1' });
  try {
    const initial = ['SCORE', '0', 'Combo', '0', 'Multiplier', '1x'];
    assert.deepEqual(f.draw('hud-score').painted, initial);
    f.screen.update({ ...f.view, score: 456, combo: 7, multiplier: 'x4' });
    assert.ok(f.draw('hud-score').painted.includes('456'));
    f.screen.update(f.view);
    assert.deepEqual(f.draw('hud-score').painted, initial);
  } finally { f.cleanup(); }
});

test('Playing public HUD keeps shared score plane, host zero/combo and native signs out of this adapter', () => {
  const f = fixture(renderPlayingV2, { score: 0, combo: 0, multiplier: 'x1', level: 0, canPause: true, sign: { kind: 'turn', label: 'Turn left' } });
  try {
    for (const name of ['hud-score', 'hud-feedback', 'hud-panel', 'hud-song', 'hud-pause']) assert.ok(f.find(name), name);
    const p = f.find('hud-score'), ray = f.kit.ctx.rayAt(p.x, p.y);
    assert.ok(Math.abs(p.depth * ray.z + 20) < 1e-10);
    assert.equal(p.panel, f.find('hud-panel')); assert.equal(p.depth, p.panel.depth);
    assert.equal(p.kind, 'plate'); assert.equal(p.hudPlate, true);
    assert.equal(p.order, undefined, 'score uses the kit’s panel-relative plate ordering');
    assert.deepEqual(f.draw('hud-score').painted, ['SCORE', '0', 'Combo', '0', 'Multiplier', '1x']);
    assert.ok(!f.draw().painted.includes('Turn left')); assert.equal(f.find('hud-panel').fade, .55); assert.equal(f.find('hud-pause').fade, .6);
    assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('Playing owning-part updates, unknown level and complete withdrawal never invent or retain metadata', () => {
  const f = fixture(renderPlayingV2, { combo: 2 });
  try {
    let before = f.counts(); f.screen.update({ ...f.view, combo: 2, score: 0 }); unchanged(f, before, p => p.name !== 'hud-score');
    const latest = { ...f.view, combo: 2, score: 0, sign: { label: 'Turn right' } }; before = f.counts(); f.screen.update(latest); unchanged(f, before);
    f.screen.update({ ...latest, level: undefined }); assert.equal(f.draw('hud-song').arcs.filter(a => a[2] === 9).length, 0, 'unknown is not five empty dots');
    f.screen.update({}); assert.ok(!f.draw('hud-score').painted.includes('0')); assert.ok(!f.draw('hud-score').painted.includes('×2')); assert.deepEqual(f.draw('hud-song').images, []);
  } finally { f.cleanup(); }
});

test('Playing Pause strictly requires actual capability/handler, rejects raw busy/unavailable and late callbacks', () => {
  const f = fixture(renderPlayingV2, { canPause: true });
  try {
    f.press('hud-pause'); assert.deepEqual(f.calls, [['pause']]); f.calls.length = 0;
    for (const patch of [{ canPause: undefined }, { canPause: 1 }, { busy: true }, { unavailable: { pause: 'Unavailable' } }]) { f.screen.update({ ...f.view, ...patch }); guarded(f, ['hud-pause']); }
    f.actions.pause = undefined; f.screen.update(f.view); guarded(f, ['hud-pause']);
    const p = f.find('hud-pause'); f.screen.remove(); p.onSelect(p, 'native-test'); assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('webcam Boxing sends scored punches to the matching visible word', async () => {
  const { projectHostedGameplayFeedback } = await import('../src/gameplay-frame-effects.js');
  const { createSessionTargetIndex } = await import('../src/session-render-projection.js');
  for (const [hand, tier] of [['right', 'great'], ['left', 'good'], ['right', 'miss']]) {
    const index = createSessionTargetIndex([{ eventId: 'p', beatCenterMs: 1000, authoredBeat: { type: `straight_${hand}` } }]);
    const feedback = projectHostedGameplayFeedback({ session: { purpose: 'play' }, judgements: [{ eventId: 'p',
      sessionPurpose: 'play', shadow: false, committedTimelinePositionMs: 1000, result: tier === 'miss' ? 'miss' : 'hit', tier }] }, 1050, false, index);
    const f = fixture(renderPlayingV2, { xr: false, feedback });
    try {
      assert.equal(f.find('hud-feedback').hidden, hand !== 'left');
      assert.equal(f.find('hud-feedback-right').hidden, hand !== 'right');
      assert.ok(f.draw(hand === 'right' ? 'hud-feedback-right' : 'hud-feedback').texts.some(t => t.text.toLowerCase() === tier));
    } finally { f.cleanup(); }
  }
});

test('feedback remains an unselectable unplated public word with actual host tone/outline', () => {
  for (const [label, ink] of [['Miss', palette.mutedText], ['Good', palette.text], ['Host grade', palette.highlight]]) {
    const f = fixture(renderPlayingV2, { feedback: { label, ageSec: 0 } }, {}, { eager: true });
    try {
      const p = f.find('hud-feedback'), out = f.draw(p.name);
      assert.equal(p.kind, 'plate'); assert.equal(p.noMat, true); assert.equal(p.hudPlate, true); assert.equal(p.order, 21);
      assert.equal(p.onSelect, undefined); assert.equal(p.target, undefined); assert.equal(p.hidden, false); assert.equal(p.fade, 1);
      assert.equal(out.fills.length, 0); assert.ok(out.texts.some(t => t.text === label && t.ink === ink && /^800 84px /.test(t.font)));
      assert.ok(out.outlines.some(t => t.text === label && t.ink === palette.panelFill && t.width >= 12)); assert.deepEqual(f.calls, []);
    } finally { f.cleanup(); }
  }
});

test('feedback age stays host-owned: exact pop/fade, same word restart and age-only changes never redraw', () => {
  const f = fixture(renderPlayingV2, { feedback: { label: 'Native word', ageSec: 0 } });
  try {
    const p = f.find('hud-feedback');
    for (const ageSec of [0, .06, .12, .3, .4, .5, 0]) {
      const before = f.counts(); f.screen.update({ ...f.view, feedback: { label: 'Native word', ageSec } }); unchanged(f, before);
      const active = ageSec < .5; assert.equal(p.hidden, !active);
      assert.ok(Math.abs(p.fade - (!active ? 0 : ageSec < .3 ? 1 : 1 - (ageSec - .3) / .2)) < 1e-10);
      if (active) { const k = Math.min(1, ageSec / .12), c = 1.70158, expected = .6 + .4 * (1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2);
        assert.ok(Math.abs(p.inner.scale[0] - expected) < 1e-10); assert.ok(Math.abs(p.inner.scale[1] - expected) < 1e-10); assert.equal(p.inner.scale[2], 1); }
    }
    const before = f.counts(); f.screen.update({ ...f.view, feedback: { label: 'Different host word', ageSec: 0 } });
    unchanged(f, before, item => item !== p); assert.equal(p.redraws - before.get(p)[1], 1);
    const inert = [p.hidden, p.fade, [...p.inner.scale], p.inner.scaleCalls.length, p.root.positionCalls.length, p.redraws];
    f.screen.remove(); f.screen.update({ ...f.view, feedback: { label: 'Late word', ageSec: .06 } });
    assert.deepEqual([p.hidden, p.fade, p.inner.scale, p.inner.scaleCalls.length, p.root.positionCalls.length, p.redraws], inert); assert.equal(f.listeners.size, 0);
  } finally { f.cleanup(); }
});

test('missing/invalid/expired feedback never invents age or grade; withdrawal hides the old event', () => {
  for (const feedback of [undefined, { label: 'Host word' }, { label: 'Host word', ageSec: -1 }, { label: 'Host word', ageSec: NaN },
    { label: 'Host word', ageSec: Infinity }, { label: 'Host word', ageSec: .5 }, { label: '', ageSec: 0 }, { label: 42, ageSec: 0 }]) {
    const f = fixture(renderPlayingV2, { feedback });
    try { const p = f.find('hud-feedback'); assert.equal(p.hidden, true); assert.equal(p.fade, 0); } finally { f.cleanup(); }
  }
  const f = fixture(renderPlayingV2, { feedback: { label: 'Host word', ageSec: .12 } });
  try { f.screen.update({}); assert.equal(f.find('hud-feedback').hidden, true); assert.equal(f.find('hud-feedback').fade, 0); assert.ok(!f.draw().painted.includes('Host word')); } finally { f.cleanup(); }
});

test('webcam Pause stays at the same screen point after each PlayCanvas layout and camera update', () => {
  const f = fixture(renderPlayingV2, { canPause: true }, {}, { camera: true });
  try {
    const pause = f.find('hud-pause');
    for (const [x, y] of [[.2, -.1], [-.3, .15]]) {
      f.position.set(x, y, 0);
      pause.root.setPosition(pause.base); // menu-kit writes design coordinates on app update
      for (const { event, fn } of f.listeners) if (event === 'prerender') fn();
      const [px, py] = pause.root.position;
      assert.ok(Math.abs(px - x - pause.base.x) < 1e-9 && Math.abs(py - y - pause.base.y) < 1e-9,
        'Pause must not drift with the webcam camera');
    }
  } finally { f.cleanup(); }
});

test('all left webcam Playing parts retain design bases while intentional world feedback is untouched', () => {
  const f = fixture(renderPlayingV2, { canPause: true }, {}, { camera: true });
  try {
    const initial = new Map(f.screen.parts.map(p => [p, [p.base.x, p.base.y, p.base.z]]));
    const feedback = f.find('hud-feedback'), feedbackRoot = feedback.root.position;
    f.position.set(.2, -.1, .3); f.tick();
    assert.deepEqual(feedback.root.position, feedbackRoot, 'world feedback receives no camera compensation');
    assert.deepEqual([feedback.base.x, feedback.base.y, feedback.base.z], initial.get(feedback));
    for (const p of f.screen.parts.filter(p => p.name !== 'hud-feedback' && p.name !== 'hud-feedback-right')) {
      assert.deepEqual([p.base.x, p.base.y, p.base.z], initial.get(p), `${p.name} retains public design coordinates`);
      assert.deepEqual(p.root.position, [p.base.x + .2, p.base.y - .1, p.base.z + .3], `${p.name} uses camera projection compensation`);
    }
    const song = f.find('hud-song');
    song.base.set(song.base.x, song.base.y - 90, song.base.z); // Synthetic next layout base, not a camera/tracking sample.
    f.tick(); assert.deepEqual(song.root.position, [song.base.x + .2, song.base.y - .1, song.base.z + .3]);
    f.tick(); assert.deepEqual(song.root.position, [song.base.x + .2, song.base.y - .1, song.base.z + .3], 'no accumulated nose transform');
    f.press('hud-pause'); assert.deepEqual(f.calls, [['pause']]);
    f.screen.remove(); assert.equal(f.listeners.size, 0);
  } finally { f.cleanup(); }
});

test('whole webcam Playing refreshes the part set after actual public body replacement', () => {
  const f = fixture(renderPlayingV2, {}, {}, { camera: true });
  try {
    f.position.set(.2, -.1, .3); f.tick(); const old = new Set(f.screen.parts);
    globalThis.innerWidth = 375; globalThis.innerHeight = 812; f.screen.update(f.view);
    assert.ok(f.screen.parts.every(p => !old.has(p)), 'actual public responsive body is replaced');
    const current = new Map(f.screen.parts.map(p => [p, [p.base.x, p.base.y, p.base.z]]));
    const feedback = f.find('hud-feedback'), feedbackRoot = feedback.root.position;
    f.position.set(-.4, .3, -.2); f.tick();
    assert.deepEqual(feedback.root.position, feedbackRoot, 'replacement world feedback remains excluded');
    assert.deepEqual([feedback.base.x, feedback.base.y, feedback.base.z], current.get(feedback));
    for (const p of f.screen.parts.filter(p => p.name !== 'hud-feedback' && p.name !== 'hud-feedback-right')) {
      assert.deepEqual([p.base.x, p.base.y, p.base.z], current.get(p), p.name);
      assert.deepEqual(p.root.position, [p.base.x - .4, p.base.y + .3, p.base.z - .2], p.name);
    }
    assert.equal([...f.listeners].filter(l => l.event === 'prerender').length, 1, 'one current camera owner');
    f.screen.remove(); assert.equal(f.listeners.size, 0);
  } finally { f.cleanup(); }
});

test('pointer workouts offer Pause without a camera pose instruction', () => {
  for (const pointerMode of ['mouse', 'touch']) {
    const f = fixture(renderPlayingV2, { canPause: true, pointerMode });
    try {
      assert.ok(f.draw('hud-pause').painted.includes('Pause'));
      f.press('hud-pause'); assert.deepEqual(f.calls, [['pause']]);
    } finally { f.cleanup(); }
  }
});

test('webcam Playing uses public pause caption with actual hold percentage, keeps mouse Pause and no local hold clock', () => {
  const f = fixture(renderPlayingV2, { canPause: true, pauseHoldProgress: .5 });
  try {
    assert.ok(f.draw('hud-pause').painted.includes('Hold T-pose to pause · 50%'));
    assert.equal(f.find('hud-pause').gestureHold, .5);
    f.press('hud-pause'); assert.deepEqual(f.calls, [['pause']]);
    f.screen.update({ ...f.view, pauseHoldProgress: undefined });
    assert.ok(f.draw('hud-pause').painted.includes('Hold T-pose to pause'));
    assert.ok(!f.draw('hud-pause').painted.some(s => s.includes('%')));
    const vr = fixture(renderPlayingV2, { xr: true, canPause: true, pauseHoldProgress: 0 });
    try {
      const hint = vr.find('hud-pause');
      assert.equal(hint.target, undefined);
      assert.ok(vr.draw('hud-pause').painted.includes('Click stick to pause'));
      assert.equal(hint.gestureHold, 0);
      vr.screen.update({ ...vr.view, pauseHoldProgress: .5 });
      assert.equal(hint.gestureHold, .5);
      vr.screen.update({ ...vr.view, pauseHoldProgress: 0 });
      assert.equal(hint.gestureHold, 0);
    } finally { vr.cleanup(); }
  } finally { f.cleanup(); }
});

test('public native locks require explicit false, not missing busy/disabled facts', () => {
  for (const [render, action, lock] of [[renderPausedV2, 'pause-resume', 'busy'], [renderPlayingV2, 'hud-pause', 'busy'], [renderBetweenV2, 'between-exit', 'controlsBusy']]) {
    for (const patch of [{ [lock]: undefined }, { disabled: undefined }, { disabled: true }]) {
      const f = fixture(render, { canPause: true, ...patch });
      try { guarded(f, [action]); } finally { f.cleanup(); }
    }
  }
});

test('Between cancellable preparation distinguishes actual controls lock from in-flight work', () => {
  const f = fixture(renderBetweenV2, { preparing: true, busy: true, controlsBusy: false });
  try {
    f.press('between-exit'); assert.deepEqual(f.calls, [['end']]); f.calls.length = 0;
    f.screen.update({ ...f.view, controlsBusy: true }); guarded(f, ['between-exit']);
    f.screen.update({ ...f.view, canCancel: 1 }); guarded(f, ['between-exit']);
    f.screen.update({ ...f.view, error: 'Actual error', controlsBusy: false });
    f.press('between-skip'); f.press('between-exit'); assert.deepEqual(f.calls, [['skip'], ['end']]);
  } finally { f.cleanup(); }
});

test('Results uses public stat parts, only Play again/Home, genuine signed score and no legacy Test body', () => {
  for (const total of [1, 3]) {
    const f = fixture(renderResultsV2, { title: 'Actual result', end: 'stopped', score: 0, hits: 0, misses: 4, total, completedCount: 1, friendLine: 'Real friend line' });
    try {
      for (const name of ['results-panel', 'results-title', 'results-status', 'play-again', 'results-home']) assert.ok(f.find(name), name);
      assert.equal(f.find('results-test'), undefined); assert.equal(f.find('results-again'), undefined); assert.deepEqual(f.draw().images, [], 'public Results has no artwork contract');
      for (const label of ['Actual result', 'Stopped', 'Score', '0', 'Real friend line', 'Play again']) assert.ok(f.draw().painted.includes(label), label);
      f.press('play-again'); f.press('results-home'); assert.deepEqual(f.calls, [['again'], ['home']]);
      f.screen.update({ ...f.view, score: -12 }); assert.ok(f.draw().painted.includes('-12'), 'real signed result is retained');
    } finally { f.cleanup(); }
  }
});

test('Results capabilities/actual playlist and raw native guards are fail-closed; full replacement removes old summary', () => {
  const f = fixture(renderResultsV2, { title: 'Old result', score: 123 });
  try {
    for (const bad of [undefined, false, 1]) {
      f.screen.update({ ...f.view, canPlayAgain: bad, canHome: bad }); guarded(f, ['play-again', 'results-home']);
    }
    f.screen.update({ ...f.view, playlistId: undefined }); guarded(f, ['play-again']);
    for (const patch of [{ busy: true }, { unavailable: { again: 'Unavailable', home: 'Unavailable' } }]) { f.screen.update({ ...f.view, ...patch }); guarded(f, ['play-again', 'results-home']); }
    f.actions.again = f.actions.home = undefined; f.screen.update(f.view); guarded(f, ['play-again', 'results-home']);
    const old = f.find('play-again'); f.screen.update({}); old.onSelect(old, 'native-test');
    assert.ok(!f.draw().painted.includes('Old result')); assert.ok(!f.draw().painted.includes('123')); assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

const playlistWorkout = songs => ({ name: 'Harbour Sprint', seconds: 554, score: 829050, accuracy: 92.6, grade: 'A',
  maxCombo: 214, hits: 900, misses: 70, calories: 118, bombs: 0, walls: 2, perfect: false, feverShare: .6, feverAward: true,
  songs: Array.from({ length: songs }, (_, i) => ({ title: `Song ${i + 1}`, artist: `Artist ${i + 1}`, seconds: 220, accuracy: 90 + i,
    score: 200000 + i, grade: 'A', hits: 200, misses: 20, maxCombo: 50, bombs: 0, walls: i === 1 ? 2 : 0, feverShare: .6, keptFever: i === 0,
    feverIntervals: [[0, .6]], partial: i === 3, playedSeconds: i === 3 ? 72 : 220, cover: null })),
  modifiers: [{ name: 'Faster song', note: 'Played at 1.25× speed', multiplier: 1.08 }], multiplier: 1.08 });

test('Playlist Results: only a confirmed full run says Complete when skipped songs have no row', () => {
  for (const xr of [false, true]) for (const complete of [false, undefined, true]) {
    const f = fixture(renderResultsV2, { xr, title: 'Harbour Sprint', end: 'completed', workout: { ...playlistWorkout(1), complete } });
    try {
      const painted = f.draw().painted;
      assert.equal(painted.includes('PLAYLIST COMPLETE'), complete === true);
      assert.equal(painted.includes('PARTIAL PLAYLIST'), complete !== true);
    } finally { f.cleanup(); }
  }
});

test('Playlist Complete: two panels, Home, song details, partial/hazard tags, modifiers after the songs', () => {
  for (const xr of [false, true]) {
    const f = fixture(renderResultsV2, { xr, title: 'Harbour Sprint', end: 'completed', score: 829050, total: 4, completedCount: 3, workout: playlistWorkout(4) });
    try {
      for (const name of ['results-grade-panel', 'results-list-panel', 'results-ring', 'results-facts', 'results-home',
        'results-song-0', 'results-song-3', 'results-mods-title', 'results-mod-0', 'results-mods-total']) assert.ok(f.find(name), name);
      for (const gone of ['results-review', 'results-panel', 'play-again', 'results-stats-0', 'results-workout-stats']) assert.equal(f.find(gone), undefined, gone);
      const grade = f.find('results-grade-panel'), list = f.find('results-list-panel');
      assert.ok(grade.x < list.x, 'grade panel sits left of the list');
      assert.equal(list.frontFacing, true, 'the list faces the athlete');
      const painted = f.draw().painted;
      for (const text of ['PARTIAL PLAYLIST', 'Harbour Sprint', '4 songs', 'Time', '9:14', 'Best combo', 'Est. kcal', 'Bombs / walls hit', '0 / 2',
        'Song 1', 'Artist 1 · 3:40', 'Hit 2 walls', 'Partial · 1:12 of 3:40', 'Modifiers that affected your score', 'Faster song', '×1.08', 'Total multiplier'])
        assert.ok(painted.includes(text), text);
      for (const text of ['Total points', 'Your playlist', 'Review', 'Summary', 'Play again']) assert.ok(!painted.includes(text), `no ${text}`);
      for (const text of ['Hits', 'Misses', 'Best combo', 'Bombs', 'Walls', 'Fever']) assert.ok(f.draw('results-song-1').painted.includes(text), text);
      f.press('results-home'); assert.deepEqual(f.calls, [['home']]);
    } finally { f.cleanup(); }
  }
});

test('Playlist Complete staggers rows without repainting them; leaving stops the ticker', () => {
  for (const xr of [false, true]) {
    const workout = playlistWorkout(4);
    const f = fixture(renderResultsV2, { xr, title: workout.name, end: 'completed', total: 4, completedCount: 3, workout });
    try {
      const rows = workout.songs.map((_, i) => f.find(`results-song-${i}`));
      const paints = rows.map(row => row.redraws);
      const fill = f.find('results-ring-fill');
      assert.equal(fill.sweepValue, 0);
      f.tick(); f.tick(250);
      assert.ok(fill.sweepValue > 0 && fill.sweepValue < 1);
      assert.deepEqual(rows.map(row => row.fade), [1, 0, 0, 0]);
      assert.deepEqual(rows.map(row => row.redraws), paints);
      f.tick(10000);
      assert.equal(fill.hidden, true, 'Fever award replaces the animated sweep');
      assert.ok(f.draw('results-accuracy').painted.includes('92.6%'));
      assert.equal(f.find('results-song-3').baseFade, 1);
      assert.deepEqual(rows.map(row => row.redraws), paints);
      f.press('results-home'); assert.deepEqual(f.calls, [['home']]);
    } finally { f.cleanup(); }
    assert.equal(f.listeners.size, 0);
  }
});

test('Playlist Complete can leave during the first song reveal', () => {
  for (const xr of [false, true]) {
    const workout = playlistWorkout(4);
    const f = fixture(renderResultsV2, { xr, title: workout.name, end: 'completed', total: 4, completedCount: 3, workout });
    const ring = f.find('results-ring');
    try {
      f.tick(); f.tick(100);
      assert.equal(f.find('results-song-3').baseFade, 0);
      f.press('results-home'); assert.deepEqual(f.calls, [['home']]);
    } finally { f.cleanup(); }
    const paints = ring.redraws;
    f.tick(10000);
    assert.equal(ring.redraws, paints); assert.equal(f.listeners.size, 0);
  }
});

test('Playlist Review distinguishes unavailable Fever from a measured zero', () => {
  const workout = playlistWorkout(3);
  Object.assign(workout.songs[1], { feverShare: 0, feverIntervals: [] });
  Object.assign(workout.songs[2], { feverShare: null, feverIntervals: null });
  const f = fixture(renderResultsV2, { title: workout.name, end: 'completed', total: 3, completedCount: 3, workout });
  try {
    for (const [i, value] of ['60%', '0%', '—'].entries()) {
      const { painted } = f.draw(`results-song-${i}`);
      assert.ok(painted.includes('Fever') && painted.includes(value), value);
    }
  } finally { f.cleanup(); }
});

test('Playlist Complete for one song has no empty list area or pager', () => {
  const f = fixture(renderResultsV2, { title: 'Solo', end: 'completed', score: 116500, total: 1, completedCount: 1, workout: { ...playlistWorkout(1), modifiers: [] } });
  try {
    const list = f.find('results-list-panel'), song = f.find('results-song-0'), home = f.find('results-home');
    assert.equal(f.find('results-up'), undefined); assert.equal(f.find('results-down'), undefined);
    assert.ok(list.h < f.kit.layout.centre.h * .7, `compact list panel: ${list.h}`);
    assert.ok(home.y - (song.y + song.h / 2) < 120, 'buttons sit right under the song');
    for (const text of ['Best combo', 'Hits', 'Misses']) assert.ok(f.draw('results-song-0').painted.includes(text), text);
  } finally { f.cleanup(); }
});

test('public text/target roles retain live profile floors in Light/Dark', () => {
  try { for (const color of ['light', 'dark']) { setPalette(color);
    for (const render of renderers) for (const xr of [false, true]) {
      const f = fixture(render, { xr });
      try {
        for (const p of f.items) if (p.onSelect) assert.ok(p.w >= f.kit.metrics.TARGET_MIN && p.h >= f.kit.metrics.TARGET_MIN, p.name);
        for (const t of f.draw().texts) if (t.text) assert.ok(Number(/([\d.]+)px/.exec(t.font)?.[1]) >= TEXT_MIN, `${t.text}: ${t.font}`);
      } finally { f.cleanup(); }
    }
  } } finally { setPalette('light'); }
});

test('undefined/equivalent complete views perform no repeated set/redraw', () => {
  for (const render of renderers) {
    const f = fixture(render);
    try {
      const before = f.counts(); f.screen.update(); unchanged(f, before);
      f.screen.update({ ...f.view, playlist: { ...f.view.playlist, songs: f.view.playlist.songs.map(s => ({ ...s })) },
        volume: { ...f.view.volume }, nextSong: { ...f.view.nextSong }, lastSong: { ...f.view.lastSong } });
      unchanged(f, before); assert.deepEqual(f.calls, []);
    } finally { f.cleanup(); }
  }
});

test('remove/reveal remain scoped/idempotent; retired raw callbacks, updates and scroll listeners are inert', () => {
  for (const render of renderers) {
    const f = fixture(render), foreign = f.kit.add({ name: 'foreign' });
    try {
      const callbacks = [...f.items].filter(p => p.onSelect).map(p => [p, p.onSelect]);
      f.screen.reveal({ delay: .2 }); assert.deepEqual(f.reveals.at(-1).options, { delay: .2 }); assert.ok(!f.reveals.at(-1).parts.includes(foreign));
      f.screen.remove(); const n = f.removed.length, r = f.reveals.length;
      f.screen.remove(); f.screen.update(f.view); f.screen.reveal(); callbacks.forEach(([p, fn]) => fn(p, 'native-test'));
      assert.equal(f.removed.length, n); assert.equal(new Set(f.removed).size, n); assert.equal(f.reveals.length, r);
      assert.deepEqual([...f.items], [foreign]); assert.deepEqual(f.calls, []); assert.equal(f.listeners.size, 0);
    } finally { f.cleanup(); }
  }
});

test('j5wxz: phone portrait Pause without Next song stacks the shown actions with no empty row', () => {
  const solo = fixture(renderPausedV2, {}), radio = fixture(renderPausedV2, { lockStep: true });
  try {
    globalThis.innerWidth = 390; globalThis.innerHeight = 844; solo.screen.update(solo.view); radio.screen.update(radio.view);
    assert.equal(solo.kit.metrics.phonePortrait, true, 'phone portrait fixture');
    const y = (f, n) => Math.round(f.find(n).y);
    assert.equal(radio.find('pause-next'), undefined);
    assert.equal(y(radio, 'pause-recalibrate'), y(solo, 'pause-next'), 'Recalibrate moves up into Next song\'s row');
    assert.equal(radio.find('pause-recalibrate').h, solo.find('pause-recalibrate').h, 'same button size');
    assert.equal(y(radio, 'pause-resume'), y(solo, 'pause-resume')); assert.equal(y(radio, 'pause-restart'), y(solo, 'pause-restart'));
  } finally { solo.cleanup(); radio.cleanup(); }
});

test('j5wxz: a lock-step (Radio) run has no Skip song on Up Next and no Next song on Pause; other controls keep their places', () => {
  const where = f => Object.fromEntries([...f.items].filter(p => p.target && /^(between|pause)-(retry|skip|exit|resume|restart|next|recalibrate)$/.test(p.name)).map(p => [p.name, [Math.round(p.x), Math.round(p.y)]]));
  for (const xr of [false, true]) {
    const solo = fixture(renderBetweenV2, { xr, error: 'x' }), radio = fixture(renderBetweenV2, { xr, error: 'x', lockStep: true });
    try {
      assert.ok(solo.find('between-skip'));
      assert.equal(radio.find('between-skip'), undefined);
      assert.ok(!radio.draw().painted.includes('Skip song'));
      radio.press('between-retry'); radio.press('between-exit');
      assert.deepEqual(radio.calls, [['retry'], ['end']]);
    } finally { solo.cleanup(); radio.cleanup(); }
    const queued = fixture(renderBetweenV2, { xr, notConverted: true, queueState: 'queued', lockStep: true });
    try { assert.equal(queued.find('between-skip'), undefined); assert.ok(queued.find('between-exit')); } finally { queued.cleanup(); }
    const pausedSolo = fixture(renderPausedV2, { xr }), pausedRadio = fixture(renderPausedV2, { xr, lockStep: true });
    try {
      assert.ok(pausedSolo.find('pause-next'));
      assert.equal(pausedRadio.find('pause-next'), undefined);
      assert.ok(!pausedRadio.draw().painted.includes('Next song'));
      const a = where(pausedSolo), b = where(pausedRadio), panel = pausedRadio.find('pause-panel');
      // Recalibrate, alone in its row, is centred on the panel at its row height; the rest keep their places.
      assert.equal(b['pause-recalibrate'][0], Math.round(panel.x)); assert.equal(b['pause-recalibrate'][1], a['pause-recalibrate'][1]);
      delete a['pause-next']; delete a['pause-recalibrate']; delete b['pause-recalibrate'];
      assert.deepEqual(b, a, 'Pause keeps every other control where it was');
    } finally { pausedSolo.cleanup(); pausedRadio.cleanup(); }
  }
});

// cg4q6: an unchanged frame skips the presenter update; every changed input must not.
const playingInputs = () => ({ xr: false, canPause: true, playing: true, score: 100, combo: 2, multiplier: 'x1', level: 1,
  positionSec: 30, durationSec: 120, beatPhase: .2, feverIntensity: 0, pauseHoldProgress: 0,
  feedback: { label: 'Good', ageSec: .1, side: 'left' } });
// What a new frame looks like: fresh objects, equal values.
const frameOf = view => ({ ...view, playlist: { ...view.playlist }, completedIndices: view.completedIndices,
  feedback: view.feedback && { ...view.feedback } });
const work = f => [...f.items].reduce((sum, p) => sum + p.sets + p.redraws + p.root.positionCalls.length + p.inner.scaleCalls.length, 0);

test('an unchanged Playing frame rebuilds nothing, and any changed input still reaches the screen', () => {
  const f = fixture(renderPlayingV2, playingInputs());
  try {
    let view = f.view;
    const list = view.playlist.songs;
    const changes = [
      { score: 101 }, { combo: 3 }, { multiplier: 'x8' }, { feverIntensity: .5 }, { feverIntensity: .75 },
      { beatPhase: .7 }, { positionSec: 30.01 }, { durationSec: 121 }, { playing: false }, { playing: true },
      { busy: true }, { busy: false }, { disabled: true }, { disabled: false }, { canPause: false }, { canPause: true },
      { pauseHoldProgress: .4 }, { pointerMode: 'mouse' }, { level: 3 }, { feedback: { label: 'Good', ageSec: .12, side: 'left' } },
      { feedback: { label: 'Miss', ageSec: .12, side: 'left' } }, { glance: { panelOpacity: .2, pauseOpacity: .3 } },
      { unavailable: { pause: 'No' } }, { playfield: { left: 420, right: 1180 } }, { completedIndices: [0] },
      { playlist: { ...view.playlist, name: 'Renamed' } },
      { playlist: { ...view.playlist, songs: list.map((song, i) => i === 3 ? { ...song, title: 'New next song' } : song) } },
      { currentIndex: 3 },
    ];
    for (const change of changes) {
      f.screen.update(frameOf(view));
      const idle = work(f);
      f.screen.update(frameOf(view));
      assert.equal(work(f), idle, `unchanged frame before ${Object.keys(change)}`);
      view = { ...view, ...change };
      f.screen.update(view);
      assert.equal(f.screen.view, view, `update skipped for ${JSON.stringify(change)}`);
    }
  } finally { f.cleanup(); }
});

test('an unchanged view still repaints for late artwork, a moved camera and a resized layout profile', () => {
  let art = null;
  const list = songs().map(song => ({ ...song, coverImage: null, largeArtwork: () => art }));
  const f = fixture(renderPlayingV2, { ...playingInputs(), playlist: { id: 'host-playlist', name: 'Actual playlist', songs: list } });
  try {
    f.screen.update(frameOf(f.view));
    art = cover; f.screen.update(frameOf(f.view));
    assert.deepEqual(f.draw('hud-song').images, [cover]);
    let idle = work(f);
    f.kit.ctx.cameraRotation.y = .5; f.screen.update(frameOf(f.view));
    assert.ok(work(f) > idle, 'camera turn');
    const before = f.find('hud-score');
    globalThis.innerWidth = 390; globalThis.innerHeight = 844; f.screen.update(frameOf(f.view));
    assert.notEqual(f.find('hud-score'), before, 'phone profile rebuilds');
  } finally { f.cleanup(); }
});
