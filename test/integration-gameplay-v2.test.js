// @ts-check
// SOURCE ONLY: actual production presenters + normally installed public menu-kit/Aqua.
// Synthetic host views and menu/canvas doubles are not native binding, artwork or Quest acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindMenuTheme, setPalette, palette, TEXT_MIN, BODY, H3, H2, H1, TARGET_MIN, TARGET_HAND, TARGET_GAP, CALIBRATION_ICON_PATHS } from '@aerobeat/web-ui/menu-kit';
import * as aqua from '@aerobeat/theme-frutiger-aqua/primitives';
import * as gameplay from '../src/integration/gameplay-v2.js';
const { renderPausedV2, renderBetweenV2, renderPlayingV2, renderResultsV2 } = gameplay;
bindMenuTheme(aqua);
const renderers = [renderPausedV2, renderBetweenV2, renderPlayingV2];
const cover = Object.freeze({ width: 640, height: 360 });
const songs = () => Array.from({ length: 8 }, (_, i) => ({ title: `Real song ${i}`, artist: `Artist ${i}`, durationSec: 120 + i, coverImage: cover }));
const base = () => ({ xr: false, playlist: { name: 'Actual playlist', songs: songs() }, currentIndex: 2,
  score: 12345, positionSec: 30, durationSec: 120, volume: { music: 8, sfx: 10 }, nextSong: songs()[3], lastSong: songs()[2],
  mode: 'flow', minutesSoFar: 4, movesLastSong: 42, caloriesEstimate: 12, remainingSec: 2,
  nextReady: true, canNextSong: true, canRecalibrate: true, canRetry: true, canSkip: true, canCancel: true });
const freeze = obj => { if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) { Object.values(obj).forEach(freeze); Object.freeze(obj); } return obj; };
function vector(x = 0, y = 0, z = 0) {
  return { x, y, z, setCalls: [], clone() { return vector(this.x, this.y, this.z); },
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; },
    set(x, y, z) { this.setCalls.push([x, y, z]); Object.assign(this, { x, y, z }); return this; } };
}
// Opt-in synchronous eager capture reuses the same draw observation as manual draws.
function paintPart(p, { fontSensitive = false } = {}) {
  const painted = [], texts = [], images = [], arcs = [], strokes = [], fills = [], outlines = [], svgPaths = []; let shape;
  // Synthetic advances, NOT browser Canvas/font proof. Unlike the legacy7px
  // double, this model forces real public painters to measure the selected size.
  const g = new Proxy({ measureText(s) {
    const size = Number(/([\d.]+)px/.exec(String(this.font))?.[1] ?? 16);
    return { width: String(s).length * (fontSensitive ? size * .6 : 7) };
  },
    fillText(s, x, y) { painted.push(String(s)); texts.push({ text: String(s), x, y, ink: this.fillStyle, font: this.font }); },
    strokeText(text, x, y) { outlines.push({ text: String(text), x, y, ink: this.strokeStyle, width: this.lineWidth, font: this.font }); },
    drawImage(img) { images.push(img); }, arc(...args) { arcs.push(args); },
    beginPath() { shape = undefined; }, roundRect(...args) { shape = args; },
    fill(path) { if (path) svgPaths.push(path.svg); fills.push({ shape, ink: this.fillStyle }); }, fillRect(...args) { fills.push({ shape: args, ink: this.fillStyle }); },
    moveTo(...args) { strokes.push(['moveTo', ...args]); }, lineTo(...args) { strokes.push(['lineTo', ...args]); },
    stroke(path) { if (path) svgPaths.push(path.svg); strokes.push(['stroke', this.strokeStyle]); },
    createLinearGradient() { return { addColorStop() {} }; }, createRadialGradient() { return { addColorStop() {} }; } },
  { get: (obj, key) => key in obj ? obj[key] : () => {} });
  // Node has no browser Path2D. Keep the supplied SVG bytes observable rather
  // than replacing its geometry or skipping the production painter.
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'Path2D');
  if (!previous) Object.defineProperty(globalThis, 'Path2D', { configurable: true, value: class { constructor(svg) { this.svg = svg; } } });
  try { p.draw?.(g, p.w, p.h, p); }
  finally { if (!previous) delete globalThis.Path2D; }
  return { painted, texts, images, arcs, strokes, fills, outlines, svgPaths };
}
function fixture(render, patch = {}, callbacks = {}, { eager = false } = {}) {
  const items = new Set(), calls = [], removed = [], reveals = [], disposals = [], listeners = new Set(); let serial = 0;
  // Synthetic projection vectors exercise the real consumer rayAt contract, not an installed camera.
  const ctx = { worldAt: (x, y) => vector(x, y), rayAt(x, y) {
    const vx = (x - 800) / 1000, vy = (500 - y) / 1000, length = Math.hypot(vx, vy, 1);
    return vector(vx / length, vy / length, -1 / length);
  } };
  const menu = { xr: { active: Boolean(patch.xr) }, hands: { targets: [] }, context: ctx,
    app: { on(_event, fn) { listeners.add(fn); }, off(_event, fn) { listeners.delete(fn); } } };
  const snapshot = p => {
    // The pinned helper owns primary disabled fade during draw. Observe final
    // metadata AFTER the same eager paint rather than sampling half a draw.
    const output = paintPart(p);
    return { disabled: p.disabled, obEnabled: p.obEnabled, icon: p.icon, sub: p.sub, fade: p.fade, hidden: p.hidden, feedbackLabel: p.feedbackLabel, output };
  };
  const kit = { menu, ctx, items, onDispose(fn) { disposals.push(fn); },
    add(spec) {
      const p = { ...spec, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1, mats: [], redraws: 0, sets: 0,
        paints: [], redraw() { this.redraws++; if (eager) this.paints.push(snapshot(this)); },
        set(next) { this.sets++; Object.assign(this, next); },
        base: vector(spec.x, spec.y), inner: { scaleCalls: [], scale: [1, 1, 1],
          setLocalScale(x, y, z) { this.scale = [x, y, z]; this.scaleCalls.push(this.scale); } },
        root: { enabled: true, positionCalls: [], position: null, setPosition(x, y, z) {
          this.position = typeof x === 'object' ? [x.x, x.y, x.z] : [x, y, z]; this.positionCalls.push(this.position);
        } } };
      if (spec.onSelect) { p.target = { name: p.id, onSelect: spec.onSelect }; menu.hands.targets.push(p.target); }
      items.add(p); if (eager) p.paints.push(snapshot(p)); return p;
    },
    remove(p) { removed.push(p); p.alive = false; items.delete(p); menu.hands.targets = menu.hands.targets.filter(t => t.name !== p.id); },
    reveal(parts, options) { reveals.push({ parts: [...parts], options }); },
  };
  const actions = Object.fromEntries(['resume', 'restart', 'nextSong', 'recalibrate', 'end', 'volume', 'next', 'retry', 'skip', 'pause']
    .map(name => [name, (...args) => calls.push([name, ...args])]));
  Object.assign(actions, callbacks);
  const view = freeze({ ...base(), ...patch }), screen = render(kit, view, actions);
  const find = name => [...items].find(p => p.name === name);
  return { screen, kit, menu, items, calls, removed, reveals, view, find, actions, listeners,
    press(name) { const p = find(name); assert.ok(p, name); if (!p.hidden && !p.disabled && !p.target?.disabled) p.onSelect?.(); },
    raw(name) { const p = find(name); assert.ok(p, name); p.onSelect?.(); },
    counts() { return new Map([...items].map(p => [p, [p.sets, p.redraws]])); },
    draw(only) {
      const output = { painted: [], texts: [], images: [], arcs: [], strokes: [], fills: [], outlines: [], svgPaths: [] };
      for (const p of only ? [find(only)] : items) if (p && !p.hidden) {
        const next = paintPart(p); for (const key of Object.keys(output)) output[key].push(...next[key]);
      }
      return output;
    },
    cleanup() { screen.remove(); disposals.forEach(fn => fn()); },
  };
}
function geometry(f, name, expected) {
  const p = f.find(name); assert.ok(p, name); assert.deepEqual([p.x, p.y, p.w, p.h], expected, name);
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

test('Pause time and song-count metadata add one pixel after actual IWER minimum-angle miss without moving the panel', () => {
  for (const xr of [false, true]) {
    const f = fixture(renderPausedV2, { xr });
    try {
      geometry(f, 'pause-panel', [800, 523, 900, 650]);
      const labels = f.draw('pause-panel').texts.filter(t => t.y === 104 || t.y === 134);
      assert.equal(labels.length, 2);
      for (const label of labels) {
        assert.equal(Number(/([\d.]+)px/.exec(label.font)?.[1]), TEXT_MIN + 1);
        assert.equal(label.x, 860, 'unchanged right-hand metadata anchor');
      }
      assert.match(labels[0].text, /0:30/); assert.equal(labels[1].text, 'Song 3 of 8');
      assert.equal(TEXT_MIN, 25, 'public floor is not changed');
    } finally { f.cleanup(); }
  }
});

test('font-size-sensitive public paints fit full Music and Back Home without moving targets or lowering the25px floor', () => {
  const sizeOf = t => Number(/([\d.]+)px/.exec(t.font)?.[1]);
  const fits = (output, label, max) => {
    assert.ok(label.length * BODY * .6 > max, 'model reproduces preferred-size overflow');
    const painted = output.texts.find(t => t.text === label);
    assert.ok(painted, `full ${label}, not an ellipsis`);
    const size = sizeOf(painted);
    assert.ok(size >= TEXT_MIN && size < BODY, `${label}: measured fit between floor and preferred size`);
    assert.ok(label.length * size * .6 <= max, 'complete measured copy fits its unchanged slot');
    assert.ok(label.length * (size + 1) * .6 > max, 'public fitting keeps largest whole-pixel size that fits');
    return painted;
  };
  for (const xr of [false, true]) {
    setPalette(xr ? 'dark' : 'light');
    const pause = fixture(renderPausedV2, { xr });
    const results = fixture(renderResultsV2, { xr }, { home() {} });
    try {
      geometry(pause, 'pause-panel', [800, 523, 900, 650]);
      const music = fits(paintPart(pause.find('pause-panel'), { fontSensitive: true }), 'Music', 106.5);
      assert.equal(music.x, TARGET_GAP + 16); assert.equal(music.ink, palette.text, 'existing Light/Dark ink is retained');
      const sfx = paintPart(pause.find('pause-panel'), { fontSensitive: true }).texts.find(t => t.text === 'SFX');
      assert.equal(sizeOf(sfx), BODY, 'short existing label retains preferred38px');
      const home = results.find('results-home');
      assert.equal(home.w, (900 - 4 * TARGET_GAP) / 3); assert.equal(home.h, TARGET_HAND);
      fits(paintPart(home, { fontSensitive: true }), 'Back Home', home.w - 96);
      assert.equal(results.find('results-again').w, home.w);
      results.press('results-home');
      const before = results.counts(); results.screen.update({ ...results.view }); unchanged(results, before);
    } finally { pause.cleanup(); results.cleanup(); setPalette('light'); }
  }
});

test('Results uses common panel/art/actual summaries and exactly three guarded public actions', () => {
  for (const xr of [false, true]) for (const total of [1, 3]) {
    const calls = [], actions = Object.fromEntries(['again', 'test', 'home'].map(key => [key, () => calls.push(key)]));
    const f = fixture(renderResultsV2, { xr, title: 'Actual result', coverImage: cover, end: 'stopped', score: 0,
      hits: 0, misses: 4, total, completedCount: 1, friendLine: 'Real friend line' }, actions, { eager: true });
    try {
      assert.deepEqual([...f.items].map(p => p.name), ['results-panel', 'results-again', 'results-test', 'results-home']);
      geometry(f, 'results-panel', [800, 523, 900, 650]);
      for (const label of ['Actual result', 'Stopped', 'Score 0', total > 1 ? '1 of 3 songs' : '0 hits · 4 misses', 'Real friend line', 'Play again', 'Test', 'Back Home'])
        assert.ok(f.draw().painted.includes(label), label);
      assert.equal(f.draw().painted.includes('0 hits · 4 misses'), total === 1, 'last-song counts are not presented as playlist totals');
      assert.deepEqual(f.draw('results-panel').images, [cover]);
      const before = f.counts(); f.screen.update({ ...f.view }); unchanged(f, before);
      for (const key of ['again', 'test', 'home']) f.press(`results-${key}`);
      assert.deepEqual(calls, ['again', 'test', 'home']);
      const old = f.find('results-again'); f.screen.update({ busy: true }); old.onSelect();
      assert.equal(calls.length, 3); assert.ok(!f.draw().painted.includes('Actual result'));
      assert.deepEqual(f.draw('results-panel').images, []);
      f.screen.update({ end: 'completed', score: 123, hits: 2, misses: 1 });
      assert.ok(f.draw().painted.includes('Completed')); assert.ok(f.draw().painted.includes('Score 123'));
      f.screen.update({ score: -12 }); assert.ok(f.draw().painted.includes('Score -12'), 'real signed score is not dropped');
      f.screen.remove(); old.onSelect(); assert.equal(calls.length, 3);
    } finally { f.cleanup(); }
  }
});

test('public final metrics are consumed and presenters use public primitives, never legacy/design/private imports', () => {
  assert.deepEqual([TEXT_MIN, BODY, H3, H2, H1, TARGET_MIN, TARGET_HAND, TARGET_GAP], [25, 38, 40, 45, 55, 75, 94, 25]);
  const source = readFileSync(new URL('../src/integration/gameplay-v2.js', import.meta.url), 'utf8');
  assert.match(source, /from\s*['"]@aerobeat\/web-ui\/menu-kit['"]/);
  for (const name of ['part', 'onboardingButton', 'homeV2Chevron']) assert.match(source, new RegExp(`\\b${name}\\b`));
  assert.doesNotMatch(source, /(?:from\s*|import\s*\()['"][^'"]*(?:round5-gameplay|\/src\/menu|web-ui\/src|node_modules|design\/menu-layouts)/);
});

test('Pause contains only current card, four approved actions, labelled real audio controls and one Exit', () => {
  const expected = ['pause-panel', ...pauseActions, ...['music', 'sfx'].flatMap(k => [`pause-${k}-value`, `pause-${k}-prev`, `pause-${k}-next`])];
  for (const xr of [false, true]) {
    const f = fixture(renderPausedV2, { xr });
    try {
      assert.deepEqual([...f.items].map(p => p.name).sort(), expected.sort());
      for (const text of ['Actual playlist', 'Paused', '12,345', 'Real song 2 · Artist 2', '0:30 / 2:00', 'Resume', 'Restart song', 'Next song', 'Recalibrate', 'Exit workout', 'Music', 'SFX'])
        assert.ok(f.draw().painted.includes(text), text);
      assert.deepEqual(f.draw('pause-panel').images, [cover]);
      geometry(f, 'pause-panel', [800, 523, 900, 650]); // Parent/Layouts-approved fit.
      for (const p of f.items) if (p.onSelect) {
        const minimum = p.name.startsWith('pause-') ? TARGET_HAND : TARGET_MIN;
        assert.ok(p.w >= minimum && p.h >= minimum, p.name);
        const panel = f.find('pause-panel');
        assert.ok(p.x - p.w / 2 >= panel.x - panel.w / 2 && p.x + p.w / 2 <= panel.x + panel.w / 2 &&
          p.y - p.h / 2 >= panel.y - panel.h / 2 && p.y + p.h / 2 <= panel.y + panel.h / 2, `inside frame: ${p.name}`);
      }
      const targets = [...f.items].filter(p => p.onSelect);
      for (let i = 0; i < targets.length; i++) for (const b of targets.slice(i + 1)) {
        const a = targets[i], dx = Math.abs(a.x - b.x) - (a.w + b.w) / 2, dy = Math.abs(a.y - b.y) - (a.h + b.h) / 2;
        if (dx < 0) assert.ok(dy >= TARGET_GAP, `vertical gap: ${a.name}/${b.name}`);
        if (dy < 0) assert.ok(dx >= TARGET_GAP, `horizontal gap: ${a.name}/${b.name}`);
      }
      assert.deepEqual(f.calls, []);
    } finally { f.cleanup(); }
  }
});

test('Pause requests use exact native intent names and latest complete capability/handler state', () => {
  const f = fixture(renderPausedV2);
  try {
    pauseActions.forEach(id => f.press(id));
    assert.deepEqual(f.calls, [['resume'], ['restart'], ['nextSong'], ['recalibrate'], ['end']]); f.calls.length = 0;
    f.screen.update({ ...f.view, canNextSong: false, canRecalibrate: false }); guarded(f, ['pause-next', 'pause-recalibrate']);
    f.screen.update({ ...f.view, canNextSong: 1, canRecalibrate: 1 }); guarded(f, ['pause-next', 'pause-recalibrate']);
    f.actions.nextSong = undefined; f.actions.recalibrate = undefined; f.screen.update(f.view); guarded(f, ['pause-next', 'pause-recalibrate']);
    f.actions.nextSong = (...args) => f.calls.push(['latest next', ...args]); f.screen.update(f.view); f.press('pause-next');
    assert.deepEqual(f.calls, [['latest next']]);
  } finally { f.cleanup(); }
});

test('Pause busy/unavailable/missing handlers suppress disabled raw requests, including audio', () => {
  const mapping = { 'pause-resume': 'resume', 'pause-restart': 'restart', 'pause-next': 'nextSong', 'pause-recalibrate': 'recalibrate', 'pause-exit': 'end', 'pause-music-prev': 'volume' };
  for (const [patch, callbacks] of [[{ busy: true }, {}], [{ unavailable: Object.fromEntries(Object.values(mapping).map(k => [k, 'Host unavailable'])) }, {}], [{}, Object.fromEntries(Object.values(mapping).map(k => [k, undefined]))]]) {
    const f = fixture(renderPausedV2, patch, callbacks);
    try { guarded(f, Object.keys(mapping)); } finally { f.cleanup(); }
  }
});

test('Music/SFX arrows request host step2 clamped0..10, never mutate or locally remember values', () => {
  const f = fixture(renderPausedV2, { volume: { music: 1, sfx: 9 } });
  try {
    f.press('pause-music-prev'); f.press('pause-sfx-next'); f.press('pause-music-next');
    assert.deepEqual(f.calls, [['volume', 'music', 0], ['volume', 'sfx', 10], ['volume', 'music', 3]]);
    assert.ok(f.draw('pause-music-value').painted.includes('1')); assert.ok(f.draw('pause-sfx-value').painted.includes('9'));
    f.calls.length = 0; f.screen.update({ ...f.view, volume: { music: 0, sfx: 10 } });
    guarded(f, ['pause-music-prev', 'pause-sfx-next']);
    assert.ok(f.draw('pause-music-value').painted.includes('0'));
    f.screen.update({ ...f.view, volume: { music: undefined, sfx: NaN } }); guarded(f, ['pause-music-prev', 'pause-music-next', 'pause-sfx-prev', 'pause-sfx-next']);
    assert.ok(!f.draw('pause-music-value').painted.includes('0'));
  } finally { f.cleanup(); }
});

test('current decoded cover/known0 replace correctly and complete empty Pause drops prior host values', () => {
  const f = fixture(renderPausedV2), replacement = Object.freeze({ width: 800, height: 800 });
  try {
    f.screen.update({ ...f.view, score: 0, positionSec: 0, playlist: { ...f.view.playlist, songs: f.view.playlist.songs.map((s, i) => i === 2 ? { ...s, coverImage: replacement } : s) } });
    let p = f.draw('pause-panel'); assert.deepEqual(p.images, [replacement]); assert.ok(p.painted.includes('0')); assert.ok(p.painted.includes('0:00 / 2:00'));
    f.screen.update({}); p = f.draw('pause-panel'); assert.deepEqual(p.images, []);
    for (const stale of ['Actual playlist', 'Real song 2 · Artist 2', '12,345', '0:00 / 2:00']) assert.ok(!p.painted.includes(stale), stale);
    guarded(f, ['pause-next', 'pause-recalibrate', 'pause-music-next', 'pause-sfx-prev']);
  } finally { f.cleanup(); }
});

test('Pause progress-only and real audio updates leave unrelated actions/card untouched', () => {
  const f = fixture(renderPausedV2);
  try {
    let before = f.counts(); f.screen.update({ ...f.view, positionSec: 31 }); unchanged(f, before, p => p.name !== 'pause-panel');
    before = f.counts(); f.screen.update({ ...f.view, positionSec: 31, volume: { ...f.view.volume, music: 0 } });
    unchanged(f, before, p => !p.name.startsWith('pause-music-'));
  } finally { f.cleanup(); }
});

test('Between uses760x650 centre and separate actual preparation surface, error actions rebuild with retired callbacks inert', () => {
  const f = fixture(renderBetweenV2);
  try {
    geometry(f, 'between-panel', [800, 523, 760, 650]); assert.ok(f.find('between-progress'));
    assert.deepEqual([...f.items].filter(p => p.onSelect).map(p => p.name).sort(), ['between-exit', 'between-next']);
    assert.deepEqual(f.draw('between-panel').images, [cover]); assert.ok(f.draw().painted.includes('Real song 3'));
    const retired = f.find('between-next').onSelect;
    f.screen.update({ ...f.view, error: 'Raw private backend error' }); retired(); assert.deepEqual(f.calls, []);
    assert.deepEqual([...f.items].filter(p => p.onSelect).map(p => p.name).sort(), ['between-exit', 'between-retry', 'between-skip']);
    const oldRetry = f.find('between-retry').onSelect;
    f.screen.update(f.view); oldRetry(); assert.deepEqual(f.calls, []);
    assert.equal(new Set([...f.items].map(p => p.name)).size, f.items.size);
  } finally { f.cleanup(); }
});

test('Between progress uses only explicit finite0..100 percent, never infers from bytes or timer', () => {
  const f = fixture(renderBetweenV2, { preparing: true, loadingPhase: 'Downloading', loadedBytes: 0, totalBytes: 12345 });
  const progress = () => f.draw('between-progress');
  try {
    let p = progress(); assert.ok(p.painted.includes('Downloading')); assert.ok(p.painted.some(s => /\b0\b/.test(s) && s.replaceAll(',', '').includes('12345')));
    assert.ok(!p.painted.some(s => s.includes('%'))); assert.ok(!p.fills.some(fill => fill.ink === palette.highlight && fill.shape?.[2] > 0));
    for (const progressPercent of [0, 25, 100]) {
      f.screen.update({ ...f.view, progressPercent }); assert.ok(progress().painted.includes(`${progressPercent}%`));
    }
    for (const progressPercent of [-1, 101, NaN, Infinity, undefined]) {
      f.screen.update({ ...f.view, progressPercent }); assert.ok(!progress().painted.some(s => s.includes('%')));
    }
    f.screen.update({ ...f.view, loadedBytes: undefined }); assert.ok(!progress().painted.some(s => s.replaceAll(',', '').includes('12345')));
    assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('Between detached conversion has last-observed state/time, Check status and Cancel, never error/ready/countdown', () => {
  const f = fixture(renderBetweenV2, { preparing: true, conversionPending: true, pendingState: 'leased', pendingObservedAt: 1234,
    canRetry: true, canCancel: true, remainingSec: 5 });
  try {
    const painted = f.draw().painted;
    assert.ok(painted.includes('Server conversion pending'));
    assert.ok(painted.some(s => s.startsWith('Last seen: leased')));
    assert.ok(!painted.some(s => s.includes("Couldn't load") || s.includes('Ready') || s.includes('starting in') || s.includes('%')));
    assert.ok(f.draw('between-retry').painted.includes('Check'));
    assert.ok(f.draw('between-exit').painted.includes('Cancel'));
    assert.equal(f.find('between-progress').betweenPhase, 'pending');
    f.press('between-retry'); f.press('between-exit');
    assert.deepEqual(f.calls, [['retry'], ['end']]);
  } finally { f.cleanup(); }
});

test('Between actual error has exact generic copy, never raw reason or fake countdown', () => {
  const f = fixture(renderBetweenV2, { error: 'Secret raw error details', remainingSec: 5 });
  try {
    const painted = f.draw().painted;
    assert.ok(painted.includes("Couldn't load the next song."));
    assert.ok(!painted.some(s => s.includes('Secret raw') || s.includes('starting in') || s.includes('Starts in')));
    assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('Between nonerror Skip/Start uses latest real preparation mode and strict native capability with busy exception only for Skip', () => {
  const f = fixture(renderBetweenV2);
  try {
    f.press('between-next'); assert.deepEqual(f.calls, [['next']]); f.calls.length = 0;
    for (const patch of [{ preparing: true }, { loadingPhase: 'Importing' }]) {
      f.screen.update({ ...f.view, ...patch, busy: true }); assert.ok(f.draw('between-next').painted.includes('Skip song')); f.raw('between-next');
    }
    assert.deepEqual(f.calls, [['skip'], ['skip']]); f.calls.length = 0;
    f.screen.update({ ...f.view, preparing: true, busy: true, canSkip: 1 }); guarded(f, ['between-next']);
    f.screen.update({ ...f.view, preparing: true, unavailable: { skip: 'Unavailable' } }); guarded(f, ['between-next']);
    f.actions.skip = undefined; f.screen.update({ ...f.view, preparing: true }); guarded(f, ['between-next']);
    f.screen.update({ ...f.view, nextReady: 1 }); guarded(f, ['between-next']);
    f.screen.update({ ...f.view, busy: true }); guarded(f, ['between-next']);
  } finally { f.cleanup(); }
});

test('Between error Retry/Skip/Exit use strict capabilities, native handlers and correct busy/unavailable guards', () => {
  const f = fixture(renderBetweenV2, { error: 'Actual failure' });
  try {
    for (const id of ['between-retry', 'between-skip', 'between-exit']) f.press(id);
    assert.deepEqual(f.calls, [['retry'], ['skip'], ['end']]); f.calls.length = 0;
    f.screen.update({ ...f.view, busy: true }); assert.equal(f.find('between-retry').disabled, true); f.raw('between-retry');
    f.raw('between-skip'); f.raw('between-exit'); assert.deepEqual(f.calls, [['skip'], ['end']]); f.calls.length = 0;
    f.screen.update({ ...f.view, busy: true, canSkip: 1, canCancel: 1 }); guarded(f, ['between-retry', 'between-skip', 'between-exit']);
    f.screen.update({ ...f.view, canRetry: 1, canSkip: false }); guarded(f, ['between-retry', 'between-skip']);
    f.screen.update({ ...f.view, unavailable: { retry: 'Unavailable', skip: 'Unavailable', end: 'Unavailable' } }); guarded(f, ['between-retry', 'between-skip', 'between-exit']);
    f.actions.retry = undefined; f.actions.skip = undefined; f.actions.end = undefined; f.screen.update(f.view); guarded(f, ['between-retry', 'between-skip', 'between-exit']);
  } finally { f.cleanup(); }
});

test('Between host stats remain known0/unknown, full replacement drops old song/cover/progress/error, without local timer', () => {
  const f = fixture(renderBetweenV2, { progressPercent: 42 });
  try {
    f.screen.update({ ...f.view, minutesSoFar: 0, movesLastSong: 0, caloriesEstimate: 0 }); assert.ok(f.draw().painted.filter(s => s === '0').length >= 3);
    f.screen.update({}); const p = f.draw();
    for (const stale of ['Actual playlist', 'Real song 3', 'Artist 3', '42%', '12,345']) assert.ok(!p.painted.includes(stale), stale);
    assert.deepEqual(p.images, []); assert.ok(!p.painted.some(s => s.includes('%')));
    guarded(f, ['between-next']);
  } finally { f.cleanup(); }
});

test('Between percent/phase/bytes updates repaint only progress surface, not unrelated summary/buttons', () => {
  const f = fixture(renderBetweenV2, { preparing: true, loadingPhase: 'Downloading', loadedBytes: 0 });
  try {
    const before = f.counts(); f.screen.update({ ...f.view, loadedBytes: 12, progressPercent: 25 });
    unchanged(f, before, p => p.name !== 'between-progress');
    assert.ok(f.find('between-progress').redraws > before.get(f.find('between-progress'))[1]);
  } finally { f.cleanup(); }
});

test('Between incoming song index is explicit, not outgoing index+1 or an invented last-song overflow', () => {
  const f = fixture(renderBetweenV2, { currentIndex: 7, nextSongIndex: 1 });
  try {
    assert.ok(f.draw('between-panel').painted.some(s => s.startsWith('Song 2 of 8')));
    f.screen.update({ ...f.view, nextSongIndex: undefined });
    assert.ok(f.draw('between-panel').painted.some(s => s.startsWith('Song —')));
    assert.ok(!f.draw('between-panel').painted.some(s => s.includes('Song 9')));
  } finally { f.cleanup(); }
});

test('Between ready time is actual display-only, never defaults to mock five seconds', () => {
  const f = fixture(renderBetweenV2, { remainingSec: 0, countdownPaused: false });
  try {
    assert.ok(f.draw('between-progress').painted.includes('Ready · starting in 0'));
    f.screen.update({ ...f.view, remainingSec: undefined });
    assert.ok(!f.draw('between-progress').painted.some(s => s.includes('starting in')));
    f.screen.update({ ...f.view, preparing: true });
    assert.ok(!f.draw('between-progress').painted.some(s => s.includes('starting in')));
    assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('Playing keeps score/combo on shared z=-20 plane and leaves approved V6 signs to native renderer', () => {
  const f = fixture(renderPlayingV2, { score: 0, combo: 0, level: 0, canPause: true, sign: { kind: 'turn', label: 'Turn left', direction: 'left' } }, {}, { eager: true });
  try {
    assert.deepEqual([...f.items].map(p => p.name).sort(), ['hud-feedback', 'hud-panel', 'hud-pause', 'hud-score']);
    geometry(f, 'hud-score', [800, 146, 900, 250]);
    geometry(f, 'hud-panel', [260, 650, 440, 230]); geometry(f, 'hud-pause', [260, 821, 440, TARGET_MIN]);
    const p = f.find('hud-score'), ray = f.kit.ctx.rayAt(p.x, p.y);
    assert.ok(Math.abs(p.depth * ray.z + 20) < 1e-10); assert.equal(p.order, 16);
    assert.ok(f.draw('hud-score').painted.includes('0')); assert.ok(f.draw('hud-score').painted.includes('×0'));
    assert.doesNotMatch(readFileSync(new URL('../src/integration/gameplay-v2.js', import.meta.url), 'utf8'),
      /hud-sign|signLabel|s\.view\.sign/, 'no invented sign plate or copied sign art');
    assert.equal(f.find('hud-panel').paints[0].fade, 0.55); assert.equal(f.find('hud-pause').paints[0].fade, 0.6);
    assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('Playing owning-part updates and empty replacement never retain score/sign or redraw unrelated surfaces', () => {
  const f = fixture(renderPlayingV2, { combo: 2, sign: { kind: 'turn', label: 'Turn left', direction: 'left' } });
  try {
    let before = f.counts(); f.screen.update({ ...f.view, combo: 2, score: 0 }); unchanged(f, before, p => p.name !== 'hud-score');
    before = f.counts(); f.screen.update({ ...f.view, combo: 2, score: 0, sign: { kind: 'turn', label: 'Turn right', direction: 'right' } });
    unchanged(f, before, undefined);
    const latest = { ...f.view, combo: 2, score: 0, sign: { kind: 'turn', label: 'Turn right', direction: 'right' } };
    before = f.counts(); f.screen.update({ ...latest, sign: { ...latest.sign } }); unchanged(f, before);
    f.screen.update({}); assert.ok(!f.draw('hud-score').painted.includes('0')); assert.ok(!f.draw('hud-score').painted.includes('×2'));
    assert.deepEqual(f.draw('hud-panel').images, []);
  } finally { f.cleanup(); }
});

test('Playing Pause strictly requires actual canPause/handler and guards busy/unavailable and late requests', () => {
  const f = fixture(renderPlayingV2, { canPause: true });
  try {
    f.press('hud-pause'); assert.deepEqual(f.calls, [['pause']]); f.calls.length = 0;
    for (const patch of [{ canPause: undefined }, { canPause: 1 }, { busy: true }, { unavailable: { pause: 'Unavailable' } }]) {
      f.screen.update({ ...f.view, ...patch }); guarded(f, ['hud-pause']);
    }
    f.actions.pause = undefined; f.screen.update(f.view); guarded(f, ['hud-pause']);
    const late = f.find('hud-pause').onSelect; f.screen.remove(); late(); assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('approved Pause fit has four94px rows with25px gaps, 52px values and actual38px public labels', () => {
  const f = fixture(renderPausedV2);
  try {
    const rows = ['pause-resume', 'pause-next', 'pause-music-prev', 'pause-exit'].map(name => f.find(name));
    rows.forEach(p => assert.equal(p.h, TARGET_HAND, p.name));
    for (let i = 1; i < rows.length; i++) assert.equal(rows[i].y - rows[i - 1].y - TARGET_HAND, TARGET_GAP);
    for (const name of pauseActions) assert.equal(f.find(name).w, 412.5, name);
    for (const key of ['music', 'sfx']) {
      const p = f.find(`pause-${key}-value`); assert.equal(p.w, 52); assert.equal(p.h, 94);
      assert.ok(f.draw(p.name).texts.some(t => Number(/([\d.]+)px/.exec(t.font)?.[1]) === BODY));
    }
    for (const name of pauseActions) {
      const p = f.find(name), label = f.draw(name).texts.find(t => t.text === p.obLabel);
      assert.ok(label, name); assert.equal(Number(/([\d.]+)px/.exec(label.font)?.[1]), BODY, name);
    }
    for (const label of ['Music', 'SFX']) assert.ok(f.draw('pause-panel').texts.some(t => t.text === label && Number(/([\d.]+)px/.exec(t.font)?.[1]) === BODY));
  } finally { f.cleanup(); }
});

test('host feedback is a nonselectable unplated word at exact independent world base, with real eager label/outline/ink', () => {
  for (const [label, ink] of [['Miss', palette.mutedText], ['Good', palette.text], ['Host grade', palette.highlight]]) {
    const f = fixture(renderPlayingV2, { feedback: { label, ageSec: 0 } }, {}, { eager: true });
    try {
      const p = f.find('hud-feedback'); geometry(f, p.name, [800, 540, 620, 130]);
      assert.equal(p.kind, 'plate'); assert.equal(p.noMat, true); assert.equal(p.hudPlate, true); assert.equal(p.order, 21);
      assert.notEqual(typeof p.onSelect, 'function'); assert.equal(p.target, undefined);
      assert.deepEqual([p.base.x, p.base.y, p.base.z], [0, 0.89, -14]); assert.deepEqual(p.root.position, [0, 0.89, -14]);
      const first = p.paints[0]; assert.equal(first.feedbackLabel, label); assert.equal(first.hidden, false); assert.equal(first.fade, 1);
      assert.equal(p.redraws, 0); assert.equal(first.output.fills.length, 0, 'no feedback plate/background');
      assert.ok(first.output.texts.some(t => t.text === label && t.ink === ink && /^800 84px /.test(t.font)));
      assert.ok(first.output.outlines.some(t => t.text === label && t.ink === palette.panelFill && t.width === 12 && /^800 84px /.test(t.font)));
      assert.deepEqual(f.calls, []);
    } finally { f.cleanup(); }
  }
});

test('feedback age is exclusively host-owned: exact pop/fade, same word restart, and age-only updates never repaint canvas', () => {
  const f = fixture(renderPlayingV2, { feedback: { label: 'Native word', ageSec: 0 } });
  try {
    const p = f.find('hud-feedback');
    for (const ageSec of [0, 0.06, 0.12, 0.3, 0.4, 0.5, 0]) {
      const before = f.counts(); f.screen.update({ ...f.view, feedback: { label: 'Native word', ageSec } }); unchanged(f, before);
      const active = ageSec < 0.5;
      assert.equal(p.hidden, !active); assert.ok(Math.abs(p.fade - (!active ? 0 : ageSec < 0.3 ? 1 : 1 - (ageSec - 0.3) / 0.2)) < 1e-10);
      if (active) {
        const k = Math.min(1, ageSec / 0.12), c = 1.70158, expected = 0.6 + 0.4 * (1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2);
        assert.ok(Math.abs(p.inner.scale[0] - expected) < 1e-10); assert.ok(Math.abs(p.inner.scale[1] - expected) < 1e-10); assert.equal(p.inner.scale[2], 1);
      }
    }
    let before = f.counts(); f.screen.update({ ...f.view, feedback: { label: 'Different host word', ageSec: 0 } });
    unchanged(f, before, item => item !== p); assert.equal(p.redraws - before.get(p)[1], 1); assert.equal(p.feedbackLabel, 'Different host word');
    const inert = [p.hidden, p.fade, [...p.inner.scale], p.inner.scaleCalls.length, p.root.positionCalls.length, p.redraws];
    f.screen.remove(); f.screen.update({ ...f.view, feedback: { label: 'Late word', ageSec: 0.06 } });
    assert.deepEqual([p.hidden, p.fade, p.inner.scale, p.inner.scaleCalls.length, p.root.positionCalls.length, p.redraws], inert);
    assert.equal(f.listeners.size, 0); assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('feedback missing/invalid age or expired event never invents a grade/age; complete view withdrawal hides old event', () => {
  for (const feedback of [undefined, { label: 'Host word' }, { label: 'Host word', ageSec: -1 }, { label: 'Host word', ageSec: NaN },
    { label: 'Host word', ageSec: Infinity }, { label: 'Host word', ageSec: 0.5 }, { label: '', ageSec: 0 }, { label: 42, ageSec: 0 }]) {
    const f = fixture(renderPlayingV2, { feedback }, {}, { eager: true });
    try { const p = f.find('hud-feedback'); assert.equal(p.hidden, true); assert.equal(p.fade, 0); assert.equal(p.paints[0].hidden, true); assert.equal(p.paints[0].fade, 0); }
    finally { f.cleanup(); }
  }
  const f = fixture(renderPlayingV2, { feedback: { label: 'Host word', ageSec: 0.12 } });
  try {
    f.screen.update({}); const p = f.find('hud-feedback'); assert.equal(p.hidden, true); assert.equal(p.fade, 0);
    assert.ok(!f.draw().painted.includes('Host word')); assert.deepEqual(f.calls, []);
  } finally { f.cleanup(); }
});

test('public common text meets approved minimum and actions meet75/audio94 in Light/Dark', () => {
  try { for (const color of ['light', 'dark']) { setPalette(color);
    for (const render of renderers) {
      const f = fixture(render, { xr: true });
      try {
        for (const p of f.items) if (p.onSelect) {
          const minimum = p.name.startsWith('pause-') ? TARGET_HAND : TARGET_MIN;
          assert.ok(p.w >= minimum && p.h >= minimum, p.name);
        }
        for (const t of f.draw().texts) if (t.text) assert.ok(Number(/([\d.]+)px/.exec(t.font)?.[1]) >= TEXT_MIN, `${t.text}: ${t.font}`);
      } finally { f.cleanup(); }
    }
  } } finally { setPalette('light'); }
});

test('eager first paint contains enabled/disabled metadata and real common ink; immediate unchanged repaint is identical', t => {
  const cases = [...renderers.map(render => [render, {}]),
    [renderBetweenV2, { preparing: true, busy: true }], [renderBetweenV2, { error: 'Raw load failure', busy: true }]];
  for (const [render, state] of cases) {
    const f = fixture(render, { xr: true, unavailable: { restart: 'Not ready', next: 'Not ready' }, ...state }, {}, { eager: true });
    try {
      const initial = [...f.items].length, extra = [...f.items].reduce((n, p) => n + p.paints.length - 1, 0);
      assert.equal(extra, 0, 'normal installed helper plus consumer must not duplicate initial paint');
      for (const p of f.items) { const first = p.paints[0]; p.redraw(); assert.deepEqual(p.paints.at(-1), first, p.name); }
      if (render === renderPausedV2) {
        const p = f.find('pause-restart'), first = p.paints[0]; assert.equal(first.disabled, true); assert.equal(first.obEnabled, false);
        assert.ok(first.output.texts.some(text => text.text === 'Restart song' && text.ink === palette.disabled));
        const resume = f.find('pause-resume'); assert.equal(resume.paints[0].obEnabled, true);
        f.screen.update({ ...f.view, busy: true }); assert.equal(resume.obEnabled, false);
        // Current public primary style chooses a contrasting theme ink rather
        // than ordinary disabled ink, and cancels the kit's whole-part fade.
        assert.ok(resume.paints.at(-1).output.texts.some(text => text.text === 'Resume' && [palette.text, palette.ctaText].includes(text.ink)));
        assert.equal(resume.paints.at(-1).fade, 1 / .45);
      }
      t.diagnostic(JSON.stringify({ renderer: render.name, initialPaints: initial, constructorExtraPaints: extra, sourceOnly: true }));
    } finally { f.cleanup(); }
  }
});

test('undefined/equivalent complete views perform no redundant set/redraw and preserve current host values', () => {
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

test('remove/reveal stay scoped/idempotent; retired raw requests and updates are inert', () => {
  for (const render of renderers) {
    const f = fixture(render), foreign = f.kit.add({ name: 'foreign' });
    try {
      const callbacks = [...f.items].filter(p => p.onSelect).map(p => p.onSelect);
      f.screen.reveal({ delay: 0.2 }); assert.deepEqual(f.reveals.at(-1).options, { delay: 0.2 }); assert.ok(!f.reveals.at(-1).parts.includes(foreign));
      f.screen.remove(); const n = f.removed.length, r = f.reveals.length;
      f.screen.remove(); f.screen.update(f.view); f.screen.reveal(); callbacks.forEach(fn => fn());
      assert.equal(f.removed.length, n); assert.equal(new Set(f.removed).size, n); assert.equal(f.reveals.length, r);
      assert.deepEqual([...f.items], [foreign]); assert.deepEqual(f.calls, []);
    } finally { f.cleanup(); }
  }
});

test('webcam Playing Pause uses supplied T-pose SVG, live measured fill and keeps mouse Pause', t => {
  const f = fixture(renderPlayingV2, { canPause: true, pauseHoldProgress: .5 });
  try {
    const output = f.draw('hud-pause');
    assert.deepEqual(output.svgPaths, CALIBRATION_ICON_PATHS, 'public painter receives the supplied SVG paths, not replacement geometry');
    assert.ok(output.painted.includes('Hold T-pose to pause'));
    assert.ok(output.fills.some(fill => fill.shape?.[2] === 220 && fill.shape?.[3] === 6), 'native half-hold fills half the440px Pause control');
    f.press('hud-pause'); assert.deepEqual(f.calls, [['pause']]);
    f.screen.update({ ...f.view, pauseHoldProgress: 0 });
    assert.equal(f.find('hud-pause').pauseHoldProgress, 0);
    f.screen.update({ ...f.view, xr: true });
    assert.equal(f.find('hud-pause').webcamPause, false);
  } finally { f.cleanup(); }
});
