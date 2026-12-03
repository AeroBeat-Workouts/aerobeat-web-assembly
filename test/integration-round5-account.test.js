// @ts-check
// Source-only presenter/controller-contract checks; not actual-build or fidelity acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDrawing } from '../src/menu/kit/drawing.js';
import { buildIdentityText } from '../src/integration/build-identity.js';
import { renderSettings, renderAccount, renderSetupBirthday, renderSetupHandle, renderSetupRights } from '../src/integration/round5-account.js';

function harness() {
  let id = 0;
  const removed = [], reveals = [], text = [], tokens = { typeface: 'sans-serif', soft: '#456789', palette: { ink: '#123456' } };
  const kit = { tokens, draw: { ...createDrawing(tokens), makeCanvas(w, h, draw) { draw({ measureText: (s) => ({ width: String(s).length * 12 }) }); } },
    add(spec) { return { ...spec, id: id++, set(patch) { Object.assign(this, patch); } }; },
    remove(p) { removed.push(p); }, reveal(parts, options) { reveals.push({ parts: [...parts], options }); },
  };
  const calls = [], actions = Object.fromEntries(['select', 'signIn', 'back', 'action', 'cancel', 'pick', 'more', 'toggle', 'save'].map((name) => [name, (...args) => calls.push([name, ...args])]));
  const g = { save() {}, restore() {}, measureText(s) { return { width: String(s).length * 7 }; }, fillText(s) { text.push(s); }, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} };
  return { kit, removed, reveals, calls, actions, text,
    draw(screen) { text.length = 0; for (const p of screen.parts) if (!p.hidden) { if (p.draw) p.draw(g, p.w, p.h ?? p.w); else if (p.label) text.push(p.label); } return text; },
    target(screen, name) { const p = screen.parts.find((part) => part.name === name); assert.ok(p, name); return p; },
    select(screen, name) { const p = this.target(screen, name); if (!p.disabled && !p.hidden && !p.locked) p.onSelect?.(); },
  };
}
const birthday = { month: 2, day: null, year: 2000, confirming: false, saving: false, invalidDate: false, editing: false, error: '' };

test('settings uses host destinations only and does not turn tier locks into navigation', () => {
  const h = harness(), screen = renderSettings(h.kit, { groups: [{ id: 'theme', label: 'Personal theme', locked: true }, { id: 'account', label: 'Account' }] }, h.actions);
  assert.deepEqual(screen.parts.filter((p) => p.kind === 'bubble').map((p) => [p.x, p.y, p.w]), [[520, 330, 220], [800, 330, 220]]);
  h.select(screen, 'settings-theme'); assert.deepEqual(h.calls, []);
  h.select(screen, 'settings-account'); assert.deepEqual(h.calls, [['select', 'account']]);
  assert.equal(screen.parts.some((p) => /mock|dev|audio/.test(p.name)), false);
});

test('Settings build footer is readable, read-only, updates in place and retires with its screen', () => {
  const h = harness(), identity = Object.freeze({ product: '0.1.3', commit: 'b9c341d6392355f158a83e942d43a17e02a0d360' });
  const screen = renderSettings(h.kit, { groups: [], versionText: buildIdentityText(identity) }, h.actions);
  const footer = h.target(screen, 'settings-version');
  assert.ok(h.draw(screen).includes('Version 0.1.3 (build b9c341d6)'));
  assert.deepEqual([footer.x, footer.y, footer.w, footer.h, footer.depth], [800, 850, 640, 48, 1.8]);
  assert.equal(footer.hidden, false); assert.equal(footer.onSelect, undefined);
  h.select(screen, 'settings-version'); assert.deepEqual(h.calls, []);
  screen.update({ groups: [], versionText: buildIdentityText({ product: '0.1.0', commit: 'abcdef0+' }) });
  assert.equal(h.target(screen, 'settings-version'), footer);
  assert.ok(h.draw(screen).includes('Version 0.1.0 (build abcdef0+)'));
  screen.update({ groups: [] }); assert.equal(footer.hidden, true);
  assert.equal(h.draw(screen).some(s => s.startsWith('Version ')), false);
  screen.remove(); screen.remove(); assert.ok(h.removed.includes(footer));
  screen.update({ groups: [], versionText: buildIdentityText(identity) }); assert.equal(screen.parts.length, 0);
});

test('build text preserves real package version/hash/dirty marker without inventing missing metadata', () => {
  assert.equal(buildIdentityText({ product: '0.1.3', commit: '123456789abcdef0123456789abcdef0123456789' }), 'Version 0.1.3 (build 12345678)');
  assert.equal(buildIdentityText({ product: '0.1.0', commit: 'abcdef012+' }), 'Version 0.1.0 (build abcdef01+)');
  for (const value of [null, {}, { version: 1, commit: 'abcdef012' }, { product: '0.1.3', commit: 'fake hash' }])
    assert.equal(buildIdentityText(value), '');
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  assert.match(app, /product: typeof __AEROBEAT_PACKAGE_VERSION__/u);
  assert.match(app, /commit: build\?\.\["@aerobeat\/web-assembly"\]/u);
  assert.match(app, /versionText: buildIdentityText\(settingsIdentity\)/u);
});

test('guest account sign-in invokes only supplied real auth action, signed-in rows are host supplied', () => {
  const h = harness(), screen = renderAccount(h.kit, { signedIn: false }, h.actions);
  h.select(screen, 'account-signin'); assert.deepEqual(h.calls, [['signIn']]);
  screen.update({ signedIn: true, handle: 'real_handle', tierLabel: 'Free', rows: [{ id: 'birthday', label: 'Edit birthday' }, { id: 'sign-out', label: 'Sign out' }] });
  assert.equal(screen.parts.some((p) => p.name === 'account-signin'), false);
  assert.ok(h.draw(screen).includes('real_handle'));
  assert.equal(h.text.some((s) => /K7QM|4821|renews|trend/.test(s)), false);
  assert.equal(screen.parts.some((p) => /sms|subscription/.test(p.name)), false);
  h.select(screen, 'account-birthday'); assert.deepEqual(h.calls.at(-1), ['select', 'birthday']);
});

test('birthday preserves optional day, exact draft and existing controller action IDs', () => {
  const h = harness(), view = Object.freeze({ ...birthday }), screen = renderSetupBirthday(h.kit, view, h.actions);
  assert.ok(h.draw(screen).includes('Day (optional)')); assert.equal(view.day, null);
  const expected = { 'age-month-prev': 'month-down', 'age-month-next': 'month', 'age-day-prev': 'day-down', 'age-day-next': 'day-up', 'age-year-down-10': 'year-down-10', 'age-year-down': 'year-down', 'age-year-up': 'year-up', 'age-year-up-10': 'year-up-10', 'age-continue': 'continue' };
  for (const [name, id] of Object.entries(expected)) { h.select(screen, name); assert.deepEqual(h.calls.at(-1), ['action', id]); }
  assert.equal(h.calls.some((c) => c[1] === 'confirm'), false);
  screen.update({ ...birthday, day: 31, invalidDate: true, error: 'Choose a valid day.' });
  assert.ok(h.draw(screen).includes('31')); assert.ok(h.text.includes('Choose a valid day.'));
  assert.equal(h.target(screen, 'age-continue').disabled, true);
  assert.equal(h.target(screen, 'age-day-prev').disabled, false);
  screen.update({ ...birthday, day: 29, confirming: true });
  assert.ok(h.draw(screen).includes('February 29, 2000: is your birthday?'));
  assert.equal(screen.parts.some((p) => p.name === 'age-day-prev'), false);
  h.select(screen, 'age-change'); h.select(screen, 'age-confirm');
  assert.deepEqual(h.calls.slice(-2), [['action', 'edit'], ['action', 'confirm']]);
});

test('saving birthday and invalid confirmation retain actual locks and cancellation semantics', () => {
  for (const confirming of [true, false]) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, confirming, saving: true }, h.actions);
    for (const p of screen.parts.filter((p) => p.onSelect)) assert.equal(p.disabled, true, p.name);
    screen.update({ ...birthday, confirming, invalidDate: true });
    assert.equal(h.target(screen, confirming ? 'age-confirm' : 'age-continue').disabled, true);
    h.select(screen, 'back'); assert.deepEqual(h.calls, [['cancel']]);
  }
});

test('handle selection uses current real suggestions, preserves identities, saving and errors', () => {
  const h = harness(), screen = renderSetupHandle(h.kit, { names: ['first', 'second', 'third'] }, h.actions);
  const part = h.target(screen, 'handle-0');
  screen.update({ names: ['replacement'], error: 'Not available' });
  assert.equal(h.target(screen, 'handle-0'), part);
  assert.ok(h.draw(screen).includes('Not available'));
  h.select(screen, 'handle-0'); assert.deepEqual(h.calls, [['pick', 'replacement']]);
  assert.equal(screen.parts.some((p) => p.name === 'handle-1'), false);
  assert.equal(screen.parts.some((p) => /keyboard|mic|avatar|field/.test(p.name)), false);
  screen.update({ names: ['replacement'], saving: true });
  for (const p of screen.parts.filter((p) => p.onSelect)) assert.equal(p.disabled, true);
});

test('rights starts unchecked when host says unchecked; toggle never implies save', () => {
  const h = harness(), screen = renderSetupRights(h.kit, { checked: false, saving: false }, h.actions);
  h.select(screen, 'rights-continue'); assert.deepEqual(h.calls, []);
  h.select(screen, 'rights-checkbox'); assert.deepEqual(h.calls, [['toggle']]);
  assert.equal(h.target(screen, 'rights-continue').disabled, true);
  screen.update({ checked: true, saving: false });
  h.select(screen, 'rights-continue'); assert.deepEqual(h.calls.at(-1), ['save']);
  screen.update({ checked: true, saving: true, error: 'Could not save' });
  assert.ok(h.draw(screen).includes('Could not save'));
  for (const p of screen.parts.filter((p) => p.onSelect)) assert.equal(p.disabled, true);
});

test('screen lifecycle owns only its parts; content update stable, geometry replacement fresh, removal terminal', () => {
  const h = harness(), screen = renderAccount(h.kit, { signedIn: false }, h.actions), original = [...screen.parts];
  screen.reveal({ delay: 0 }); assert.deepEqual(h.reveals[0], { parts: original, options: { delay: 0 } });
  screen.update({ signedIn: false, saving: true });
  assert.deepEqual(screen.parts.map((p) => p.id), original.map((p) => p.id));
  screen.update({ signedIn: true, rows: [] });
  assert.ok(h.removed.includes(original[0]));
  assert.notEqual(screen.parts[0].id, original[0].id);
  const owned = [...screen.parts]; screen.remove();
  assert.ok(owned.every((p) => h.removed.includes(p)));
  const removedCount = h.removed.length; screen.remove(); screen.update({ signedIn: false }); screen.reveal();
  assert.equal(h.removed.length, removedCount); assert.equal(screen.parts.length, 0); assert.equal(h.reveals.length, 1);
});

test('birthday controls, copy, error and Back have no overlapping design rectangles', () => {
  for (const confirming of [false, true]) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, editing: true, confirming, error: 'Choose a valid day.' }, h.actions);
    for (let i = 0; i < screen.parts.length; i++) for (const b of screen.parts.slice(i + 1)) {
      const a = screen.parts[i];
      assert.equal(Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2, false, `${a.name} overlaps ${b.name}`);
    }
  }
});

test('presenter has no prototype imports, new state rules, external calls or runtime lifecycle', () => {
  const source = readFileSync(new URL('../src/integration/round5-account.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bimport\b|\bfetch\s*\(|localStorage|sessionStorage|addEventListener|setHidden|new Date|new .*Application|\.xr\b|\.dispose\s*\(/);
  assert.match(source, /kit\.draw/); assert.match(source, /kit\.tokens/);
});
