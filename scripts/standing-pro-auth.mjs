// Genuine standing Pro login for the exclusively assigned Pico test slot.
// Caller holds .browser.lock and, for non-pool accounts, .standing-pro.lock.
// Never persist storageState/trace. Always await close() before closing the page.
import { closeSync, openSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

// Pico only. The kernel drops the lock on process exit. Never unlink lock files.
export function leaseProSlot(slot, owner, directory = '/home/derrick/.dsh/projects/aerobeat') {
  if (!Number.isInteger(slot) || slot < 1 || slot > 6) throw new Error('Expected numeric Pro slot 1–6');
  if (slot === 6 && owner !== 'session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc') throw new Error('Slot 6 reserved for C19');
  return leaseSlot(directory, 'Pro', slot);
}

function checkSignupSlot(slot) {
  if (!Number.isInteger(slot) || slot < 1 || slot > 3) throw new Error('Expected numeric signup slot 1–3');
}

export function leaseSignupSlot(slot, directory = '/home/derrick/.dsh/projects/aerobeat') {
  checkSignupSlot(slot);
  return leaseSlot(directory, 'Signup', slot);
}

function leaseSlot(directory, pool, slot) {
  const fd = openSync(`${directory}/.standing-${pool.toLowerCase()}-${slot}.lock`, 'a', 0o600);
  // flock runs on the shared open file description, not an independent path open.
  const { status } = spawnSync('/usr/bin/flock', ['-n', '3'], { stdio: ['ignore', 'ignore', 'ignore', fd] });
  if (status !== 0) {
    closeSync(fd);
    throw new Error(`${pool} slot unavailable`);
  }
  let released = false;
  return { prefix: `AEROBEAT_${pool.toUpperCase()}_TEST_${slot}`, release() {
    if (!released) closeSync(fd);
    released = true;
  } };
}

export async function signInStandingPro(page, slot, owner) {
  if (arguments.length === 1) return signInStanding(page, false);
  return signInLeased(page, leaseProSlot(slot, owner));
}

const latestGame = 'https://www.aerobeat-workouts.com/review/latest-game/integration.html';
export async function signInStandingSignup(page, slot) {
  checkSignupSlot(slot);
  if (new URL(page.url()).href !== latestGame) throw new Error('Expected Latest Game');
  return signInLeased(page, leaseSignupSlot(slot));
}

async function signInLeased(page, lease) {
  try {
    const session = await signInStanding(page, false, lease.prefix);
    let closing;
    return { close: () => closing ??= session.close().finally(lease.release) };
  } catch (error) {
    lease.release();
    throw error;
  }
}
export const signInStandingAdmin = page => signInStanding(page, true);

async function signInStanding(page, admin, prefix = admin ? 'AEROBEAT_ADMIN' : 'AEROBEAT_PRO') {
  const signup = prefix.startsWith('AEROBEAT_SIGNUP_TEST_');
  if ((admin || signup) && new URL(page.url()).href !== latestGame) throw new Error('Expected Latest Game');
  if (process.env.DEBUG || process.env.PWDEBUG || process.env.AEROBEAT_STORAGE_STATE) throw new Error('Standing account forbids debug and disk storage state');
  const require = createRequire('/home/derrick/.dsh/projects/aerobeat/aerobeat-vendor-aws/package.json');
  const { CognitoIdentityProviderClient, InitiateAuthCommand, GlobalSignOutCommand } = require('@aws-sdk/client-cognito-identity-provider');
  const client = new CognitoIdentityProviderClient({ region: 'us-east-1', ignoreConfiguredEndpointUrls: true, maxAttempts: 1 });
  let accessToken, closed = false;
  const close = async () => {
    if (closed) return;
    let pageOK = false, globalOK = !accessToken;
    let timer;
    try { pageOK = await Promise.race([
      page.evaluate(async () => { const a = window.__integration.auth; await a.signOut(); return !a.signedIn && !a.athlete && !a.tier && !await a.getToken(); }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Page sign-out deadline')), 25000); }),
    ]); } catch {} finally { clearTimeout(timer); }
    try {
      if (accessToken) await client.send(new GlobalSignOutCommand({ AccessToken: accessToken }), { abortSignal: AbortSignal.timeout(25000) });
      globalOK = true;
    } catch {} finally { accessToken = undefined; client.destroy(); closed = true; }
    if (!pageOK || !globalOK) throw new Error('Standing account cleanup verification failed; stop account use');
    return { signedOut: true, globalSignedOut: true };
  };
  try {
    await page.waitForFunction(() => window.__integration?.authReady);
    if (!await page.evaluate(async () => { const x = window.__integration; await x.authReady; return !x.auth.signedIn && !x.auth.athlete; })) throw new Error('Fresh guest context required');
    const keys = [`${prefix}_EMAIL`, `${prefix}_PASSWORD`, 'AEROBEAT_PRO_CLIENT_ID'];
    const selected = {};
    for (const line of readFileSync('/home/derrick/.dsh/.env', 'utf8').split(/\r?\n/u)) {
      const match = line.match(/^\s*(?:export\s+)?(AEROBEAT_\w+)\s*=\s*(.*?)\s*$/u);
      if (!match || !keys.includes(match[1])) continue;
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      selected[match[1]] = value;
    }
    if (keys.some(key => !selected[key])) throw new Error('Missing standing Pro configuration');
    const result = await client.send(new InitiateAuthCommand({ ClientId: selected.AEROBEAT_PRO_CLIENT_ID, AuthFlow: 'USER_PASSWORD_AUTH', AuthParameters: { USERNAME: selected[keys[0]], PASSWORD: selected[keys[1]] } }), { abortSignal: AbortSignal.timeout(25000) });
    for (const key of keys) delete selected[key];
    accessToken = result.AuthenticationResult?.AccessToken;
    const token = result.AuthenticationResult?.IdToken;
    if (!accessToken || !token) throw new Error('Standing account authentication incomplete');
    const response = await fetch('https://api.aerobeat-workouts.com/v1/me', { redirect: 'error', headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(25000) });
    if (!response.ok) { await response.body?.cancel(); throw new Error('Standing account identity request failed'); }
    const me = await response.json();
    const id = me.athleteId;
    const tier = signup ? 'free' : 'paid';
    const allowed = admin ? Array.isArray(me.roles) && me.roles.includes('admin') : me.tier === tier && me.devMode === false;
    if (signup && new URL(page.url()).href !== latestGame) throw new Error('Expected Latest Game');
    if (!id || !allowed || !await page.evaluate(async ({ token, id, admin, tier }) => {
      const x = window.__integration;
      await x.setApiToken(token);
      const athlete = x.auth.athlete;
      return x.auth.signedIn && athlete?.athleteId === id && (admin
        ? Array.isArray(athlete.roles) && athlete.roles.includes('admin')
        : x.auth.tier === tier && athlete.devMode === false);
    }, { token, id, admin, tier })) throw new Error('Standing identity mismatch');
    return { close };
  } catch {
    let message = 'Standing account login failed; genuine sign-out verified';
    try { await close(); } catch { message = 'Standing account login/cleanup failed; stop account use'; }
    const error = new Error(message);
    error.code = 'STANDING_PRO_STOP';
    throw error;
  }
}
