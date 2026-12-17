import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { leaseProSlot, signInStandingPro, leaseSignupSlot, signInStandingSignup } from '../scripts/standing-pro-auth.mjs';

test('signup requires an explicit numeric slot and exact Latest Game page', async () => {
  for (const slot of [undefined, null, 0, 1.5, 4, 6, '1', '3']) {
    assert.throws(() => leaseSignupSlot(slot), /numeric/);
    await assert.rejects(signInStandingSignup(null, slot), /numeric/);
  }
  await assert.rejects(signInStandingSignup({ url: () => 'https://example.invalid/review/latest-game/integration.html' }, 1), /Latest Game/);
});

test('signup slots lock independently from each other and Pro', t => {
  const dir = temp(t);
  const leases = [1, 2, 3].map(slot => leaseSignupSlot(slot, dir));
  for (const [i, lease] of leases.entries()) {
    const slot = i + 1;
    assert.equal(lease.prefix, `AEROBEAT_SIGNUP_TEST_${slot}`);
    leaseProSlot(slot, null, dir).release();
    assert.throws(() => leaseSignupSlot(slot, dir), /unavailable/);
    lease.release();
    lease.release();
    leaseSignupSlot(slot, dir).release();
  }
});

const c19 = 'session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc';
function temp(t) {
  const dir = mkdtempSync(`${tmpdir()}/pro-test-`);
  t.after(() => rmSync(dir, { recursive: true }));
  return dir;
}

test('invalid explicit selections never fall back to standing login', async () => {
  for (const slot of [undefined, null, 0, 1.5, 7, '1']) await assert.rejects(signInStandingPro(null, slot), /numeric/);
  await assert.rejects(signInStandingPro(null, 6, 'another'), /reserved/);
});

test('all six keys independent; duplicate lease refused until release', t => {
  const dir = temp(t);
  const leases = [1, 2, 3, 4, 5, 6].map(slot => leaseProSlot(slot, c19, dir));
  for (const [i, lease] of leases.entries()) {
    assert.equal(lease.prefix, `AEROBEAT_PRO_TEST_${i + 1}`);
    assert.throws(() => leaseProSlot(i + 1, c19, dir), /unavailable/);
    lease.release();
    lease.release();
    leaseProSlot(i + 1, c19, dir).release();
  }
});

test('separate process cannot overlap and exit drops its lock', t => {
  const dir = temp(t);
  const url = new URL('../scripts/standing-pro-auth.mjs', import.meta.url);
  const child = () => spawnSync(process.execPath, ['--input-type=module', '-e', `import { leaseProSlot } from '${url}';
    try { leaseProSlot(1, null, process.argv[1]); } catch (e) { if (e.message === 'Pro slot unavailable') process.exit(2); throw e; }`, dir]);
  const lease = leaseProSlot(1, null, dir);
  assert.equal(child().status, 2);
  lease.release();
  assert.equal(child().status, 0);
  leaseProSlot(1, null, dir).release();
});
