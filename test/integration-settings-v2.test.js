// @ts-check
// Source-only real composition + installed public helpers. No browser/account/API proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindMenuTheme, setPalette, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import { Vec3 } from 'playcanvas';
import { createCameraMenuControls, CAMERA_MENU_CONTROLS_SETTING } from '../src/integration/camera-menu-controls.js';
import * as aqua from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderSettingsV2, renderAccountV2, renderOptionsV2, renderCameraMenuControlsV2 } from '../src/integration/settings-v2.js';
bindMenuTheme(aqua);

function fixture(render, initial, { narrow = false, xr = false, callbacks = {} } = {}) {
  globalThis.innerWidth = narrow ? 390 : 1600; globalThis.innerHeight = narrow ? 844 : 1000;
  const items = new Set(), removed = [], reveals = [], calls = [], text = [], listeners = new Set(), disposals = []; let serial = 0;
  const context = new Proxy({ measureText(s) { return { width: String(s).length * 7 }; },
    fillText(s) { text.push(s); } }, { get: (obj, key) => key in obj ? obj[key] : () => {} });
  globalThis.document = { createElement(tag) { assert.equal(tag, 'canvas'); return { getContext: () => context }; } };
  globalThis.Path2D = class { constructor(path) { this.path = path; } };
  const menu = { xr: { active: xr }, hands: { targets: [] }, context: { worldAt: (x, y, depth) => new Vec3(x, y, -depth) },
    app: { on(_e, f) { listeners.add(f); }, off(_e, f) { listeners.delete(f); } } };
  const kit = { menu, items, onDispose(fn) { disposals.push(fn); },
    add(spec) {
      const p = { ...spec, key: spec.name, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1,
        redraw() {}, set(patch) { Object.assign(this, patch); }, mats: [],
        base: menu.context.worldAt(spec.x, spec.y, spec.depth ?? 0), root: { enabled: true, setPosition() {} } };
      if (spec.onSelect) { p.target = { name: p.id, onSelect: spec.onSelect }; menu.hands.targets.push(p.target); }
      items.add(p); return p;
    },
    remove(p) { p.alive = false; removed.push(p); items.delete(p); menu.hands.targets = menu.hands.targets.filter(t => t.name !== p.id); },
    reveal(parts, options) { reveals.push({ parts: [...parts], options }); },
  };
  const actions = Object.fromEntries(['back', 'select', 'signIn', 'done', 'setDifficulty', 'setOption', 'home', 'search', 'library', 'friends', 'settings', 'account', 'calibrate', 'fullscreen', 'setCameraControls']
    .map(name => [name, (...args) => calls.push([name, ...args])]));
  Object.assign(actions, callbacks);
  if (render === renderCameraMenuControlsV2) { kit.metrics = menuMetrics(menu); kit.layout = menuLayout(menu); }
  const screen = render(kit, initial, actions);
  const find = name => [...items].find(p => p.name === name);
  return { screen, menu, kit, calls, find, removed, reveals, listeners,
    disposeKit() { for (const fn of disposals) fn(); for (const p of [...items]) kit.remove(p); },
    select(name, input) { const p = find(name); assert.ok(p, name); assert.ok(p.target, `${name} registered at construction`); if (!p.disabled && !p.locked && !p.target.disabled) p.target.onSelect(p, input); },
    draw() { text.length = 0; for (const p of items) p.draw?.(context, p.w, p.h || p.w, p); return [...text]; },
  };
}
const groups = [{ id: 'theme', label: 'Personal theme', icon: 'crown' }, { id: 'account', label: 'Account', icon: 'account' }, { id: 'input', label: 'Recalibrate', icon: 'calibrate' }, { id: 'more', label: 'More' }];
const rows = [{ id: 'birthday', label: 'Edit birthday', sub: 'Age band and optional month/day' }, { id: 'download-data', label: 'Download my data', sub: 'JSON and private file links' }, { id: 'delete-account', label: 'Delete my account', sub: 'Account and saved data' }, { id: 'sign-out', label: 'Sign out' }];

test('guest and free Settings/Account/Options navigation never paywalls Search or Library', () => {
  for (const render of [renderSettingsV2, renderAccountV2, renderOptionsV2]) for (const signedIn of [false, true]) {
    const f = fixture(render, { groups, rows, paid: false, signedIn, difficulty: 'auto' });
    for (const name of ['v2-nav-search', 'v2-nav-library']) { assert.equal(f.find(name).locked, false); f.select(name); }
    assert.deepEqual(f.calls, [['search'], ['library']]); f.screen.remove(); f.disposeKit();
  }
});

test('Settings composes common bars/panel and only actual supplied groups, including unchanged theme intent', () => {
  const f = fixture(renderSettingsV2, { groups, versionText: '0.1.4 · source-build' });
  assert.deepEqual([f.find('settings-v2-panel').x, f.find('settings-v2-panel').y, f.find('settings-v2-panel').w, f.find('settings-v2-panel').h], [800, 523, 760, 650]);
  const layout = menuLayout(f.menu);
  assert.deepEqual([f.find('v2-header-bg').y, f.find('v2-nav-bg').y], [layout.headerY, layout.footerY]);
  for (const group of groups) f.select('settings-' + group.id);
  assert.deepEqual(f.calls, groups.map(g => ['select', g.id]));
  assert.equal(f.find('settings-privacy'), undefined); assert.equal(f.find('settings-admin'), undefined);
  assert.ok(f.draw().includes('0.1.4 · source-build'));
  f.select('v2-top-bar'); f.select('v2-nav-home'); f.select('v2-utility-calibrate');
  assert.deepEqual(f.calls.slice(-3), [['account'], ['home'], ['calibrate']]);
  f.screen.remove();
});

test('Settings updates preserve native ids and current labels/locks; privacy/admin are not inferred', () => {
  const f = fixture(renderSettingsV2, { groups }), theme = f.find('settings-theme');
  f.screen.update({ groups: groups.map(g => g.id === 'theme' ? { ...g, label: 'Actual theme label', locked: true } : g) });
  assert.equal(f.find('settings-theme'), theme); assert.equal(theme.locked, true);
  f.select('settings-theme'); assert.deepEqual(f.calls, []); assert.ok(f.draw().includes('Actual theme label'));
  f.screen.update({ groups: [{ id: 'privacy', label: 'Privacy' }, { id: 'admin', label: 'Actual admin destination', disabled: true }] });
  assert.equal(f.find('settings-theme'), undefined); f.select('settings-privacy'); f.select('settings-admin');
  assert.deepEqual(f.calls, [['select', 'privacy']]);
  theme.onSelect(); assert.deepEqual(f.calls, [['select', 'privacy']], 'removed group cannot issue stale intent');
  f.screen.remove();
});

test('Account guest/signed-in and unknown values follow complete host view without manufactured progress', () => {
  const f = fixture(renderAccountV2, { signedIn: false });
  f.select('account-signin'); assert.deepEqual(f.calls, [['signIn']]); assert.equal(f.find('account-delete-account'), undefined);
  f.screen.update({ signedIn: true, rows });
  assert.equal(f.find('account-signin'), undefined);
  assert.ok(f.draw().includes('Your account'));
  assert.equal(f.draw().some(s => /friend code|Level|streak.*[0-9]|Premium/u.test(s)), false);
  assert.equal(f.find('account-sms'), undefined);
  f.screen.update({ signedIn: true, handle: 'Actual athlete#1234', friendCode: 'SYNTHETIC', tierLabel: 'Free', rows });
  assert.ok(f.draw().includes('Actual athlete#1234'));
  assert.ok(f.draw().includes('Free · friend code SYNTHETIC'));
  f.screen.remove();
});

test('export/delete/confirmation rows forward exact host action ids; renderer never confirms or deletes locally', () => {
  const f = fixture(renderAccountV2, { signedIn: true, rows });
  f.select('account-download-data'); f.select('account-delete-account');
  assert.deepEqual(f.calls, [['select', 'download-data'], ['select', 'delete-account']]);
  assert.equal(f.find('account-delete-confirm'), undefined);
  f.screen.update({ signedIn: true, error: 'Delete your account and its saved data? This cannot be undone.', rows: [
    { id: 'delete-confirm', label: 'Delete my account', sub: 'Confirm permanent removal' }, { id: 'delete-cancel', label: 'Keep my account', sub: 'Cancel without deleting' },
  ] });
  assert.equal(f.find('account-download-data'), undefined);
  assert.ok(f.draw().join(' ').includes('This cannot be undone.'));
  f.select('account-delete-cancel'); f.select('account-delete-confirm');
  assert.deepEqual(f.calls.slice(-2), [['select', 'delete-cancel'], ['select', 'delete-confirm']]);
  const confirm = f.find('account-delete-confirm');
  f.screen.update({ signedIn: true, rows }); confirm.onSelect();
  assert.equal(f.calls.length, 4, 'stale confirmation removed, never locally recreates confirmation');
  f.screen.update({ signedIn: true, rows, saving: true, error: 'Could not delete your account. You can retry.' });
  f.select('account-delete-account'); f.select('back'); f.select('v2-nav-home'); assert.equal(f.calls.length, 4);
  assert.equal(f.find('account-delete-account').target.disabled, true);
  assert.ok(f.draw().join(' ').includes('You can retry.'));
  f.screen.remove();
});

test('Options keeps real tier gates, difficulty cycle, actual obstacles callbacks and unsupported choices', () => {
  const view = { signedIn: true, paid: true, difficulty: 'auto', obstaclesOff: false, oneHanded: false, seated: false };
  const f = fixture(renderOptionsV2, view), difficulty = f.find('opt-difficulty');
  f.select('opt-difficulty'); f.select('opt-obstaclesOff');
  assert.deepEqual(f.calls, [['setDifficulty', 1], ['setOption', 'obstaclesOff', true]]);
  f.screen.update({ ...view, difficulty: 5, obstaclesOff: true });
  assert.equal(f.find('opt-difficulty'), difficulty); f.select('opt-difficulty'); f.select('opt-obstaclesOff');
  assert.deepEqual(f.calls.slice(-2), [['setDifficulty', 'auto'], ['setOption', 'obstaclesOff', false]]);
  f.select('opt-oneHanded'); f.select('opt-seated'); assert.equal(f.calls.length, 4);
  assert.ok(f.draw().includes('Coming soon'));
  f.screen.update({ ...view, paid: false, difficulty: 3 });
  assert.equal(difficulty.locked, true); f.select('opt-difficulty'); assert.equal(f.calls.length, 4);
  assert.equal(f.draw().includes('Level 3'), false);
  f.select('opt-done'); f.select('back'); assert.deepEqual(f.calls.slice(-2), [['done'], ['back']]);
  f.screen.update({ ...view, loading: true }); f.select('opt-obstaclesOff'); f.select('opt-done'); assert.equal(f.calls.length, 6);
  f.screen.remove();
});

test('missing option values stay unknown, not zero/ready/fixed selections', () => {
  const f = fixture(renderOptionsV2, {});
  assert.ok(f.draw().includes('—')); assert.equal(f.find('opt-obstaclesOff').disabled, true); assert.equal(f.find('opt-difficulty').disabled, true);
  f.select('opt-obstaclesOff'); f.select('opt-difficulty'); assert.deepEqual(f.calls, []); f.screen.remove();
});

test('phone uses 600px centre and shared phone bars; narrow XR remains wide in both palettes', () => {
  for (const render of [renderSettingsV2, renderAccountV2, renderOptionsV2]) {
    for (const palette of ['light', 'dark']) {
      setPalette(palette);
      const view = render === renderSettingsV2 ? { groups } : render === renderAccountV2 ? { signedIn: true, rows } : { paid: true, difficulty: 'auto', obstaclesOff: false };
      const f = fixture(render, view, { narrow: true });
      const p = [...f.kit.items].find(p => p.name.endsWith('-v2-panel'));
      assert.equal(p.w, 600);
      const layout = menuLayout(f.menu);
      assert.equal(f.find('v2-header-bg').y, layout.headerY); assert.equal(f.find('v2-nav-bg').y, layout.footerY);
      const bodyTargets = [...f.kit.items].filter(p => p.target && !p.name.startsWith('v2-'));
      for (const target of bodyTargets) { assert.ok(target.x - target.w / 2 >= 500); assert.ok(target.x + target.w / 2 <= 1100); assert.ok(target.y - target.h / 2 >= 198); assert.ok(target.y + target.h / 2 <= 848); }
      f.screen.remove();
      const xr = fixture(render, view, { narrow: true, xr: true });
      assert.equal([...xr.kit.items].find(p => p.name.endsWith('-v2-panel')).w, 760); assert.equal(xr.find('v2-header-bg').y, menuLayout(xr.menu).headerY); xr.screen.remove();
    }
  }
  setPalette('dark');
});

test('remove owns only its parts; terminal update/reveal/stale callback cannot resurrect or navigate', () => {
  const f = fixture(renderSettingsV2, { groups }), old = f.find('settings-account'), before = [...f.screen.parts];
  f.screen.reveal({ delay: 0 }); assert.equal(f.reveals.length, 1);
  f.screen.remove(); f.screen.remove(); f.screen.update({ groups }); f.screen.reveal({ delay: 0 }); old.onSelect();
  assert.equal(f.menu.hands.targets.length, 0);
  assert.equal(f.removed.length, before.length); assert.equal(f.reveals.length, 1); assert.deepEqual(f.calls, []);
  // Public hoverTip owns one shared tooltip/listener until the HOST disposes its kit.
  assert.equal(f.kit.items.size, 1); assert.equal(f.find('v2-tooltip').keep, true);
  f.disposeKit(); assert.equal(f.kit.items.size, 0); assert.equal(f.listeners.size, 0);
});

test('Camera Menu Controls is a separate free Settings intent, not Recalibrate', () => {
  const f = fixture(renderSettingsV2, { groups: [...groups, CAMERA_MENU_CONTROLS_SETTING] });
  const entry = f.find('settings-camera-menu-controls');
  assert.equal(entry.disabled, false); assert.equal(entry.locked, false);
  assert.ok(f.draw().includes('Camera Menu Controls'));
  f.select(entry.name); f.select('settings-input');
  assert.deepEqual(f.calls, [['select', 'camera-menu-controls'], ['select', 'input']]);
  f.screen.remove(); f.disposeKit();
});

test('actual public camera body forwards synchronous ID/actual part/input without optimistic selection', () => {
  const controls = createCameraMenuControls({ storage: null }), model = controls.model();
  const f = fixture(renderCameraMenuControlsV2, { ...model, signedIn: false, paid: false });
  assert.ok(f.find('camera-menu-controls-panel')); assert.equal(f.find('camera-menu-controls-v2-panel'), undefined);
  f.screen.reveal({ delay: 0 });
  for (const option of model.options) {
    const row = f.find('camera-menu-controls-' + option.id), input = { type: 'native-test', id: option.id };
    row.target.onSelect({}, input); assert.equal(f.calls.length, model.options.indexOf(option), 'wrong native part rejected');
    f.select(row.name, input);
    assert.deepEqual(f.calls.at(-1), ['setCameraControls', option.id, row, input]);
    assert.equal(controls.value, 'two-hand-hold', 'only the authoritative host action may persist/update selection');
  }
  assert.deepEqual(Object.keys(model), ['title', 'subtitle', 'value', 'enabled', 'options', 'error']);
  controls.set('one-hand-hold'); f.screen.update({ ...controls.model(), signedIn: true, handle: 'Actual#1234', tierLabel: 'Free' });
  assert.equal(controls.value, 'one-hand-hold');
  for (const option of model.options) { assert.ok(f.draw().includes(option.label)); assert.ok(f.draw().includes(option.description)); }
  f.select('v2-nav-back'); f.select('v2-nav-search'); f.select('v2-nav-library');
  assert.deepEqual(f.calls.slice(-3), [['back'], ['search'], ['library']]);
  assert.equal(f.find('back'), undefined, 'Back occupies the common bar, never overlaps the SDK centre');
  const old = f.find('camera-menu-controls-point-swipe'), count = f.calls.length;
  f.screen.remove(); old.target.onSelect(old, 'dwell'); f.screen.update(model); f.screen.reveal();
  assert.equal(f.calls.length, count); assert.equal(f.menu.hands.targets.length, 0); f.disposeKit();
});

test('camera body keeps shared responsive geometry and common Back in phone/XR and both palettes', () => {
  for (const palette of ['light', 'dark']) for (const options of [{}, { narrow: true }, { narrow: true, xr: true }]) {
    setPalette(palette);
    const f = fixture(renderCameraMenuControlsV2, createCameraMenuControls({ storage: null }).model(), options);
    f.screen.reveal({ delay: 0 });
    const panel = f.find('camera-menu-controls-panel'), c = f.kit.layout.centre;
    assert.deepEqual([panel.x, panel.y, panel.w, panel.h], [c.x, c.y, c.w, c.h]);
    const back = f.find('v2-nav-back'); assert.ok(back); assert.equal(back.disabled, false);
    assert.ok(back.y - back.h / 2 > c.bottom, 'common Back is outside the SDK body viewport');
    assert.equal(f.find('v2-nav-settings').locked, false);
    f.screen.remove(); f.disposeKit();
  }
  setPalette('dark');
});

test('camera global/row/missing callback guards remain SDK-owned with stable native targets', () => {
  const model = createCameraMenuControls({ storage: null }).model();
  const f = fixture(renderCameraMenuControlsV2, model); f.screen.reveal();
  const row = f.find('camera-menu-controls-point-swipe');
  f.screen.update({ ...model, enabled: false }); assert.equal(row.target.disabled, true); f.select(row.name);
  f.screen.update({ ...model, options: model.options.map(o => ({ ...o, enabled: o.id !== 'point-swipe' })) });
  assert.equal(f.find(row.name), row); assert.equal(row.target.disabled, true); assert.deepEqual(f.calls, []);
  f.screen.update(model); assert.equal(row.target.disabled, false);
  f.screen.remove(); f.disposeKit();
  const missing = fixture(renderCameraMenuControlsV2, model, { callbacks: { setCameraControls: undefined } });
  missing.screen.reveal(); assert.equal(missing.find(row.name).target.disabled, true);
  missing.screen.remove(); missing.disposeKit();
});

test('only public normal menu-kit is imported; no old renderer, DOM form or new account/service store', () => {
  const source = readFileSync(new URL('../src/integration/settings-v2.js', import.meta.url), 'utf8');
  assert.match(source, /from '@aerobeat\/web-ui\/menu-kit'/u);
  assert.doesNotMatch(source, /from ['"]\.\.?\//u);
  assert.doesNotMatch(source, /\bfetch\(|localStorage|sessionStorage|document\.|window\.|new Worker|setTimeout|setInterval|\.goTo\(|\.setHidden\(|api\.request|DELETE/u);
});
