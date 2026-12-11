// @ts-check
// SOURCE ONLY: real utility renderers + installed public3cf menu helpers, menu/canvas doubles.
// No actual world/auth/privacy endpoint, app binding, browser or visual acceptance is claimed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Vec3, BoundingBox } from 'playcanvas';
import { createHands, HOLD_MS } from '../src/menu/hands.js';
import { bindMenuTheme, setPalette, themeList, palette, TARGET_MIN, TARGET_GAP } from '@aerobeat/web-ui/menu-kit';
import * as aqua from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderThemesV2, renderMoreV2, renderPrivacyV2 } from '../src/integration/utilities-v2.js';
bindMenuTheme(aqua);
const renderers = [renderThemesV2, renderMoreV2, renderPrivacyV2];
const themes = () => themeList().map(row => ({ ...row, locked: false }));
const privacy = () => [{ id: 'capture', label: 'Share my play data', sub: 'On', on: true },
  { id: 'region', label: 'Show my country', sub: 'Off · community totals', on: false }];
const viewFor = render => ({ rows: render === renderThemesV2 ? themes() : render === renderPrivacyV2 ? privacy() : undefined,
  currentId: 'frutiger-aqua', signedIn: true, handle: 'Actual#1234', tierLabel: 'Premium', paid: true, me: { tier: 'paid' } });
test('guest and free utility navigation never paywalls Search or Library', () => {
  for (const render of renderers) for (const signedIn of [false, true]) {
    const f = fixture(render, { paid: false, signedIn });
    for (const name of ['v2-nav-search', 'v2-nav-library']) { assert.equal(f.find(name).locked, false); f.press(name); }
    assert.deepEqual(f.calls, [['search'], ['library']]); f.cleanup();
  }
});
const freeze = obj => { if (obj && typeof obj === 'object') { Object.values(obj).forEach(freeze); Object.freeze(obj); } return obj; };
function vector(x = 0, y = 0, z = 0) {
  return { x, y, z, clone() { return vector(this.x, this.y, this.z); },
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; },
    set(x, y, z) { Object.assign(this, { x, y, z }); } };
}
function fixture(render, patch = {}, { narrow = false, xr = false, callbacks = {} } = {}) {
  const previous = [globalThis.innerWidth, globalThis.innerHeight, globalThis.document];
  globalThis.innerWidth = narrow ? 390 : 1600; globalThis.innerHeight = narrow ? 844 : 1000;
  globalThis.document ??= { createElement: () => ({ getContext: () => ({ measureText: value => ({ width: String(value).length * 6 }) }) }) };
  const items = new Set(), listeners = new Set(), disposals = [], calls = [], reveals = [], removed = []; let serial = 0;
  const menu = { xr: { active: xr }, hands: { targets: [] }, context: { worldAt: (x, y) => vector(x, y) },
    app: { on(_event, fn) { listeners.add(fn); }, off(_event, fn) { listeners.delete(fn); } } };
  const kit = { menu, items, onDispose(fn) { disposals.push(fn); },
    add(spec) {
      const p = { ...spec, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1, mats: [], redraws: 0,
        redraw() { this.redraws++; }, set(patch) { Object.assign(this, patch); },
        base: vector(spec.x, spec.y), root: { enabled: true, setPosition() {} } };
      if (spec.onSelect) { p.target = { name: p.id, onSelect: spec.onSelect }; menu.hands.targets.push(p.target); }
      items.add(p); return p;
    },
    remove(p) { removed.push(p); p.alive = false; items.delete(p); menu.hands.targets = menu.hands.targets.filter(t => t.name !== p.id); },
    reveal(parts, options) { reveals.push({ parts: [...parts], options }); },
  };
  const actions = Object.fromEntries(['select', 'back', 'home', 'search', 'library', 'friends', 'settings', 'account', 'calibrate', 'fullscreen']
    .map(name => [name, (...args) => calls.push([name, ...args])]));
  Object.assign(actions, callbacks);
  const view = freeze({ ...viewFor(render), ...patch }), screen = render(kit, view, actions);
  const find = name => [...items].find(p => p.name === name);
  return { screen, menu, kit, items, view, find, calls, reveals, removed, listeners,
    press(name) { const p = find(name); assert.ok(p, name); if (!p.hidden && !p.disabled && !p.locked && !p.target?.disabled) p.onSelect?.(); },
    draw(only) {
      const painted = [], images = [];
      const g = new Proxy({ measureText(s) { return { width: String(s).length * 7 }; },
        fillText(s) { painted.push(String(s)); }, drawImage(img) { images.push(img); } },
      { get: (obj, key) => key in obj ? obj[key] : () => {} });
      for (const p of only ? [find(only)] : items) if (p && !p.hidden) p.draw?.(g, p.w, p.h, p);
      return { painted, images };
    },
    cleanup() { screen.remove(); for (const dispose of disposals) dispose(); [globalThis.innerWidth, globalThis.innerHeight, globalThis.document] = previous; },
  };
}

test('all three compose current public bars and centre panels in Light and Dark, without invoking actions', () => {
  try {
    for (const palette of ['light', 'dark']) for (const render of renderers) {
      setPalette(palette); const f = fixture(render);
      try {
        const p = f.find(render === renderThemesV2 ? 'theme-list' : render === renderMoreV2 ? 'more-v2-panel' : 'privacy-v2-panel');
        assert.deepEqual([p.x, p.y, p.w, p.h], [800, 523, 760, 650]);
        assert.deepEqual([f.find('v2-header-bg').y, f.find('v2-nav-bg').y], [114, 915]);
        assert.ok(f.draw().painted.length); assert.deepEqual(f.calls, []);
      } finally { f.cleanup(); }
    }
  } finally { setPalette('light'); }
});

test('More contains actual Settings and Library only and preserves their native part IDs and callbacks', () => {
  const f = fixture(renderMoreV2);
  try {
    assert.deepEqual([...f.items].filter(p => p.name.startsWith('more-') && p.onSelect).map(p => p.name), ['more-settings', 'more-library']);
    f.press('more-settings'); f.press('more-library'); f.press('back');
    assert.deepEqual(f.calls, [['settings'], ['library'], ['back']]);
    assert.ok(!f.draw().painted.some(t => /History|Free and Pro|stamps/.test(t)));
  } finally { f.cleanup(); }
});

test('Privacy renders only the two actual toggles, never the separate Friends share/privacy prototype', () => {
  const f = fixture(renderPrivacyV2, { rows: [...privacy(), { id: 'shareScore', label: 'Share athlete score', on: true }, { id: 'friends', label: 'Friends', on: true }] });
  try {
    assert.deepEqual([...f.items].filter(p => /^privacy-/.test(p.name) && p.onSelect).map(p => p.name), ['privacy-capture', 'privacy-region']);
    assert.ok(f.draw().painted.includes('Share my play data')); assert.ok(f.draw().painted.includes('Show my country'));
    f.press('privacy-capture'); f.press('privacy-region');
    assert.deepEqual(f.calls, [['select', 'capture'], ['select', 'region']]);
    assert.equal(f.view.rows[0].on, true); assert.equal(f.view.rows[1].on, false);
  } finally { f.cleanup(); }
});

test('Privacy stays controller-owned through saving/error/retry and complete updated row values', () => {
  const f = fixture(renderPrivacyV2);
  try {
    const oldPart = f.find('privacy-capture'), array = f.screen.parts;
    f.press('privacy-capture'); assert.equal(f.view.rows[0].on, true);
    f.screen.update({ ...f.view, saving: true }); f.press('privacy-capture'); assert.equal(f.calls.length, 1);
    assert.equal(f.find('privacy-capture').disabled, true); assert.ok(f.draw().painted.includes('Saving…'));
    f.screen.update({ ...f.view, error: 'Save failed' }); assert.equal(f.find('privacy-capture'), oldPart);
    assert.ok(f.draw().painted.includes('Save failed')); f.press('privacy-capture');
    f.screen.update({ ...f.view, rows: [{ ...privacy()[0], on: false }, privacy()[1]] });
    assert.equal(f.screen.parts, array); assert.equal(f.calls.length, 2);
  } finally { f.cleanup(); }
});

test('unknown/locked/disabled privacy values never become consent or actionable false toggles', () => {
  const f = fixture(renderPrivacyV2, { rows: [{ id: 'capture', label: 'Share my play data' }, { ...privacy()[1], locked: true }] });
  try {
    assert.equal(f.find('privacy-capture').disabled, true); assert.equal(f.find('privacy-region').disabled, true);
    assert.ok(f.draw('privacy-capture').painted.includes('—')); f.press('privacy-capture'); f.press('privacy-region'); assert.deepEqual(f.calls, []);
    f.screen.update({ ...f.view, rows: [{ ...privacy()[0], disabled: true }] });
    assert.equal(f.find('privacy-region'), undefined); assert.equal(f.find('privacy-capture').disabled, true);
  } finally { f.cleanup(); }
});

test('unknown rows remain unknown and missing callback does not create an inert-looking enabled request', () => {
  for (const render of renderers) {
    const f = fixture(render, { rows: [], currentId: null, signedIn: undefined }, { callbacks: { select: undefined, library: undefined } });
    try {
      const text = f.draw().painted; assert.ok(text.includes('—')); assert.ok(!text.includes('Frutiger Aqua'));
      if (render === renderThemesV2) assert.equal(f.find('theme-switch').disabled, true);
      if (render === renderMoreV2) assert.equal(f.find('more-library').disabled, true);
      assert.deepEqual(f.calls, []);
    } finally { f.cleanup(); }
  }
});

test('Themes uses actual supplied four public bases; no local dev/admin switch grants variants', () => {
  const bases = ['frutiger-aqua', 'winter-holidays', 'new-years', 'frutiger-aero'];
  for (const patch of [{}, { admin: true, dev: true, tier: 'admin' }, { me: { tier: 'paid' }, admin: true }, { me: null }]) {
    const f = fixture(renderThemesV2, patch);
    try { assert.deepEqual([...f.items].filter(p => p.name.startsWith('theme-row-')).map(p => p.name.slice(10)), bases); }
    finally { f.cleanup(); }
  }
});

test('only genuine supplied me.tier admin displays supplied admin variants, with withdrawal on next complete update', () => {
  const f = fixture(renderThemesV2, { me: { tier: 'admin' } });
  try {
    const rows = [...f.items].filter(p => p.name.startsWith('theme-row-')); assert.equal(rows.length, 13);
    f.screen.update({ ...f.view, selectedId: 'winter-holidays--peppermint' });
    assert.ok(f.draw('theme-preview').painted.some(s => /Peppermint/.test(s)));
    const switchOld = f.find('theme-switch');
    f.screen.update({ ...f.view, me: { tier: 'paid' } });
    assert.equal([...f.items].filter(p => p.name.startsWith('theme-row-')).length, 4);
    assert.equal(f.find('theme-switch').disabled, true); switchOld.onSelect(); assert.deepEqual(f.calls, []);
    assert.ok(f.draw('theme-preview').painted.includes('—'));
  } finally { f.cleanup(); }
});

test('theme highlight is presentation-only; Switch emits original theme ID but never changes current theme/world', () => {
  const before = { ...palette }, f = fixture(renderThemesV2);
  try {
    f.press('theme-row-winter-holidays'); assert.deepEqual(f.calls, []);
    assert.ok(f.draw('theme-preview').painted.includes('Winter Holidays'));
    f.press('theme-switch'); assert.deepEqual(f.calls, [['select', 'winter-holidays']]);
    assert.equal(f.view.currentId, 'frutiger-aqua'); assert.deepEqual(palette, before);
    f.screen.update({ ...f.view, currentId: 'winter-holidays' });
    assert.equal(f.find('theme-switch').disabled, true); assert.ok(f.draw('theme-switch').painted.includes('Current theme'));
  } finally { f.cleanup(); }
});

test('guests and free athletes preview every public theme; only Switch is crowned', () => {
  for (const me of [null, {tier:'free'}]) for (const narrow of [false, true]) {
    const f = fixture(renderThemesV2, {me, switchLocked:true, paid:false}, {narrow});
    try {
      assert.equal([...f.items].filter(p => p.name.startsWith('theme-row-')).length, 4);
      if (!narrow) assert.equal(f.find('theme-switch').locked, false, 'Current theme is not an upsell');
      f.press('theme-row-winter-holidays');
      assert.ok(f.draw('theme-preview').painted.includes('Winter Holidays'));
      assert.ok([...f.items].filter(p => p.name.startsWith('theme-row-')).every(p => !p.locked));
      const action = f.find('theme-switch');
      assert.equal(action.locked, true); assert.equal(action.disabled, false);
      action.onSelect(); assert.deepEqual(f.calls, [], 'stale direct callback never switches');
      f.screen.update({...f.view, me:{tier:'paid'}, switchLocked:false});
      assert.equal(f.find('theme-switch').locked, false);
      f.press('theme-switch'); assert.deepEqual(f.calls, [['select','winter-holidays']]);
    } finally { f.cleanup(); }
  }
});

test('theme locked, unknown eligibility, disabled and saving states suppress selection without inventing Premium state', () => {
  for (const patch of [{ locked: true }, { locked: undefined }, { locked: false, disabled: true }]) {
    const rows = themes().map(row => row.id === 'winter-holidays' ? { ...row, ...patch } : row);
    const f = fixture(renderThemesV2, { rows });
    try { f.press('theme-row-winter-holidays'); assert.equal(f.find('theme-switch').disabled, true); f.press('theme-switch'); assert.deepEqual(f.calls, []); }
    finally { f.cleanup(); }
  }
  const f = fixture(renderThemesV2, { selectedId: 'winter-holidays', saving: true, error: 'Host save pending' });
  try { assert.equal(f.find('theme-switch').disabled, true); f.press('theme-switch'); assert.ok(f.draw().painted.includes('Host save pending')); assert.deepEqual(f.calls, []); }
  finally { f.cleanup(); }
});

test('theme list uses public clipped scroll/motion: fourth base is reachable, partial rows cannot select', t => {
  const f = fixture(renderThemesV2);
  try {
    assert.equal(f.find('theme-row-frutiger-aero').hidden, true); assert.equal(f.find('theme-row-frutiger-aero').target.disabled, true);
    f.press('theme-down'); assert.equal(f.find('theme-row-winter-holidays').target.disabled, true);
    // Public scrollMotion caps stalled-frame progress at 50 ms (producer 8f009ad): drive ordinary frames.
    let now = performance.now();
    t.mock.method(performance, 'now', () => now);
    for (let frame = 0; frame < 30; frame++) { now += 16; for (const tick of f.listeners) tick(); }
    assert.equal(f.find('theme-row-frutiger-aero').hidden, false); assert.equal(f.find('theme-row-frutiger-aero').target.disabled, false);
    f.press('theme-row-frutiger-aero'); f.press('theme-switch'); assert.deepEqual(f.calls, [['select', 'frutiger-aero']]);
    assert.equal(f.find('theme-down').disabled, true); assert.equal(f.find('theme-up').disabled, false);
  } finally { f.cleanup(); }
});

test('XR registered ray holds scroll to the fourth world, select Aero, then activate Switch', t => {
  // Deliberately retain the PRE-sort public-kit order: Aero starts below the three-row viewport.
  // Real hands/ray hold code + real renderer/scroll helpers; projection/GPU bounds remain doubles.
  let now = 0; t.mock.method(performance, 'now', () => now);
  const f = fixture(renderThemesV2, {}, { xr: true }), originalHands = f.menu.hands;
  const app = new EventEmitter(), canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1600, height: 1000 });
  app.graphicsDevice = { canvas };
  const hands = createHands({ Vec3, BoundingBox }, app, null, { project: (point, out) => out.copy(point) });
  f.menu.hands = hands;
  const inputs = [];
  for (const p of f.items) if (p.onSelect) {
    const disabled = p.target?.disabled;
    const entity = { findComponents: () => [{ enabled: true, entity: { enabled: p.root.enabled && !p.hidden },
      meshInstances: [{ aabb: new BoundingBox(new Vec3(p.x, p.y, 1), new Vec3(p.w / 2, p.h / 2, .01)) }] }] };
    p.target = hands.register(p.id, entity, { onSelect: input => { inputs.push([p.name, input]); p.onSelect(input); } });
    p.target.disabled = disabled;
  }
  const frame = (ms = 16) => { now += ms; app.emit('update'); for (const tick of f.listeners) tick(); };
  const rayHold = name => {
    const p = f.find(name); assert.ok(p && !p.hidden && !p.disabled && !p.target.disabled, `${name} is reachable`);
    hands.setRay({ x: p.x, y: p.y, pressed: false }); frame();
    hands.setRay({ x: p.x, y: p.y, pressed: true }); frame(); frame(HOLD_MS);
    hands.setRay({ x: p.x, y: p.y, pressed: false }); frame();
  };
  try {
    assert.equal(f.find('theme-row-frutiger-aero').hidden, true);
    const arrow = f.find('theme-down');
    assert.ok(arrow.x > 0 && arrow.x < 1600 && arrow.y > 0 && arrow.y < 1000);
    assert.ok(arrow.w >= TARGET_MIN && arrow.h >= TARGET_MIN);
    rayHold('theme-down');
    for (let frameIndex = 0; frameIndex < 30; frameIndex++) frame();
    assert.equal(f.find('theme-row-frutiger-aero').hidden, false);
    assert.equal(f.find('theme-row-frutiger-aero').target.disabled, false);
    rayHold('theme-row-frutiger-aero'); rayHold('theme-switch');
    assert.deepEqual(inputs, [['theme-down', 'ray'], ['theme-row-frutiger-aero', 'ray'], ['theme-switch', 'ray']]);
    assert.deepEqual(f.calls, [['select', 'frutiger-aero']]);
  } finally { hands.destroy(); f.menu.hands = originalHands; f.cleanup(); }
});

test('phone uses public theme switcher, selection opens preview; XR uses wide layout and preserves supplied state', () => {
  const f = fixture(renderThemesV2, {}, { narrow: true });
  try {
    const array = f.screen.parts;
    assert.equal(f.find('theme-list').w, 600); assert.ok(f.find('theme-tabs-bg')); assert.equal(f.find('theme-preview'), undefined);
    f.press('theme-row-winter-holidays'); assert.equal(f.find('theme-preview').w, 600); assert.equal(f.find('theme-list'), undefined);
    assert.ok(f.draw('theme-preview').painted.includes('Winter Holidays')); assert.deepEqual(f.calls, []);
    f.menu.xr.active = true; f.screen.update();
    assert.equal(f.find('theme-list').w, 760); assert.equal(f.find('theme-preview').w, 360); assert.equal(f.find('theme-tabs-bg'), undefined);
    assert.equal(f.find('v2-nav-bg').y, 915); assert.equal(f.find('v2-utility-mode').name, 'v2-utility-mode'); assert.equal(f.screen.parts, array);
    f.menu.xr.active = false; f.screen.update(); assert.equal(f.find('theme-preview').w, 600); f.press('theme-switch');
    assert.deepEqual(f.calls, [['select', 'winter-holidays']]);
  } finally { f.cleanup(); }
});

test('all utilities reflow phone to XR to phone/wide without clearing controller state or accumulating parts', () => {
  for (const render of [renderMoreV2, renderPrivacyV2]) {
    const f = fixture(render, {}, { narrow: true });
    try {
      const name = render === renderMoreV2 ? 'more-v2-panel' : 'privacy-v2-panel', count = f.items.size, parts = f.screen.parts;
      assert.equal(f.find(name).w, 600); f.menu.xr.active = true; f.screen.update(); assert.equal(f.find(name).w, 760);
      f.menu.xr.active = false; f.screen.update(); assert.equal(f.find(name).w, 600);
      globalThis.innerWidth = 1600; f.screen.update(); assert.equal(f.find(name).w, 760);
      assert.equal(f.items.size, count); assert.equal(f.screen.parts, parts);
      if (render === renderPrivacyV2) assert.ok(f.draw().painted.includes('Show my country'));
    } finally { f.cleanup(); }
  }
});

test('real host preview loader is optional, asynchronous, and cannot redraw a retired part or synthesize a world', () => {
  const image = { complete: true, naturalWidth: 640, naturalHeight: 360 }, callbacks = [];
  const rows = themes().map(row => ({ ...row, previewImage: 'host-real-preview.jpg' }));
  let ready = false;
  const f = fixture(renderThemesV2, { rows }, { callbacks: { imageFor(url, redraw) {
    assert.equal(url, 'host-real-preview.jpg'); callbacks.push(redraw); return ready ? image : null;
  } } });
  try {
    assert.equal(f.draw('theme-preview').images.length, 0);
    const owner = f.find('theme-preview'), before = owner.redraws;
    ready = true; callbacks[0](); assert.equal(owner.redraws, before + 1); assert.deepEqual(f.draw('theme-preview').images, [image]);
    const late = callbacks.at(-1); f.screen.remove(); const retired = owner.redraws; late(); assert.equal(owner.redraws, retired);
  } finally { f.cleanup(); }
});

test('remove is scoped/idempotent, late requests and updates are inert; shared kit tooltip is disposed only by kit owner', () => {
  for (const render of renderers) {
    const f = fixture(render), foreign = f.kit.add({ name: 'foreign' }), before = [...f.items].filter(p => p.onSelect).map(p => p.onSelect);
    const sourceListeners = f.listeners.size;
    f.screen.reveal({ delay: 0.2 }); assert.equal(f.reveals.at(-1).options.delay, 0.2);
    f.screen.remove(); const n = f.removed.length;
    f.screen.remove(); f.screen.update(f.view); f.screen.reveal(); before.forEach(fn => fn());
    assert.equal(f.removed.length, n); assert.deepEqual(f.calls, []); assert.ok(f.items.has(foreign));
    assert.equal(f.screen.parts.length, 0);
    assert.equal(f.listeners.size, sourceListeners - (render === renderThemesV2 ? 1 : 0));
    f.cleanup(); assert.equal(f.listeners.size, 0);
  }
});

test('5948 public target scale: theme arrows keep a TARGET_GAP stride and clear Back in wide and phone layouts', () => {
  const gap = (a, b) => Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2);
  for (const layout of [{}, { narrow: true }, { xr: true }]) {
    const f = fixture(renderThemesV2, {}, layout);
    try {
      const up = f.find('theme-up'), down = f.find('theme-down'), back = f.find('back');
      for (const p of [up, down, back]) assert.ok(p.w >= TARGET_MIN && p.h >= TARGET_MIN, `${p.name} ${p.w}x${p.h}`);
      assert.equal(up.y, down.y); assert.ok(down.x - up.x >= TARGET_MIN + TARGET_GAP, `stride ${down.x - up.x}`);
      for (const [a, b] of [[up, down], [up, back], [down, back]]) assert.ok(gap(a, b) >= TARGET_GAP, `${JSON.stringify(layout)} ${a.name}/${b.name} ${gap(a, b)}`);
      f.press('back'); assert.deepEqual(f.calls, [['back']]);
    } finally { f.cleanup(); }
  }
});

test('5948 public target scale: theme rows, Switch, More and Privacy targets are >= TARGET_MIN with >= TARGET_GAP', () => {
  const gap = (a, b) => Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2);
  const cases = [[renderThemesV2, {}, null], [renderThemesV2, { narrow: true }, null], [renderThemesV2, { narrow: true }, 'theme-tab-preview'],
    [renderThemesV2, { xr: true }, null], [renderMoreV2, {}, null], [renderPrivacyV2, {}, null]];
  for (const [render, layout, press] of cases) {
    const f = fixture(render, { me: { tier: 'admin' } }, layout);
    try {
      if (press) f.press(press);
      const targets = [...f.items].filter(p => p.onSelect && !p.hidden && !p.name.startsWith('v2-'));
      for (const p of targets) assert.ok(p.w >= TARGET_MIN && p.h >= TARGET_MIN, `${p.name} ${p.w}x${p.h}`);
      for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) {
        const [a, b] = [targets[i], targets[j]];
        // Rows clipped out of the scroll viewport are disabled; only live hit regions must keep the gap.
        if (a.disabled && a.name.startsWith('theme-row-') || b.disabled && b.name.startsWith('theme-row-')) continue;
        assert.ok(gap(a, b) >= TARGET_GAP - 1e-9, `${render.name} ${JSON.stringify(layout)} ${press}: ${a.name}/${b.name} ${gap(a, b)}`);
      }
    } finally { f.cleanup(); }
  }
  const f = fixture(renderThemesV2);
  try { assert.equal(f.find('theme-switch').h, TARGET_MIN); f.press('theme-row-winter-holidays'); f.press('theme-switch'); assert.deepEqual(f.calls, [['select', 'winter-holidays']]); }
  finally { f.cleanup(); }
});
