import test from 'node:test';
import assert from 'node:assert/strict';
import { songActivity, estimateWeightKg, ownWeight, formatWeight, weightRowValue, weightDraftText, parseWeightDraft,
  weightInRange, convertWeightDraft, WEIGHT_CONSENT_TEXT } from '../src/activity-calories.js';

const play = { purpose: 'play', state: 'completed' };

test('calories scale with the saved weight; missing or out-of-range weight uses 70 kg', () => {
  assert.deepEqual(songActivity(play, 'camera', { hits: 60 }), { caloriesEstimate: 4.9 });
  assert.deepEqual(songActivity(play, 'xr', { hits: 60 }, 70), { caloriesEstimate: 4.9 });
  assert.deepEqual(songActivity(play, 'xr', { hits: 60 }, 100), { caloriesEstimate: 7 });
  assert.deepEqual(songActivity(play, 'camera', { hits: 30 }, 50), { caloriesEstimate: 1.75 });
  assert.deepEqual(songActivity(play, 'camera', { hits: 60 }, 25), { caloriesEstimate: 1.75 });
  assert.deepEqual(songActivity(play, 'camera', { hits: 60 }, 300), { caloriesEstimate: 21 });
  for (const weight of [undefined, null, 24.9, 300.1, NaN, Infinity, -70, '100', 0]) {
    assert.deepEqual(songActivity(play, 'camera', { hits: 60 }, weight), { caloriesEstimate: 4.9 }, String(weight));
    assert.equal(estimateWeightKg(weight), 70);
  }
});

test('the weight never appears in the activity result and never creates an estimate on its own', () => {
  const result = songActivity(play, 'xr', { hits: 60 }, 88.4);
  assert.deepEqual(Object.keys(result), ['caloriesEstimate']);
  assert.deepEqual(songActivity(play, 'mouse', { hits: 60 }, 88.4), {});
  assert.deepEqual(songActivity({ purpose: 'visual_test' }, 'xr', { hits: 60 }, 88.4), {});
  assert.deepEqual(songActivity(play, 'xr', { hits: 0 }, 88.4), {});
});

test('Account row shows the saved weight in its unit, else Not set', () => {
  assert.equal(weightRowValue(null), 'Not set ›');
  assert.equal(weightRowValue(undefined), 'Not set ›');
  assert.equal(weightRowValue({ kg: 72, unit: 'kg' }), '72 kg ›');
  assert.equal(weightRowValue({ kg: 72.46, unit: 'kg' }), '72.5 kg ›');
  assert.equal(weightRowValue({ kg: 72.1, unit: 'lb' }), '159 lb ›');
  assert.equal(formatWeight({ kg: 72, unit: 'lb' }), '159 lb');
  for (const weight of [{ kg: 20, unit: 'kg' }, { kg: 72, unit: 'st' }, { kg: '72', unit: 'kg' }, { unit: 'kg' }]) {
    assert.equal(weightRowValue(weight), 'Not set ›');
    assert.equal(ownWeight(weight), null);
  }
  assert.deepEqual(ownWeight({ kg: 72, unit: 'lb', extra: 1 }), { kg: 72, unit: 'lb' });
});

test('typed drafts keep digits and one decimal point; range and unit switches follow the server rules', () => {
  assert.equal(weightDraftText('7a2.5.1kg'), '72.51');
  assert.equal(weightDraftText('1234567'), '123456');
  assert.equal(parseWeightDraft('72.5'), 72.5);
  for (const draft of ['', '.', '72.', '0']) assert.equal(parseWeightDraft(draft), null, draft);
  assert.equal(weightInRange(25, 'kg'), true); assert.equal(weightInRange(300, 'kg'), true);
  assert.equal(weightInRange(24.9, 'kg'), false); assert.equal(weightInRange(300.1, 'kg'), false);
  assert.equal(weightInRange(56, 'lb'), true); assert.equal(weightInRange(55, 'lb'), false);
  assert.equal(weightInRange(661, 'lb'), true); assert.equal(weightInRange(662, 'lb'), false);
  assert.equal(convertWeightDraft('72', 'lb'), '159');
  assert.equal(convertWeightDraft('159', 'kg'), '72.1');
  assert.equal(convertWeightDraft('', 'lb'), '');
  assert.equal(WEIGHT_CONSENT_TEXT, 'I agree AeroBeat may store my weight privately to improve calorie estimates.');
});

// Execute the real app.js weight controller with source-level doubles (not installed proof).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as calories from '../src/activity-calories.js';
const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function controller(responses) {
  const writes = [], updates = [], events = [];
  const plain = v => v == null ? v : JSON.parse(JSON.stringify(v));
  const auth = { athlete: { athleteId: 'one', ageRequired: false }, api: { async request(path, options = {}) {
    writes.push(plain({ path, ...options }));
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next;
  } } };
  const context = { ...calories, auth, game: { setAthleteWeight(kg) { events.push(['game-weight', kg]); } }, state: { weight: null, birthday: null }, ownBirthday: () => null,
    vertical: { route: 'account', account: { signedIn: true, rows: [] } },
    round5Host: { active: true, update(view) { updates.push(view); } },
    say: text => events.push(['say', text]), message: error => error.message,
    showAccountPlace: async () => { events.push(['account']); } };
  const block = app.slice(app.indexOf('async function refreshOwnBirthday()'), app.indexOf('function resetBirthdayDraft()'));
  vm.runInNewContext(`${block}\nthis.probe = { editWeight, weightActions, savedWeight, savedWeightKg, weightEdit };`, context);
  const probe = context.probe;
  return { ...probe, savedWeight: () => plain(probe.savedWeight()), context, writes, updates, events };
}

test('first save sends the value, unit and consent, then updates the Account row source', async () => {
  const c = controller([{ status: 200, body: {} }, { status: 200, body: { weight: { kg: 72.1, unit: 'lb' } } }]);
  await c.editWeight();
  const actions = c.weightActions();
  assert.equal(c.updates.at(-1).weightEdit.draft, '');
  actions.change('159');
  actions.unit('lb'); // unit switch converts the typed kg draft
  assert.equal(c.updates.at(-1).weightEdit.draft, '351');
  actions.change('159'); actions.unit('kg'); actions.unit('lb'); actions.change('159');
  assert.equal(c.updates.at(-1).weightEdit.canSave, false, 'consent is required for a first save');
  actions.toggle();
  assert.equal(c.updates.at(-1).weightEdit.canSave, true);
  actions.save(); await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(c.writes.at(-1), { path: '/v1/me/weight', method: 'PUT', body: { value: 159, unit: 'lb', consent: true } });
  assert.deepEqual(c.savedWeight(), { kg: 72.1, unit: 'lb' });
  assert.equal(c.savedWeightKg(), 72.1);
  assert.equal(calories.weightRowValue(c.savedWeight()), '159 lb ›');
  assert.deepEqual(c.events.filter(e => e[0] === 'game-weight').at(-1), ['game-weight', 72.1]);
  assert.deepEqual(c.events.at(-1), ['account']);
});

test('out-of-range drafts cannot save; server errors stay on the editor; Clear deletes a saved weight', async () => {
  const error = Object.assign(new Error('Weight must be 25–300 kg'), { status: 400 });
  const c = controller([{ status: 200, body: { weight: { kg: 80, unit: 'kg' } } }, error, { status: 200, body: { weight: null } }]);
  await c.editWeight();
  const actions = c.weightActions();
  assert.equal(c.updates.at(-1).weightEdit.draft, '80');
  assert.equal(c.updates.at(-1).weightEdit.saved, true);
  actions.change('301');
  assert.match(c.updates.at(-1).weightEdit.error, /25 to 300 kg/);
  actions.save(); assert.equal(c.writes.length, 1, 'no request for an out-of-range value');
  actions.change('81'); actions.save(); await new Promise(r => setTimeout(r, 0));
  assert.match(c.updates.at(-1).weightEdit.error, /Could not save your weight \(Weight must be 25–300 kg\)/);
  assert.deepEqual(c.savedWeight(), { kg: 80, unit: 'kg' });
  actions.clear(); await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(c.writes.at(-1), { path: '/v1/me/weight', method: 'DELETE' });
  assert.equal(c.savedWeight(), null);
  assert.equal(c.savedWeightKg(), undefined);
  assert.deepEqual(c.events.filter(e => e[0] === 'game-weight').at(-1), ['game-weight', undefined]);
});

test('another account never sees the previous athlete weight', async () => {
  const c = controller([{ status: 200, body: { weight: { kg: 90, unit: 'kg' } } }]);
  await c.editWeight();
  assert.equal(c.savedWeightKg(), 90);
  c.context.auth.athlete = { athleteId: 'two', ageRequired: false };
  assert.equal(c.savedWeight(), null);
  assert.equal(c.savedWeightKg(), undefined);
});

test('a missing weight service (404 or network failure) is recognised; real server answers are not', () => {
  assert.equal(calories.weightServiceUnavailable({ status: 404, body: null }), true);
  assert.equal(calories.weightServiceUnavailable({ status: 200, body: { weight: null } }), false);
  assert.equal(calories.weightServiceUnavailable(null, new TypeError('Failed to fetch')), true);
  assert.equal(calories.weightServiceUnavailable(null, new SyntaxError('Unexpected token <')), true);
  assert.equal(calories.weightServiceUnavailable(null, Object.assign(new Error('Not found'), { status: 404 })), true);
  assert.equal(calories.weightServiceUnavailable(null, Object.assign(new Error('invalid_request'), { status: 400 })), false);
  assert.equal(calories.weightServiceUnavailable(null, Object.assign(new Error('age_required'), { status: 400 })), false);
  assert.equal(calories.weightServiceUnavailable(null, Object.assign(new Error('internal'), { status: 500 })), false);
});

test('/v1/me without a weight field is Not set', async () => {
  const c = controller([{ status: 200, body: { athleteId: 'one' } }]);
  await c.editWeight();
  assert.equal(c.savedWeight(), null);
  assert.equal(calories.weightRowValue(c.savedWeight()), 'Not set ›');
});

for (const [name, response] of [['404', { status: 404, body: null }], ['network failure', new TypeError('Failed to fetch')]]) {
  test(`weight save before the service exists (${name}) keeps Not set and says so through the notice`, async () => {
    const c = controller([{ status: 200, body: { athleteId: 'one' } }, response]);
    await c.editWeight();
    const actions = c.weightActions();
    actions.change('72'); actions.toggle(); actions.save();
    await new Promise(r => setTimeout(r, 0));
    assert.equal(c.writes.at(-1).method, 'PUT');
    assert.equal(c.savedWeight(), null);
    assert.equal(calories.weightRowValue(c.savedWeight()), 'Not set ›');
    assert.deepEqual(c.events.filter(e => e[0] !== 'game-weight').slice(-2), [['account'], ['say', 'Weight saving is coming soon.']]);
    assert.equal(c.events.some(e => e[0] === 'game-weight' && e[1] !== undefined), false);
  });
}

test('weight clear before the service exists keeps the loaded value and says so', async () => {
  const c = controller([{ status: 200, body: { weight: { kg: 80, unit: 'kg' } } }, { status: 404, body: null }]);
  await c.editWeight();
  c.weightActions().clear();
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(c.savedWeight(), { kg: 80, unit: 'kg' });
  assert.deepEqual(c.events.at(-1), ['say', 'Weight saving is coming soon.']);
});

test('a deployed endpoint answering 200 without a weight is an editor error, not "coming soon"', async () => {
  const c = controller([{ status: 200, body: { athleteId: 'one' } }, { status: 200, body: {} }]);
  await c.editWeight();
  const actions = c.weightActions();
  actions.change('72'); actions.toggle(); actions.save();
  await new Promise(r => setTimeout(r, 0));
  assert.match(c.updates.at(-1).weightEdit.error, /Could not save your weight \(Missing saved weight\)/);
  assert.equal(c.events.some(e => e[0] === 'say'), false);
  assert.equal(c.savedWeight(), null);
});

test('applyAthlete drops the previous account weight from the game before awaited work', () => {
  const start = app.indexOf('async function applyAthlete(');
  const body = app.slice(start, app.indexOf('\n}\n', start));
  const sync = body.indexOf('syncGameWeight();');
  assert.ok(sync > 0 && sync < body.indexOf('await '), 'syncGameWeight runs before the first await');
});
