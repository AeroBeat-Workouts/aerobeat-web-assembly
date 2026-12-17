// @ts-check
// SOURCE ONLY: production utility adapters + actual pinned public presenters.
// Menu/canvas doubles cannot establish browser pixels, world switching or API acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Vec3, BoundingBox } from 'playcanvas';
import { createHands, HOLD_MS } from '../src/menu/hands.js';
import { bindMenuTheme, setPalette, themeList, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import * as aqua from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderThemesV2, renderPrivacyV2 } from '../src/integration/utilities-v2.js';
import { renderSettingsV2 } from '../src/integration/settings-v2.js';
bindMenuTheme(aqua);
const themes = () => themeList().map(row => ({ ...row, locked: false }));
const privacy = () => [{ id: 'capture', label: 'Share my play data', sub: 'On', on: true },
  { id: 'region', label: 'Show my country', sub: 'Off · community totals', on: false }];
const freeze = obj => { if (obj && typeof obj === 'object') { Object.values(obj).forEach(freeze); Object.freeze(obj); } return obj; };
function fixture(render, patch = {}, { narrow = false, xr = false, callbacks = {} } = {}) {
  globalThis.innerWidth = narrow ? 390 : 1600; globalThis.innerHeight = narrow ? 844 : 1000;
  const painted = [], images = [];
  const g = new Proxy({ measureText: s => ({ width: String(s).length * 7 }), createLinearGradient: () => ({ addColorStop() {} }), fillText: s => painted.push(String(s)), drawImage: img => images.push(img) },
    { get: (o, key) => key in o ? o[key] : () => {} });
  globalThis.document = { createElement: () => ({ getContext: () => g }) }; globalThis.Path2D = class {};
  const items = new Set(), listeners = new Set(), disposals = [], calls = [], removed = []; let serial = 0;
  const menu = { xr: { active: xr }, hands: { targets: [] }, context: { worldAt: (x, y, depth) => new Vec3(x, y, -depth) },
    app: { on(_event, fn) { listeners.add(fn); }, off(_event, fn) { listeners.delete(fn); } } };
  const kit = { menu, items, onDispose(fn) { disposals.push(fn); },
    add(spec) {
      const p = { ...spec, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1, mats: [], redraws: 0,
        redraw() { this.redraws++; }, set(patch) { Object.assign(this, patch); },
        base: new Vec3(spec.x, spec.y, -spec.depth), root: { enabled: true, setPosition() {} } };
      if (spec.onSelect) { p.target = { name: p.id, onSelect: spec.onSelect }; menu.hands.targets.push(p.target); }
      items.add(p); return p;
    },
    remove(p) { removed.push(p); p.alive = false; items.delete(p); menu.hands.targets = menu.hands.targets.filter(t => t.name !== p.id); },
    reveal() {},
  };
  Object.defineProperties(kit, { metrics: { get: () => menuMetrics(menu) }, layout: { get: () => menuLayout(menu) } });
  const actions = Object.fromEntries(['select', 'theme', 'camera-menu-controls', 'privacy', 'back', 'home', 'search', 'library', 'friends', 'settings', 'account', 'calibrate', 'fullscreen']
    .map(name => [name, (...args) => calls.push([name, ...args])])); Object.assign(actions, callbacks);
  const view = freeze({ rows: render === renderThemesV2 ? themes() : privacy(), currentId: 'frutiger-aqua',
    signedIn: true, handle: 'Actual#1234', tierLabel: 'Premium', me: { tier: 'paid' }, switchLocked: false, ...patch });
  const screen = render(kit, view, actions), find = name => [...items].find(p => p.name === name);
  return { screen, menu, kit, items, view, find, calls, removed, listeners,
    press(name, input = 'native-test') { const p = find(name); assert.ok(p, name); if (!p.hidden && !p.disabled && !p.locked && !p.target?.disabled) p.onSelect?.(p, input); },
    draw(only) { painted.length = images.length = 0; for (const p of only ? [find(only)] : items) if (p && !p.hidden) p.draw?.(g, p.w, p.h, p); return { painted: [...painted], images: [...images] }; },
    cleanup() { screen.remove(); for (const dispose of disposals) dispose(); },
  };
}

test('public Theme/DevicePrivacy retain free navigation and exact native privacy IDs/parts/inputs without optimistic saves', () => {
  for (const render of [renderThemesV2, renderPrivacyV2, renderSettingsV2]) for (const signedIn of [false, true]) {
    const f = fixture(render, { signedIn, paid: false });
    for (const name of ['v2-nav-search', 'v2-nav-library']) { assert.equal(f.find(name).locked, false); f.press(name); }
    assert.deepEqual(f.calls, [['search'], ['library']]); f.cleanup();
  }
  const f = fixture(renderPrivacyV2, { rows: [...privacy(), { id: 'shareScore', label: 'Not device privacy', on: true }] });
  assert.ok(f.find('device-privacy-panel')); assert.equal(f.find('privacy-v2-panel'), undefined); assert.equal(f.find('privacy-shareScore'), undefined);
  for (const id of ['capture', 'region']) { const p = f.find('privacy-' + id); f.press(p.name); assert.deepEqual(f.calls.at(-1), ['select', id, p, 'native-test']); }
  assert.equal(f.view.rows[0].on, true); assert.equal(f.view.rows[1].on, false); f.cleanup();
});

test('public privacy renders unknown/restricted ON honestly and respects save/error/retry/native capability gates', () => {
  const f = fixture(renderPrivacyV2, { rows: [{ id: 'capture', label: 'Share my play data' }, { ...privacy()[1], on: true, locked: true }] });
  assert.equal(f.find('privacy-capture').disabled, true); assert.equal(f.find('privacy-region').disabled, true);
  assert.equal(f.find('privacy-region').locked, undefined, 'device restriction is not a paid crown');
  assert.ok(f.draw('privacy-capture').painted.includes('—')); f.press('privacy-capture'); f.press('privacy-region'); assert.equal(f.calls.length, 0);
  f.screen.update({ ...f.view, rows: privacy() }); const p = f.find('privacy-capture'); f.press(p.name); assert.equal(f.calls.length, 1);
  f.screen.update({ ...f.view, rows: privacy(), saving: true }); f.press(p.name); assert.equal(f.calls.length, 1); assert.ok(f.draw().painted.includes('Saving…'));
  f.screen.update({ ...f.view, rows: privacy(), error: 'Save failed' }); assert.ok(f.draw().painted.includes('Save failed')); f.press(p.name); assert.equal(f.calls.length, 2);
  f.screen.update({ ...f.view, rows: [{ ...privacy()[0], disabled: true }] }); assert.equal(f.find('privacy-region'), undefined); f.press('privacy-capture'); assert.equal(f.calls.length, 2); f.cleanup();
  const missing = fixture(renderPrivacyV2, {}, { callbacks: { select: undefined } }); assert.equal(missing.find('privacy-capture').disabled, true); missing.cleanup();
});

test('Theme row crop follows the shared art focus instead of always centering', () => {
  const cover = { width: 1000, height: 600 };
  const offsets = [0.25, 0.78].map(focusY => {
    const rows = [{ id: 'frutiger-aqua', label: 'Aqua', previewImage: 'sea', focusY }];
    const f = fixture(renderThemesV2, { rows }, { callbacks: { imageFor: () => cover } });
    const row = f.find('theme-row-frutiger-aqua');
    let offset;
    const g = new Proxy({ drawImage(img, x, y) { if (img === cover) offset = y; },
      measureText: () => ({ width: 40 }) }, { get: (o, k) => o[k] ?? (() => {}) });
    row.draw(g, row.w, row.h, row);
    f.cleanup();
    assert.ok(Number.isFinite(offset));
    return offset;
  });
  assert.ok(offsets[1] < offsets[0], `lower focus should lift the cover: ${offsets}`);
});

test('public Theme literal error/message paging preserves retry, busy and unrelated premium gates', t => {
  let now = 0; t.mock.method(performance, 'now', () => now);
  for (const options of [{}, { narrow: true }, { narrow: true, xr: true }]) {
    const f = fixture(renderThemesV2, { error: 'Actual Root error', message: 'Actual Root message' }, options);
    f.press('theme-row-winter-holidays');
    assert.ok(f.draw('theme-preview-status').painted.includes('Actual Root error'));
    const down = f.find('theme-preview-status-down'); assert.ok(down); f.press(down.name);
    for (let tick = 0; tick < 100; tick++) { now += 16; for (const fn of [...f.listeners]) fn(); }
    assert.ok(f.draw('theme-preview-status').painted.includes('Actual Root message'));
    const retry = f.find('theme-switch'); assert.equal(retry.disabled, false); f.press(retry.name);
    assert.deepEqual(f.calls, [['select', 'winter-holidays', retry, 'native-test']], 'error is not a policy restriction');
    assert.equal(f.view.currentId, 'frutiger-aqua', 'no optimistic world switch');
    f.screen.update({ ...f.view, saving: true, error: null, message: null });
    assert.ok(f.draw('theme-preview-status').painted.includes('Saving…')); f.press('theme-switch'); assert.equal(f.calls.length, 1);
    retry.onSelect(retry, 'stale'); assert.equal(f.calls.length, 1);
    f.screen.update({ ...f.view, error: 'Retry failed', message: null, switchLocked: true });
    assert.equal(f.find('theme-switch').locked, true); f.press('theme-switch'); assert.equal(f.calls.length, 1, 'Theme premium gate unchanged');
    f.screen.update({ ...f.view, error: null, message: null });
    assert.equal(f.find('theme-preview-status'), undefined); assert.equal(f.find('theme-switch').disabled, false);
    f.cleanup(); assert.equal(f.listeners.size, 0);
  }
});

test('public themes expose only four bases even to admins and reject stale variant selections', () => {
  for (const patch of [{}, { admin: true, tier: 'admin' }, { me: null }]) {
    const f = fixture(renderThemesV2, patch); assert.equal([...f.items].filter(p => p.themeId).length, 4); f.cleanup();
  }
  const f = fixture(renderThemesV2, { me: { tier: 'admin' } });
  assert.deepEqual([...f.items].filter(p => p.themeId).map(p => p.themeId).sort(), ['frutiger-aero', 'frutiger-aqua', 'new-years', 'winter-holidays']);
  f.screen.update({ ...f.view, selectedId: 'winter-holidays--peppermint' });
  assert.equal(f.find('theme-switch').disabled, true); assert.ok(!f.draw('theme-preview').painted.some(s => /Peppermint/.test(s)));
  f.screen.update({ ...f.view, me: { tier: 'paid' } }); assert.equal([...f.items].filter(p => p.themeId).length, 4);
  assert.equal(f.find('theme-switch').disabled, true); assert.ok(f.draw('theme-preview').painted.includes('—')); f.cleanup();
});

test('browsing changes presentation only; explicit Switch forwards actual native ID/part/input and never changes world', () => {
  const f = fixture(renderThemesV2); f.press('theme-row-winter-holidays'); assert.deepEqual(f.calls, []);
  assert.ok(f.draw('theme-preview').painted.includes('Winter Holidays'));
  const p = f.find('theme-switch'); f.press(p.name); assert.deepEqual(f.calls, [['select', 'winter-holidays', p, 'native-test']]);
  assert.equal(f.view.currentId, 'frutiger-aqua'); f.screen.update({ ...f.view, currentId: 'winter-holidays' });
  assert.equal(f.find('theme-switch').disabled, true); assert.ok(f.draw('theme-switch').painted.includes('Current theme')); f.cleanup();
});

test('guest/free previews are free; only explicit Switch carries supplied paid lock; unknown/disabled/busy eligibility cannot switch', () => {
  for (const me of [null, { tier: 'free' }]) for (const narrow of [false, true]) {
    const f = fixture(renderThemesV2, { me, switchLocked: true, paid: false }, { narrow });
    f.press('theme-row-winter-holidays'); assert.ok(f.draw('theme-preview').painted.includes('Winter Holidays'));
    assert.ok([...f.items].filter(p => p.themeId).every(p => !p.locked));
    const p = f.find('theme-switch'); assert.equal(p.locked, true); assert.equal(p.disabled, false); p.onSelect(p, 'native-test'); assert.equal(f.calls.length, 0);
    f.screen.update({ ...f.view, me: { tier: 'paid' }, switchLocked: false }); f.press('theme-switch'); assert.equal(f.calls.at(-1)[1], 'winter-holidays'); f.cleanup();
  }
  for (const patch of [{ locked: true }, { locked: undefined }, { locked: false, disabled: true }]) {
    const f = fixture(renderThemesV2, { selectedId: 'winter-holidays', rows: themes().map(r => r.id === 'winter-holidays' ? { ...r, ...patch } : r) });
    assert.equal(f.find('theme-switch').disabled, true); f.press('theme-switch'); assert.equal(f.calls.length, 0); f.cleanup();
  }
  const busy = fixture(renderThemesV2, { selectedId: 'winter-holidays', saving: true }); assert.equal(busy.find('theme-switch').disabled, true); busy.cleanup();
});

test('actual public scroll keeps clipped rows unpickable and makes fourth world reachable through native ray holds', t => {
  let now = 0; t.mock.method(performance, 'now', () => now);
  // The desktop list clips the fourth world; the taller XR list fits all four.
  for (const xr of [false, true]) {
  const f = fixture(renderThemesV2, { me: { tier: 'admin' } }, { xr }), originalHands = f.menu.hands;
  const app = new EventEmitter(), canvas = new EventTarget(); canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1600, height: 1000 }); app.graphicsDevice = { canvas };
  const hands = createHands({ Vec3, BoundingBox }, app, null, { project: (point, out) => out.copy(point) }); f.menu.hands = hands;
  const inputs = [];
  for (const p of f.items) if (p.onSelect) {
    const disabled = p.target?.disabled;
    const entity = { findComponents: () => [{ enabled: true, entity: { enabled: p.root.enabled && !p.hidden }, meshInstances: [{ aabb: new BoundingBox(new Vec3(p.x, p.y, 1), new Vec3(p.w / 2, p.h / 2, .01)) }] }] };
    p.target = hands.register(p.id, entity, { onSelect: input => { inputs.push([p.name, input]); p.onSelect(p, input); } }); p.target.disabled = disabled;
  }
  const frame = (ms = 16) => { now += ms; app.emit('update'); for (const tick of f.listeners) tick(); };
  const rayHold = name => { const p = f.find(name); assert.ok(p && !p.hidden && !p.disabled && !p.target.disabled, name);
    hands.setRay({ x: p.x, y: p.y, pressed: false }); frame(); hands.setRay({ x: p.x, y: p.y, pressed: true }, true); frame(); frame(HOLD_MS);
    hands.setRay({ x: p.x, y: p.y, pressed: false }); frame(); };
  try {
    assert.equal(f.find('theme-row-frutiger-aero').target.disabled, !xr);
    for (let step = 0; step < f.view.rows.length && f.find('theme-row-frutiger-aero').target.disabled; step++) {
      rayHold('theme-down'); for (let i = 0; i < 30; i++) frame();
    }
    assert.equal(f.find('theme-row-frutiger-aero').target.disabled, false, `Aero unreachable after scrolling: ${JSON.stringify(inputs)}`);
    rayHold('theme-row-frutiger-aero'); rayHold('theme-switch');
    assert.equal(inputs.some(([id, input]) => id === 'theme-down' && input === 'ray'), !xr);
    assert.equal(f.calls.at(-1)[1], 'frutiger-aero');
  } finally { hands.destroy(); f.menu.hands = originalHands; f.cleanup(); }
  }
});

test('public profile geometry replaces fixed phone constants; common Back never overlaps Theme or DevicePrivacy body', () => {
  for (const palette of ['light', 'dark']) for (const options of [{}, { narrow: true }, { narrow: true, xr: true }]) {
    setPalette(palette);
    for (const render of [renderThemesV2, renderPrivacyV2]) {
      const f = fixture(render, {}, options), c = f.kit.layout.centre, back = f.find('v2-utility-back');
      assert.ok(back.y + back.h / 2 < c.y - c.h / 2); assert.equal(f.find('back'), undefined);
      if (render === renderPrivacyV2) assert.equal(f.find('device-privacy-panel').w, Math.min(f.kit.metrics.id === 'mobile' ? 600 : 760, f.kit.layout.width - 2 * f.kit.layout.inset));
      else { const p = f.find('theme-list'); assert.equal(p.w, f.kit.metrics.id === 'mobile' ? c.w : 760);
        if (f.kit.metrics.id === 'mobile') { f.press('theme-row-winter-holidays'); assert.equal(f.find('theme-preview').w, c.w); } }
      const targets = [...f.items].filter(p => p.target && !p.hidden && !p.disabled && !p.target.disabled);
      for (const p of targets) assert.ok(p.w >= f.kit.metrics.TARGET_MIN && p.h >= f.kit.metrics.TARGET_MIN, p.name);
      const bodyTargets = targets.filter(p => !p.name.startsWith('v2-') || p === back);
      for (let i = 0; i < bodyTargets.length; i++) for (let j = i + 1; j < bodyTargets.length; j++) {
        const [a, b] = [bodyTargets[i], bodyTargets[j]], gap = Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2);
        assert.ok(gap >= f.kit.metrics.TARGET_GAP - .01, `${a.name}/${b.name}: gap ${gap}`);
      }
      f.cleanup();
    }
  }
  setPalette('dark');
});

test('public body and host bars reflow phone/XR/flat without losing supplied privacy or theme browsing state', () => {
  for (const render of [renderThemesV2, renderPrivacyV2]) {
    const f = fixture(render, {}, { narrow: true });
    if (render === renderThemesV2) f.press('theme-row-winter-holidays');
    const oldBack = f.find('v2-utility-back'); f.menu.xr.active = true; f.screen.update();
    assert.equal(oldBack.alive, false); assert.ok(f.find('v2-utility-back').w >= f.kit.metrics.TARGET_MIN);
    if (render === renderThemesV2) assert.ok(f.draw('theme-preview').painted.includes('Winter Holidays'));
    else assert.equal(f.view.rows[0].on, true);
    f.menu.xr.active = false; globalThis.innerWidth = 1600; globalThis.innerHeight = 1000; f.screen.update();
    assert.equal([...f.items].filter(p => p.name === 'v2-utility-back').length, 1);
    f.press('v2-utility-back'); assert.deepEqual(f.calls, [['back']]); f.cleanup(); assert.equal(f.listeners.size, 0);
  }
});

test('real decoded artwork loads through host callback and cannot redraw removed body or synthesize preview', () => {
  const image = { complete: true, width: 640, height: 360 }, callbacks = []; let ready = false;
  const f = fixture(renderThemesV2, { rows: themes().map(r => ({ ...r, previewImage: 'host-preview.jpg' })) }, { callbacks: { imageFor(url, redraw) {
    assert.equal(url, 'host-preview.jpg'); callbacks.push(redraw); return ready ? image : null;
  } } });
  assert.equal(f.draw('theme-preview').images.length, 0); ready = true; callbacks[0](); assert.deepEqual(f.draw('theme-preview').images, [image]);
  const late = callbacks.at(-1), p = f.find('theme-preview'); f.screen.remove(); const count = p.redraws; late(); assert.equal(p.redraws, count); f.cleanup();
});

test('remove owns only its parts; stale native callbacks/updates cannot resurrect or navigate; kit owner disposes tooltip', () => {
  for (const render of [renderThemesV2, renderPrivacyV2]) {
    const f = fixture(render), old = [...f.items].filter(p => p.onSelect), foreign = f.kit.add({ name: 'foreign' });
    f.screen.remove(); const count = f.removed.length; f.screen.remove(); f.screen.update(f.view); f.screen.reveal();
    for (const p of old) p.onSelect(p, 'stale'); assert.equal(f.removed.length, count); assert.equal(f.calls.length, 0); assert.ok(f.items.has(foreign));
    assert.equal(f.screen.parts.length, 0); f.cleanup(); assert.equal(f.listeners.size, 0);
  }
});

test('Settings exposes direct Library navigation and guards busy, missing and stale intents', () => {
  for (const options of [{}, { narrow: true }, { narrow: true, xr: true }]) {
    const f = fixture(renderSettingsV2, {}, options);
    const painted = f.draw().painted;
    assert.ok(painted.includes('Settings'));
    if (!options.narrow) assert.ok(!painted.includes('More'));
    const row = f.find('settings-theme'), library = f.find('v2-nav-library');
    f.press(row.name); f.press(library.name);
    assert.deepEqual(f.calls, [['theme', row, 'native-test'], ['library']]);
    f.screen.update({ ...f.view, saving: true });
    assert.equal(library.disabled, true); f.press(row.name); f.press(library.name); assert.equal(f.calls.length, 2);
    f.screen.update({ ...f.view, error: 'Actual Root error' }); assert.ok(f.draw().painted.includes('Actual Root error'));
    assert.equal(library.disabled, false);
    f.screen.remove(); library.onSelect(library, 'stale'); row.onSelect(row, 'stale'); assert.equal(f.calls.length, 2); f.cleanup();
  }
  const missing = fixture(renderSettingsV2, {}, { callbacks: { library: undefined } });
  assert.equal(missing.find('v2-nav-library').disabled, true); missing.cleanup();
});
