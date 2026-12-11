// @ts-check
// SOURCE ONLY: actual renderer/public menu-kit helpers with small kit/menu doubles.
// Synthetic SDK-shaped data is not browser, live-provider or installed acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindMenuTheme, setPalette, menuMetrics, menuLayout, TARGET_MIN, TARGET_GAP, TEXT_MIN } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderSearchV2 } from '../src/integration/search-v2.js';

bindMenuTheme(primitives);
function vector(x = 0, y = 0, z = 0) {
  return { x, y, z, clone() { return vector(this.x, this.y, this.z); },
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; },
    set(x, y, z) { Object.assign(this, { x, y, z }); } };
}
function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
function map(index) {
  return { providerId: 'beatsaver', mapId: `host-map-${index}`, mapName: `Host map ${index}`,
    songName: `Host song ${index}`, songAuthorName: `Host artist ${index}`, levelAuthorName: `Host mapper ${index}`,
    description: `Host description ${index}`, durationSeconds: 181 + index, tags: ['dance'],
    versions: Array.from({ length: 5 }, (_, i) => ({ hash: `hash-${index}-${i}`, state: i ? 'Uploaded' : 'Published',
      coverUrl: null, createdAt: '2026-12-01T12:00:00Z', difficulties: [] })) };
}
function fixture({ narrow = false, xr = false, patch = {}, input = true, synchronous = null } = {}) {
  const previous = [globalThis.innerWidth, globalThis.innerHeight, globalThis.document];
  // Public hover tips measure their labels on a canvas, even in source tests.
  globalThis.document ??= { createElement: () => ({ getContext: () => ({ measureText: value => ({ width: String(value).length * 6 }) }) }) };
  globalThis.innerWidth = narrow ? 390 : 1600; globalThis.innerHeight = narrow ? 844 : 1000;
  const items = new Set(), updates = new Set(), callbacks = [], calls = [], sessions = [], removals = [];
  let serial = 0, cleaned = false;
  const menu = { xr: { active: xr }, hands: { targets: [] }, context: { worldAt: (x, y) => vector(x, y) },
    app: { on(_event, fn) { updates.add(fn); }, off(_event, fn) { updates.delete(fn); } },
    addTarget(name, _root, handlers) { const target = { name, ...handlers }; this.hands.targets.push(target); return target; } };
  const metrics = menuMetrics(menu), layout = menuLayout(menu);
  const kit = { menu, items, metrics, layout, profile: metrics.id, add(spec) {
    // Match createKit.add's real profile floor, not just the authored rectangle.
    if (spec.onSelect) spec = { ...spec, w: Math.max(metrics.TARGET_MIN, spec.w), h: Math.max(metrics.TARGET_MIN, spec.h ?? spec.w) };
    const p = { ...spec, key: spec.name, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1, mats: [],
      base: vector(spec.x, spec.y), root: { enabled: true, setPosition() {} }, redraw() {},
      set(patch) { Object.assign(this, patch); } };
    if (spec.onSelect) p.target = menu.addTarget(p.id, p.root, { onSelect: spec.onSelect });
    items.add(p); return p;
  }, remove(p) { removals.push(p); p.alive = false; items.delete(p); },
  reveal() {}, onDispose(fn) { callbacks.push(fn); } };
  const results = Array.from({ length: 7 }, (_, i) => map(i));
  const view = freeze({ query: 'host query', order: 'Relevance', page: 1, pages: 4, total: 27,
    results, selected: results[0], versionHash: results[0].versions[0].hash,
    loading: false, error: null, canNext: true, canPrevious: true, tags: [],
    paid: true, signedIn: true, handle: 'Host#1234', tierLabel: 'Premium', ...patch });
  const actions = Object.fromEntries(['search', 'setPage', 'setOrder', 'setTags', 'highlight', 'selectVersion', 'select',
    'home', 'searchRoute', 'library', 'friends', 'settings', 'account', 'fullscreen', 'calibrate']
    .map(key => [key, (...args) => calls.push([key, ...args])]));
  if (input) actions.requestQuery = request => {
    const session = { request, cleanups: 0 }; sessions.push(session);
    synchronous?.(request);
    return () => { session.cleanups++; };
  };
  const screen = renderSearchV2(kit, view, actions), find = name => [...items].find(p => p.name === name);
  return { screen, kit, menu, view, calls, sessions, removals, items, updates, find,
    press(name) { const p = find(name); assert.ok(p, `native part ${name} exists`); assert.equal(typeof p.onSelect, 'function'); p.onSelect(); },
    cleanup() {
      if (cleaned) return; cleaned = true;
      screen.remove(); for (const fn of callbacks) fn();
      [globalThis.innerWidth, globalThis.innerHeight, globalThis.document] = previous;
    } };
}
function paintedText(f, only = null) {
  const output = [], noop = () => {}, gradient = { addColorStop() {} };
  const g = new Proxy({ measureText: s => ({ width: String(s).length * 6 }),
    fillText: s => output.push(String(s)), createLinearGradient: () => gradient, createRadialGradient: () => gradient },
  { get: (target, key) => key in target ? target[key] : noop });
  // Inspect Search copy, not unrelated supplier SVG artwork (which needs browser Path2D).
  for (const p of only ? [f.find(only)] : [...f.items].filter(p => p.name.startsWith('search-'))) p?.draw?.(g, p.w, p.h, p);
  return output;
}
function inputTargets(f) {
  return [...f.items].filter(p => /^search-result-\d+$|^search-version-\d+$|^search-workout$/.test(p.name));
}

test('wide Search shares exact geometry and public bars in Light/Dark', () => {
  const snapshots = [];
  try {
    for (const palette of ['light', 'dark']) {
      setPalette(palette); const f = fixture();
      try {
        const geometry = [['search-filters', 220, 360], ['search-results', 800, 760], ['search-detail', 1380, 360]]
          .map(([name, x, w]) => { const p = f.find(name); assert.ok(p, name);
            assert.deepEqual([p.x, p.y, p.w, p.h], [x, 523, w, 650]); return [p.x, p.y, p.w, p.h]; });
        snapshots.push(geometry);
        assert.deepEqual([f.find('v2-header-bg').y, f.find('v2-nav-bg').y], [f.kit.layout.headerY, f.kit.layout.footerY]);
        assert.equal(f.find('search-tabs-bg'), undefined);
        // 5948 public scale: field, Search and Order are TARGET_MIN high with >= TARGET_GAP between them.
        assert.deepEqual([f.find('search-field').y, f.find('search-submit').y, f.find('search-order').y], [483, 555, 653]);
        assert.deepEqual([f.find('search-result-0').y, f.find('search-result-0').h], [270 + TARGET_MIN / 2, TARGET_MIN]);
        assert.equal(f.find('search-result-1').y - f.find('search-result-0').y, TARGET_MIN + TARGET_GAP);
        assert.equal(f.find('search-workout').y, 454); assert.deepEqual(f.calls, []);
      } finally { f.cleanup(); }
    }
    assert.deepEqual(snapshots[0], snapshots[1]);
  } finally { setPalette('dark'); }
});

test('authoritative order redraw stays live and real returned tags request backend filters without overlapping controls',t=>{
  const f=fixture();t.after(()=>f.cleanup());const order=f.find('search-order');
  f.screen.update({...f.view,order:'Rating'});assert.equal(f.find('search-order'),order);
  assert.ok(paintedText(f,'search-order').includes('Order: Rating'));
  assert.equal(f.find('search-page'),undefined,'pagination copy belongs in header, not over the fifth result');
  assert.equal(f.find('search-filter-tab-genre').disabled,true);
  f.press('search-filter-tab-tag');assert.equal(f.find('search-order'),undefined,'tag viewport retains its full height');
  f.press('search-tag-1');assert.deepEqual(f.calls,[['setTags',['dance']]]);
  f.press('search-tag-0');assert.deepEqual(f.calls.at(-1),['setTags',[]]);
});

test('detail loading/errors do not paint a false empty-search overlay over real result rows',t=>{
  const f=fixture({patch:{loading:true,selected:null,versionHash:null}});t.after(()=>f.cleanup());
  assert.deepEqual(paintedText(f,'search-results-empty'),[]);
  assert.ok(paintedText(f,'search-results-header').includes('Loading…'));
  f.screen.update({...f.view,loading:false,error:'Provider detail unavailable'});
  assert.deepEqual(paintedText(f,'search-results-empty'),[]);
  assert.ok(paintedText(f,'search-results-header').includes('Provider detail unavailable'));
  const idle=fixture({patch:{query:'',total:null,results:[],selected:null,versionHash:null}});t.after(()=>idle.cleanup());
  assert.ok(paintedText(idle,'search-results-empty').includes('Search BeatSaver'));
});

test('phone renders one 600-wide panel and result highlight opens Detail without Select; XR stays wide', () => {
  const f = fixture({ narrow: true });
  try {
    assert.deepEqual([f.find('search-results').x, f.find('search-results').w], [800, 600]);
    assert.equal(f.find('search-filters'), undefined); assert.equal(f.find('search-detail'), undefined);
    assert.equal(f.find('search-tabs-bg').y, f.kit.layout.centre.top + 52);
    f.press('search-result-0'); assert.deepEqual(f.calls, [['highlight', f.view.results[0].mapId]]);
    assert.deepEqual([f.find('search-detail').x, f.find('search-detail').w], [800, 600]);
    assert.equal(f.find('search-results'), undefined);
    for (const key of ['filters', 'results', 'detail']) {
      f.press(`search-tab-${key}`);
      for (const other of ['filters', 'results', 'detail']) {
        const p = f.find(`search-${other}`);
        if (key === other) assert.deepEqual([p.x, p.y, p.w, p.h], [800, 523, 600, 650]);
        else assert.equal(p, undefined);
      }
    }
    assert.equal(f.calls.length, 1);
  } finally { f.cleanup(); }
  const xr = fixture({ narrow: true, xr: true });
  try {
    assert.equal(xr.find('search-tabs-bg'), undefined);
    assert.deepEqual(['filters', 'results', 'detail'].map(key => xr.find(`search-${key}`).w), [360, 760, 360]);
  } finally { xr.cleanup(); }
});

test('results, versions, Select and pagination only request exact provider/controller actions', t => {
  const f = fixture(); t.after(() => f.cleanup());
  const before = JSON.stringify(f.view);
  f.press('search-result-1'); f.press('search-version-1'); f.press('search-workout');
  f.press('search-page-next'); f.press('search-page-next'); f.press('search-page-prev');
  assert.deepEqual(f.calls, [['highlight', f.view.results[1].mapId], ['selectVersion', f.view.selected.versions[1].hash],
    ['select'], ['setPage', 2], ['setPage', 2], ['setPage', 0]]);
  assert.equal(JSON.stringify(f.view), before, 'requests cannot optimistically change SDK results/selection/page');
  f.press('search-order'); f.press('search-order');
  assert.equal(f.calls.at(-1)[0], 'setOrder'); assert.deepEqual(f.calls.at(-1), f.calls.at(-2));
  assert.equal(typeof f.calls.at(-1)[1], 'string');
});

test('query focus disables own result/version/Select targets; drafts never change server results', t => {
  const f = fixture(); t.after(() => f.cleanup());
  const row = f.find('search-result-0'), before = JSON.stringify(f.view);
  f.press('search-field'); assert.equal(f.sessions.length, 1);
  const session = f.sessions[0], input = session.request;
  assert.equal(input.value, f.view.query);
  assert.ok(inputTargets(f).every(p => p.disabled), 'native focus isolates all search result actions');
  input.onChange('typed draft');
  assert.ok(paintedText(f, 'search-field').join(' ').includes('typed draft'));
  assert.equal(f.find('search-result-0'), row); assert.equal(JSON.stringify(f.view), before);
  assert.deepEqual(f.calls, [], 'typing is not a provider search');
  input.onSubmit('submitted query');
  assert.deepEqual(f.calls, [['search', 'submitted query']]); assert.equal(session.cleanups, 1);
  assert.equal(f.find('search-result-0').disabled, false);
  input.onSubmit('duplicate'); input.onChange('stale'); input.onCancel();
  assert.deepEqual(f.calls, [['search', 'submitted query']]); assert.equal(session.cleanups, 1);
});

// Font-sensitive canvas double: unlike paintedText, save/restore must model the
// real public text helper so caret placement cannot accidentally use the old font.
function paintedField(f) {
  const labels = [], rects = [], stack = [], noop = () => {};
  const width = (value, font) => String(value).length * Number(/([\d.]+)px/.exec(font)[1]) / 2;
  const g = new Proxy({ font: '10px sans-serif',
    save() { stack.push(this.font); }, restore() { this.font = stack.pop(); },
    measureText(value) { return { width: width(value, this.font) }; },
    fillText(value, x, y) { labels.push({ value, x, y, width: width(value, this.font) }); },
    fillRect(...rect) { rects.push(rect); } },
  { get: (target, key) => key in target ? target[key] : noop });
  const field = f.find('search-field'); field.draw(g, field.w, field.h, field);
  return { label: labels.at(-1), caret: rects.find(rect => rect[2] === 2 && rect[3] === f.kit.metrics.TEXT_MIN) };
}

for (const xr of [false, true]) for (const query of ['', 'Linkin Park', 'Linkin Park '.repeat(12)]) {
  test(`${xr ? 'virtual keyboard' : 'webcam/native'} callback draft caret follows painted text and retains input through updates (${query.length} chars)`, t => {
    const f = fixture({ xr }); t.after(() => f.cleanup());
    f.press('search-field'); const session = f.sessions[0];
    session.request.onChange(query);
    const painted = paintedField(f);
    assert.ok(painted.caret, 'focused field paints its caret');
    assert.equal(painted.caret[0], painted.label.x + (query ? painted.label.width : 0) + 2,
      'caret uses the displayed font and ellipsised text width, not the full draft or restored font');
    assert.equal(painted.label.value.endsWith('…'), query.length > 32);
    f.screen.update({ ...f.view, results: f.view.results.slice(0, 2) });
    f.press('search-field');
    assert.equal(f.sessions.length, 1, 'redraw/rebuild must not replace the active entry');
    assert.equal(session.cleanups, 0, 'draft retains the same native focus or virtual keyboard session');
    assert.deepEqual(paintedField(f), painted);
    assert.deepEqual(f.calls, [], 'redraw must not submit or search');
    session.request.onChange('Linkin Park!');
    assert.equal(paintedField(f).label.value, 'Linkin Park!');
    session.request.onSubmit('Linkin Park!');
    assert.equal(session.cleanups, 1); assert.deepEqual(f.calls, [['search', 'Linkin Park!']]);
    assert.equal(paintedField(f).caret, undefined, 'closed input has no caret');
  });
}

test('cancel restores authoritative query and retires input once, including stale callbacks', t => {
  const f = fixture(); t.after(() => f.cleanup());
  f.press('search-field'); const old = f.sessions[0]; old.request.onChange('unsaved'); old.request.onCancel();
  assert.equal(old.cleanups, 1); assert.deepEqual(f.calls, []);
  assert.ok(paintedText(f, 'search-field').join(' ').includes(f.view.query));
  f.press('search-field'); assert.equal(f.sessions[1].request.value, f.view.query);
  old.request.onSubmit('stale submitted'); old.request.onChange('stale draft'); old.request.onCancel();
  assert.deepEqual(f.calls, []); assert.equal(old.cleanups, 1);
  f.sessions[1].request.onCancel(); assert.equal(f.sessions[1].cleanups, 1);
});

test('synchronous input completion still releases returned cleanup exactly once', () => {
  for (const kind of ['onSubmit', 'onCancel']) {
    const f = fixture({ synchronous: request => request[kind]('immediate query') });
    try {
      f.press('search-field'); assert.equal(f.sessions[0].cleanups, 1);
      assert.deepEqual(f.calls, kind === 'onSubmit' ? [['search', 'immediate query']] : []);
      f.screen.remove(); assert.equal(f.sessions[0].cleanups, 1);
    } finally { f.cleanup(); }
  }
});

test('missing native query service is an explicit disabled gap, not an invented keyboard', t => {
  const f = fixture({ input: false }); t.after(() => f.cleanup());
  assert.equal(f.find('search-field').disabled, true);
  assert.match(paintedText(f).join('\n'), /unavailable|not available|not connected/i);
  assert.equal(f.sessions.length, 0); assert.deepEqual(f.calls, []);
});

test('real SDK song/detail/version copy is used and empty/loading/error never fabricate results', t => {
  const f = fixture(); t.after(() => f.cleanup());
  const copy = paintedText(f).join('\n');
  assert.ok(copy.includes(f.view.selected.songName)); assert.ok(copy.includes(f.view.selected.songAuthorName));
  assert.ok(copy.includes(f.view.selected.levelAuthorName));
  assert.ok(copy.includes(f.view.selected.versions[0].hash)); assert.ok(copy.includes('Published'));
  assert.equal([...f.items].filter(p => /^search-result-\d+$/.test(p.name)).length, f.view.results.length);
  for (const state of [{ loading: true, error: null }, { loading: false, error: 'Host provider unavailable' }, { loading: false, error: null }]) {
    f.screen.update({ ...f.view, ...state, results: [], selected: null, versionHash: null, total: 0, pages: 0, canNext: false, canPrevious: false });
    assert.equal([...f.items].filter(p => /^search-result-\d+$|^search-version-\d+$/.test(p.name)).length, 0);
    assert.equal(f.find('search-workout')?.disabled ?? true, true);
    const empty = paintedText(f).join('\n');
    assert.equal(empty.includes(f.view.selected.songName), false);
    if (state.error) assert.ok(empty.includes(state.error));
    if (state.loading) assert.match(empty, /loading|searching/i);
    assert.deepEqual(f.calls, [], 'host updates do not request work');
  }
});

test('public moving lists clip hit regions, disable motion targets and retain pagination bounds', t => {
  const f = fixture({ xr: true }); t.after(() => f.cleanup());
  assert.equal(f.find('search-results-up').disabled, true); assert.equal(f.find('search-results-down').disabled, false);
  assert.equal(f.find('search-result-0').disabled, false); assert.equal(f.find('search-result-5').disabled, true);
  assert.equal(f.find('search-version-4').disabled, true, 'off-viewport versions cannot select');
  for (const name of ['search-results-up', 'search-results-down', 'search-page-prev', 'search-page-next']) assert.equal(f.find(name).y, 810);
  assert.deepEqual([f.find('search-page-prev').x, f.find('search-page-next').x], [600, 1000]);
  f.press('search-results-down'); assert.equal(f.find('search-result-0').disabled, true);
  assert.equal(f.find('search-results-down').disabled, true); assert.deepEqual(f.calls, []);
  f.screen.update({ ...f.view, canNext: false, canPrevious: false });
  assert.equal(f.find('search-page-prev').disabled, true); assert.equal(f.find('search-page-next').disabled, true);
});

for (const [profile, options, height, gap, visible] of [
  ['desktop', {}, 56, 16, 7], ['mobile', { narrow: true }, 75, 16, 5], ['vr', { xr: true }, 75, 25, 5],
]) test(`${profile}: actual native row dimensions contain first/edge rows and normal scrolling reaches last`, t => {
  let now = 0; t.mock.method(performance, 'now', () => now);
  const f = fixture({ ...options, patch: { results: Array.from({ length: 12 }, (_, i) => map(i)) } });
  t.after(() => f.cleanup());
  assert.equal(f.kit.metrics.id, profile);
  const row = i => f.find(`search-result-${i}`);
  const bottom = 270 + visible * (height + gap) - gap;
  assert.equal(row(0).h, height, 'native minimum, not the authored desktop height');
  assert.equal(row(0).y - row(0).h / 2, 270);
  assert.equal(row(visible - 1).y + row(visible - 1).h / 2, bottom);
  assert.equal(row(1).y - row(0).y - height, gap);
  assert.equal(row(0).disabled, false); assert.equal(row(visible - 1).disabled, false);
  assert.equal(row(visible).disabled, true);
  const settle = () => { for (let tick = 0; tick < 7; tick++) { now += 50; for (const update of f.updates) update(); } };
  for (let offset = 1; offset <= 12 - visible; offset++) {
    f.press('search-results-down');
    assert.equal(row(offset).disabled, true, 'moving rows retain the genuine disabled guard');
    settle();
    assert.equal(row(offset).y - height / 2, 270);
    assert.equal(row(offset).disabled, false);
    assert.equal(row(offset + visible - 1).disabled, false);
    assert.equal(row(offset - 1).disabled, true);
  }
  assert.equal(f.find('search-results-down').disabled, true);
  assert.equal(row(11).y + height / 2, bottom);
  for (let offset = 12 - visible; offset > 0; offset--) { f.press('search-results-up'); settle(); }
  assert.equal(row(0).disabled, false); assert.equal(f.find('search-results-up').disabled, true);
  f.screen.update({ ...f.view, results: Array.from({ length: 12 }, (_, i) => map(i)), loading: true });
  assert.equal(row(0).disabled, true, 'loading is never force-enabled');
  f.screen.update({ ...f.view, results: Array.from({ length: 12 }, (_, i) => map(i)), loading: false });
  if (!options.narrow) {
    f.press('search-field'); assert.equal(row(0).disabled, true, 'native query focus still isolates results');
    f.sessions[0].request.onCancel(); assert.equal(row(0).disabled, false);
  }
  assert.deepEqual(f.calls, [], 'scrolling/focus never select or submit provider rows');
  if (options.narrow) f.press('search-tab-detail');
  const versionsVisible = Math.floor((810 - height / 2 - 566) / (height + gap));
  assert.equal(f.find('search-version-0').y - height / 2, 566);
  assert.equal(f.find('search-version-0').h, height);
  assert.equal(f.find(`search-version-${versionsVisible - 1}`).disabled, false);
  assert.equal(f.find(`search-version-${versionsVisible}`).disabled, true);
  if (options.narrow) f.press('search-tab-filters');
  f.press('search-filter-tab-tag');
  const tagTop = 301 + height + gap + height / 2 + 24 + 20;
  assert.equal(f.find('search-tag-0').y - height / 2, tagTop);
  assert.equal(f.find('search-tag-0').h, height);
  assert.equal(f.find('search-tag-0').disabled, false);
});

test('same-shape authoritative updates preserve native identities; shape changes rebuild safely', t => {
  const f = fixture(); t.after(() => f.cleanup());
  const names = ['search-field', 'search-result-0', 'search-version-0', 'search-workout', 'v2-top-bar'];
  const saved = names.map(name => ({ part: f.find(name), target: f.find(name).target }));
  const changed = { ...f.view.selected, songName: 'Updated host song' };
  f.screen.update({ ...f.view, query: 'updated host query', results: [changed, ...f.view.results.slice(1)], selected: changed });
  names.forEach((name, i) => { assert.equal(f.find(name), saved[i].part, name); assert.equal(f.find(name).target, saved[i].target); });
  assert.ok(paintedText(f).join('\n').includes(changed.songName)); assert.deepEqual(f.calls, []);
  const oldRow = f.find('search-result-6');
  f.screen.update({ ...f.view, results: f.view.results.slice(0, 2) });
  assert.equal(f.find('search-result-6'), undefined); assert.equal(oldRow.alive, false);
  assert.equal([...f.items].filter(p => /^search-result-\d+$/.test(p.name)).length, 2);
  f.press('search-result-1'); assert.deepEqual(f.calls, [['highlight', f.view.results[1].mapId]]);
});

test('shared navigation is request-only; remove is scoped, idempotent and kills live/stale input', t => {
  const f = fixture(); t.after(() => f.cleanup());
  for (const key of ['home', 'library', 'friends', 'settings']) f.press(`v2-nav-${key}`);
  f.press('v2-top-bar'); assert.deepEqual(f.calls.map(c => c[0]), ['home', 'library', 'friends', 'settings', 'account']);
  f.calls.length = 0;
  const foreign = f.kit.add({ name: 'independent-screen-part', x: 0, y: 0, w: 1, h: 1 }), foreignTick = () => {};
  f.menu.app.on('update', foreignTick);
  f.press('search-field'); const session = f.sessions[0]; session.request.onChange('pending');
  const own = [...f.screen.parts], shared = [...f.items].filter(p => p.keep), before = new Set(f.updates);
  f.screen.remove(); const count = f.removals.length;
  assert.equal(session.cleanups, 1); assert.ok(own.every(p => !p.alive)); assert.equal(foreign.alive, true);
  assert.deepEqual(new Set(f.items), new Set([foreign, ...shared])); assert.ok(shared.every(p => p.alive));
  assert.ok(f.updates.has(foreignTick)); assert.equal(f.updates.size, before.size - 1);
  session.request.onChange('stale'); session.request.onSubmit('stale'); session.request.onCancel();
  f.screen.update(f.view); f.screen.remove();
  assert.deepEqual(f.calls, []); assert.equal(session.cleanups, 1); assert.equal(f.removals.length, count);
  assert.deepEqual(new Set(f.items), new Set([foreign, ...shared]));
  f.cleanup(); assert.deepEqual([...f.updates], [foreignTick]); assert.equal(foreign.alive, true);
});

test('5948 public target scale: Search up/down pairs and page buttons keep TARGET_MIN with TARGET_GAP edges', () => {
  const gap = (a, b) => Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2);
  for (const options of [{}, { xr: true }]) {
    const f = fixture(options);
    try {
      const pairs = [['search-results-up', 'search-results-down'], ['search-songs-up', 'search-songs-down']];
      for (const [upName, downName] of pairs) {
        const up = f.find(upName), down = f.find(downName);
        assert.ok(up && down, upName);
        assert.equal(up.y, down.y); assert.ok(down.x - up.x >= TARGET_MIN + TARGET_GAP, `${upName} stride ${down.x - up.x}`);
        assert.ok(gap(up, down) >= TARGET_GAP);
      }
      const row = ['search-page-prev', 'search-results-up', 'search-results-down', 'search-page-next'].map(f.find);
      for (const p of row) assert.ok(p.w >= TARGET_MIN && p.h >= TARGET_MIN, `${p.name} ${p.w}x${p.h}`);
      for (let i = 0; i < row.length - 1; i++) assert.ok(gap(row[i], row[i + 1]) >= TARGET_GAP, `${row[i].name}/${row[i + 1].name} ${gap(row[i], row[i + 1])}`);
      f.press('search-page-next'); f.press('search-page-prev');
      assert.deepEqual(f.calls, [['setPage', 2], ['setPage', 0]]);
    } finally { f.cleanup(); }
  }
  const f = fixture(); f.press('search-filter-tab-tag');
  try {
    const up = f.find('search-filter-up'), down = f.find('search-filter-down');
    assert.ok(down.x - up.x >= TARGET_MIN + TARGET_GAP && gap(up, down) >= TARGET_GAP);
  } finally { f.cleanup(); }
});

test('5948 public target scale: every visible Search target and selectable row is >= TARGET_MIN with >= TARGET_GAP', () => {
  const gap = (a, b) => Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2);
  const layouts = [[{}, null], [{}, 'search-filter-tab-tag'], [{ narrow: true }, 'search-tab-filters'], [{ narrow: true }, 'search-tab-results'], [{ narrow: true }, 'search-tab-detail']];
  for (const [options, press] of layouts) {
    const f = fixture(options);
    try {
      if (press) f.press(press);
      const targets = [...f.items].filter(p => p.onSelect && !p.hidden && !p.name.startsWith('v2-'));
      for (const p of targets) assert.ok(p.w >= TARGET_MIN && p.h >= TARGET_MIN, `${press} ${p.name} ${p.w}x${p.h}`);
      for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) {
        const [a, b] = [targets[i], targets[j]];
        if (Math.abs((a.depth ?? 1.75) - (b.depth ?? 1.75)) > 0.05) continue;
        assert.ok(gap(a, b) >= TARGET_GAP - 1e-9, `${press}: ${a.name}/${b.name} ${gap(a, b)}`);
      }
    } finally { f.cleanup(); }
  }
  // Whole visible rows, each list's existing scroll range covers the rest.
  const f = fixture({ xr: true });
  try {
    assert.deepEqual([...f.items].filter(p => p.name.startsWith('search-result-') && !p.disabled).length, 5);
    assert.deepEqual([...f.items].filter(p => p.name.startsWith('search-version-') && !p.disabled).length, 2);
    f.press('search-songs-down'); assert.equal(f.find('search-songs-down').disabled, true, 'versions scroll with the existing motion');
  } finally { f.cleanup(); }
});
