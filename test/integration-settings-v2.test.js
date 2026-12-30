// @ts-check
// SOURCE ONLY: production adapters and actual public presenters; canvas/menu doubles.
import test from 'node:test';
import { deviceRecent, rememberRecent } from '../src/integration/device-recent.js';
import { workoutPlaylist } from '../src/integration/playlist-scores.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindMenuTheme, setPalette, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import { Vec3 } from 'playcanvas';
import { createCameraMenuControls } from '../src/integration/camera-menu-controls.js';
import * as aqua from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderMoreV2, renderSettingsV2, renderAccountV2, renderOptionsV2, renderCameraMenuControlsV2, renderInfoAboutV2, renderFriendsV2, renderDestinationV2 } from '../src/integration/settings-v2.js';
import { renderLibraryV2 } from '../src/integration/library-v2.js';
import { previewScreenModel } from '../src/integration/preview-screen-model.js';
bindMenuTheme(aqua);

function fixture(render, initial, { narrow = false, xr = false, callbacks = {} } = {}) {
  globalThis.innerWidth = narrow ? 390 : 1600; globalThis.innerHeight = narrow ? 844 : 1000;
  const items = new Set(), removed = [], reveals = [], calls = [], text = [], listeners = new Set(), disposals = new Set(); let serial = 0;
  const context = new Proxy({ createLinearGradient: () => ({ addColorStop() {} }), measureText(s) { return { width: String(s).length * 7 }; },
    fillText(s) { text.push(String(s)); } }, { get: (obj, key) => key in obj ? obj[key] : () => {} });
  globalThis.document = { createElement(tag) { assert.equal(tag, 'canvas'); return { getContext: () => context }; } };
  globalThis.Path2D = class { constructor(path) { this.path = path; } };
  const menu = { xr: { active: xr }, hands: { targets: [] }, context: { worldAt: (x, y, depth) => new Vec3(x, y, -depth) },
    addTarget(name, _root, handlers) { const target = { name, ...handlers }; this.hands.targets.push(target); return target; },
    app: { on(_e, f) { listeners.add(f); }, off(_e, f) { listeners.delete(f); } } };
  const kit = { menu, items, batch: build => build(), onDispose(fn) { disposals.add(fn); return () => disposals.delete(fn); },
    add(spec) {
      const p = { ...spec, key: spec.name, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1,
        ...(narrow && !xr ? { setCrop() {} } : {}), redraws: 0, redraw() { this.redraws++; }, set(patch) { Object.assign(this, patch); this.redraw(); }, mats: [],
        base: menu.context.worldAt(spec.x, spec.y, spec.depth ?? 0), root: { enabled: true, setPosition() {} } };
      if (spec.onSelect) { p.target = { name: p.id, onSelect: spec.onSelect }; menu.hands.targets.push(p.target); }
      items.add(p); return p;
    },
    remove(p) { p.alive = false; removed.push(p); items.delete(p); menu.hands.targets = menu.hands.targets.filter(t => t.name !== p.id); },
    reveal(parts, options) { reveals.push({ parts: [...parts], options }); },
  };
  Object.defineProperties(kit, { metrics: { get: () => menuMetrics(menu) }, layout: { get: () => menuLayout(menu) } });
  const actions = Object.fromEntries(['back', 'select', 'theme', 'camera-menu-controls', 'privacy', 'data', 'openPlaylist', 'signIn', 'done', 'setDifficulty', 'setOption', 'home', 'search', 'library', 'friends', 'settings', 'account', 'calibrate', 'fullscreen', 'setCameraControls', 'openSource']
    .map(name => [name, (...args) => calls.push([name, ...args])]));
  Object.assign(actions, callbacks);
  const screen = render(kit, initial, actions);
  const find = name => [...items].find(p => p.name === name);
  return { screen, menu, kit, calls, find, removed, reveals, listeners,
    cleanup() { screen.remove(); for (const fn of disposals) fn(); for (const p of [...items]) kit.remove(p); },
    select(name, input = 'native-test') { const p = find(name); assert.ok(p, name); assert.ok(p.target, `${name} registered at construction`); if (!p.hidden && !p.disabled && !p.locked && !p.target.disabled) p.target.onSelect(p, input); },
    draw() { text.length = 0; for (const p of items) if (!p.hidden) p.draw?.(context, p.w, p.h || p.w, p); return [...text]; },
  };
}
const rows = [{ id: 'download-data', label: 'Download my data', sub: 'JSON and private file links' }, { id: 'delete-account', label: 'Delete my account', sub: 'Account and saved data' }, { id: 'sign-out', label: 'Sign out' }];

test('Guest Settings forwards Achievements, Multiplayer and Theme without Theme Collection', () => {
  for (const narrow of [false, true]) {
    const selected = [];
    const names = ['achievements', 'multiplayer', 'theme'];
    const callbacks = Object.fromEntries([...names, 'themes'].map(id => [id, () => selected.push(id)]));
    const f = fixture(renderSettingsV2, { signedIn: false }, { narrow, callbacks });
    try {
      assert.equal(f.find('settings-themes'), undefined);
      for (const id of names) f.select('settings-' + id);
      assert.deepEqual(selected, names);
      assert.equal(f.find('settings-privacy'), undefined);
    } finally { f.cleanup(); }
  }
});

function openPhoneMenu(f) {
  assert.equal(f.find('v2-nav-bg'), undefined);
  f.kit.reducedMotion = true;
  f.kit.limitInputTo = parts => { f.kit.focus = parts; };
  f.select('v2-hamburger');
  assert.ok(f.kit.focus.includes(f.find('v2-nav-home')));
}

// bfbg.33: every page with the shared top bar keeps the standard Volume shortcut.
const lobby = (kit, view, actions) => renderDestinationV2(kit, view, actions, 'lobby');
const recordings = (kit, view, actions) => renderDestinationV2(kit, view, actions, 'recordings');
test('Every shared top bar keeps the Audio shortcut after calibration without Back', () => {
  for (const render of [renderSettingsV2, renderMoreV2, renderAccountV2, renderFriendsV2, renderOptionsV2, lobby, recordings]) for (const narrow of [false, true]) {
    let opens = 0;
    const f = fixture(render, { signedIn: false }, { narrow, callbacks: { audio: () => opens++ } });
    // Narrow pages put tools either in the header menu sheet or in the header itself.
    const sheet = narrow && Boolean(f.find('v2-hamburger'));
    if (sheet) openPhoneMenu(f);
    const utilities = (sheet ? f.kit.focus : f.screen.parts).filter(p => p.name.startsWith('v2-utility-')).map(p => p.name);
    assert.deepEqual(utilities, ['v2-utility-mode', 'v2-utility-calibrate', 'v2-utility-sound'], render.name);
    f.select('v2-utility-sound'); assert.equal(opens, 1);
    f.screen.update({ signedIn: false, saving: true });
    if (sheet) openPhoneMenu(f);
    f.select('v2-utility-sound'); assert.equal(opens, 1);
    f.cleanup();
  }
});

test('More respects account eligibility and opens review, never deletion itself', () => {
  for (const [signedIn, dataEligible] of [[false, false], [true, false], [true, true]]) {
    const calls = [];
    const callbacks = Object.fromEntries(['reviewDeletion', 'download', 'sharing'].map(key => [key, () => calls.push(key)]));
    const f = fixture(renderMoreV2, { signedIn, dataEligible }, { callbacks });
    for (const id of ['data-delete', 'data-download', 'data-sharing']) f.select(id);
    assert.deepEqual(calls, dataEligible ? ['reviewDeletion', 'download', 'sharing'] : signedIn ? ['sharing'] : []);
    f.cleanup();
  }
});

test('More legal controls and policy use public SDK actions without Back', () => {
  for (const signedIn of [false, true]) {
    const calls = [];
    const callbacks = Object.fromEntries(['copyright', 'info', 'policy', 'terms', 'fullPolicy', 'done'].map(key =>
      [key, () => calls.push(key)]));
    const f = fixture(renderMoreV2, { signedIn }, { callbacks });
    assert.equal(f.find('v2-utility-back'), undefined);
    for (const id of ['data-copyright', 'data-info', 'data-policy', 'data-terms']) f.select(id);
    f.screen.update({ signedIn, policy: true });
    assert.equal(f.find('v2-utility-back'), undefined);
    f.select('privacy-policy-open'); f.select('privacy-policy-done');
    assert.deepEqual(calls, ['copyright', 'info', 'policy', 'terms', 'fullPolicy', 'done']);
    f.cleanup();
  }
});

test('phone Account uses the header menu instead of a footer behind the account panel', () => {
  for (const signedIn of [false, true]) {
    const f = fixture(renderAccountV2, { rows, signedIn }, { narrow: true });
    try {
      assert.ok(f.find('v2-hamburger'));
      assert.equal(f.find('v2-nav-bg'), undefined);
    } finally { f.cleanup(); }
  }
});

test('actual public Settings and Account bodies keep guest/free Search and Library navigation free', () => {
  for (const render of [renderSettingsV2, renderAccountV2, renderOptionsV2]) for (const signedIn of [false, true]) {
    const f = fixture(render, { rows, paid: false, signedIn });
    assert.ok(f.find('v2-top-bar'));
    assert.equal(f.find('v2-utility-back'), undefined);
    for (const name of ['v2-nav-search', 'v2-nav-library']) { assert.equal(f.find(name).locked, false); f.select(name); }
    assert.deepEqual(f.calls, [['search'], ['library']]); f.cleanup();
  }
});

test('phone Settings retains the header and closes navigation while busy', () => {
  const f = fixture(renderSettingsV2, { signedIn: false }, { narrow: true });
  try {
    const anchor = f.find('v2-hamburger');
    assert.ok(anchor);
    const account = { signedIn: true, handle: 'Athlete#1234', tierLabel: 'Free' };
    f.screen.update({ signedIn: false });
    const header = f.find('v2-top-bar'), before = header.redraws;
    f.screen.update(account);
    assert.ok(header.redraws > before);
    assert.ok(f.draw().includes('Athlete'));
    assert.equal(f.find('v2-hamburger'), anchor);
    openPhoneMenu(f);
    const search = f.find('v2-nav-search');
    assert.ok(search);
    f.screen.update({ ...account, saving: true });
    assert.equal(f.find('v2-nav-search'), undefined);
    search.onSelect();
    assert.deepEqual(f.calls, []);
    f.screen.update(account);
    openPhoneMenu(f);
    f.select('v2-nav-search');
    assert.deepEqual(f.calls, [['search']]);
  } finally { f.cleanup(); }
});

test('Settings uses SDK destinations, forwards native parts and opens Account only from the header', () => {
  for (const signedIn of [false, true]) {
    const f = fixture(renderSettingsV2, { signedIn });
    const ids = signedIn ? ['camera-menu-controls', 'data', 'privacy', 'theme'] : ['camera-menu-controls', 'data', 'theme'];
    assert.deepEqual([...f.kit.items].filter(p => p.settingId).map(p => p.settingId), ids);
    assert.equal(f.find('settings-account'), undefined);
    assert.equal(f.find('v2-utility-back'), undefined);
    for (const id of ids) {
      const row = f.find('settings-' + id), input = { type: 'native-test', id };
      f.select(row.name, input);
      assert.deepEqual(f.calls.at(-1), [id, row, input]);
    }
    f.select('v2-top-bar'); assert.deepEqual(f.calls.at(-1), ['account']);
    assert.equal(f.calls.length, ids.length + 1); f.cleanup();
  }
});

test('Account public guest/signed-in body preserves unknown facts, real handle, export/delete intents and native gates', t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const f = fixture(renderAccountV2, { signedIn: false });
  const signin = f.find('account-signin'); f.select(signin.name); assert.deepEqual(f.calls, [['signIn', signin, 'native-test']]);
  f.screen.update({ signedIn: true, rows, handle: 'Actual athlete#1234', friendCode: 'SYNTHETIC', tierLabel: 'Free' });
  assert.equal(f.find('account-signin'), undefined); const drawn = f.draw();
  assert.ok(drawn.includes('Actual athlete#1234')); assert.ok(drawn.includes('Friend code SYNTHETIC'));
  assert.ok(drawn.includes('Recommended difficulty —'), 'bfbg.47 card line; unknown is an em dash');
  let painted = false;
  f.screen.update({ signedIn: true, rows, handle: 'Actual athlete#1234', paid: false,
    profileIcon: { id: 'tide-daybreak', draw: () => { painted = true; } } });
  const card = f.draw();
  assert.ok(painted && card.includes('Actual athlete#1234') && card.includes('Free'));
  const scrollTo = (part, actionable = false) => {
    // A clipped row can be visible before it accepts a selection.
    const ready = () => !part.hidden && (!actionable || (!part.disabled && !part.target.disabled));
    for (let step = 0; !ready() && step <= rows.length; step++) {
      f.select('account-list-down');
      for (let frame = 0; frame < 60; frame++) {
        now += 1000 / 60;
        for (const tick of f.listeners) tick(1 / 60);
      }
    }
    assert.ok(ready(), part.name);
  };
  for (const id of ['download-data', 'delete-account']) {
    const p = f.find('account-' + id); scrollTo(p, true); f.select(p.name);
    assert.deepEqual(f.calls.at(-1), ['select', id, p, 'native-test']);
  }
  assert.equal(f.find('account-delete-confirm'), undefined, 'no locally invented confirmation');
  scrollTo(f.find('account-progress'));
  const progress = f.draw();
  const hasLabel = label => progress.includes(label) || progress.some((v, i) => `${v} ${progress[i + 1]}` === label);
  for (const label of ['TIME', 'WORKOUTS', 'EST. CALORIES', 'RECOMMENDED DIFFICULTY', 'FAVORITE MODE', 'Weekly workout time']) assert.ok(hasLabel(label), label);
  assert.ok(!progress.includes('ATHLETE SCORE'), 'bfbg.47 replaces the athlete score tile');
  assert.ok(progress.filter(text => text === '—').length >= 6, 'unknown progress facts are em dashes');
  assert.ok(!progress.some(text => /streak|total hours|min this week|\b0h:00m|Premium trends|Pro trends/.test(text)));
  f.screen.update({ signedIn: true, rows, handle: 'Actual athlete#1234', progress: { lifetimeWorkoutMinutes: 125, completedWorkouts: 9,
    estimatedCalories: 812.4, recommendedDifficulty: 'Expert+', favoriteMode: 'Boxing', weeklyMinutes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 0, 35], trendsLocked: false } });
  const known = f.draw();
  for (const value of ['2h:05m', '9', '812', 'Expert+', 'Boxing', 'Best week 0h:35m', 'This week']) assert.ok(known.includes(value), value);
  f.screen.update({ signedIn: true, rows, progress: { trendsLocked: true } });
  assert.ok(f.draw().includes('Pro trends'), 'free athletes keep the locked Pro trends');
  assert.ok(!f.draw().includes('CURRENT STREAK'), 'no streak tiles without /v1/me/stats');
  f.screen.update({ signedIn: true, rows, progress: { lifetimeWorkoutMinutes: 125, completedWorkouts: 9, currentStreakDays: 4, bestStreakDays: null, weeklyMinutes: Array(12).fill(0) } });
  const streaks = f.draw();
  assert.ok(streaks.includes('CURRENT STREAK') && streaks.includes('BEST STREAK') && streaks.includes('4 days'), 'stats streak tiles reach the screen');
  assert.ok(streaks.includes('No workout time in these weeks yet'), 'all-zero weeks are an honest empty state');
  f.cleanup();
});

test('bfbg.34: Account passes host categories to the two-panel body and labels paid athletes Pro', () => {
  const categories = [{ id: 'profile', label: 'Profile' }, { id: 'personal', label: 'Personal details' }, { id: 'account', label: 'Account & data' }];
  const tagged = [{ id: 'birthday', category: 'personal', label: 'Birthday', value: 'Edit ›' }, { id: 'weight', category: 'personal', label: 'Weight', value: 'Not set ›' },
    { id: 'sign-out', category: 'account', label: 'Sign out' }];
  for (const narrow of [false, true]) {
    const f = fixture(renderAccountV2, { signedIn: true, categories, rows: tagged, handle: 'Actual athlete#1234', paid: true,
      profileIcon: { id: 'tide-daybreak', draw: () => {} } }, { narrow });
    assert.ok(f.draw().includes('Pro') && !f.draw().includes('Premium'), 'paid tier reads Pro');
    assert.ok(f.find('account-card') && !f.find('account-birthday'), 'Profile first; other categories hidden');
    if (narrow) {
      assert.equal(f.find('account-category-personal'), undefined, 'phone has no Categories column');
      f.select('account-category-select');
      f.select('account-categories-personal');
    } else f.select('account-category-personal');
    const weight = f.find('account-weight');
    assert.ok(weight && f.find('account-birthday') && !f.find('account-sign-out'), 'only Personal details rows show');
    f.select(weight.name); assert.deepEqual(f.calls.at(-1), ['select', 'weight', weight, 'native-test']);
    f.cleanup();
  }
});

test('Account saving disables both the visible Home control and delete without header Back', () => {
  const f = fixture(renderAccountV2, { signedIn: true, rows });
  f.screen.update({ signedIn: true, rows, saving: true });
  assert.equal(f.find('v2-utility-back'), undefined);
  assert.equal(f.find('v2-nav-home').target.disabled, true);
  f.select('account-delete-account'); f.select('v2-nav-home'); assert.equal(f.calls.length, 0);
  assert.equal(f.find('account-delete-account').target.disabled, true); f.cleanup();
});

const dataRights = (view, patch = {}) => ({ view, title: view === 'download' ? 'Download my data' : 'Delete my account',
  explanation: [{ id: 'actual-warning', text: 'Delete your account and its saved data? This cannot be undone.', emphasis: true }],
  status: null, review: view === 'delete-review' ? { id: 'delete-account', label: 'Review deletion', available: true } : null,
  confirm: view === 'delete-confirm' ? { id: 'delete-confirm', label: 'Delete my account', available: true } : null,
  done: { id: 'delete-cancel', label: 'Keep my account', available: true }, ...patch });

test('Account switches only from explicit dataRights snapshot; SDK data body preserves warnings/errors and native confirm/cancel intents', () => {
  const f = fixture(renderAccountV2, { signedIn: true, rows: [{ id: 'delete-confirm', label: 'Actual supplied row' }] });
  assert.equal(f.find('multiplayer-panel'), undefined, 'row IDs do not choose a data-rights view');
  const overview = f.find('account-delete-confirm');
  const rights = dataRights('delete-confirm'); f.screen.update({ signedIn: true, dataRights: rights });
  assert.equal(overview.alive, false); assert.ok(f.find('multiplayer-panel')); assert.equal(f.find('account-panel'), undefined);
  assert.ok(f.draw().join(' ').includes(rights.explanation[0].text));
  const confirm = f.find('account-delete-confirm'); f.select(confirm.name);
  assert.deepEqual(f.calls, [['select', 'delete-confirm', confirm, 'native-test']]);
  assert.ok(f.find('account-delete-confirm'), 'no optimistic delete, signout or confirmation transition');
  overview.onSelect(overview, 'stale'); assert.equal(f.calls.length, 1);
  const status = { id: 'delete-error', text: 'Could not delete your account (Actual failure). You can retry.', tone: 'error' };
  f.screen.update({ signedIn: true, error: status.text, dataRights: { ...rights, status } });
  assert.ok(f.draw().join(' ').includes(status.text));
  assert.ok(f.draw().join(' ').includes(rights.explanation[0].text), 'warning survives a failed deletion');
  f.select('account-delete-confirm'); assert.equal(f.calls.length, 2, 'genuine retry stays enabled');
  f.screen.update({ signedIn: true, saving: true, dataRights: { ...rights, status } });
  f.select('account-delete-confirm'); f.select('account-delete-cancel'); f.select('v2-nav-home'); assert.equal(f.calls.length, 2);
  assert.equal(f.find('account-delete-confirm').target.disabled, true);
  f.screen.update({ signedIn: true, dataRights: rights }); const cancel = f.find('account-delete-cancel'); f.select(cancel.name);
  assert.deepEqual(f.calls.at(-1), ['select', 'delete-cancel', cancel, 'native-test']);
  const stale = f.find('account-delete-confirm'); f.screen.update({ signedIn: true, dataRights: null, rows });
  assert.equal(f.find('multiplayer-panel'), undefined); assert.ok(f.find('account-download-data')); stale.onSelect(stale, 'stale');
  assert.equal(f.calls.length, 3); f.cleanup(); assert.equal(f.listeners.size, 0);
});

test('public Data download/review capability and unknown/disabled controls remain host-owned', () => {
  for (const options of [{}, { narrow: true }, { narrow: true, xr: true }]) {
    const status = { id: 'export-error', text: 'Could not download your data (Actual failure).', tone: 'error' };
    const rights = dataRights('download', { explanation: [{ id: 'actual-export', text: 'Your account JSON and private file links.' }], status });
    const f = fixture(renderAccountV2, { signedIn: true, rows }, options);
    assert.ok(f.find('v2-top-bar'));
    assert.equal(f.find('v2-utility-back'), undefined);
    f.screen.update({ signedIn: true, dataRights: rights });
    assert.equal(f.find('v2-utility-back'), undefined);
    assert.ok(f.draw().join(' ').includes(status.text)); assert.equal(f.find('account-delete-confirm'), undefined);
    const done = f.find('account-delete-cancel'); f.select(done.name); assert.deepEqual(f.calls, [['select', 'delete-cancel', done, 'native-test']]);
    f.screen.update({ signedIn: true, dataRights: dataRights('delete-review') });
    const review = f.find('account-delete-account'); f.select(review.name); assert.deepEqual(f.calls.at(-1), ['select', 'delete-account', review, 'native-test']);
    assert.equal(f.find('account-delete-confirm'), undefined, 'review intent never advances locally');
    f.screen.update({ signedIn: true, dataRights: dataRights('delete-review', { review: { id: 'delete-account', label: 'Review deletion', available: false } }) });
    f.select('account-delete-account'); assert.equal(f.calls.length, 2);
    f.screen.update({ signedIn: true, dataRights: dataRights('delete-confirm', { confirm: { id: 'delete-confirm', label: 'Delete my account', available: true, disabled: true } }) });
    assert.equal(f.find('account-delete-confirm').disabled, true); f.select('account-delete-confirm'); assert.equal(f.calls.length, 2); f.cleanup();
  }
  const missing = fixture(renderAccountV2, { signedIn: true, dataRights: dataRights('delete-confirm') }, { callbacks: { select: undefined } });
  assert.equal(missing.find('account-delete-confirm').disabled, true); assert.equal(missing.find('account-delete-cancel').disabled, true); missing.cleanup();
});

test('Experiments shows the saved camera choice and closes on synchronous host publication', () => {
  const controls = createCameraMenuControls({ storage: { getItem: () => '"point-swipe"', setItem() {} } });
  const f = fixture(renderCameraMenuControlsV2, controls.model(), { callbacks: {
    setCameraControls(id) { controls.set(id); f.screen.update(controls.model()); },
  } });
  try {
    f.screen.reveal();
    assert.ok(f.draw().includes('Point & Swipe'));
    f.select('camera-menu-controls-dropdown');
    f.select('camera-menu-controls-mouse-only');
    assert.equal(f.find('camera-menu-controls-mouse-only'), undefined);
    assert.ok(f.draw().includes('None'));
  } finally { f.cleanup(); }
});

test('Settings camera intent remains separate from recalibration; public camera model and native input remain exact', t => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const settings = fixture(renderSettingsV2, { signedIn: false });
  assert.ok(settings.draw().includes('Experiments'));
  const camera = settings.find('settings-camera-menu-controls');
  settings.select(camera.name); settings.select('v2-utility-calibrate');
  assert.deepEqual(settings.calls, [['camera-menu-controls', camera, 'native-test'], ['calibrate']]); settings.cleanup();
  const controls = createCameraMenuControls({ storage: null }), model = controls.model();
  const f = fixture(renderCameraMenuControlsV2, { ...model, signedIn: false }); f.screen.reveal();
  assert.ok(f.find('camera-menu-controls-panel')); assert.equal(f.find('camera-menu-controls-v2-panel'), undefined);
  for (const option of model.options) {
    assert.equal(f.find('camera-menu-controls-' + option.id), undefined);
    f.select('camera-menu-controls-dropdown');
    const row = f.find('camera-menu-controls-' + option.id), input = { type: 'native-test', id: option.id };
    for (let step = 0; row.disabled && step < model.options.length; step++) {
      f.select('camera-menu-controls-down');
      for (let frame = 0; frame < 60; frame++) {
        now += 1000 / 60;
        for (const tick of f.listeners) tick(1 / 60);
      }
    }
    assert.ok(!row.disabled && !row.target.disabled, `${option.id} reachable after scrolling`);
    row.target.onSelect({}, input); assert.equal(f.calls.length, model.options.indexOf(option));
    f.select(row.name, input); assert.deepEqual(f.calls.at(-1), ['setCameraControls', option.id, row, input]);
    assert.equal(controls.value, 'mouse-only', 'no optimistic persistence');
  }
  f.select('camera-menu-controls-dropdown');
  f.screen.update({ ...model, enabled: false }); assert.equal(f.find('camera-menu-controls-point-swipe').target.disabled, true);
  f.screen.update({ ...model, options: model.options.map(o => ({ ...o, enabled: o.id !== 'point-swipe' })) });
  f.select('camera-menu-controls-point-swipe'); assert.equal(f.calls.length, model.options.length);
  assert.equal(f.find('v2-utility-back'), undefined); assert.equal(f.find('back'), undefined); f.cleanup();
  const missing = fixture(renderCameraMenuControlsV2, model, { callbacks: { setCameraControls: undefined } });
  assert.equal(missing.find('camera-menu-controls-dropdown').target.disabled, true); missing.cleanup();
});

test('public geometry and target minima follow the real profile in phone/XR and both palettes, no header Back', () => {
  for (const palette of ['light', 'dark']) for (const options of [{}, { narrow: true }, { narrow: true, xr: true }]) {
    setPalette(palette);
    for (const [render, view, name] of [[renderSettingsV2, { signedIn: true }, 'v2-settings'], [renderOptionsV2, { paid: true, difficulty: 'auto', obstaclesOff: false }, 'v2-settings'], [renderInfoAboutV2, { notices: [] }, 'info-panel'], [renderCameraMenuControlsV2, createCameraMenuControls({ storage: null }).model(), 'camera-menu-controls-panel']]) {
      const f = fixture(render, view, options), panel = f.find(name);
      const c = f.kit.layout.homeCentre;
      if (options.narrow && !options.xr && render === renderSettingsV2) {
        const bottom = f.kit.layout.bottom - f.kit.layout.inset;
        assert.deepEqual([panel.x, panel.y, panel.w, panel.h], [c.x, (c.top + bottom) / 2, c.w, bottom - c.top]);
      } else assert.deepEqual([panel.x, panel.y, panel.w, panel.h], [c.x, c.y, c.w, c.h]);
      assert.equal(f.find('v2-utility-back'), undefined);
      for (const p of f.kit.items) if (p.target && !p.hidden) assert.ok(p.w >= f.kit.metrics.TARGET_MIN && p.h >= f.kit.metrics.TARGET_MIN, p.name);
      f.cleanup();
    }
  }
  setPalette('dark');
});

const workouts = (...playlists) => ({ libraryState: { filter: 'your-workouts' }, libraryFeeds: { 'your-workouts': playlists } });
function paintTile(card) {
  const images = [], strokes = [];
  const ctx = new Proxy({ measureText: s => ({ width: s.length * 7 }), drawImage: image => images.push(image),
    stroke() { strokes.push(this.strokeStyle); } }, { get: (obj, key) => key in obj ? obj[key] : () => {} });
  card.draw(ctx, card.w, card.h, card);
  return { images, strokes };
}

test('Library grid opens the current playlist without synthetic completion or playback', () => {
  const item = { id: 'saved', name: 'Saved', maps: [{ id: 'real', songName: 'Actual saved song' }] };
  const f = fixture(renderLibraryV2, workouts(item));
  assert.equal(f.find('library-v2-panel'), undefined);
  const card = f.find('search-result-0'), unknown = paintTile(card);
  assert.deepEqual(unknown.images, []);
  f.select(card.name); assert.deepEqual(f.calls, [['openPlaylist', item, card, 'native-test']]);
  f.screen.update({ ...workouts({ ...item, completed: true }), completionState: () => 'failed' });
  assert.deepEqual(paintTile(card).strokes, unknown.strokes);
  const next = { ...item, name: 'Current title', completed: false };
  f.screen.update({ ...workouts(next), completionState: (kind, record) => {
    assert.equal(kind, 'playlist'); assert.equal(record, next); return 'completed';
  } });
  assert.notDeepEqual(paintTile(card).strokes, unknown.strokes);
  assert.equal(card.readPlaylist().name, next.name);
  f.select(card.name); assert.equal(f.calls.at(-1)[1], next);
  f.screen.update(workouts({ id: 'empty', name: 'Empty', maps: [] }));
  card.onSelect(card, 'stale');
  assert.equal(f.find(card.name), undefined); assert.equal(f.calls.length, 2);
  f.cleanup(); assert.equal(f.listeners.size, 0);
});

test('Library checks bookmarked songs by map and one-track catalog playlists by playlist', () => {
  const map = { provider: 'beatsaver', mapId: 'ab', id: 'ab', songName: 'Song' };
  const song = { id: 'beatsaver:ab@version', source: 'beatsaver-search', name: 'Song', maps: [map] };
  const playlist = { id: 'daily', source: 'aerobeat-api', name: 'Daily', maps: [map] };
  const f = fixture(renderLibraryV2, { libraryState: { filter: 'bookmarks' }, libraryFeeds: { bookmarks: [song, playlist] },
    completionState: (kind, record) => kind === 'song' && record === map ? 'completed' : 'loading' });
  const checked = paintTile(f.find('search-result-0')), empty = paintTile(f.find('search-result-1'));
  assert.equal(checked.strokes.length, empty.strokes.length + 1, 'completed tile strokes a check after its circle');
  f.cleanup();
});

test('Recent hydrates shared plays and checks uploads separately from authored playlists', async () => {
  const map = { provider: 'upload', songId: 'track', mapId: 'audio', id: 'audio', songName: 'Song' };
  const playlist = { id: 'mine', source: 'my-music', name: 'Mine', maps: [map, { ...map, songId: 'other' }] };
  const f = fixture(renderLibraryV2, { ...workouts(playlist), libraryState: { filter: 'recent' }, signedIn: true,
    libraryOwner: 'athlete', completionState: (kind, record) => kind === 'song' && record === map ? 'completed' : 'unplayed' },
  { callbacks: { recent: async () => [{ kind: 'song_play', song: 'upload:track', standalone: true }, { kind: 'playlist_play', playlist: 'mine' }] } });
  await new Promise(resolve => setImmediate(resolve));
  const checked = paintTile(f.find('search-result-0')), empty = paintTile(f.find('search-result-1'));
  assert.equal(checked.strokes.length, empty.strokes.length + 1, 'completed tile strokes a check after its circle');
  f.cleanup();
});

const recentView = (view = {}) => ({ libraryState: { filter: 'recent' }, libraryFeeds: { bookmarks: [], 'your-workouts': [] },
  signedIn: true, libraryOwner: 'athlete', ...view });
const recentTitles = f => [...f.kit.items].filter(p => /^search-result-\d+$/.test(p.name)).map(p => p.readPlaylist().name);
const songPlays = (...ids) => async () => ids.map(id => ({ kind: 'song_play', song: `beatsaver:${id}`, standalone: true }));
const beatsaverMap = id => ({ id, metadata: { songName: `Song ${id}`, duration: 101 }, versions: [{ state: 'Published', hash: id.repeat(20) }] });
const until = async done => { for (let i = 0; i < 50 && !done(); i++) await new Promise(resolve => setImmediate(resolve)); };

test('1w7ww: Recent lists every played song newest first, through the browser fetch and from bookmarks', async t => {
  const paths = [];
  t.mock.method(globalThis, 'fetch', async function (url) {
    // Browsers reject window.fetch called on any other receiver.
    if (this !== undefined && this !== globalThis) throw new TypeError('Illegal invocation');
    const path = new URL(String(url)).pathname; paths.push(path);
    return Response.json(Object.fromEntries(path.split('/').at(-1).split(',').map(id => [id, beatsaverMap(id)])));
  });
  const saved = { id: 'beatsaver:C3@v', name: 'Saved song', source: 'beatsaver-search',
    maps: [{ provider: 'beatsaver', mapId: 'C3', id: 'C3', songName: 'Saved song' }] };
  const f = fixture(renderLibraryV2, recentView({ libraryFeeds: { bookmarks: [saved], 'your-workouts': [] } }),
    { callbacks: { recent: songPlays('a1', 'c3', 'b2', 'a1') } });
  try {
    await until(() => f.find('search-result-0'));
    assert.deepEqual(recentTitles(f), ['Song a1', 'Saved song', 'Song b2']);
    assert.deepEqual(paths, ['/maps/ids/a1,b2'], 'a bookmarked song needs no lookup');
  } finally { f.cleanup(); }
});

test('bpla8: Recent lists a played playlist once, not its songs, and merges private plays by time', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ a1: beatsaverMap('a1') }));
  const map = id => ({ provider: 'beatsaver', mapId: id, id, songName: `Track ${id}` });
  const daily = { id: 'daily', name: 'Daily', source: 'aerobeat-api', maps: [map('c3'), map('d4')] };
  const untimed = { id: 'untimed', name: 'Just Played', source: 'aerobeat-api', maps: [map('b8')] };
  const mix = { id: 'for-you-1', name: 'For You', source: 'aerobeat-api', generated: true, maps: [map('e5')] };
  const mine = { id: 'pl-private', name: 'Mine', source: 'my-music', maps: [map('f6'), map('a7')] };
  const at = minute => `2026-12-24T05:${minute}:00.000Z`, asked = [];
  const f = fixture(renderLibraryV2, recentView({ libraryFeeds: { bookmarks: [daily, untimed], 'your-workouts': [mine] },
    deviceRecent: [{ id: 'pl-private', at: at(25), local: true }, { id: 'pl-deleted', at: at(22), local: true },
      { id: 'beatsaver:a1', at: at(20), partial: true, single: true },
      { id: 'for-you-1', at: at(10), playlist: mix }] }), { callbacks: {
    request: async path => { asked.push(path); return { status: 404 }; },
    recent: async () => [{ kind: 'playlist_play', playlist: 'daily', at: at(40) }, { kind: 'song_play', song: 'beatsaver:d4', at: at(39) },
      { kind: 'song_play', song: 'beatsaver:c3', at: at(35) }, { kind: 'song_play', song: 'beatsaver:a1', at: at(20), partial: true }, { kind: 'song_play', song: 'beatsaver:c3', at: at(15), standalone: true },
      { kind: 'playlist_play', playlist: 'for-you-1', at: at(10) }, { kind: 'playlist_play', playlist: 'untimed' }] } });
  try {
    await until(() => f.find('search-result-5'));
    assert.deepEqual(recentTitles(f), ['Just Played', 'Daily', 'Mine', 'Song a1', 'Track c3', 'For You']);
    assert.deepEqual(asked, [], 'private playlist IDs are never sent to the server');
  } finally { f.cleanup(); }
});

// The queue a station tunes in: one BeatSaver map, so Start marks it as a single-song workout.
const stationRun = (mapId = 'a1') => workoutPlaylist({ id: 'station:warm-up-wave', name: 'Warm-Up Wave', source: 'radio',
  station: { id: 'warm-up-wave', slot: 3 }, maps: [{ provider: 'beatsaver', mapId, id: mapId }] });

test('fvk79: a station is remembered once, at its newest play of 60 s or more', () => {
  const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  assert.equal(stationRun().singleSong, true);
  rememberRecent(storage, 'me', stationRun(), { partial: true, durationSec: 59.9, at: 'r' });
  rememberRecent(storage, 'me', stationRun(), { partial: true, durationSec: null, at: 'r' });
  rememberRecent(storage, null, stationRun(), { partial: false, durationSec: 180, at: 'r' });
  assert.deepEqual(deviceRecent(storage, 'me'), []);
  rememberRecent(storage, 'me', stationRun(), { partial: true, durationSec: 60, at: 's' });
  rememberRecent(storage, 'me', stationRun('b2'), { partial: false, durationSec: 180, at: 't' });
  assert.deepEqual(deviceRecent(storage, 'me'), [{ id: 'station:warm-up-wave', at: 't', station: { id: 'warm-up-wave', name: 'Warm-Up Wave' } }],
    'no song or slot is kept');
});

test('fvk79: Recent shows one station tile in played order and opens the station', async () => {
  const own = { id: 'pl-private', name: 'Mine', source: 'my-music', maps: [{ provider: 'beatsaver', mapId: 'f6', id: 'f6', songName: 'Track f6' }] };
  const opened = [], cover = { width: 64, height: 64 };
  const playlist = stationRun();
  const f = fixture(renderLibraryV2, recentView({ libraryFeeds: { bookmarks: [], 'your-workouts': [own] },
    // A finished station run is also the last workout: its song adds no tile.
    lastWorkout: { owner: 'me', playlist, pending: Promise.resolve(201), at: '2026-12-25T21:00:00.000Z' },
    deviceRecent: [{ id: 'station:warm-up-wave', at: '2026-12-25T21:00:00.000Z', station: { id: 'warm-up-wave', name: 'Warm-Up Wave' } }] }),
  { callbacks: { recent: async () => [{ kind: 'playlist_play', playlist: 'pl-private', at: '2026-12-25T20:00:00.000Z' }],
    openStation: id => opened.push(id), stationCover: id => id === 'warm-up-wave' ? cover : null } });
  try {
    await until(() => f.find('search-result-1'));
    assert.deepEqual(recentTitles(f), ['Warm-Up Wave', 'Mine']);
    assert.deepEqual(paintTile(f.find('search-result-0')).images, [cover]);
    f.select('search-result-0');
    assert.deepEqual(opened, ['warm-up-wave']);
    assert.equal(f.calls.some(([name]) => name === 'openPlaylist'), false);
  } finally { f.cleanup(); }
});

test('bpla8: device history is per athlete, skips short stops and public playlists, and survives bad storage', () => {
  const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const mine = { id: 'pl-1', source: 'my-music', maps: [{}, {}] }, play = (playlist, options) => rememberRecent(storage, 'me', playlist, { at: 't', ...options });
  play(mine, { partial: true, durationSec: 59.9 }); play(mine, { partial: true, durationSec: null });
  const song = { id: 'beatsaver:a1', singleSong: true, source: 'beatsaver-search', maps: [{}] };
  play({ ...mine, singleSong: true }, {}); play(song, {}); play(song, { partial: true, durationSec: 59 }); play({ id: 'daily', source: 'aerobeat-api', maps: [{}] }, {});
  assert.deepEqual(deviceRecent(storage, 'me'), []);
  play(mine, { partial: true, durationSec: 60 });
  const shared = { ...mine, id: 'pl-2', musicOwner: 'friend' }, mix = { id: 'for-you-1', source: 'aerobeat-api', generated: true, maps: [{}] };
  play(shared, {}); play(mix, {});
  assert.deepEqual(deviceRecent(storage, 'me'), [{ id: 'for-you-1', at: 't', playlist: mix },
    { id: 'pl-2', at: 't', local: true, playlist: shared }, { id: 'pl-1', at: 't', partial: true, local: true }]);
  assert.deepEqual(deviceRecent(storage, 'other'), []); assert.deepEqual(deviceRecent(storage, null), []);
  play(song, { partial: true, durationSec: 61, at: 's' });
  assert.deepEqual(deviceRecent(storage, 'me')[0], { id: 'beatsaver:a1', at: 's', partial: true, single: true }, 'a stopped single song stays on the device');
  data.set('aerobeat.recent.v1:me', JSON.stringify(deviceRecent(storage, 'me').slice(1)));
  play({ ...mine, musicOwner: 'me' }, { at: 'u' });
  assert.deepEqual(deviceRecent(storage, 'me').map(row => row.id), ['pl-1', 'for-you-1', 'pl-2'], 'a replay moves its one row to the top');
  assert.deepEqual(deviceRecent(storage, 'me')[0], { id: 'pl-1', at: 'u', local: true }, 'the athlete\'s own playlist is not copied, so deleting it removes it');
  for (let i = 0; i < 60; i++) play({ ...mine, id: `pl-many-${i}` }, {});
  assert.equal(deviceRecent(storage, 'me').length, 50);
  data.set('aerobeat.recent.v1:me', '{bad'); assert.deepEqual(deviceRecent(storage, 'me'), []);
  assert.doesNotThrow(() => rememberRecent({ getItem: () => null, setItem() { throw new Error('full'); } }, 'me', mine, {}));
});

test('1w7ww: Recent retries a failed lookup and puts the song back in played order', async t => {
  const waits = [];
  let down = true, calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return down ? new Response('', { status: 500 }) : Response.json({ a1: beatsaverMap('a1') }); });
  const kept = { id: 'beatsaver:b2@v', name: 'Kept', source: 'beatsaver-search', maps: [{ provider: 'beatsaver', mapId: 'b2', id: 'b2', songName: 'Kept' }] };
  const f = fixture(renderLibraryV2, recentView({ libraryFeeds: { bookmarks: [kept], 'your-workouts': [] } }), { callbacks: { recent: songPlays('a1', 'b2'),
    wait: ms => new Promise(resolve => waits.push({ ms, resolve })) } });
  try {
    await until(() => f.find('search-result-0'));
    assert.deepEqual(recentTitles(f), ['Kept'], 'known songs show at once');
    await until(() => waits.length); assert.equal(waits[0].ms, 2000);
    down = false; waits[0].resolve();
    await until(() => recentTitles(f).length === 2);
    assert.deepEqual(recentTitles(f), ['Song a1', 'Kept']);
    const settled = calls; await until(() => false);
    assert.equal(calls, settled); assert.equal(waits.length, 1, 'a complete list stops retrying');
  } finally { f.cleanup(); }
});

test('Library resolves playlist art on refresh without replacing the native selection', () => {
  for (const cover of ['playlist.jpg', null]) {
    const item = { name: 'Archive playlist', id: 'daily', cover, maps: [{ id: 'song', songName: 'Song', cover: 'song.jpg' }] };
    const view = workouts(item);
    const requests = [];
    let image = null;
    const f = fixture(renderLibraryV2, view, { callbacks: { imageFor(url) { requests.push(url); return image; } } });
    const card = f.find('search-result-0');
    assert.deepEqual(paintTile(card).images, []);
    image = { width: 64, height: 64 };
    f.screen.update(view);
    assert.deepEqual(requests, [cover ?? 'song.jpg', cover ?? 'song.jpg']);
    assert.equal(f.find(card.name), card);
    assert.deepEqual(paintTile(card).images, [image]);
    f.select(card.name);
    assert.deepEqual(f.calls, [['openPlaylist', item, card, 'native-test']]);
    f.cleanup();
  }
});

test('For You gates requests, drops stale history and replays a dated private queue', async () => {
  const free = { libraryState: { filter: 'for-you' }, libraryOwner: 'a', signedIn: true, paid: false };
  const pro = { ...free, paid: true };
  const pending = [];
  const f = fixture(renderLibraryV2, free, { callbacks: {
    request: path => new Promise(resolve => pending.push({ path, resolve })),
  } });
  const mixes = ['11', '12'].map(day => ({ id: `private-${day}`, date: `2026-12-${day}`, title: 'For You',
    cover: 'https://example.org/art.jpg', songs: [day, '21', '31'].map(mapId => ({ provider: 'beatsaver', mapId })) }));
  const respond = async (status = 200) => {
    const request = pending.shift();
    assert.equal(request.path, '/v1/workouts/for-you');
    request.resolve({ status, body: { mixes, workout: mixes[1] } });
    await new Promise(resolve => setImmediate(resolve));
  };
  try {
    assert.ok(f.find('library-for-you-pro'));
    f.screen.update({ ...free, signedIn: false });
    assert.equal(pending.length, 0);
    f.screen.update(pro); f.screen.update(free); await respond();
    assert.ok(f.find('library-for-you-pro')); assert.equal(f.find('search-result-0'), undefined);
    f.screen.update(pro); await respond();
    assert.match(f.find('search-result-0').readPlaylist().name, /2026-12-12/);
    f.select('search-result-1');
    const playlist = f.calls.at(-1)[1];
    assert.equal(playlist.id, 'private-11'); assert.equal(playlist.generated, true);
    assert.deepEqual(playlist.maps.map(m => m.id), ['11', '21', '31']);
    f.screen.update({ ...pro, libraryOwner: 'b' });
    assert.equal(f.find('search-result-1'), undefined);
    await respond(403); assert.ok(f.find('library-for-you-pro'));
    assert.equal(pending.length, 0);
  } finally { f.cleanup(); }
});

test('For You and Radio Stations are locked Pro categories for Guest and Free', async () => {
  const free = { libraryState: { filter: 'bookmarks' }, libraryFeeds: { bookmarks: [] }, signedIn: true, paid: false };
  const calls = [];
  const f = fixture(renderLibraryV2, free, { callbacks: {
    stations: () => [], loadStations: async () => { calls.push('stations'); },
    openStation: () => calls.push('open'), request: async path => { calls.push(path); return { status: 200, body: {} }; },
  } });
  // Filter rows follow the Library order: Popular 3, For You 4, Radio Stations 5.
  const row = label => f.find(`search-radio-${{ Popular: 3, 'For You': 4, 'Radio Stations': 5 }[label]}`);
  try {
    for (const view of [free, { ...free, signedIn: false }]) {
      f.screen.update(view);
      for (const label of ['For You', 'Radio Stations']) {
        assert.equal(row(label).locked, true, label);
        f.select(row(label).name);
      }
      assert.equal(row('Popular').locked, false);
    }
    assert.deepEqual(calls, []);
    f.screen.update({ ...free, paid: true });
    assert.equal(row('For You').locked, false); assert.equal(row('Radio Stations').locked, false);
    f.select(row('Radio Stations').name);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ['stations']);
    f.screen.update(free);
    assert.ok(f.find('library-for-you-pro')); assert.equal(row('Radio Stations').locked, true);
    assert.deepEqual(calls, ['stations']);
  } finally { f.cleanup(); }
});

for (const filter of ['popular', 'for-you']) {
  test(`${filter} paints playlist or opening song artwork before selection`, async t => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
    const opener = 'https://example.org/first.jpg', playlist = 'https://example.org/list.jpg';
    const songs = [{ provider: 'beatsaver', mapId: '63ea', title: 'First', cover: opener },
      { provider: 'beatsaver', mapId: 'a83b', title: 'Second' }];
    for (const cover of [undefined, playlist]) {
      const record = { id: 'friday', date: '2026-12-11', title: 'Workout', songs, cover };
      const body = filter === 'popular' ? { playlists: [record] } : { workout: record, mixes: [record] };
      const f = fixture(renderLibraryV2, { paid: true, signedIn: true, libraryState: { filter } }, { callbacks: {
        request: async () => ({ status: 200, body }), imageFor: url => ({ width: 64, height: 64, url }),
      } });
      try {
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(paintTile(f.find('search-result-0')).images, [{ width: 64, height: 64, url: cover ?? opener }]);
        f.select('search-result-0');
        assert.deepEqual(f.calls[0][1].maps.map(m => [m.id, m.cover]), [['63ea', opener], ['a83b', null]]);
      } finally { f.cleanup(); }
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  });
}

test('Popular finds a reordered catalog opener and looks up only the missing opener without delaying tiles', async t => {
  const provider = 'beatsaver', cached = 'https://example.org/cached.jpg', fetched = 'https://example.org/fetched.jpg';
  const catalog = [{ id: 'friday', maps: [{ provider, id: 'a83b', cover: 'stale.jpg' },
    { provider: 'upload', id: '63ea', cover: 'private.jpg' }, { provider, id: '63ea', cover: cached }] }];
  const playlists = ['friday', 'saturday'].map((id, i) => ({ id, title: id, songs: [
    { provider, mapId: i ? '18cc' : '63ea', title: 'First' }, { provider, mapId: 'a83b', title: 'Second' },
  ] }));
  const paths = [];
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  t.mock.method(globalThis, 'fetch', async url => {
    paths.push(new URL(String(url)).pathname);
    await pending;
    return Response.json({ '18cc': { id: '18cc', versions: [{ state: 'Published', coverURL: fetched }] } });
  });
  const f = fixture(renderLibraryV2, { libraryState: { filter: 'popular' } }, { callbacks: {
    catalog: () => catalog, request: async () => ({ status: 200, body: { playlists } }),
    imageFor: url => ({ width: 64, height: 64, url }),
  } });
  try {
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(paths, ['/maps/ids/18cc']);
    assert.deepEqual(paintTile(f.find('search-result-0')).images, [{ width: 64, height: 64, url: cached }]);
    assert.deepEqual(paintTile(f.find('search-result-1')).images, []);
    release();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(paintTile(f.find('search-result-1')).images, [{ width: 64, height: 64, url: fetched }]);
  } finally { release(); f.cleanup(); }
});

test('Popular selection fills missing Preview artwork by playlist, provider and map without replacing service songs', async () => {
  const id = 'daily-2026-12-11', provider = 'beatsaver', cover = 'https://example.org/friday.jpg';
  const songs = [{ provider, mapId: '63ea', title: 'First', artist: 'Service' },
    { provider, mapId: 'a83b', title: 'Second' }, { provider, mapId: '18cc', title: 'Third' }];
  const catalog = [{ id: 'other', maps: [{ provider, id: 'a83b', cover: 'other.jpg' }] },
    { id, maps: [{ provider, id: 'a83b', artist: 'Artist', mapper: 'Mapper', cover: 'second.jpg' },
      { provider, id: '63ea', artist: 'Old', cover: 'first.jpg' }, { provider: 'upload', id: '18cc', cover: 'wrong.jpg' }] }];
  const requests = [];
  const f = fixture(renderLibraryV2, { libraryState: { filter: 'popular' } }, { callbacks: {
    catalog: () => catalog, request: async path => {
      requests.push(path);
      return { status: 200, body: { playlists: [{ id, title: 'Heavy Metal Friday', cover, songs }] } };
    },
  } });
  await new Promise(resolve => setImmediate(resolve));
  f.select('search-result-0');
  const playlist = f.calls[0][1];
  const preview = previewScreenModel({ playlist, modifiers: {}, imageFor: url => url }).playlist;
  assert.equal(preview.id, id); assert.equal(preview.artwork, cover);
  assert.deepEqual(preview.songs.map(s => [s.id, s.title, s.artist, s.artwork]), [
    ['63ea', 'First', 'Service', 'first.jpg'], ['a83b', 'Second', 'Artist', 'second.jpg'], ['18cc', 'Third', '', null],
  ]);
  assert.equal(playlist.maps[1].mapper, 'Mapper');
  assert.deepEqual(requests, ['/v1/playlists/popular']);
  f.cleanup();

  const saved = { ...playlist, maps: [{ ...playlist.maps[1], cover: 'supplied.jpg' }] };
  const workoutsView = fixture(renderLibraryV2, workouts(saved), { callbacks: { catalog: () => catalog } });
  workoutsView.select('search-result-0');
  assert.equal(workoutsView.calls[0][1].maps[0].cover, 'supplied.jpg');
  workoutsView.cleanup();
});

test('Archive reuses hydrated artwork only for the matching playlist and opening map', () => {
  const first = { id: '63ea', provider: 'beatsaver' };
  const view = workouts({ name: 'Friday', id: 'friday', maps: [{ ...first, songName: 'Song' }] });
  const catalog = [{ id: 'other', maps: [{ ...first, cover: 'other.jpg' }] },
    { id: 'friday', maps: [{ ...first, id: 'different', cover: 'stale.jpg' }] },
    { id: 'friday', maps: [{ ...first, provider: 'upload', cover: 'private.jpg' }] }];
  const image = { width: 64, height: 64 };
  const f = fixture(renderLibraryV2, view, { callbacks: { catalog: () => catalog,
    imageFor(url) { assert.equal(url, 'correct.jpg'); return image; } } });
  assert.deepEqual(paintTile(f.find('search-result-0')).images, []);
  catalog.push({ id: 'friday', maps: [{ ...first, cover: 'correct.jpg' }] });
  f.screen.update(view);
  assert.deepEqual(paintTile(f.find('search-result-0')).images, [image]);
  f.cleanup();
});

test('public bodies retire only owned parts; stale callbacks, late update and reveal cannot navigate/resurrect', () => {
  for (const render of [renderSettingsV2, renderAccountV2, renderCameraMenuControlsV2, renderLibraryV2]) {
    const view = render === renderLibraryV2 ? workouts({ id: 'saved', name: 'Saved', maps: [{ id: 'song', songName: 'Song' }] })
      : render === renderCameraMenuControlsV2 ? createCameraMenuControls({ storage: null }).model() : { rows, signedIn: true };
    const f = fixture(render, view), old = [...f.kit.items].filter(p => p.target), foreign = f.kit.add({ name: 'foreign' });
    f.screen.reveal(); f.screen.remove(); const count = f.removed.length;
    f.screen.remove(); f.screen.update(view); f.screen.reveal(); for (const p of old) p.onSelect(p, 'stale');
    assert.equal(f.removed.length, count); assert.deepEqual(f.calls, []); assert.ok(f.kit.items.has(foreign)); assert.equal(f.screen.parts.length, 0);
    f.cleanup(); assert.equal(f.listeners.size, 0);
  }
});

test('Options uses the actual public list for explicit difficulty choices, not cycling or optimistic state', () => {
  const view = { paid: true, difficulty: 'auto', obstaclesOff: false, oneHanded: false, seated: false };
  const f = fixture(renderOptionsV2, view); assert.ok(f.find('v2-settings')); assert.ok(f.draw().includes('Options'));
  assert.equal(f.find('opt-difficulty'), undefined, 'no ambiguous cycling target');
  for (const value of [1, 2, 3, 4, 5]) {
    const p = f.find('opt-difficulty-' + value); f.select(p.name);
    assert.deepEqual(f.calls.at(-1), ['setDifficulty', value, p, 'native-test']);
    assert.ok(f.draw().includes('Difficulty: Automatic · Selected'), 'no optimistic difficulty change');
  }
  const chosen = f.find('opt-difficulty-3'); f.screen.update({ ...view, difficulty: 3 });
  assert.equal(f.find(chosen.name), chosen); assert.equal(chosen.disabled, true);
  const auto = f.find('opt-difficulty-auto'); f.select(auto.name); assert.deepEqual(f.calls.at(-1), ['setDifficulty', 'auto', auto, 'native-test']);
  f.cleanup();
});

test('Options preserves real obstacle toggle, unavailable controls, busy gates and Done intent', () => {
  const view = { paid: true, difficulty: 2, obstaclesOff: false, oneHanded: true, seated: false };
  const f = fixture(renderOptionsV2, view), obstacles = f.find('opt-obstaclesOff');
  f.select(obstacles.name); assert.deepEqual(f.calls, [['setOption', 'obstaclesOff', true, obstacles, 'native-test']]);
  assert.ok(f.draw().includes('Obstacles off: Off')); assert.ok(f.draw().includes('One-handed: On · Unavailable'));
  assert.equal(f.find('opt-oneHanded').disabled, true); f.select('opt-oneHanded');
  assert.equal(f.find('opt-seated'), undefined, 'retired Seated has no Options target');
  assert.equal(f.draw().some(text => /seated/i.test(text)), false, 'retired Seated has no label');
  assert.equal(f.calls.length, 1); f.screen.update({ ...view, obstaclesOff: true });
  f.select(obstacles.name); assert.deepEqual(f.calls.at(-1), ['setOption', 'obstaclesOff', false, obstacles, 'native-test']);
  const done = f.find('opt-done'); f.select(done.name); assert.deepEqual(f.calls.at(-1), ['done', done, 'native-test']);
  f.screen.update({ ...view, paid: false, difficulty: 'auto' });
  assert.equal(f.find('opt-difficulty-auto').disabled, true, 'current choice stays disabled');
  assert.equal(f.find('opt-difficulty-1').disabled, false); assert.equal(f.find('opt-difficulty-1').locked, false);
  assert.equal(f.calls.length, 3); f.select(obstacles.name); assert.equal(f.calls.length, 4, 'obstacle switch remains free');
  f.screen.update({ ...view, saving: true }); f.select('opt-done'); f.select(obstacles.name); assert.equal(f.calls.length, 4);
  const choice = f.find('opt-difficulty-1'); f.screen.remove(); for (const p of [choice, obstacles, done]) p.onSelect(p, 'stale');
  assert.equal(f.calls.length, 4); f.cleanup();
});

test('manual difficulty is free with false/unknown/true paid snapshots; native choices never request Premium', () => {
  for (const paid of [false, undefined, null, true]) {
    const f = fixture(renderOptionsV2, { paid, difficulty: 'auto', obstaclesOff: false });
    for (const value of [1, 2, 3, 4, 5]) {
      const p = f.find('opt-difficulty-' + value); assert.equal(p.locked, false); assert.equal(p.disabled, false);
      f.select(p.name); assert.deepEqual(f.calls.at(-1), ['setDifficulty', value, p, 'native-test']);
    }
    f.screen.update({ paid, difficulty: 3, obstaclesOff: false }); const auto = f.find('opt-difficulty-auto');
    assert.equal(auto.locked, false); assert.equal(auto.disabled, false); f.select(auto.name);
    assert.deepEqual(f.calls.at(-1), ['setDifficulty', 'auto', auto, 'native-test']);
    assert.equal(f.calls.length, 6); assert.ok(!f.calls.some(call => call[0] === 'premium')); f.cleanup();
  }
});

test('unknown Options values stay unknown; absent callbacks never enable difficulty or obstacle requests', () => {
  for (const patch of [{}, { paid: true }, { paid: true, difficulty: 0 }, { paid: true, difficulty: 6 }]) {
    const f = fixture(renderOptionsV2, patch);
    for (const id of ['auto', 1, 2, 3, 4, 5]) { assert.equal(f.find('opt-difficulty-' + id).disabled, true); f.select('opt-difficulty-' + id); }
    assert.equal(f.find('opt-obstaclesOff').disabled, true); f.select('opt-obstaclesOff'); assert.equal(f.calls.length, 0);
    assert.ok(f.draw().includes('Obstacles off: —')); assert.ok(!f.draw().some(s => s.includes('· Selected') && patch.difficulty == null)); f.cleanup();
  }
  const missing = fixture(renderOptionsV2, { paid: true, difficulty: 'auto', obstaclesOff: false }, { callbacks: { setDifficulty: undefined, setOption: undefined } });
  assert.equal(missing.find('opt-difficulty-1').disabled, true); assert.equal(missing.find('opt-obstaclesOff').disabled, true); missing.cleanup();
});

test('public Info preserves all supplied notice lines through native paging and forwards exact source and Home intents without Back', t => {
  let now = 0; t.mock.method(performance, 'now', () => now);
  const lines = Array.from({ length: 80 }, (_, i) => 'LEGAL-CLAUSE-' + String(i).padStart(3, '0') + '-BOUNDARY');
  const url = 'https://example.test/versioned-source/' + 'a'.repeat(80);
  const notice = Object.freeze({ id: 'host-notice', name: 'Host library', license: 'Host license', copyright: 'Host copyright', body: lines.join('\n'), sourceUrl: url });
  for (const options of [{}, { narrow: true }, { narrow: true, xr: true }]) {
    const f = fixture(renderInfoAboutV2, { title: 'Actual notices', notices: Object.freeze([notice]) }, options);
    assert.ok(f.find('info-panel')); assert.equal(f.find('info-v2-panel'), undefined);
    const seen = new Set(), source = f.find('info-source-host-notice'); assert.ok(source);
    assert.equal(source.target.disabled, true, 'offscreen source target is unpickable');
    for (let page = 0; page < 200; page++) {
      for (const text of f.draw()) seen.add(text);
      if (!source.hidden && !source.disabled && !source.target.disabled) {
        f.select(source.name); assert.deepEqual(f.calls.at(-1), ['openSource', notice.id, url, source, 'native-test']);
        break;
      }
      const down = f.find('info-down'); assert.ok(down && !down.disabled, 'source remains reachable by native paging'); f.select(down.name);
      for (let tick = 0; tick < 100; tick++) { now += 16; for (const fn of [...f.listeners]) fn(); }
    }
    assert.equal(f.calls.length, 1, 'only an explicit source request runs');
    for (const line of lines) assert.ok(seen.has(line), 'full supplied body readable: ' + line);
    for (const copy of [notice.name, notice.license, notice.copyright]) assert.ok(seen.has(copy));
    assert.equal(f.find('info-back'), undefined); assert.equal(f.find('v2-utility-back'), undefined);
    if (options.narrow && !options.xr) openPhoneMenu(f);
    const home = f.find('v2-nav-home'); f.select(home.name); assert.deepEqual(f.calls.at(-1), ['home']);
    f.screen.update({ title: 'Updated host title', notices: [{ ...notice, body: 'Actual updated body', sourceUrl: null, copyright: null }] });
    assert.equal(f.find(source.name), undefined); source.onSelect(source, 'stale'); assert.equal(f.calls.length, 2);
    assert.equal(notice.body, lines.join('\n'), 'host snapshot untouched');
    f.screen.remove(); home.onSelect(home, 'stale'); f.screen.update({ notices: [notice] }); assert.equal(f.calls.length, 2);
    f.cleanup(); assert.equal(f.listeners.size, 0);
  }
});

test('Info does not invent source destinations or callbacks; null fields and complete host copy stay data only', () => {
  const notice = { id: 'other', name: 'Different supplied library', license: 'Different license', copyright: null, body: 'Literal supplied body', sourceUrl: null };
  const f = fixture(renderInfoAboutV2, { notices: [notice] });
  assert.ok(f.draw().includes('Different supplied library')); assert.equal(f.find('info-source-other'), undefined); assert.equal(f.calls.length, 0); f.cleanup();
  const missing = fixture(renderInfoAboutV2, { notices: [{ ...notice, sourceUrl: 'https://example.test/actual-source' }] }, { callbacks: { openSource: undefined, back: undefined } });
  assert.equal(missing.find('info-source-other'), undefined); assert.equal(missing.find('info-back'), undefined); assert.equal(missing.find('v2-utility-back'), undefined);
  missing.cleanup();
});

test('adapters import public screens and draw no parallel body or domain services', () => {
  for (const file of ['settings-v2.js', 'library-v2.js', 'utilities-v2.js']) {
    const source = readFileSync(new URL('../src/integration/' + file, import.meta.url), 'utf8');
    assert.match(source, /@aerobeat\/web-ui\/screens/);
    assert.doesNotMatch(source, /\bfetch\(|localStorage|sessionStorage|document\.|window\.|new Worker|setTimeout|setInterval|\.goTo\(|\.setHidden\(|api\.request|fillText|rowBackground|wrapLines/);
  }
});

test('Library does not hold old rows on a category or account switch', async () => {
  const playlists = [{ id: 'friday', title: 'Friday', date: '2026-12-11', cover: 'https://example.org/list.jpg',
    songs: [{ provider: 'beatsaver', mapId: '63ea' }] }];
  const free = { libraryState: { filter: 'popular' }, libraryOwner: 'a', signedIn: true };
  let answer = true;
  const f = fixture(renderLibraryV2, free, { callbacks: {
    request: () => answer ? Promise.resolve({ status: 200, body: { playlists } }) : new Promise(() => {}),
  } });
  const settle = () => new Promise(resolve => setImmediate(resolve));
  try {
    for (const [owner, change] of [['c', () => f.select('search-radio-2')], ['d', () => f.screen.update({ ...free, libraryOwner: 'b' })]]) {
      answer = true;
      f.screen.update({ ...free, libraryOwner: owner }); await settle();
      assert.ok(f.find('search-result-0'));
      answer = false;
      change();
      assert.equal(f.find('search-result-0'), undefined);
    }
  } finally { f.cleanup(); }
});

test('Account Weight editor (bfbg.31) composes shared Settings page rows and forwards host intents', () => {
  for (const narrow of [false, true]) {
    const got = [];
    const weight = Object.fromEntries(['change', 'unit', 'toggle', 'save', 'clear', 'cancel'].map(id => [id, (...args) => got.push([id, ...args])]));
    const edit = { draft: '72', unit: 'kg', checked: false, saving: false, error: '', saved: false, canSave: false,
      consentText: 'I agree AeroBeat may store my weight privately to improve calorie estimates.' };
    const f = fixture(renderAccountV2, { signedIn: true, rows, weightEdit: edit }, { narrow, callbacks: { weight } });
    try {
      const drawn = f.draw();
      // Derrick Dec 28: the value is a text field (value + unit suffix), not a 'Type weight' button.
      assert.ok(drawn.includes('Weight')); assert.ok(drawn.includes('72') && drawn.includes('kg'), 'field shows the draft and its unit');
      assert.ok(!drawn.includes('Type weight') && !drawn.includes('72 kg'), 'no button label or combined title');
      assert.ok(f.find('account-weight-type')?.field, 'the weight value is a text field choice');
      assert.ok(drawn.some(line => line.includes('store my weight')));
      assert.equal(f.find('account-weight-clear'), undefined, 'Clear only when a weight is saved');
      f.select('account-weight-save'); assert.deepEqual(got, [], 'Save gated until consent and a valid value');
      f.select('account-weight-lb'); f.select('account-weight-consent-check'); f.select('account-weight-cancel');
      assert.deepEqual(got.map(([id, ...a]) => [id, ...a.filter(v => typeof v === 'string')]), [['unit', 'lb'], ['toggle'], ['cancel']]);
      f.screen.update({ signedIn: true, rows, weightEdit: { ...edit, unit: 'lb', draft: '159', checked: true, saved: true, canSave: true } });
      { const now = f.draw(); assert.ok(now.includes('159') && now.includes('lb')); }
      f.select('account-weight-save'); f.select('account-weight-clear');
      assert.deepEqual(got.slice(3).map(([id]) => id), ['save', 'clear']);
      f.screen.update({ signedIn: true, rows });
      assert.equal(f.find('account-weight-save'), undefined); assert.ok(f.find('account-sign-out'));
    } finally { f.cleanup(); }
  }
});
