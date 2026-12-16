// Owned synthetic account inputs for the existing integration runner. Import is inert.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
// Tokens remain in parent/child memory, never JSON output, files or argv.
// on/off names describe effective paid TIER, not a nonexistent client toggle.
export const WORKOUT_ACCOUNT_KINDS = Object.freeze(['guest', 'free', 'paid', 'dev-free', 'dev-paid', 'admin-on', 'admin-off']);
export function workoutAccountContract(kind) {
  if (!WORKOUT_ACCOUNT_KINDS.includes(kind)) throw new Error('Unknown workout account case');
  return { kind, tier: kind === 'guest' ? null : kind === 'admin-on' ? 'admin' : ['paid', 'dev-paid'].includes(kind) ? 'paid' : 'free',
    role: kind.startsWith('dev-') ? 'dev' : kind.startsWith('admin-') ? 'admin' : null,
    paid: ['paid', 'dev-paid', 'admin-on'].includes(kind) };
}
export function workoutAccountConfig(journeys, flag, env) {
  if (!journeys.includes('workout-entitlements')) return null;
  const kind = flag('workout-account');
  if (!WORKOUT_ACCOUNT_KINDS.includes(kind) || flag('workout-account-cleared') !== true) throw new Error('workout-entitlements requires --workout-account=guest|free|paid|dev-free|dev-paid|admin-on|admin-off and --workout-account-cleared after parent GO');
  if (flag('standing-pro') !== undefined) {
    if (flag('standing-pro') !== true || kind !== 'paid' || flag('beatsaver-search-only') !== true || journeys.length !== 1)
      throw new Error('Standing Pro requires the isolated paid Search-only journey');
    return { ...workoutAccountContract(kind), token: null, standingPro: true };
  }
  const token = kind === 'guest' ? null : env.AEROBEAT_WORKOUT_ACCOUNT_TOKEN;
  if (kind !== 'guest' && (typeof token !== 'string' || !token.trim())) throw new Error('Missing owned genuine AEROBEAT_WORKOUT_ACCOUNT_TOKEN');
  return { ...workoutAccountContract(kind), token };
}

// Reuses ONLY the account/bootstrap and DELETE/me pattern from recording-worker
// smoke-installed-api.mjs. No import/execution of that smoke, recordings or jobs.
// Parent calls this only after its explicit GO, then always cleanup() in finally.
export async function createOwnedWorkoutFixtures({ parentGo = false,
  kinds = WORKOUT_ACCOUNT_KINDS.filter(kind => kind !== 'guest'),
  vendorRoot = '/home/derrick/.dsh/projects/aerobeat/.recordings-production-vendor' } = {}) {
  if (parentGo !== true) throw new Error('Owned account creation requires explicit parent GO');
  if (!Array.isArray(kinds) || kinds.length === 0 || new Set(kinds).size !== kinds.length ||
      [...kinds].some(kind => kind === 'guest' || !WORKOUT_ACCOUNT_KINDS.includes(kind))) throw new Error('Owned fixture kinds must be a nonempty unique subset of signed workout account kinds');
  const selectedKinds = [...kinds];
  const API = 'https://api.aerobeat-workouts.com', POOL = 'us-east-1_5vfqfRKzQ', region = 'us-east-1';
  const began = Date.now(), run = `workout-${began}-${randomBytes(6).toString('hex')}`, actors = [];
  const require = createRequire(`${vendorRoot}/package.json`);
  const C = require('@aws-sdk/client-cognito-identity-provider'), D = require('@aws-sdk/lib-dynamodb');
  const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
  const config = { region, ignoreConfiguredEndpointUrls: true, maxAttempts: 1 };
  const cognito = new C.CognitoIdentityProviderClient(config);
  const doc = D.DynamoDBDocumentClient.from(new DynamoDBClient(config));
  const { createDynamoAthleteStore } = await import(pathToFileURL(`${vendorRoot}/src/index.js`).href);
  const athletes = createDynamoAthleteStore({ table: 'aerobeat-athletes', doc });
  const get = async (TableName, Key) => (await doc.send(new D.GetCommand({ TableName, Key, ConsistentRead: true }))).Item;
  const call = async (method, path, a, body, status = 200) => {
    const r = await fetch(API + path, { method, redirect: 'error', headers: { 'content-type': 'application/json', authorization: `Bearer ${a.token}` },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(25000) });
    if (r.status !== status) { await r.body?.cancel(); throw new Error(`Owned fixture API ${method} ${path} status ${r.status}; expected ${status}`); }
    if (status === 401) { await r.body?.cancel(); return null; }
    return r.json();
  };
  const owned = async a => {
    const row = await athletes.get(a.id);
    assert.ok(row && row.email === a.email && row.identities?.includes(`cognito:${a.sub}`) && Date.parse(row.createdAt) >= began - 1000, 'new owned row required');
    return row;
  };
  const cleanup = async () => {
    const results = [];
    for (const a of actors) {
      if (a.cleaned) { results.push({ kind: a.kind, athleteId: a.id ?? null, sub: a.sub ?? null, deleted: true }); continue; }
      try {
        // Reconcile uncertain creation/bootstrap using only this run's unique email.
        let user;
        try { user = await cognito.send(new C.AdminGetUserCommand({ UserPoolId: POOL, Username: a.email })); }
        catch (e) { if (e.name !== 'UserNotFoundException') throw e; }
        if (user) {
          const attrs = Object.fromEntries(user.UserAttributes.map(x => [x.Name, x.Value]));
          assert.ok(attrs.email === a.email && user.UserCreateDate.getTime() >= began - 1000);
          a.sub ??= attrs.sub;
          const link = await get('aerobeat-athletes', { athleteId: `ident#cognito:${a.sub}` });
          a.id ??= link?.target;
        }
        if (a.id) {
          await owned(a);
          assert.ok(a.token, 'preserve identity when token unavailable; parent recovery required');
          const removed = await call('DELETE', '/v1/me', a);
          assert.ok(removed.deleted === true && removed.retention, '202 is not completed deletion');
          assert.equal(await athletes.get(a.id), null);
          for (const link of [`ident#cognito:${a.sub}`, `email#${a.email}`]) assert.equal(await get('aerobeat-athletes', { athleteId: link }), undefined);
          for (const path of ['/v1/me', '/v1/me/data']) await call('GET', path, a, undefined, 401);
          assert.equal(await athletes.get(a.id), null, 'revoked JWT must not recreate account');
          // Exact owned partitions only; no scans or foreign account reads.
          for (const pk of [`ath#${a.id}`, `moderation#${a.id}`, `ref#${a.id}`]) {
            const rows = await doc.send(new D.QueryCommand({ TableName: 'aerobeat-social', ConsistentRead: true, KeyConditionExpression: 'pk=:p', ExpressionAttributeValues: { ':p': pk }, Limit: 1 }));
            assert.equal(rows.Items?.length ?? 0, 0);
          }
          const activity = await doc.send(new D.QueryCommand({ TableName: 'aerobeat-activity', ConsistentRead: true, KeyConditionExpression: 'athleteId=:a', ExpressionAttributeValues: { ':a': a.id }, Limit: 1 }));
          assert.equal(activity.Items?.length ?? 0, 0);
          assert.equal(await get('aerobeat-meta', { pk: `rating#${a.id}` }), undefined);
        } else if (user) {
          // Bootstrap never occurred: only the verified new Cognito identity exists.
          await cognito.send(new C.AdminDeleteUserCommand({ UserPoolId: POOL, Username: a.email }));
        }
        try { await cognito.send(new C.AdminGetUserCommand({ UserPoolId: POOL, Username: a.email })); throw new Error('Owned provider identity remains'); }
        catch (e) { if (e.name !== 'UserNotFoundException') throw e; }
        a.token = null; a.cleaned = true;
        results.push({ kind: a.kind, athleteId: a.id ?? null, sub: a.sub ?? null, deleted: true });
      } catch { results.push({ kind: a.kind, athleteId: a.id ?? null, sub: a.sub ?? null, deleted: false }); }
    }
    if (results.some(a => !a.deleted)) throw Object.assign(new Error('Owned fixture cleanup incomplete; parent recovery required'), { cleanup: results });
    return results;
  };
  try {
    // Read current configured client list in RAM; do not fetch any existing account.
    const { stdout } = await promisify(execFile)('aws', ['lambda', 'get-function-configuration', '--function-name', 'aerobeat-api', '--profile', 'aerobeat', '--region', region, '--output', 'json'], { encoding: 'utf8', timeout: 30000, env: { ...process.env, AWS_PAGER: '' } });
    const env = JSON.parse(stdout).Environment?.Variables;
    assert.equal(env.USER_POOL_ID, POOL);
    let clientId;
    for (const id of String(env.USER_POOL_CLIENT_ID).split(';').map(v => v.trim()).filter(Boolean)) {
      const c = (await cognito.send(new C.DescribeUserPoolClientCommand({ UserPoolId: POOL, ClientId: id }))).UserPoolClient;
      if (!c.ClientSecret && c.ExplicitAuthFlows?.includes('ALLOW_USER_PASSWORD_AUTH')) { clientId = id; break; }
    }
    assert.ok(clientId, 'existing configured secretless password-auth client required');
    for (const kind of selectedKinds) {
      const contract = workoutAccountContract(kind);
      const a = { kind, email: `e2e-${run}-${kind}@aerobeat-workouts.com` }; actors.push(a);
      const created = await cognito.send(new C.AdminCreateUserCommand({ UserPoolId: POOL, Username: a.email, MessageAction: 'SUPPRESS', UserAttributes: [{ Name: 'email', Value: a.email }, { Name: 'email_verified', Value: 'true' }] }));
      a.sub = created.User.Attributes.find(x => x.Name === 'sub')?.Value;
      const password = `Qa-${randomBytes(24).toString('hex')}9a!`;
      await cognito.send(new C.AdminSetUserPasswordCommand({ UserPoolId: POOL, Username: a.email, Password: password, Permanent: true }));
      a.token = (await cognito.send(new C.InitiateAuthCommand({ ClientId: clientId, AuthFlow: 'USER_PASSWORD_AUTH', AuthParameters: { USERNAME: a.email, PASSWORD: password } }))).AuthenticationResult?.IdToken;
      assert.ok(a.token && a.sub);
      const current = await cognito.send(new C.AdminGetUserCommand({ UserPoolId: POOL, Username: a.email }));
      const attrs = Object.fromEntries(current.UserAttributes.map(x => [x.Name, x.Value]));
      assert.ok(current.Enabled && attrs.sub === a.sub && attrs.email === a.email && attrs.email_verified === 'true');
      for (const link of [`ident#cognito:${a.sub}`, `email#${a.email}`]) assert.equal(await get('aerobeat-athletes', { athleteId: link }), undefined);
      const me = await call('GET', '/v1/me', a); a.id = me.athleteId;
      const row = await owned(a); assert.equal(row.tier, 'free');
      if (contract.tier !== 'free') await athletes.setTier(a.id, contract.tier);
      if (contract.role) await athletes.setRoles(a.id, [contract.role]);
      assert.equal((await call('PUT', '/v1/me/age', a, { month: 1, year: 1988 })).band, 'adult');
      await call('PUT', '/v1/friends/me', a, { handle: `Workout${randomBytes(4).toString('hex')}` });
      await call('PUT', '/v1/me/rights', a, { accepted: true });
      // Numeric capture only, but opt out on every owned fixture before gameplay.
      await call('PUT', '/v1/me/prefs', a, { captureOptOut: true });
      const ready = await call('GET', '/v1/me', a);
      assert.ok(ready.athleteId === a.id && ready.email === a.email && ready.ageRequired === false && ready.friends?.handle);
      assert.equal(ready.tier, contract.tier);
      assert.equal(ready.devMode, Boolean(contract.role));
      assert.ok(!contract.role || ready.roles?.includes(contract.role));
    }
    return { actors, cleanup };
  } catch {
    const result = await cleanup();
    throw Object.assign(new Error('Owned fixture setup failed; owned cleanup completed'), { cleanup: result });
  }
}

// Existing runner extension, not a second browser/proof framework. Parent owns
// the one pre-launched browser and must export its WS and recorded camera path.
export async function runOwnedWorkoutMatrix({ parentGo = false, url, mode = 'flat' } = {}) {
  if (!parentGo || !url || !process.env.AEROBEAT_E2E_BROWSER_WS || !['flat', 'vr'].includes(mode)) throw new Error('Matrix needs parent GO, explicit built URL, parent browser WS and native flat or VR mode');
  if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error('Matrix requires a real built HTTP page');
  let fixtures = null, child = null, stopping = false;
  const stop = () => { stopping = true; child?.kill('SIGTERM'); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  const cases = [];
  try {
    fixtures = await createOwnedWorkoutFixtures({ parentGo });
    // Exercise the reported admin failure first; retain all seven required cases.
    for (const kind of ['admin-on', ...WORKOUT_ACCOUNT_KINDS.filter(kind => kind !== 'admin-on')]) {
      if (stopping) break;
      const a = fixtures.actors.find(a => a.kind === kind);
      const code = await new Promise((resolve, reject) => {
        child = spawn(process.execPath, [new URL('./e2e-integration.mjs', import.meta.url).pathname, url,
          '--journey=workout-entitlements', `--workout-account=${kind}`, '--workout-account-cleared', `--round5-mode=${mode}`],
        { stdio: 'inherit', env: { ...process.env, AEROBEAT_WORKOUT_ACCOUNT_TOKEN: a?.token ?? '' } });
        child.once('error', () => reject(new Error('Integration runner launch failed')));
        child.once('exit', code => { child = null; resolve(code); });
      });
      cases.push({ kind, passed: code === 0 });
      if (code !== 0) break; // Stop one demonstrated driver/product failure; still delete every owned fixture.
    }
    return { cases, cleanup: await fixtures.cleanup() };
  } finally {
    // Clear every actual owned account even after runner failure/interruption.
    // cleanup is idempotent once verified; no raw SDK diagnostics are printed.
    try { if (fixtures?.actors.some(a => a.token)) await fixtures.cleanup(); }
    finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), at = args.indexOf('--run-owned-matrix');
  try {
    const result = await runOwnedWorkoutMatrix({ parentGo: args.includes('--parent-go'), url: at >= 0 ? args[at + 1] : null,
      mode: args.find(a => a.startsWith('--round5-mode='))?.split('=')[1] ?? 'flat' });
    console.log(JSON.stringify(result));
    process.exitCode = result.cases.length === WORKOUT_ACCOUNT_KINDS.length && result.cases.every(c => c.passed) ? 0 : 1;
  } catch (error) {
    console.error(JSON.stringify({ status: 'failed', error: 'Owned matrix setup/run/cleanup failed; no raw credential-bearing diagnostics', cleanup: error.cleanup ?? null }));
    process.exitCode = 1;
  }
}
