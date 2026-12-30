// bfbg.37: Billing & Pro rows; Stripe checkout/portal only through openBilling behind BILLING_LIVE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');

test('billing reaches Stripe only through openBilling behind the BILLING_LIVE switch', () => {
  assert.match(app, /const BILLING_LIVE = (true|false);/);
  const open = app.slice(app.indexOf('async function openBilling'), app.indexOf('\n}', app.indexOf('async function openBilling')));
  assert.ok(open.indexOf('if (!BILLING_LIVE)') >= 0 && open.indexOf('if (!BILLING_LIVE)') < open.indexOf('/v1/billing/'), 'gate precedes any billing call');
  assert.equal((app.match(/\/v1\/billing\/(checkout|portal)/g) ?? []).length, 2, 'only openBilling reaches billing');
  assert.equal((app.match(/auth\.api\.(subscribe|manageBilling)\(/g) ?? []).length, 0, 'SDK helpers navigate to undefined on errors; not used');
  assert.match(open, /stripe\\\.com/, 'navigates only to a Stripe URL');
  assert.match(open, /No paid subscription to manage/, 'Pro without Stripe subscription gets an honest message');
});

test('Account lists a Billing & Pro category with tier-specific rows', () => {
  assert.match(app, /\{ id: "billing", label: "Billing & Pro" \}/);
  assert.match(app, /\.\.\.billingRows\(state\.athleteTier, billing\)/);
  assert.match(app, /id: "manage-billing", category: "billing"/);
  assert.match(app, /id: "upgrade", category: "billing"/);
});

test('billing: one request at a time, strict Stripe host, ids not objects (bfbg.37 review)', () => {
  const open = app.slice(app.indexOf('async function openBilling'), app.indexOf('\n}', app.indexOf('async function openBilling')));
  assert.match(open, /if \(billingBusy\) return;/);
  assert.match(open, /finally \{ billingBusy = false; \}/);
  const pattern = new RegExp(open.match(/\/\^https:(.*?)\/\.test/)[0].slice(1, -6));
  for (const ok of ['https://billing.stripe.com/p/session/x', 'https://checkout.stripe.com/c/pay/x']) assert.ok(pattern.test(ok), ok);
  for (const bad of ['https://evilstripe.com/x', 'http://checkout.stripe.com/x', 'https://stripe.com.evil.io/x']) assert.ok(!pattern.test(bad), bad);
  assert.match(app, /vertical\.accountCategory = \{ athleteId: auth\.athlete\?\.athleteId, id \}/);
});

test('billing line shows only real Stripe dates (bfbg.37 next bill)', () => {
  const src = app.slice(app.indexOf('function billingLine(status) {'), app.indexOf('\n}', app.indexOf('function billingLine(status) {')) + 2);
  const billingLine = new Function(`${src}; return billingLine;`)();
  const end = '2027-01-28T15:00:00.000Z';
  assert.equal(billingLine(null), null);
  assert.equal(billingLine({ status: null, currentPeriodEnd: null, cancelAtPeriodEnd: null }), null, 'unknown stays unknown');
  assert.equal(billingLine({ status: 'canceled', currentPeriodEnd: end, cancelAtPeriodEnd: false }), null);
  assert.equal(billingLine({ status: 'active', currentPeriodEnd: 'nope', cancelAtPeriodEnd: false }), null);
  assert.match(billingLine({ status: 'active', currentPeriodEnd: end, cancelAtPeriodEnd: false }), /^Renews Jan 2[89], 2027$/);
  assert.match(billingLine({ status: 'active', currentPeriodEnd: end, cancelAtPeriodEnd: true }), /^Pro ends Jan 2[89], 2027$/);
  assert.match(billingLine({ status: 'trialing', currentPeriodEnd: end, cancelAtPeriodEnd: false }), /^Free trial · renews /);
  assert.match(billingLine({ status: 'past_due', currentPeriodEnd: end, cancelAtPeriodEnd: false }), /^Payment due · renews /);
  assert.match(app, /billingRows\(state\.athleteTier, billing\)/);
});

// bfbg.1/.2 (Derrick Dec 29: no way to subscribe, unsubscribe or manage Pro).
const fn = (name) => app.slice(app.indexOf(`function ${name}(`), app.indexOf('\n}', app.indexOf(`function ${name}(`)) + 2);
const rows = new Function(`${fn('isPremium')}\n${fn('billingLine')}\n${fn('billingRows')}; return billingRows;`)();
const ids = (tier, status) => rows(tier, status).map(r => r.id);

test('billing rows: admins can subscribe and manage; free upgrades; paid manages', () => {
  const live = { status: 'active', currentPeriodEnd: '2027-01-29T00:00:00Z', cancelAtPeriodEnd: false };
  assert.deepEqual(ids('free', null), ['plan', 'upgrade']);
  assert.deepEqual(ids('paid', live), ['plan', 'manage-billing']);
  assert.deepEqual(ids('admin', live), ['plan', 'manage-billing'], 'a subscribed admin manages it');
  assert.deepEqual(ids('admin', { status: 'canceled', currentPeriodEnd: null, cancelAtPeriodEnd: null }), ['plan', 'upgrade'], 'an admin without a live subscription can subscribe');
  assert.deepEqual(ids('admin', null), ['plan', 'manage-billing', 'upgrade'], 'unknown facts: both, never only a second checkout');
  assert.deepEqual(ids('admin', { status: null, currentPeriodEnd: null, cancelAtPeriodEnd: null }), ['plan', 'manage-billing', 'upgrade']);
  assert.equal(rows('admin', null).find(r => r.id === 'upgrade').label, 'Subscribe to Pro');
  assert.equal(rows('admin', live)[0].sub.startsWith('Renews '), true, 'the admin plan line shows the real renewal');
});

test('the locked-part tip offers Upgrade to Pro through openBilling; a guest signs in first', () => {
  assert.match(app, /kit\.onPremiumNotice = message => showPremiumTip\(kit, message\);/);
  const tip = fn('showPremiumTip');
  assert.match(tip, /\{ key: "upgrade", label: "Upgrade", primary: true \}/);
  assert.ok(tip.indexOf('if (!auth.athlete?.athleteId)') < tip.indexOf('openBilling("upgrade")'), 'a guest never reaches checkout');
  assert.match(tip, /premiumTip\?\.isOpen\(\)/, 'one tip at a time');
});

test('Stripe returns to this page: returnPath is the page path, ?billing= is read once and removed', () => {
  const open = app.slice(app.indexOf('async function openBilling'), app.indexOf('\n}', app.indexOf('async function openBilling')));
  assert.match(open, /body: \{ returnPath: location\.pathname \}/);
  assert.match(open, /sessionStorage\.setItem\(BILLING_QUERY_KEY, location\.search\)[^\n]*location\.assign\(url\)/, 't21x: the query is kept before leaving');
  const ret = app.slice(app.indexOf('const billingReturn = '), app.indexOf('})();', app.indexOf('const billingReturn = ')) + 5);
  const run = (search, kept = null) => {
    const calls = [], store = new Map(kept === null ? [] : [['aerobeat.billing.query.v1', kept]]);
    const location = { search, pathname: '/review/latest-game/integration.html', hash: '' };
    const history = { state: null, replaceState: (_s, _t, url) => calls.push(url) };
    const sessionStorage = { getItem: k => store.get(k) ?? null, removeItem: k => store.delete(k) };
    const value = new Function('location', 'history', 'sessionStorage', 'BILLING_QUERY_KEY', `${ret}; return billingReturn;`)(location, history, sessionStorage, 'aerobeat.billing.query.v1');
    return kept === null ? { value, calls } : { value, calls, left: store.size };
  };
  assert.deepEqual(run('?billing=success'), { value: 'success', calls: ['/review/latest-game/integration.html'] });
  assert.deepEqual(run('?dev=1&billing=cancelled'), { value: 'cancelled', calls: ['/review/latest-game/integration.html?dev=1'] });
  assert.deepEqual(run('?billing=portal'), { value: 'portal', calls: ['/review/latest-game/integration.html'] });
  assert.deepEqual(run('?billing=<x>'), { value: null, calls: ['/review/latest-game/integration.html'] }, 'unknown values are dropped silently');
  assert.deepEqual(run('?dev=1'), { value: null, calls: [] });
  // t21x: the query the page had when it left for Stripe comes back (once), without overriding the return's own.
  assert.deepEqual(run('?billing=portal', '?dev=1&build=abc'), { value: 'portal', calls: ['/review/latest-game/integration.html?dev=1&build=abc'], left: 0 });
  assert.deepEqual(run('?billing=success&dev=0', '?dev=1&billing=x'), { value: 'success', calls: ['/review/latest-game/integration.html?dev=0'], left: 0 });
  assert.deepEqual(run('?dev=1', '?dev=1'), { value: null, calls: [], left: 0 }, 'a page load without ?billing drops a kept query');
  const finish = fn('finishBillingReturn');
  assert.match(finish, /auth\.athlete\?\.athleteId !== id/, 'an account switch during the wait says nothing');
  assert.match(finish, /Checkout cancelled\. No charge\./);
  // zkta: each billing toast fits the phone header (the 390px toast cut at ~37 characters).
  for (const m of finish.matchAll(/say\((?:[^"]*\? )?"([^"]+)"(?: : "([^"]+)")?\)/g)) for (const t of m.slice(1).filter(Boolean)) assert.ok(t.length <= 32, `toast too long: ${t}`);
});
