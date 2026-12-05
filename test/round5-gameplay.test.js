// @ts-check
// Source-only presenter + production createKit contract tests. Fake canvas/scene
// supplier: not actual browser/native-input, built-flow or fidelity acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { createKit } from '../src/menu/kit/index.js';
import { renderPlaying, renderPaused, renderBetween } from '../src/integration/round5-gameplay.js';
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  copy(v) { Object.assign(this, v); return this; }
}
class Entity { addChild() {} setPosition() {} setRotation() {} setLocalScale() {} destroy() {} }
function fixture(t, tokens = {}) {
  const previous = globalThis.document, text = [], fills = [], arcs = [], rectangles = [];
  globalThis.document = { createElement() {
    const g = new Proxy({
      measureText(s) { return { width: String(s).length * 8, actualBoundingBoxLeft: 0, actualBoundingBoxRight: String(s).length * 8, actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 4 }; },
      fillText(value, x, y) { text.push({ value: String(value), x, y, font: this.font, color: this.fillStyle }); },
      fill() { fills.push(this.fillStyle); }, arc(...args) { arcs.push(args); }, roundRect(...args) { rectangles.push(args); },
    }, { get: (o, k) => k in o ? o[k] : () => {} });
    return { getContext: () => g };
  } };
  t.after(() => { if (previous === undefined) delete globalThis.document; else globalThis.document = previous; });
  const app = new EventEmitter(); app.root = new Entity(); const targets = new Map();
  const menu = { app, hands: { targets: [] },
    context: { time: 0, pxAt: () => 1, worldAt: () => new Vec3(), cameraRotation: {}, texture: () => ({ destroy() {} }) },
    theme: { parts: { tokens, create: () => ({ build: ({ w, h }) => ({ plateSize: [w, h], setTexture() {}, update() {}, setOverlay() {}, dispose() {} }), dispose() {} }) } },
    addTarget(name, entity, { onSelect }) { const p = { name, onSelect, arm: 0, live: true }; targets.set(name, p); this.hands.targets.push(p); return p; },
    removeTarget(id) { targets.delete(id); this.hands.targets = this.hands.targets.filter((p) => p.name !== id); },
    onDestroy: () => () => {},
  };
  app.on('update', (dt) => { menu.context.time += dt; });
  const kit = createKit(menu, { Entity, Vec3 }); t.after(() => kit.dispose());
  const tick = () => { for (let i = 0; i < 7; i++) app.emit('update', 0.1); };
  return { kit, targets, tick, text, fills, arcs, rectangles,
    select(p) { const target = targets.get(p.id); if (target && !target.disabled) target.onSelect(); },
    clear() { text.length = fills.length = arcs.length = rectangles.length = 0; },
  };
}
const part = (s, key) => s.parts.find((p) => p.key === key);
const shape = (p) => [p.x, p.y, p.w, p.h, p.depth ?? 1.75];
const songs = Object.freeze(Array.from({ length: 9 }, (_, i) => Object.freeze({ title: `Song ${i}`, artist: `Artist ${i}`, durationSec: 200, length: '3:20' })));
const playlist = Object.freeze({ name: 'Actual playlist', songs });
const view = Object.freeze({ playlist, currentIndex: 2, positionSec: 50, durationSec: 200, score: 3456, completedIndices: Object.freeze([0]), xr: false, scroll: 0, volume: Object.freeze({ music: 8, sfx: 6 }) });
const capture = (names, calls) => Object.fromEntries(names.map((name) => [name, (...args) => calls.push([name, ...args])]));

test('minimal Playing Pause has exact approved geometry and only invokes actual callback', (t) => {
  const f = fixture(t), calls = [], s = renderPlaying(f.kit, {}, capture(['pause'], calls)); f.tick();
  assert.equal(s.parts.length, 1); assert.deepEqual(shape(s.parts[0]), [260, 892, 440, 74, 1.55]);
  assert.equal(part(s, 'hud-pause').label, 'Pause workout');
  assert.equal(f.targets.get(s.parts[0].id).inset, 0);
  f.select(s.parts[0]); assert.deepEqual(calls, [['pause']]);
  s.update({ busy: true }); f.select(s.parts[0]); assert.equal(calls.length, 1);
  s.remove(); f.tick(); assert.equal(f.targets.size, 0);
  const missing = renderPlaying(f.kit, {}, {}); f.tick(); assert.equal(missing.parts[0].disabled, true);
});

test('Pause preserves panel/seek/list/flat column geometry and real display values', (t) => {
  const f = fixture(t), calls = [], actions = capture(['resume', 'restart', 'calibrate', 'fullscreen', 'end', 'rewind', 'seek', 'songJump', 'scroll', 'volume'], calls);
  const s = renderPaused(f.kit, view, actions); f.tick();
  assert.deepEqual(shape(part(s, 'pause-panel')), [560, 470, 720, 620, 1.6]);
  assert.deepEqual(shape(part(s, 'rewind')), [310, 362, 140, 50, 1.56]);
  assert.deepEqual(['seek-25', 'seek-50', 'seek-75'].map((key) => part(s, key).x), [485, 611, 737]);
  assert.deepEqual(shape(part(s, 'pause-song-0')), [512, 451, 580, 58, 1.56]);
  assert.deepEqual(shape(part(s, 'pause-up')), [858, 466, 76, 84, 1.56]);
  assert.deepEqual(shape(part(s, 'pause-down')), [858, 700, 76, 84, 1.56]);
  assert.equal(part(s, 'pause-fullscreen').y, 452); assert.equal(part(s, 'pause-quit').y, 536);
  assert.equal(part(s, 'vol-music').y, 632); assert.equal(part(s, 'vol-sfx').y, 716);
  assert.ok(f.text.some((t) => t.value === '3,456')); assert.ok(f.text.some((t) => t.value === '0:50 / 3:20'));
  assert.ok(f.text.some((t) => t.value === 'Now')); assert.equal(f.text.filter((t) => t.value === 'Played').length, 1);
  f.select(part(s, 'rewind')); f.select(part(s, 'seek-50')); f.select(part(s, 'pause-song-1'));
  f.select(part(s, 'pause-song-2')); // current song cannot be jumped to
  f.select(part(s, 'pause-down')); f.select(part(s, 'vol-music')); f.select(part(s, 'pause-resume')); f.select(part(s, 'pause-quit'));
  assert.deepEqual(calls, [['rewind', 10], ['seek', 100], ['songJump', 1], ['scroll', 4], ['volume', 'music', 10], ['resume'], ['end']]);
  assert.equal(view.positionSec, 50); assert.equal(view.volume.music, 8);
  const ids = s.parts.map((p) => p.id); s.update({ ...view, scroll: 4 });
  assert.deepEqual(s.parts.map((p) => p.id), ids); f.select(part(s, 'pause-song-1')); assert.deepEqual(calls.at(-1), ['songJump', 5]);
  assert.equal(part(s, 'pause-down').disabled, true); assert.equal(part(s, 'pause-up').disabled, false);
});

test('VR pause has Recenter/Exit VR geometry; unsupported capabilities never act', (t) => {
  const f = fixture(t), calls = [], s = renderPaused(f.kit, { ...view, xr: true }, capture(['resume', 'exitVr'], calls)); f.tick();
  assert.equal(part(s, 'pause-fullscreen'), undefined);
  assert.equal(part(s, 'pause-recenter').y, 452); assert.equal(part(s, 'pause-exitvr').y, 536);
  assert.equal(part(s, 'pause-quit').y, 620); assert.equal(part(s, 'vol-music').y, 716); assert.equal(part(s, 'vol-sfx').y, 800);
  for (const key of ['pause-recenter', 'pause-restart', 'pause-calibrate', 'rewind', 'seek-25', 'vol-music', 'pause-quit']) {
    assert.equal(part(s, key).disabled, true); f.select(part(s, key));
  }
  assert.deepEqual(calls, []); f.select(part(s, 'pause-exitvr')); assert.deepEqual(calls, [['exitVr']]);
});

test('XR unsupported actions retain native parts and draw their supplied reasons without acting', (t) => {
  const f = fixture(t), calls = [], unavailable = { restart: 'No public restart action', calibrate: 'XR: use controller stick', recenter: 'No public recenter action', rewind: 'No seek API', seek: 'No seek API', songJump: 'No public song-jump action' };
  const s = renderPaused(f.kit, { ...view, xr: true, unavailable }, capture(['resume', 'exitVr', 'end', ...Object.keys(unavailable)], calls)); f.tick();
  for (const key of ['pause-restart', 'pause-calibrate', 'pause-recenter', 'rewind', 'seek-25', 'seek-50', 'seek-75', 'pause-song-0']) {
    const p = part(s, key); assert.equal(Boolean(p.hidden), false); assert.equal(p.disabled, true); assert.ok(p.sub); f.select(p); p.onSelect();
  }
  assert.deepEqual(calls, []);
  for (const reason of new Set(Object.values(unavailable))) assert.ok(f.text.some((p) => p.value.startsWith(reason)), `reason drawn: ${reason}`);
  f.select(part(s, 'pause-resume')); f.select(part(s, 'pause-exitvr')); f.select(part(s, 'pause-quit'));
  assert.deepEqual(calls, [['resume'], ['exitVr'], ['end']]);
  assert.deepEqual(shape(part(s, 'pause-panel')), [560, 470, 720, 620, 1.6]);
});

test('unknown pause position/score/volume has no invented values, fill or played history', (t) => {
  const f = fixture(t), s = renderPaused(f.kit, { playlist, xr: false }, capture(['rewind', 'seek', 'volume'], []));
  assert.equal(part(s, 'rewind').disabled, true); assert.equal(part(s, 'seek-25').disabled, true); assert.equal(part(s, 'vol-music').disabled, true);
  assert.ok(f.text.some((t) => t.value === '— / —')); assert.ok(f.text.some((t) => t.value === 'Song —'));
  assert.equal(f.text.some((t) => t.value === 'Played'), false);
  assert.equal(f.rectangles.some((r) => r[1] === 161.5 && r[3] === 11), false);
  assert.equal(f.text.some((t) => /NaN|undefined/.test(t.value)), false);
  s.update({ ...view, playlist: { name: 'Short', songs: songs.slice(0, 2) }, currentIndex: 0 });
  assert.equal(part(s, 'pause-up').hidden, true); assert.equal(part(s, 'pause-range').hidden, true); assert.equal(part(s, 'pause-song-2').hidden, true);
});

test('Between A preserves anchor geometry and uses only real supplied stats/countdown', (t) => {
  const f = fixture(t), calls = [];
  const actual = Object.freeze({ ...view, nextSong: songs[2], lastSong: songs[0], mode: 'boxing', minutesSoFar: 4.5, movesLastSong: 33, caloriesEstimate: 25,
    remainingSec: 6.2, countdownDurationSec: 12, countdownPaused: false, nextReady: true });
  const s = renderBetween(f.kit, actual, capture(['next', 'countdownPause', 'end'], calls)); f.tick();
  assert.deepEqual(shape(part(s, 'between-panel')), [800, 430, 720, 460, 1.6]);
  assert.deepEqual(['between-pause', 'between-next', 'between-exit'].map((key) => shape(part(s, key))),
    [[550, 720, 220, 70, 1.75], [800, 720, 240, 70, 1.75], [1060, 720, 240, 70, 1.75]]);
  assert.equal(part(s, 'between-next').label, 'Start now');
  for (const text of ['7', '4.5', '33', '25', 'Punches this song', 'Last song: Song 0', 'Stats option A · Workout']) assert.ok(f.text.some((t) => t.value === text));
  const countArc = f.arcs.find((a) => a[0] === 616 && a[2] === 60 && a[3] === -Math.PI / 2);
  assert.equal(countArc[4], -Math.PI / 2 + Math.PI * 2 * (6.2 / 12));
  f.select(part(s, 'between-pause')); assert.deepEqual(calls, [['countdownPause', true]]);
  assert.equal(s.view.countdownPaused, false); assert.equal(s.view.remainingSec, 6.2);
  s.update({ ...actual, countdownPaused: true }); assert.equal(part(s, 'between-pause').label, 'Resume');
  f.select(part(s, 'between-pause')); f.select(part(s, 'between-next')); f.select(part(s, 'between-exit'));
  assert.deepEqual(calls.slice(1), [['countdownPause', false], ['next'], ['end']]);
  s.update({ ...actual, nextReady: false, busy: true }); assert.equal(part(s, 'between-next').disabled, true);
});

test('unknown Between data remains unknown without a default timer, inferred calories or progression', (t) => {
  const f = fixture(t), s = renderBetween(f.kit, {}, capture(['next', 'countdownPause'], []));
  assert.equal(part(s, 'between-next').disabled, true); assert.equal(part(s, 'between-pause').disabled, true);
  assert.equal(f.text.some((t) => ['10', '0', 'Starts in'].includes(t.value)), false);
  assert.equal(f.arcs.some((a) => a[2] === 60 && a[3] === -Math.PI / 2), false);
  assert.equal(f.text.some((t) => /NaN|undefined/.test(t.value)), false);
  f.clear(); s.update({ playlist, currentIndex: 4 });
  // One lagoon fill is the kit's empty cover placeholder, not a played dot.
  assert.equal(f.fills.filter((color) => color === f.kit.tokens.palette.lagoon).length, 1);
  assert.equal(f.text.some((t) => t.value === 'Played'), false);
  assert.deepEqual(f.text.filter((t) => t.y === 398).map((t) => t.value), ['', '', '']);
});

test('C4 hides Start now without a real skip capability, retaining future callback support', (t) => {
  const f = fixture(t), calls = [], actual = { remainingSec: 3, countdownDurationSec: 3, countdownPaused: false, nextReady: true };
  const s = renderBetween(f.kit, actual, capture(['countdownPause', 'end'], calls)); f.tick();
  const next = part(s, 'between-next'), id = next.id;
  assert.equal(next.hidden, true); assert.equal(next.root.enabled, false);
  assert.equal(f.targets.get(id).disabled, true);
  f.select(next); assert.deepEqual(calls, []);
  s.update({ ...actual, remainingSec: 1 }); f.tick();
  assert.equal(next.id, id); assert.equal(next.hidden, true); assert.equal(f.targets.get(id).disabled, true);
  s.remove(); f.tick();
  const capable = renderBetween(f.kit, { ...actual, nextReady: false }, capture(['next'], calls)); f.tick();
  const realNext = part(capable, 'between-next');
  assert.equal(realNext.hidden, false); assert.equal(realNext.disabled, true);
  capable.update(actual); f.select(realNext); assert.deepEqual(calls, [['next']]);
});

test('C4 Between unknown stats are blank while measured zero remains visible', (t) => {
  const f = fixture(t), s = renderBetween(f.kit, { minutesSoFar: null, movesLastSong: NaN }, {});
  const stats = () => f.text.filter((t) => t.y === 398).map((t) => t.value);
  assert.deepEqual(stats(), ['', '', '']);
  f.clear(); s.update({ minutesSoFar: 0, movesLastSong: 0, caloriesEstimate: 0 });
  assert.deepEqual(stats(), ['0', '0', '0']);
  f.clear(); s.update({ minutesSoFar: Infinity, movesLastSong: -1, caloriesEstimate: null });
  assert.deepEqual(stats(), ['', '', '']);
});

test('C4 cancelled countdown resumes via host despite null remaining, without freezing old time', (t) => {
  const f = fixture(t), calls = [], initial = Object.freeze({ remainingSec: 2.25, countdownDurationSec: 3, countdownPaused: false });
  const s = renderBetween(f.kit, initial, capture(['countdownPause'], calls)); f.tick();
  const pause = part(s, 'between-pause'), id = pause.id;
  f.select(pause); assert.deepEqual(calls, [['countdownPause', true]]);
  f.clear(); s.update({ countdownPaused: true, remainingSec: null, countdownDurationSec: 3 });
  assert.equal(pause.id, id); assert.equal(pause.label, 'Resume'); assert.equal(pause.disabled, false);
  assert.ok(f.text.some((t) => t.y === 118 && t.value === '—'));
  assert.equal(f.arcs.some((a) => a[2] === 60 && a[3] === -Math.PI / 2), false);
  f.select(pause); assert.deepEqual(calls.at(-1), ['countdownPause', false]);
  assert.equal(s.view.remainingSec, null); assert.equal(s.view.countdownPaused, true);
  f.clear(); s.update({ countdownPaused: false, remainingSec: 3, countdownDurationSec: 3 });
  assert.equal(pause.label, 'Pause'); assert.equal(pause.disabled, false);
  assert.ok(f.text.some((t) => t.y === 118 && t.value === '3'));
  const arc = f.arcs.find((a) => a[2] === 60 && a[3] === -Math.PI / 2);
  assert.equal(arc[4], -Math.PI / 2 + Math.PI * 2);
  s.update({ countdownPaused: false, remainingSec: null });
  assert.equal(pause.disabled, true); const n = calls.length; f.select(pause); assert.equal(calls.length, n);
  s.update({ countdownPaused: true, remainingSec: null, busy: true }); assert.equal(pause.disabled, true);
  const noCapability = renderBetween(f.kit, { countdownPaused: true, remainingSec: null }, {});
  assert.equal(part(noCapability, 'between-pause').disabled, true);
});

test('C4 host completion feedback replaces the existing Between footer without inventing completion', (t) => {
  const f = fixture(t), s = renderBetween(f.kit, {}, {});
  assert.equal(f.text.some((t) => t.value === 'Song complete'), false);
  assert.ok(f.text.some((t) => t.value === 'Workout numbers only: no hits or misses here.' && t.x === 32 && t.y === 436));
  const id = part(s, 'between-panel').id, count = s.parts.length;
  f.clear(); s.update({ completionText: 'Song complete' });
  assert.ok(f.text.some((t) => t.value === 'Song complete' && t.x === 32 && t.y === 436));
  assert.equal(f.text.some((t) => t.value === 'Workout numbers only: no hits or misses here.'), false);
  assert.equal(part(s, 'between-panel').id, id); assert.equal(s.parts.length, count);
  f.clear(); s.update({ completionText: null });
  assert.equal(f.text.some((t) => t.value === 'Song complete'), false);
  assert.ok(f.text.some((t) => t.value === 'Workout numbers only: no hits or misses here.'));
});

test('per-instance drawing tokens and scoped teardown preserve native lifetime', (t) => {
  const f = fixture(t, { typeface: 'Other Font', soft: '#123456', palette: { ink: '#112233', lagoon: '#445566', sun: '#778899' } });
  const calls = [], s = renderPaused(f.kit, view, capture(['resume'], calls)); f.tick();
  assert.ok(f.text.every((t) => t.font.endsWith('Other Font')));
  assert.ok(f.fills.includes('rgba(68,85,102,0.16)')); assert.ok(f.fills.includes('rgba(17,34,51,0.1)'));
  const other = renderPlaying(f.kit, {}, capture(['pause'], calls)); f.tick();
  s.remove(); s.remove(); f.tick(); s.update({ ...view, busy: true });
  assert.equal(s.parts.every((p) => !p.alive && !f.targets.has(p.id)), true);
  assert.equal(other.parts[0].alive, true);
  const second = renderPaused(f.kit, view, {});
  assert.deepEqual(second.parts.map((p) => p.key), s.parts.map((p) => p.key));
  assert.ok(second.parts.every((p, i) => p.id !== s.parts[i].id));
  f.kit.dispose(); assert.equal(f.targets.size, 0);
});

test('presenters have no prototype/controller/timer/DOM or external-side-effect imports', () => {
  const source = readFileSync(new URL('../src/integration/round5-gameplay.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /^import\s/m);
  assert.doesNotMatch(source, /\b(?:setTimeout|setInterval|requestAnimationFrame|fetch|window|document|localStorage|AudioContext)\b/);
  assert.doesNotMatch(source, /__ml|run\.|setHidden|new\s+(?:pc\.|App|Camera)|Coming soon|Mock ·/);
});
