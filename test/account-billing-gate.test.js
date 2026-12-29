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
  assert.match(open, /no paid subscription to manage/, 'Pro without Stripe subscription gets an honest message');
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
