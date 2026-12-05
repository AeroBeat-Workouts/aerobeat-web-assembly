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

const pickerActions = { 'age-month-prev': 'month-down', 'age-month-next': 'month', 'age-day-prev': 'day-down', 'age-day-next': 'day-up', 'age-year-down-10': 'year-down-10', 'age-year-down': 'year-down', 'age-year-up': 'year-up', 'age-year-up-10': 'year-up-10' };
const bounds = (p) => [p.x, p.y, p.w, p.h];

test('native birthday setup and editing retain the approved words, new keys and unknown day', () => {
  for (const editing of [false, true]) {
    const h = harness(), view = Object.freeze({ ...birthday, editing }), screen = renderSetupBirthday(h.kit, view, h.actions);
    assert.deepEqual(h.draw(screen), ["When's your birthday?", 'February', '<', '>', '2000', '<', '>', 'Day', '<', '>', '-10 y', '+10 y', 'Save', 'Cancel']);
    assert.equal(view.day, null);
    for (const p of screen.parts) assert.equal(p.key, p.name);
    assert.equal(screen.parts.some((p) => ['age-month', 'age-year', 'age-day', 'age-continue', 'age-confirm', 'back', 'age-edit-note'].includes(p.name)), false);
    assert.deepEqual(bounds(h.target(screen, 'heading')), [800, 120, 760, 70]);
    assert.equal(h.target(screen, 'heading').depth, 1.9);
    assert.deepEqual(bounds(h.target(screen, 'age-save')), [800, 640, 300, 70]);
    assert.deepEqual(bounds(h.target(screen, 'age-cancel')), [800, 840, 240, 64]);
  }
});

test('native birthday pickers use equal plates, aligned arrows and approved year jumps in both stages', () => {
  for (const confirming of [false, true]) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, confirming }, h.actions);
    for (const [key, y, prev, next] of [['month', 300, 'prev', 'next'], ['year', 420, 'down', 'up'], ['day', 540, 'prev', 'next']]) {
      const plate = h.target(screen, `age-${key}-value`);
      assert.deepEqual(bounds(plate), [800, y, 260, 90]);
      assert.equal(plate.kind, 'panel'); assert.equal(plate.depth, 1.8);
      assert.deepEqual(bounds(h.target(screen, `age-${key}-${prev}`)), [600, y, 80, 80]);
      assert.deepEqual(bounds(h.target(screen, `age-${key}-${next}`)), [1000, y, 80, 80]);
    }
    for (const [name, x] of [['age-year-down-10', 440], ['age-year-up-10', 1160]]) {
      assert.deepEqual(bounds(h.target(screen, name)), [x, 420, 120, 60]);
      assert.equal(h.target(screen, name).size, 18);
    }
  }
});

test('native birthday steps and Save preserve actual controller IDs without an implicit confirm', () => {
  const h = harness(), screen = renderSetupBirthday(h.kit, birthday, h.actions);
  for (const [name, id] of Object.entries({ ...pickerActions, 'age-save': 'save' })) {
    assert.equal(h.target(screen, name).kind, 'pill');
    h.select(screen, name); assert.deepEqual(h.calls.at(-1), ['action', id]);
  }
  assert.equal(h.calls.some((c) => c[1] === 'confirm'), false);
  h.select(screen, 'age-cancel'); assert.deepEqual(h.calls.at(-1), ['cancel']);
});

test('native inline confirmation for every supplied year preserves and freezes the exact pickers', () => {
  for (const year of [2015, 2009, 2000]) for (const day of [null, 29]) {
    const h = harness(), view = Object.freeze({ ...birthday, year, day }), screen = renderSetupBirthday(h.kit, view, h.actions);
    const pickers = screen.parts.filter((p) => p.name.endsWith('-value') || p.name in pickerActions);
    screen.update({ ...view, confirming: true });
    for (const p of pickers) assert.equal(h.target(screen, p.name), p, p.name);
    for (const name of Object.keys(pickerActions)) {
      assert.equal(h.target(screen, name).disabled, true, name); h.select(screen, name);
    }
    assert.deepEqual(h.calls, []);
    assert.ok(h.draw(screen).includes(day == null ? `Is this date correct? February ${year}` : `Is this date correct? February 29, ${year}`));
    assert.ok(h.text.includes(day == null ? 'Day' : '29'));
    assert.equal(screen.parts.some((p) => p.name === 'age-save'), false);
    const prompt = h.target(screen, 'age-confirm-card');
    assert.deepEqual(bounds(prompt), [800, 640, 620, 76]); assert.equal(prompt.depth, 1.7);
    assert.deepEqual(bounds(h.target(screen, 'age-change')), [680, 720, 220, 62]);
    assert.deepEqual(bounds(h.target(screen, 'age-yes')), [920, 720, 220, 62]);
    h.select(screen, 'age-change'); h.select(screen, 'age-yes'); h.select(screen, 'age-cancel');
    assert.deepEqual(h.calls, [['action', 'edit'], ['action', 'confirm'], ['cancel']]);
    screen.update(view);
    for (const p of pickers) assert.equal(h.target(screen, p.name), p);
    for (const name of Object.keys(pickerActions)) assert.equal(h.target(screen, name).disabled, false, name);
    assert.equal(screen.parts.some((p) => p.name === 'age-confirm-card'), false);
    assert.equal(view.day, day);
  }
});

test('native birthday exact dates include invalid drafts and only the supplied local birthday flag changes the prompt', () => {
  for (const confirming of [false, true]) for (const [day, invalidDate] of [[29, false], [31, true]]) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, day, confirming, invalidDate }, h.actions);
    assert.ok(h.draw(screen).includes(String(day))); assert.equal(h.text.includes('Day'), false);
  }
  for (const happyBirthday of [false, undefined, 'true', true]) for (const day of [null, 29]) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, day, confirming: true, happyBirthday }, h.actions);
    const date = day == null ? 'February 2000' : 'February 29, 2000';
    assert.ok(h.draw(screen).includes(`${happyBirthday === true ? 'Happy birthday!' : 'Is this date correct?'} ${date}`));
    screen.update({ ...birthday, happyBirthday });
    assert.equal(h.draw(screen).some((s) => s.startsWith('Happy birthday!')), false);
  }
});

test('saving birthday and invalid confirmation retain actual locks and explicit cancellation semantics', () => {
  for (const confirming of [true, false]) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, confirming, saving: true }, h.actions);
    for (const p of screen.parts.filter((p) => p.onSelect)) { assert.equal(p.disabled, true, p.name); h.select(screen, p.name); }
    assert.deepEqual(h.calls, []); assert.ok(h.draw(screen).includes('Saving…'));
    screen.update({ ...birthday, confirming, invalidDate: true, day: 31, error: 'Choose a valid day.' });
    assert.equal(h.target(screen, confirming ? 'age-yes' : 'age-save').disabled, true);
    h.select(screen, confirming ? 'age-yes' : 'age-save'); assert.deepEqual(h.calls, []);
    for (const name of Object.keys(pickerActions)) assert.equal(h.target(screen, name).disabled, confirming);
    assert.ok(h.draw(screen).includes('31')); assert.ok(h.text.includes('Choose a valid day.'));
    assert.deepEqual(bounds(h.target(screen, 'age-error')), [800, 220, 1120, 48]);
    assert.equal(h.target(screen, 'age-error').kind, 'plate');
    if (confirming) { h.select(screen, 'age-change'); assert.deepEqual(h.calls.at(-1), ['action', 'edit']); }
    h.select(screen, 'age-cancel'); assert.deepEqual(h.calls.at(-1), ['cancel']);
  }
});

test('native server error preserves controls and does not invent a successful privacy or save claim', () => {
  for (const confirming of [false, true]) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, confirming, editing: true, error: 'Could not save. Try again.' }, h.actions);
    assert.ok(h.draw(screen).includes('Could not save. Try again.'));
    assert.equal(h.target(screen, confirming ? 'age-yes' : 'age-save').disabled, false);
    assert.equal(h.text.some((s) => /birth year|age band|never|saved/i.test(s)), false);
  }
});

test('native under-13 notice replaces the editor only for the explicit host flag and guest continuation calls cancel', () => {
  for (const under13Notice of [false, undefined, 'true']) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, year: 2025, under13Notice }, h.actions);
    assert.equal(screen.parts.some((p) => p.name === 'age-guest-continue'), false);
    assert.ok(h.target(screen, 'age-save'));
  }
  const h = harness(), screen = renderSetupBirthday(h.kit, birthday, h.actions), editor = [...screen.parts];
  const notice = { ...birthday, under13Notice: true, confirming: true, happyBirthday: true, saving: true, invalidDate: true, error: 'Old error' };
  screen.update(notice);
  assert.ok(editor.every((p) => h.removed.includes(p)));
  assert.equal(screen.parts.length, 2);
  assert.deepEqual(h.draw(screen), ['You need to be 13 or older to have an AeroBeat account.', 'You can keep playing as a guest.', 'Continue as guest']);
  assert.deepEqual(bounds(h.target(screen, 'age-guest-notice')), [800, 380, 1120, 200]);
  assert.equal(h.target(screen, 'age-guest-notice').kind, 'panel');
  const guest = h.target(screen, 'age-guest-continue');
  assert.deepEqual(bounds(guest), [800, 640, 380, 70]); assert.equal(guest.disabled, false);
  assert.deepEqual(screen.parts.filter((p) => p.onSelect).map((p) => p.name), ['age-guest-continue']);
  assert.deepEqual(h.calls, []);
  screen.update(notice); assert.equal(h.target(screen, 'age-guest-continue'), guest);
  h.select(screen, 'age-guest-continue'); assert.deepEqual(h.calls, [['cancel']]);
  screen.remove(); screen.update(birthday); assert.equal(screen.parts.length, 0);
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

test('birthday controls, copy, errors, inline confirmation, Cancel and guest notice never overlap', () => {
  for (const confirming of [false, true]) for (const saving of [false, true]) for (const under13Notice of [false, true]) {
    const h = harness(), screen = renderSetupBirthday(h.kit, { ...birthday, editing: true, confirming, saving, under13Notice, error: 'Choose a valid day.' }, h.actions);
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
