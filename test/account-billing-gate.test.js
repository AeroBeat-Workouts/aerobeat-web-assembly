// bfbg.37: Billing & Pro rows; Stripe checkout/portal only through openBilling behind BILLING_LIVE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');

test('billing reaches Stripe only through openBilling behind the BILLING_LIVE switch', () => {
  assert.match(app, /const BILLING_LIVE = (true|false);/);
  const open = app.slice(app.indexOf('async function openBilling'), app.indexOf('\n}', app.indexOf('async function openBilling')));
  assert.ok(open.indexOf('if (!BILLING_LIVE)') >= 0 && open.indexOf('if (!BILLING_LIVE)') < open.indexOf('auth.api.subscribe()'), 'gate precedes checkout');
  assert.equal((app.match(/auth\.api\.(subscribe|manageBilling)\(/g) ?? []).length, 2, 'only openBilling reaches Stripe');
});

test('Account lists a Billing & Pro category with tier-specific rows', () => {
  assert.match(app, /\{ id: "billing", label: "Billing & Pro" \}/);
  assert.match(app, /\.\.\.billingRows\(state\.athleteTier\)/);
  assert.match(app, /id: "manage-billing", category: "billing"/);
  assert.match(app, /id: "upgrade", category: "billing"/);
});
