// @ts-check
// SOURCE ONLY: real renderer + installed public helpers with lightweight menu/kit doubles.
// These checks do not prove browser rendering, entitlement enforcement or installed gameplay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindMenuTheme, setPalette, TARGET_MIN, TARGET_GAP } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderPreviewV2 } from '../src/integration/preview-v2.js';

bindMenuTheme(primitives);
/** Edge gap between two parts' rectangles (negative = overlap on both axes). */
function gap(a, b) {
  const dx = Math.abs(a.x - b.x) - (a.w + b.w) / 2, dy = Math.abs(a.y - b.y) - ((a.h ?? a.w) + (b.h ?? b.w)) / 2;
  return Math.max(dx, dy);
}
function vector(x = 0, y = 0, z = 0) {
  return { x, y, z, clone() { return vector(this.x, this.y, this.z); },
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; },
    set(x, y, z) { Object.assign(this, { x, y, z }); } };
}
function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
}
function fixture({ narrow = false, xr = false, patch = {} } = {}) {
  const previous = [globalThis.innerWidth, globalThis.innerHeight, globalThis.document, globalThis.Path2D];
  globalThis.Path2D = class {};
  globalThis.document = { createElement: () => ({ getContext: () => ({ measureText: s => ({ width: String(s).length * 6 }) }) }) };
  globalThis.innerWidth = narrow ? 390 : 1600; globalThis.innerHeight = narrow ? 844 : 1000;
  const items = new Set(), updates = new Set(), callbacks = [], calls = [], removals = [];
  let serial = 0;
  const menu = { xr: { active: xr }, hands: { targets: [] }, context: { worldAt: (x, y) => vector(x, y) },
    app: { on(_event, fn) { updates.add(fn); }, off(_event, fn) { updates.delete(fn); } },
    addTarget(name, _root, handlers) { const target = { name, ...handlers }; this.hands.targets.push(target); return target; } };
  const kit = { menu, items,
    add(spec) {
      const p = { ...spec, key: spec.name, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1, mats: [],
        base: vector(spec.x, spec.y), root: { enabled: true, setPosition() {} }, redraw() {},
        set(patch) { Object.assign(this, patch); } };
      if (spec.onSelect) p.target = menu.addTarget(p.id, p.root, { onSelect: spec.onSelect });
      items.add(p); return p;
    },
    remove(p) { removals.push(p); p.alive = false; items.delete(p); },
    reveal() {}, onDispose(fn) { callbacks.push(fn); },
  };
  const view = freeze({
    playlist: { id: 'host-playlist', name: 'Host selected playlist', coverImage: null,
      songs: Array.from({ length: 6 }, (_, i) => ({ title: `Host song ${i}`, artist: `Host artist ${i}`, length: `3:0${i}`, coverImage: null })),
      themeName: 'Host theme', themeImage: null },
    paid: true, signedIn: true, mode: 'flow', lane: 'off', knees: true,
    modifiers: { noBombs: false, oneHanded: null, seated: false }, obstaclesOff: false,
    difficulty: 'auto', useTheme: true, progress: null, loading: false, error: null,
    xr, playDisabled: false, playLocked: false, ...patch,
  });
  const actions = Object.fromEntries(['back', 'play', 'options', 'selectMode', 'setLane', 'setKnees', 'setModifier',
    'setDifficulty', 'setUseTheme', 'account', 'fullscreen', 'calibrate', 'settings', 'home', 'search', 'library', 'friends', 'issue']
    .map(key => [key, (...args) => calls.push([key, ...args])]));
  const screen = renderPreviewV2(kit, view, actions);
  const find = name => [...items].find(p => p.name === name);
  return { screen, kit, menu, view, calls, items, updates, removals, find,
    press(name) { const p = find(name); assert.ok(p, `native part ${name} exists`); assert.equal(typeof p.onSelect, 'function'); p.onSelect(); },
    cleanup() {
      screen.remove(); for (const callback of callbacks) callback();
      [globalThis.innerWidth, globalThis.innerHeight, globalThis.document, globalThis.Path2D] = previous;
    } };
}
// Exercise real draw closures without a browser; optional ink records cover crowns and toggle positions.
function paintedText(f, ink = { fills: [], arcs: [] }) {
  const output = [], noop = () => {}, gradient = { addColorStop() {} };
  const g = new Proxy({ measureText: s => ({ width: String(s).length * 6 }),
    fillText: s => output.push(String(s)), fill() { ink.fills.push(this.fillStyle); },
    arc: (...args) => ink.arcs.push(args), createLinearGradient: () => gradient,
    createRadialGradient: () => gradient }, { get: (target, key) => key in target ? target[key] : noop });
  for (const p of f.items) p.draw?.(g, p.w, p.h, p);
  return output;
}

test('Preview shares wide panel geometry and public Home bars in both palettes', t => {
  const geometry = [];
  for (const palette of ['light', 'dark']) {
    setPalette(palette); const f = fixture(); t.after(() => f.cleanup());
    const snapshot = [];
    for (const [name, x, w] of [['preview-modifiers', 220, 360], ['preview-workout', 800, 760], ['preview-playlist', 1380, 360]]) {
      const p = f.find(name); assert.ok(p, name);
      assert.deepEqual([p.x, p.y, p.w, p.h], [x, 523, w, 650]); snapshot.push([p.x, p.y, p.w, p.h]);
    }
    geometry.push(snapshot);
    assert.deepEqual([f.find('v2-header-bg').y, f.find('v2-nav-bg').y], [114, 915]);
    assert.equal(f.find('preview-tabs-bg'), undefined);
    assert.deepEqual(f.calls, [], 'building a preview requests no navigation or Play');
  }
  assert.deepEqual(geometry[0], geometry[1]); setPalette('dark');
});

test('real Preview Issue target clears the song arrows and never submits automatically',t=>{
  const f=fixture();t.after(()=>f.cleanup());const issue=f.find('playlist-issue');
  assert.deepEqual([issue.y,issue.h],[794,TARGET_MIN]);assert.ok(issue.w>=TARGET_MIN);
  for(const name of ['preview-songs-up','preview-songs-down','preview-workout-cta','v2-top-bar'])assert.ok(gap(issue,f.find(name))>=TARGET_GAP,name);
  assert.deepEqual(f.calls,[]);f.press('playlist-issue');assert.deepEqual(f.calls,[['issue']]);
});

test('phone defaults to Workout and switches one centred 600-wide panel; XR remains wide', t => {
  const f = fixture({ narrow: true }); t.after(() => f.cleanup());
  assert.deepEqual([f.find('preview-workout').x, f.find('preview-workout').w], [800, 600]);
  assert.equal(f.find('preview-modifiers'), undefined); assert.equal(f.find('preview-playlist'), undefined);
  assert.deepEqual([f.find('v2-header-bg').y, f.find('preview-tabs-bg').y, f.find('v2-nav-bg').y], [-53, 98, 958]);
  for (const key of ['modifiers', 'playlist', 'workout']) {
    f.press(`preview-tab-${key}`);
    for (const candidate of ['modifiers', 'playlist', 'workout']) {
      const p = f.find(`preview-${candidate}`);
      if (candidate === key) assert.deepEqual([p.x, p.y, p.w, p.h], [800, 523, 600, 650]);
      else assert.equal(p, undefined);
    }
  }
  assert.deepEqual(f.calls, [], 'tabs never implicitly start a workout');
  const xr = fixture({ narrow: true, xr: true }); t.after(() => xr.cleanup());
  assert.equal(xr.find('preview-tabs-bg'), undefined);
  assert.deepEqual([xr.find('preview-modifiers').w, xr.find('preview-workout').w, xr.find('preview-playlist').w], [360, 760, 360]);
});

test('guest and free Preview keep music navigation and baseline Flow Workout unlocked', t => {
  for (const signedIn of [false, true]) {
    const f = fixture({ patch: { paid: false, signedIn } }); t.after(() => f.cleanup());
    for (const name of ['v2-nav-search', 'v2-nav-library', 'preview-workout-cta']) {
      assert.equal(Boolean(f.find(name).locked), false); assert.equal(Boolean(f.find(name).disabled), false); f.press(name);
    }
    assert.deepEqual(f.calls, [['search'], ['library'], ['play']]);
    assert.equal(f.find('preview-difficulty').locked, true, 'fixed difficulty remains a paid modifier');
    assert.equal(f.find('preview-theme').locked, true, 'Use Theme is a paid switch, not a song-play gate');
  }
});

test('ready Workout always delegates account, unsupported selections and empty content to the host', () => {
  const accounts = [
    { tierLabel: 'Guest', signedIn: false, paid: false },
    { tierLabel: 'Free', signedIn: true, paid: false },
    { tierLabel: 'Premium', signedIn: true, paid: true },
    { tierLabel: 'Dev', signedIn: true, paid: false },
    { tierLabel: 'Admin', signedIn: true, paid: true },
    { tierLabel: 'Admin', signedIn: true, paid: false },
  ];
  for (const account of accounts) for (const patch of [
    { mode: 'flow', lane: 'off' },
    { mode: 'boxing', playLocked: true },
    { mode: 'mixed', playDisabled: true },
    { lane: '90', playDisabled: true },
    { lane: '360', playDisabled: true },
    { playLocked: true, playDisabled: true, playlist: { songs: [] } },
    { playLocked: true, playDisabled: true, playlist: null },
  ]) {
    const f = fixture({ patch: { ...account, ...patch } });
    try {
      const cta = f.find('preview-workout-cta');
      assert.equal(cta.locked, false);
      assert.equal(cta.disabled, false);
      f.press('preview-workout-cta');
      assert.deepEqual(f.calls, [['play']], 'only the host decides whether the requested workout can start');
    } finally { f.cleanup(); }
  }
});

test('Workout loading alone prevents duplicate starts and becomes selectable again on update', t => {
  const f = fixture({ patch: { loading: true, playLocked: true, playDisabled: true, playlist: { songs: [] } } });
  t.after(() => f.cleanup());
  const cta = f.find('preview-workout-cta');
  assert.equal(cta.disabled, true); assert.equal(cta.locked, false);
  assert.deepEqual(paintedText({ items: [cta] }), ['Loading…']);
  f.press('preview-workout-cta'); assert.deepEqual(f.calls, []);
  f.screen.update({ ...f.view, loading: false });
  assert.equal(f.find('preview-workout-cta'), cta, 'same target adopts the ready state');
  assert.equal(cta.disabled, false); assert.equal(cta.locked, false);
  assert.deepEqual(paintedText({ items: [cta] }), ['Workout']);
  f.press('preview-workout-cta'); assert.deepEqual(f.calls, [['play']]);
});

test('native controls request host changes only; repeated requests do not optimistically change the view', t => {
  const f = fixture({ xr: true }); t.after(() => f.cleanup());
  const before = JSON.stringify(f.view);
  for (const mode of ['flow', 'boxing', 'mixed']) f.press(`preview-mode-${mode}`);
  f.press('preview-mod-lane90'); f.press('preview-mod-lane90'); f.press('preview-mod-lane360');
  f.press('preview-mod-knees'); f.press('preview-mod-knees');
  f.press('preview-difficulty'); f.press('preview-difficulty');
  f.press('preview-theme'); f.press('preview-theme');
  assert.deepEqual(f.calls, [['selectMode', 'flow'], ['selectMode', 'boxing'], ['selectMode', 'mixed'],
    ['setLane', '90'], ['setLane', '90'], ['setLane', '360'], ['setKnees', false], ['setKnees', false],
    ['setDifficulty', 1], ['setDifficulty', 1], ['setUseTheme', false], ['setUseTheme', false]]);
  assert.equal(JSON.stringify(f.view), before);
  f.press('preview-options'); f.press('preview-back');
  assert.deepEqual(f.calls.slice(-2).map(c => c[0]), ['options', 'back']);
  assert.equal(f.calls.some(c => c[0] === 'play'), false);
  f.press('preview-workout-cta'); assert.equal(f.calls.at(-1)[0], 'play');
});

test('knees default Off independently of every mode and lane, and paid explicit On is retained', t => {
  for (const mode of ['flow', 'boxing', 'mixed']) for (const lane of ['off', '90', '360']) {
    const f = fixture({ xr: true, patch: { mode, lane, knees: undefined } }); t.after(() => f.cleanup());
    f.press('preview-mod-knees'); assert.deepEqual(f.calls, [['setKnees', true]], `${mode}/${lane}`);
    assert.equal(f.view.knees, undefined, 'default is presentation, not a write to host state');
    f.screen.update({ ...f.view, knees: true });
    f.press('preview-mod-knees'); assert.deepEqual(f.calls.at(-1), ['setKnees', false]);
    assert.equal(f.calls.some(c => c[0] === 'selectMode' || c[0] === 'setLane' || c[0] === 'play'), false);
  }
});

test('Ghost Notes defaults Off, stays ungated pending tier decision and delegates without optimistic writes', t => {
  for (const account of [{ paid: false, signedIn: false }, { paid: false, signedIn: true }, { paid: true, signedIn: true }]) {
    const f = fixture({ patch: account }); t.after(() => f.cleanup());
    const row = f.find('preview-mod-ghostnotes');
    assert.ok(row); assert.equal(row.locked, false); assert.equal(row.greyed, false);
    assert.deepEqual(paintedText({ items: [row] }), ['Ghost Notes', 'Notes and obstacles fade as they …'], 'existing row drawing ellipsizes the visible hint; the hover retains its full text');
    f.press(row.name); f.press(row.name);
    assert.deepEqual(f.calls, [['setModifier', 'ghostNotes', true], ['setModifier', 'ghostNotes', true]]);
    assert.equal(f.view.modifiers.ghostNotes, undefined, 'rendering never writes the default');
    f.screen.update({ ...f.view, modifiers: { ...f.view.modifiers, ghostNotes: true } });
    f.press(row.name); assert.deepEqual(f.calls.at(-1), ['setModifier', 'ghostNotes', false]);
    f.screen.update({ ...f.view, loading: true });
    const count = f.calls.length; f.press(row.name); assert.equal(f.calls.length, count, 'loading retains the existing request guard');
  }
});

const paidRows = ['lane90','lane360','obstacles','nobombs','knees','mirror','speed'];

test('guest/free paid rows draw crowns and truthful Obstacles baseline, reject both directions and adopt entitlement updates', t => {
  for (const signedIn of [false, true]) for (const on of [false, true]) {
    const f = fixture({ xr: true, patch: { paid: false, signedIn, lane: on ? '90' : 'off',
      obstaclesOff: !on, knees: on, modifiers: { noBombs: on, mirror: on, speed: on ? 1.25 : 1 } } });
    t.after(() => f.cleanup());
    const rows = paidRows.map(key => f.find(`preview-mod-${key}`));
    for (const row of rows) {
      assert.equal(row.locked, true); assert.equal(row.greyed, true); assert.equal(row.baseFade, .5);
      const ink = { fills: [], arcs: [] };
      const copy = paintedText({ items: [row] }, ink);
      assert.equal(copy[1], 'Premium');
      assert.ok(ink.fills.includes('#FFC93C'), `${row.name} actually draws the public crown`);
      const baselineOn = row.name === 'preview-mod-obstacles' && on;
      assert.ok(ink.arcs.some(([x, y, r]) => x === row.w - (baselineOn ? 35 : 59) && y === row.h / 2 && r === 12), `${row.name} draws ${baselineOn ? 'truthful Obstacles On' : 'Off'}`);
      assert.equal(ink.arcs.some(([x, y, r]) => x === row.w - (baselineOn ? 59 : 35) && y === row.h / 2 && r === 12), false);
      f.press(row.name);
    }
    f.screen.update({ ...f.view, lane: '360' });
    f.press('preview-mod-lane360');
    assert.deepEqual(f.calls, [], 'stale On and Off choices never reach host callbacks');
    f.screen.update({ ...f.view, paid: true });
    for (const row of rows) {
      assert.equal(f.find(row.name), row); assert.equal(row.locked, false); assert.equal(row.greyed, false);
      const ink = { fills: [], arcs: [] }; paintedText({ items: [row] }, ink);
      assert.equal(ink.fills.includes('#FFC93C'), false);
      f.press(row.name);
    }
    assert.equal(f.calls.length, 7);
    f.screen.update({ ...f.view, paid: false });
    for (const row of rows) { assert.equal(row.locked, true); f.press(row.name); }
    assert.equal(f.calls.length, 7, 'downgrade immediately suppresses requests without rebuilding');
  }
});

test('free accessibility requests cycle Off Left Right Off and Seated in both directions without optimistic writes', t => {
  for (const signedIn of [false, true]) {
    const f = fixture({ patch: { paid: false, signedIn, knees: undefined, modifiers: {} } }); t.after(() => f.cleanup());
    const hand = f.find('preview-mod-onehanded'), seated = f.find('preview-mod-seated');
    for (const row of [hand, seated]) { assert.equal(row.locked, false); assert.equal(row.greyed, false); }
    for (const [current, next, detail] of [[null, 'left', 'Choose Left, Right or both hands'], ['left', 'right', 'Left hand'], ['right', null, 'Right hand']]) {
      f.screen.update({ ...f.view, modifiers: { oneHanded: current } });
      assert.equal(paintedText({ items: [hand] })[1], detail);
      f.press(hand.name); f.press(hand.name);
      assert.deepEqual(f.calls.slice(-2), [['setModifier', 'oneHanded', next], ['setModifier', 'oneHanded', next]]);
    }
    for (const current of [undefined, true]) {
      f.screen.update({ ...f.view, modifiers: { seated: current } }); f.press(seated.name);
      assert.deepEqual(f.calls.at(-1), ['setModifier', 'seated', !current]);
    }
    assert.deepEqual(f.view.modifiers, {}, 'renderer never writes default or selected state');
  }
});

test('native modifier lock and loading suppress all modifier requests, including free accessibility', t => {
  const f = fixture({ xr: true }); t.after(() => f.cleanup());
  const rows = [...f.items].filter(p => p.name.startsWith('preview-mod-'));
  for (const patch of [{ modifiers: { ...f.view.modifiers, locked: true } }, { loading: true }]) {
    f.screen.update({ ...f.view, ...patch });
    for (const row of rows) f.press(row.name);
    assert.deepEqual(f.calls, []);
  }
  f.screen.update(f.view);
  for (const row of rows) f.press(row.name);
  assert.equal(f.calls.length, 10);
});

test('webcam lane targets remain explainable but presses make no change', t => {
  const f = fixture(); t.after(() => f.cleanup());
  for (const key of ['lane90', 'lane360']) {
    const p = f.find(`preview-mod-${key}`); assert.equal(p.greyed, true);
    f.press(`preview-mod-${key}`);
  }
  assert.deepEqual(f.calls, []); assert.equal(f.view.lane, 'off');
  f.press('preview-mod-knees'); assert.deepEqual(f.calls, [['setKnees', false]]);
});

test('modifier requests preserve the native key/value contract without starting play', t => {
  const f = fixture(); t.after(() => f.cleanup());
  f.press('preview-mod-nobombs'); f.press('preview-mod-nobombs'); f.press('preview-mod-seated');
  assert.deepEqual(f.calls, [['setModifier', 'noBombs', true], ['setModifier', 'noBombs', true], ['setModifier', 'seated', true]]);
  assert.deepEqual(f.view.modifiers, { noBombs: false, oneHanded: null, seated: false });
});

test('Mirror and Playback Speed use native numeric choices and wait for authoritative updates', t => {
  const f = fixture(); t.after(() => f.cleanup());
  const mirror = f.find('preview-mod-mirror'), speed = f.find('preview-mod-speed');
  assert.deepEqual(paintedText({ items: [mirror, speed] }), ['Mirror', 'Swap the chart left and right', 'Playback Speed', '1×']);
  f.press('preview-mod-mirror'); f.press('preview-mod-mirror');
  assert.deepEqual(f.calls, [['setModifier', 'mirror', true], ['setModifier', 'mirror', true]], 'no optimistic toggle');
  f.screen.update({ ...f.view, modifiers: { ...f.view.modifiers, mirror: true, speed: 1 } });
  f.press('preview-mod-mirror');
  assert.deepEqual(f.calls.at(-1), ['setModifier', 'mirror', false]);
  for (const [current, next] of [[1, 1.25], [1.25, .75], [.75, 1]]) {
    f.screen.update({ ...f.view, modifiers: { ...f.view.modifiers, speed: current } });
    assert.equal(f.find('preview-mod-speed'), speed, 'same existing row/target survives updates');
    assert.deepEqual(paintedText({ items: [speed] }), ['Playback Speed', `${current}×`]);
    f.press('preview-mod-speed'); f.press('preview-mod-speed');
    assert.deepEqual(f.calls.slice(-2), [['setModifier', 'speed', next], ['setModifier', 'speed', next]]);
  }
  f.screen.update({ ...f.view, loading: true });
  const before = f.calls.length;
  f.press('preview-mod-mirror'); f.press('preview-mod-speed');
  assert.equal(f.calls.length, before, 'pending host work prevents duplicate choices');
  f.screen.remove();
  mirror.onSelect(); speed.onSelect();
  assert.equal(f.calls.length, before, 'retired rows cannot mutate host state');
  assert.equal(f.calls.some(([key]) => key === 'play'), false);
});

test('host song rows are exact, clipped lists have bounded native scroll, and empty data stays empty', t => {
  const f = fixture(); t.after(() => f.cleanup());
  assert.equal([...f.items].filter(p => /^preview-song-\d+$/.test(p.name)).length, f.view.playlist.songs.length);
  const copy = paintedText(f);
  for (const song of f.view.playlist.songs) { assert.ok(copy.includes(song.title)); assert.ok(copy.includes(song.artist)); }
  assert.equal(f.find('preview-songs-up').disabled, true); assert.equal(f.find('preview-songs-down').disabled, false);
  assert.equal(f.find('preview-song-3').disabled, true, 'clipped rows cannot be selected');
  assert.equal(f.find('preview-modifiers-up').disabled, true); assert.equal(f.find('preview-modifiers-down').disabled, false);
  assert.equal(f.find('preview-mod-knees').disabled, true, 'last modifier starts outside the full viewport');
  f.press('preview-songs-down');
  assert.equal(f.find('preview-song-0').disabled, true, 'public motion disables moving row targets');
  assert.equal(f.find('preview-songs-down').disabled, true, 'arrows cannot race a tween');
  assert.deepEqual(f.calls, [], 'scroll never implies Play');
  f.screen.update({ ...f.view, playlist: { ...f.view.playlist, songs: [] }, progress: null });
  assert.equal([...f.items].filter(p => /^preview-song-\d+$/.test(p.name)).length, 0);
  assert.equal(f.find('preview-workout-cta').disabled, false, 'empty content still permits a host explanation');
  f.press('preview-workout-cta'); assert.deepEqual(f.calls, [['play']]);
  const emptyCopy = paintedText(f).join('\n');
  for (const song of f.view.playlist.songs) assert.equal(emptyCopy.includes(song.title), false);
  assert.doesNotMatch(emptyCopy, /\b(?:Last|Best)\s+\d[\d,]*\b/, 'unknown progress is not a fabricated score');
});

test('same-shape host updates preserve native parts and targets and use the latest authoritative state', t => {
  const f = fixture({ xr: true }); t.after(() => f.cleanup());
  const names = ['preview-workout', 'preview-mode-mixed', 'preview-mod-knees', 'preview-difficulty', 'preview-theme',
    'preview-workout-cta', 'preview-song-0', 'v2-top-bar'];
  const saved = names.map(name => f.find(name));
  f.screen.update({ ...f.view, mode: 'mixed', lane: '90', knees: false, difficulty: 5, useTheme: false,
    playlist: { ...f.view.playlist, songs: f.view.playlist.songs.map(s => ({ ...s, title: `${s.title} updated` })) } });
  names.forEach((name, i) => { assert.equal(f.find(name), saved[i], name); assert.equal(f.find(name).target, saved[i].target); });
  assert.deepEqual(f.calls, [], 'host updates do not echo action requests');
  f.press('preview-mod-knees'); f.press('preview-mod-lane90'); f.press('preview-difficulty'); f.press('preview-theme');
  assert.deepEqual(f.calls, [['setKnees', true], ['setLane', 'off'], ['setDifficulty', 'auto'], ['setUseTheme', true]]);
  const copy = paintedText(f); assert.ok(copy.includes('Host song 0 updated')); assert.equal(copy.includes('Host song 0'), false);
});

test('shared bars route explicit native actions and removal is scoped and idempotent', t => {
  const f = fixture(); t.after(() => f.cleanup());
  for (const key of ['home', 'search', 'library', 'friends', 'settings']) f.press(`v2-nav-${key}`);
  f.press('v2-top-bar');
  assert.deepEqual(f.calls.map(c => c[0]), ['home', 'search', 'library', 'friends', 'settings', 'account']);
  const foreign = f.kit.add({ name: 'unrelated-screen-part', x: 0, y: 0, w: 1, h: 1 });
  const foreignTick = () => {}; f.menu.app.on('update', foreignTick);
  const own = [...f.screen.parts], tooltip = f.find('v2-tooltip');
  assert.ok(tooltip?.keep, 'public tooltip belongs to the kit, not the screen');
  assert.equal(own.includes(tooltip), false);
  const before = new Set(f.updates);
  f.screen.remove(); const count = f.removals.length;
  assert.ok(own.every(p => !p.alive)); assert.deepEqual(new Set(f.items), new Set([foreign, tooltip]));
  assert.equal(tooltip.alive, true, 'screen removal preserves the reusable kit tooltip');
  assert.ok(f.updates.has(foreignTick));
  assert.equal(f.updates.size, before.size - 1, 'only the screen listener retires; shared tooltip listener remains');
  f.screen.remove(); f.screen.update(f.view);
  assert.equal(f.removals.length, count, 'no second disposal');
  assert.deepEqual(new Set(f.items), new Set([foreign, tooltip]));
  f.cleanup(); // Runs the fixture kit's onDispose callbacks, including shared tooltip cleanup.
  assert.deepEqual([...f.updates], [foreignTick], 'kit disposal releases its shared tooltip listener');
  assert.equal(foreign.alive, true);
});

test('5948 public target scale: every visible Preview target is >= TARGET_MIN with >= TARGET_GAP to its neighbours', () => {
  for (const options of [{}, { narrow: true }, { xr: true }]) {
    for (const tab of options.narrow ? ['modifiers', 'workout', 'playlist'] : [null]) {
      const f = fixture(options);
      try {
        if (tab) f.press(`preview-tab-${tab}`);
        // Route-owned targets only: v2-* bars are the producer's buildHomeV2Bars geometry; scrolling rows are clipped plates.
        // Every visible route-owned selectable part (rows included); hover-only song rows have a no-op hit and are checked below.
        const targets = [...f.items].filter(p => p.onSelect && !p.hidden && !p.name.startsWith('v2-') && !p.name.startsWith('preview-song-'));
        for (const p of targets) assert.ok(p.w >= TARGET_MIN && (p.h ?? p.w) >= TARGET_MIN, `${p.name} ${p.w}x${p.h}`);
        for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) {
          const [a, b] = [targets[i], targets[j]];
          if (Math.abs((a.depth ?? 1.75) - (b.depth ?? 1.75)) > 0.05) continue;
          assert.ok(gap(a, b) >= TARGET_GAP - 1e-9, `${JSON.stringify(options)} ${tab}: ${a.name} / ${b.name} gap ${gap(a, b)}`);
        }
        for (const name of ['songs', 'modifiers']) {
          const up = f.find(`preview-${name}-up`), down = f.find(`preview-${name}-down`);
          if (up && down) assert.ok(down.x - up.x >= TARGET_MIN + TARGET_GAP && up.y === down.y, `${name} arrow stride`);
        }
        // Hover-only song rows: their true extent stays TARGET_GAP clear of the arrow row and Issue.
        for (const p of [...f.items].filter(q => q.name.startsWith('preview-song-') && !q.hidden))
          for (const other of ['preview-songs-up', 'preview-songs-down', 'playlist-issue'].map(f.find)) assert.ok(gap(p, other) >= TARGET_GAP, `${p.name}/${other.name}`);
        // Relayout keeps the real callbacks.
        const expected = [];
        if (f.find('playlist-issue')) { f.press('playlist-issue'); expected.push('issue'); }
        if (f.find('preview-options')) { f.press('preview-options'); expected.push('options'); }
        assert.deepEqual(f.calls.map(c => c[0]), expected);
      } finally { f.cleanup(); }
    }
  }
});

test('existing native scroll reaches Ghost Notes and clamps at ten rows', t => {
  let now = 0; t.mock.method(performance, 'now', () => now);
  const f = fixture({ xr: true }); t.after(() => f.cleanup());
  for (let step = 0; step < 6; step++) {
    assert.equal(f.find('preview-modifiers-down').disabled, false);
    f.press('preview-modifiers-down');
    for (let frame = 0; frame < 6; frame++) { now += 50; for (const tick of f.updates) tick(); }
  }
  const visible = [...f.items].filter(p => p.name.startsWith('preview-mod-') && !p.disabled);
  assert.deepEqual(visible.map(p => p.name), ['knees', 'mirror', 'speed', 'ghostnotes'].map(key => `preview-mod-${key}`));
  assert.equal(f.find('preview-modifiers-down').disabled, true);
  f.press('preview-modifiers-down');
  assert.deepEqual(visible.map(p => p.y), visible.map((_, i) => 292 + TARGET_MIN / 2 + i * (TARGET_MIN + TARGET_GAP)));
  f.press('preview-mod-mirror'); f.press('preview-mod-speed');
  assert.deepEqual(f.calls, [['setModifier', 'mirror', true], ['setModifier', 'speed', 1.25]]);
});

test('modifier list keeps four whole rows, free accessibility first and paid relative order unchanged', t => {
  const f = fixture(); t.after(() => f.cleanup());
  const rows = [...f.items].filter(p => p.name.startsWith('preview-mod-'));
  assert.deepEqual(rows.map(p => p.name), ['onehanded','seated','lane90','lane360','obstacles','nobombs','knees','mirror','speed','ghostnotes'].map(key => `preview-mod-${key}`));
  assert.deepEqual(rows.map(p => p.h), Array(10).fill(TARGET_MIN));
  assert.deepEqual(rows.filter(p => !p.disabled).map(p => p.name), ['preview-mod-onehanded', 'preview-mod-seated', 'preview-mod-lane90', 'preview-mod-lane360']);
  for (let i = 0; i < rows.length - 1; i++) assert.equal(rows[i + 1].y - rows[i].y, TARGET_MIN + TARGET_GAP);
  assert.equal(f.find('preview-modifiers-up').disabled, true); assert.equal(f.find('preview-modifiers-down').disabled, false);
});
