// Genuine standing Pro login for the exclusively assigned Pico test slot.
// Import is inert. Caller holds .standing-pro.lock; never persist storageState/trace.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

export const signInStandingPro = page => signInStanding(page, false);
export const signInStandingAdmin = page => signInStanding(page, true);

async function signInStanding(page, admin) {
  if (admin && new URL(page.url()).href !== 'https://www.aerobeat-workouts.com/review/latest-game/integration.html') throw new Error('Expected Latest Game');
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
    const keys = admin ? ['AEROBEAT_ADMIN_EMAIL', 'AEROBEAT_ADMIN_PASSWORD', 'AEROBEAT_PRO_CLIENT_ID']
      : ['AEROBEAT_PRO_EMAIL', 'AEROBEAT_PRO_PASSWORD', 'AEROBEAT_PRO_CLIENT_ID'];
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
    const allowed = admin ? Array.isArray(me.roles) && me.roles.includes('admin') : me.tier === 'paid' && me.devMode === false;
    if (!id || !allowed || !await page.evaluate(async ({ token, id, admin }) => {
      const x = window.__integration;
      await x.setApiToken(token);
      const athlete = x.auth.athlete;
      return x.auth.signedIn && athlete?.athleteId === id && (admin
        ? Array.isArray(athlete.roles) && athlete.roles.includes('admin')
        : x.auth.tier === 'paid' && athlete.devMode === false);
    }, { token, id, admin })) throw new Error('Standing identity mismatch');
    return { close };
  } catch {
    let message = 'Standing account login failed; genuine sign-out verified';
    try { await close(); } catch { message = 'Standing account login/cleanup failed; stop account use'; }
    const error = new Error(message);
    error.code = 'STANDING_PRO_STOP';
    throw error;
  }
}
