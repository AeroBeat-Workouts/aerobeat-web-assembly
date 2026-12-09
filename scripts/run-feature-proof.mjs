#!/usr/bin/env node
// Durable promotion of .tmp/run-dec8-daily-owned.mjs. No browser launch or new
// fixture framework: the existing driver owns the journey and proof artifacts.
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { featureProofConfig } from './feature-proof-scenarios.mjs';

const HELP = `Usage: node scripts/run-feature-proof.mjs URL --today-daily=YYYY-MM-DD
  (--parent-go | --owned-token-cleared) [--feature-proof=knees,mixed]
  [--feature-proof-timeout-ms=600000] [--daily-completion-timeout-ms=3600000]
  [--round5-play-mode=flow|boxing]

Run on the assigned Spark checkout using its ONE existing owned browser.
Required: AEROBEAT_E2E_BROWSER_WS (existing Playwright browser WS; no fallback).
--parent-go: create genuine owned fixtures using the existing approved provider
  flow; finally delete every created actor, including after failure/signals.
  Requires existing local AWS profile aerobeat, AWS CLI and backend vendor SDKs.
  AEROBEAT_WORKOUT_VENDOR_ROOT optionally selects that existing vendor checkout.
  Otherwise AEROBEAT_RUNTIME_PACKAGE can name its existing package.json: the
  fixture uses that file's directory (package.json + src/index.js + installed
  SDK dependencies). No SDK download. Fixed local profile is aerobeat; this
  helper does not offer AWS_PROFILE selection for its AWS CLI calls. Export
  AWS_PROFILE=aerobeat for the SDK provider chain to match that fixed profile.
  Current fixture creates six signed-in actors; only admin-on runs this journey.
--owned-token-cleared: use AEROBEAT_WORKOUT_ACCOUNT_TOKEN already explicitly
  cleared as the owner's synthetic admin-on identity. No AWS/provisioning.
  External owner retains cleanup responsibility; this CLI did not create it.
  Genuine server tier/age/setup are verified by the ordinary runner, not forged.
Never put credentials in arguments, URL, or files. No credentials are copied.

Implemented scenario names are checked by the existing feature-proof runner.
Currently: knees, mixed, mirror, speed, mirror-speed. Other modifier/difficulty/
Auto UP-DOWN/Theme ON-OFF rows remain pending; no whole-matrix pass is implied.
Output: .tmp/integration-e2e/public-<stamp>/feature-proof/matrix.json plus WebM,
PNG and native-state artifacts from the existing runner (which prints its path).
Default/no arguments and --help perform no credential, cloud or browser action.
`;

export async function runFeatureProof(args = process.argv.slice(2)) {
  if (!args.length || args.includes('--help') || args.includes('-h')) { console.log(HELP); return 0; }
  let fixtures = null, child = null, interrupted = null, killTimer = null;
  let failed = false;
  const stop = signal => {
    interrupted ??= signal;
    if (child) {
      child.kill('SIGTERM');
      killTimer ??= setTimeout(() => child?.kill('SIGKILL'), 10000);
      killTimer.unref();
    }
  };
  const int = () => stop('SIGINT'), term = () => stop('SIGTERM');
  try {
    const urlArgs = args.filter(a => !a.startsWith('-'));
    if (urlArgs.length !== 1) throw new Error('One explicit HTTP URL required');
    const url = new URL(urlArgs[0]);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('HTTP URL without credentials required');
    const allowed = /^(?:--parent-go|--owned-token-cleared|--feature-proof(?:=[a-z,-]+)?|--today-daily=\d{4}-\d{2}-\d{2}|--feature-proof-timeout-ms=\d+|--daily-completion-timeout-ms=\d+|--round5-play-mode=(?:flow|boxing))$/;
    const flags = args.filter(a => a.startsWith('-'));
    if (flags.some(a => !allowed.test(a)) || new Set(flags.map(a => a.split('=')[0])).size !== flags.length) throw new Error('Unsupported or duplicate option; see --help');
    const flag = name => { const value = flags.find(a => a === `--${name}` || a.startsWith(`--${name}=`)); return value === undefined ? undefined : value.includes('=') ? value.slice(value.indexOf('=') + 1) : true; };
    const createOwned = flag('parent-go') === true, clearedToken = flag('owned-token-cleared') === true;
    if (createOwned === clearedToken) throw new Error('Choose exactly one owned fixture clearance mode');
    if (!flag('today-daily')) throw new Error('Explicit daily date required');
    const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
    if (!ws || !['ws:', 'wss:'].includes(new URL(ws).protocol)) throw new Error('Existing owned Spark browser WS required');
    const token = process.env.AEROBEAT_WORKOUT_ACCOUNT_TOKEN;
    if (clearedToken && !token?.trim()) throw new Error('Cleared owned token environment required');
    const forwarded = flags.filter(a => !['--parent-go', '--owned-token-cleared'].includes(a));
    if (!flags.some(a => a === '--feature-proof' || a.startsWith('--feature-proof='))) forwarded.push('--feature-proof=knees,mixed');
    const readFlag = name => { const value = forwarded.find(a => a === `--${name}` || a.startsWith(`--${name}=`)); return value === undefined ? undefined : value.includes('=') ? value.slice(value.indexOf('=') + 1) : true; };
    // Reuse the actual supported-case validator; no parallel feature matrix.
    featureProofConfig(readFlag, { account: { kind: 'admin-on' }, mode: 'vr', daily: flag('today-daily'), width: false, returning: false });
    const completion = Number(flag('daily-completion-timeout-ms') ?? 3600000);
    if (!Number.isSafeInteger(completion) || completion < 60000 || completion > 7200000) throw new Error('Invalid completion timeout');
    process.on('SIGINT', int); process.on('SIGTERM', term);
    let actorToken = token;
    if (createOwned) {
      const { createOwnedWorkoutFixtures } = await import('./workout-account-fixture.mjs');
      // Existing fixture resolves SDKs at vendorRoot/package.json and imports
      // vendorRoot/src/index.js. Reuse an already configured runtime package;
      // never install SDKs or introduce another provider/profile.
      const vendorRoot = process.env.AEROBEAT_WORKOUT_VENDOR_ROOT
        ? path.resolve(process.env.AEROBEAT_WORKOUT_VENDOR_ROOT)
        : process.env.AEROBEAT_RUNTIME_PACKAGE ? path.dirname(path.resolve(process.env.AEROBEAT_RUNTIME_PACKAGE)) : null;
      fixtures = await createOwnedWorkoutFixtures({ parentGo: true, ...(vendorRoot ? { vendorRoot } : {}) });
      console.log(`OWNED_FEATURE_FIXTURES_CREATED count=${fixtures.actors.length}`);
      actorToken = fixtures.actors.find(a => a.kind === 'admin-on')?.token;
    }
    if (!actorToken?.trim()) throw new Error('Missing genuine owned admin token');
    if (!interrupted) {
      const repo = fileURLToPath(new URL('../', import.meta.url));
      const code = await new Promise((resolve, reject) => {
        child = spawn(process.execPath, [fileURLToPath(new URL('./e2e-integration.mjs', import.meta.url)), url.href,
          ...forwarded, '--journey=workout-entitlements', '--workout-account=admin-on', '--workout-account-cleared', '--round5-mode=vr'],
        { cwd: repo, stdio: 'inherit', env: { ...process.env, AEROBEAT_WORKOUT_ACCOUNT_TOKEN: actorToken } });
        child.once('error', () => reject(new Error('Existing integration runner launch failed')));
        child.once('close', (code) => { child = null; resolve(code); });
      });
      failed = code !== 0;
      console.log(`OWNED_FEATURE_CASE_RESULT ${JSON.stringify({ kind: 'admin-on', code })}`);
    }
  } catch (error) {
    failed = true;
    // Setup can fail before returning a fixture. Its existing internal finally
    // supplies owned cleanup rows; retain only those non-secret recovery fields.
    if (Array.isArray(error?.cleanup)) {
      const cleanup = error.cleanup.map(a => ({ kind: a.kind, athleteId: a.athleteId ?? null, sub: a.sub ?? null, deleted: a.deleted === true }));
      console.log(`OWNED_FEATURE_SETUP_CLEANUP ${JSON.stringify(cleanup)}`);
      if (cleanup.some(a => !a.deleted)) console.error('OWNED_FEATURE_CLEANUP_REQUIRES_RECONCILIATION');
    }
    // Never print raw errors, SDK responses, argv, environment or tokens.
    console.error('OWNED_FEATURE_FAILED: setup/run failed; see --help for prerequisites. No raw credential-bearing diagnostics.');
  } finally {
    if (killTimer) clearTimeout(killTimer);
    try {
      if (fixtures) {
        const cleanup = await fixtures.cleanup();
        console.log(`OWNED_FEATURE_CLEANUP ${JSON.stringify(cleanup)}`);
      }
    } catch { failed = true; console.error('OWNED_FEATURE_CLEANUP_REQUIRES_RECONCILIATION'); }
    process.off('SIGINT', int); process.off('SIGTERM', term);
  }
  return interrupted === 'SIGINT' ? 130 : interrupted === 'SIGTERM' ? 143 : failed ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) process.exitCode = await runFeatureProof();
