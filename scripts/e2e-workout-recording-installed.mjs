#!/usr/bin/env node
// Installed Form check. PREPARED ONLY: parent owns execution, native containment and cleanup.
// One existing Spark-B BrowserServer, one context/page, frozen client83 at localhost:5173.
// Never launch a browser here, relay requests, substitute auth/API, invoke workers or reset budgets.
// Acquisition/reconciliation are adapted from vendor ops/recording-worker/smoke-installed-api.mjs
// (705dbd5). Passwords, JWTs, Lambda env and signed URLs remain in controller/page RAM.
// After parent GO:
// AWS_PROFILE=aerobeat AEROBEAT_RECORDINGS_INSTALLED_READY='<exact installed CodeSha256>' \
// AEROBEAT_E2E_BROWSER_WS='<parent private WS>' AEROBEAT_E2E_BROWSER_CAMERA_Y4M='/tmp/fr2215-installed/camera.y4m' \
// AEROBEAT_E2E_DIST='../.form-recording-qa/dist-integration' AEROBEAT_E2E_PORT=45691 \
// node --import ./.tmp/qa1816c-7b31-pw162-loader.mjs scripts/e2e-workout-recording-installed.mjs --run \
//   --url http://localhost:5173/review/integration/ --out <parent case directory>
// Parent reverse-forwards native localhost:5173 to our Pico loopback:45691. No deployment.
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify, isDeepStrictEqual } from 'node:util';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { resolve, dirname, join, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';

const SHA = '1wSV+I93nXOQa+LTsABuei9mYlo+GSRDAC1/buu4ECg=';
const REVISION = '30840e79-9fb4-4b2c-a645-7c6989f7745f';
const API = 'https://api.aerobeat-workouts.com';
const POOL = 'us-east-1_5vfqfRKzQ', REGION = 'us-east-1';
const PROJECT = '__private_recording_analysis_compute__', BASE = '/v1/workout-recordings';
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = resolve(repo, '../.recordings-production-vendor');
const vendorRequire = createRequire(join(vendor, 'package.json'));
const argv = process.argv.slice(2);
function option(name) { const at = argv.indexOf(name); return at < 0 ? undefined : argv[at + 1]; }
const url = option('--url') ?? 'http://localhost:5173/review/integration/';
const slotsOnly = argv.includes('--slots-only'); // Approved library-only case; automatic analysis is not disabled.
let validArgs = true;
for (let i = 0; i < argv.length; i++) {
  if (['--run', '--slots-only'].includes(argv[i])) continue;
  if (['--url', '--out'].includes(argv[i]) && argv[i + 1] && !argv[i + 1].startsWith('--')) { i++; continue; }
  validArgs = false;
}
let approvedUrl = false;
try { const u = new URL(url); approvedUrl = u.origin === 'http://localhost:5173' && !u.username && !u.password && !u.search && !u.hash; } catch {}
if (!validArgs || !argv.includes('--run') || !option('--out') || !approvedUrl ||
    process.env.AEROBEAT_RECORDINGS_INSTALLED_READY !== SHA ||
    !process.env.AEROBEAT_E2E_BROWSER_WS || !process.env.AEROBEAT_E2E_BROWSER_CAMERA_Y4M) {
  console.error('Not run: require --run, --out, approved localhost URL, exact installed SHA and parent WS/camera environment.');
  process.exit(2);
}
const out = resolve(option('--out'));
const run = `recording-form-${Date.now()}-${randomBytes(6).toString('hex')}`;
const began = Date.now(), workDeadline = began + 1000000, cleanupDeadline = began + 1480000;
const actors = [], sessions = new Set(), jobs = new Map();
const proof = { level: 'installed', run, mode: slotsOnly ? 'slots-only' : 'full', expectedCodeSha256: SHA, checks: [], screenshots: [],
  sessions: [], jobs: [], cleanup: {}, status: 'running', pendingSubmissionSeen: { analysis: false, finalize: false },
  limits: ['Short early-ended native workouts, not a new full-duration benchmark.',
    'No purchase/physical-camera/medical or pixel-golden claim.'] };
let stage = 'preflight', store, env, beforeLedger, flagsBefore, doc, cognito, batch, s3, athletes;
let C, D, B, S, Q, singleClientId, browser, context, page, world, server;
let stopping = false, cleaning = false, pageErrorCount = 0;
process.on('SIGINT', () => { stopping = true; });
process.on('SIGTERM', () => { stopping = true; });
const check = name => { proof.checks.push(name); console.log(`PASS ${name}`); };
const hash = v => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const jobKey = (a, id, device) => hash([a.id, id, device]);
const terminal = status => ['SUCCEEDED', 'FAILED'].includes(status);
// Fixed operation names only; retain no error messages/stacks, URLs, headers or bodies.
const SAFE_STEPS = new Set(['preflight', 'native-session', 'native-end', 'finalize-response',
  'job-inventory-own', 'job-inventory-ledger', 'job-inventory-participants',
  'settlement-own', 'settlement-ledger', 'durable-media-read', 'analysis-ledger-read',
  'finalize-provider', 'analysis-provider', 'feedback-get', 'feedback-check',
  'foreign-feedback', 'foreign-playback', 'missing-side', 'slot-list', 'oldest-before-finalize',
  'ui-refresh', 'ui-ready', 'ui-read', 'native-media-read', 'same-world', 'snapshot',
  'playback-id', 'playback-select', 'playback-ready', 'playback-get', 'playback-pause',
  'library-slots', 'owner-delete', 'cleanup-reconcile', 'cleanup-provider-jobs',
  'cleanup-ledger', 'cleanup-owned-state', 'cleanup-pending', 'cleanup-account', 'cleanup-media']);
let step = 'preflight';
function failure(where, error) {
  return { stage: where, status: 'failed',
    errorType: /^[A-Za-z][A-Za-z0-9]{0,63}$/.test(error?.name ?? '') ? error.name : 'operation_failed',
    ...(SAFE_STEPS.has(step) ? { step } : {}) };
}
function remaining() {
  if (stopping && !cleaning) throw new Error('Graceful interruption');
  const left = (cleaning ? cleanupDeadline : workDeadline) - Date.now();
  if (left <= 0) throw Object.assign(new Error('Case deadline'), { name: 'TimeoutError' });
  return left;
}
async function until(label, fn, maxMs = 300000, interval = 2000) {
  const end = Date.now() + Math.min(maxMs, remaining());
  do {
    remaining();
    const value = await fn(); if (value) return value;
    await delay(Math.min(interval, Math.max(1, end - Date.now())));
  } while (Date.now() < end);
  throw Object.assign(new Error(label), { name: 'TimeoutError' });
}
async function hold(ms) {
  const end = Date.now() + ms;
  await until('real-wall-interval', () => Date.now() >= end, ms + 1000, 200);
}
async function call(method, path, actor, body, expected = 200) {
  const response = await fetch(API + path, { method, redirect: 'error',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${actor.token}` },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(Math.min(25000, remaining())) });
  const safeHttp = { method, path, status: response.status, expected };
  if (response.status !== expected) {
    await response.body?.cancel();
    throw Object.assign(new Error('API status'), { name: 'ApiStatusError', safeHttp });
  }
  try { return await response.json(); }
  catch (error) { error.safeHttp = safeHttp; throw error; }
}
async function get(table, key) {
  return (await doc.send(new D.GetCommand({ TableName: table, Key: key, ConsistentRead: true }))).Item;
}
async function query(table, name, value) {
  let cursor, rows = [];
  do {
    const r = await doc.send(new D.QueryCommand({ TableName: table, ConsistentRead: true,
      KeyConditionExpression: '#p=:p', ExpressionAttributeNames: { '#p': name },
      ExpressionAttributeValues: { ':p': value }, ExclusiveStartKey: cursor }));
    rows.push(...(r.Items ?? [])); cursor = r.LastEvaluatedKey;
  } while (cursor);
  return rows;
}
async function flags() {
  const v = (await get('aerobeat-meta', { pk: 'settings' }))?.values ?? {};
  return { email: v['notify.email.enabled'] ?? false, sms: v['notify.sms.enabled'] ?? false };
}
async function make(kind) {
  const a = { kind, email: `e2e-${run}-${kind}@aerobeat-workouts.com` }; actors.push(a);
  stage = `owned-${kind}-create`;
  const created = await cognito.send(new C.AdminCreateUserCommand({ UserPoolId: POOL, Username: a.email,
    MessageAction: 'SUPPRESS', UserAttributes: [{ Name: 'email', Value: a.email }, { Name: 'email_verified', Value: 'true' }] }));
  a.created = true; a.sub = created.User.Attributes.find(x => x.Name === 'sub')?.Value;
  const password = `Qa-${randomBytes(24).toString('hex')}9a!`;
  await cognito.send(new C.AdminSetUserPasswordCommand({ UserPoolId: POOL, Username: a.email, Password: password, Permanent: true }));
  const auth = await cognito.send(new C.InitiateAuthCommand({ ClientId: singleClientId,
    AuthFlow: 'USER_PASSWORD_AUTH', AuthParameters: { USERNAME: a.email, PASSWORD: password } }));
  a.token = auth.AuthenticationResult?.IdToken; assert.ok(a.token);
  const current = await cognito.send(new C.AdminGetUserCommand({ UserPoolId: POOL, Username: a.email }));
  const attrs = Object.fromEntries(current.UserAttributes.map(x => [x.Name, x.Value]));
  assert.ok(current.Enabled && a.sub && attrs.sub === a.sub && attrs.email === a.email && attrs.email_verified === 'true');
  assert.equal(await get('aerobeat-athletes', { athleteId: `ident#cognito:${a.sub}` }), undefined);
  assert.equal(await get('aerobeat-athletes', { athleteId: `email#${a.email}` }), undefined);
  const me = await call('GET', '/v1/me', a); a.id = me.athleteId;
  const row = await athletes.get(a.id);
  assert.ok(row && row.email === a.email && me.email === a.email && row.athleteId === a.id &&
    row.identities?.includes(`cognito:${a.sub}`) && row.tier === 'free' && Date.parse(row.createdAt) >= began - 1000);
  for (const link of [`ident#cognito:${a.sub}`, `email#${a.email}`])
    assert.equal((await get('aerobeat-athletes', { athleteId: link }))?.target, a.id);
  await athletes.setTier(a.id, 'paid'); // ONLY the fresh triple-verified owned athlete.
  assert.equal((await call('PUT', '/v1/me/age', a, { month: 1, year: 1988 })).band, 'adult');
  const paid = await call('GET', '/v1/me', a);
  assert.ok(paid.athleteId === a.id && paid.email === a.email && paid.tier === 'paid' &&
    paid.ageRequired === false && paid.friends?.ageBand === 'adult');
  return a;
}
async function observeJobs(a) {
  if (!a.id || !store) return false;
  step = 'job-inventory-own'; const own = await store.read(a.id);
  step = 'job-inventory-ledger'; const ledger = (await store.read(PROJECT)).analysisAdmission;
  step = 'job-inventory-participants';
  let pending = false;
  for (const [id, session] of Object.entries(own.sessions)) {
    sessions.add(id); a.sessionIds ??= new Set(); a.sessionIds.add(id);
    for (const [deviceId, device] of Object.entries(session.devices ?? {})) {
      if (device.cloudFinalization?.id) jobs.set(device.cloudFinalization.id, { kind: 'finalize', athleteId: a.id, sessionId: id, deviceId });
      const admitted = ledger?.jobs?.[jobKey(a, id, deviceId)];
      if (admitted?.providerId) jobs.set(admitted.providerId, { kind: 'analyze', athleteId: a.id, sessionId: id, deviceId });
      // Normal submission also persists a reservation/name before its provider ID.
      // Keep inventorying known jobs; never erase a pending or uncertain submission.
      if (admitted && !admitted.providerId) { pending = true; proof.pendingSubmissionSeen.analysis = true; }
      if (device.cloudFinalization && !device.cloudFinalization.id) { pending = true; proof.pendingSubmissionSeen.finalize = true; }
    }
  }
  return pending;
}
async function discoverCleanupJobs(a) {
  let cursor;
  do {
    const listed = await batch.send(new B.ListJobsCommand({ jobQueue: env.RECORDINGS_FINALIZE_QUEUE_ARN,
      filters: [{ name: 'AFTER_CREATED_AT', values: [String(began)] }], maxResults: 100, nextToken: cursor }));
    const ids = (listed.jobSummaryList ?? []).map(j => j.jobId);
    for (let at = 0; at < ids.length; at += 100) {
      const described = await batch.send(new B.DescribeJobsCommand({ jobs: ids.slice(at, at + 100) }));
      for (const j of described.jobs ?? []) if (j.parameters?.athleteId === a.id && j.parameters.kind === 'cleanup')
        jobs.set(j.jobId, { kind: 'cleanup', athleteId: a.id, status: j.status });
    }
    cursor = listed.nextToken;
  } while (cursor);
}
async function ownedSchedules(a) {
  const scheduler = new Q.SchedulerClient({ region: REGION, ignoreConfiguredEndpointUrls: true, maxAttempts: 1,
    requestHandler: { connectionTimeout: 10000, requestTimeout: 25000 } });
  const own = []; let cursor;
  do {
    const listed = await scheduler.send(new Q.ListSchedulesCommand({ GroupName: env.RECORDINGS_SCHEDULE_GROUP,
      NamePrefix: 'ab-rec-clean-', NextToken: cursor }));
    for (const item of listed.Schedules ?? []) {
      let schedule;
      try { schedule = await scheduler.send(new Q.GetScheduleCommand({ GroupName: env.RECORDINGS_SCHEDULE_GROUP, Name: item.Name })); }
      catch (error) { if (error.name === 'ResourceNotFoundException') continue; throw error; }
      const target = JSON.parse(schedule.Target.Input);
      if (target.Parameters?.athleteId !== a.id || target.Parameters.kind !== 'cleanup') continue;
      const dueAtMs = Date.parse(`${/^at\((.+)\)$/.exec(schedule.ScheduleExpression)?.[1]}Z`);
      assert.ok(Number.isFinite(dueAtMs)); own.push({ id: item.Name, dueAtMs, status: schedule.State });
    }
    cursor = listed.NextToken;
  } while (cursor);
  return own;
}
async function describe(id, expected) {
  const j = (await batch.send(new B.DescribeJobsCommand({ jobs: [id] }))).jobs?.[0];
  assert.ok(j && j.parameters?.athleteId === expected.athleteId && j.parameters?.kind === expected.kind &&
    j.parameters?.sessionId === expected.sessionId && j.parameters?.deviceId === expected.deviceId);
  jobs.set(id, { ...expected, status: j.status }); return j;
}
async function reconciled(a) {
  if (await observeJobs(a)) return false;
  step = 'cleanup-provider-jobs';
  for (const [id, expected] of jobs) if (expected.athleteId === a.id && !terminal((await describe(id, expected)).status)) return false;
  step = 'cleanup-ledger'; const ledger = (await store.read(PROJECT)).analysisAdmission;
  step = 'cleanup-owned-state'; const own = await store.read(a.id);
  for (const [id, session] of Object.entries(own.sessions)) for (const deviceId of Object.keys(session.devices ?? {})) {
    const admission = ledger?.jobs?.[jobKey(a, id, deviceId)]; if (admission && admission.status !== 'finished') return false;
  }
  step = 'cleanup-pending';
  return !Object.values((await store.read(PROJECT)).recordingCloudPending ?? {}).some(p => p.athleteId === a.id);
}
async function assertOwnedAccountAbsent(a) {
  assert.equal(await athletes.get(a.id), null);
  for (const link of [`ident#cognito:${a.sub}`, `email#${a.email}`])
    assert.equal(await get('aerobeat-athletes', { athleteId: link }), undefined);
}
async function deleteOwnAccount(a) {
  const removed = await call('DELETE', '/v1/me', a);
  assert.equal(removed.deleted, true); assert.ok(removed.retention);
  a.apiDeleted = true;
  await assertOwnedAccountAbsent(a);
  for (const [method, path, body] of [['GET', '/v1/me'], ['GET', '/v1/me/data'],
    ['GET', BASE], ['PUT', '/v1/me/age', { month: 1, year: 1988 }]]) {
    await call(method, path, a, body, 401); await assertOwnedAccountAbsent(a);
  }
  try { await cognito.send(new C.AdminGetUserCommand({ UserPoolId: POOL, Username: a.email })); throw new Error('User remains'); }
  catch (error) { if (error.name !== 'UserNotFoundException') throw error; }
  a.rowsRemoved = true; a.apiDeleteVerified = true;
  check(`${a.kind}-real-account-delete-original-jwt401-no-rebootstrap`);
}
async function cleanup() {
  cleaning = true;
  const errors = [], summary = { actorsCreated: actors.filter(a => a.created).length, accountsRemoved: 0,
    mediaObjectsRemaining: 0, ledgerHistoryPreserved: false };
  // Lost create/bootstrap responses: recover ONLY unique fresh owned identities.
  for (const a of actors.filter(a => !a.created)) try {
    const user = await cognito.send(new C.AdminGetUserCommand({ UserPoolId: POOL, Username: a.email }));
    const attrs = Object.fromEntries(user.UserAttributes.map(x => [x.Name, x.Value]));
    assert.ok(attrs.email === a.email && user.UserCreateDate?.getTime() >= began - 1000 && attrs.sub);
    a.created = true; a.sub = attrs.sub;
  } catch (error) { if (error.name !== 'UserNotFoundException') errors.push(failure(`create-reconciliation-${a.kind}`, error)); }
  summary.actorsCreated = actors.filter(a => a.created).length;
  for (const a of actors.filter(a => a.created && !a.id && a.sub)) try {
    const link = await get('aerobeat-athletes', { athleteId: `ident#cognito:${a.sub}` });
    if (link?.target) {
      const row = await athletes.get(link.target);
      assert.ok(row?.email === a.email && row.identities?.includes(`cognito:${a.sub}`)); a.id = row.athleteId;
    }
  } catch (error) { a.recoveryFailed = true; errors.push(failure(`owned-id-recovery-${a.kind}`, error)); }
  for (const a of actors.filter(a => a.id)) try {
    // Never erase identifiers/media while a provider submission or reservation is unresolved.
    step = 'cleanup-reconcile'; await until('owned-jobs-terminal-and-settled', () => reconciled(a));
    step = 'cleanup-owned-state';
    const ownSessionIds = [...new Set([...Object.keys((await store.read(a.id)).sessions), ...(a.sessionIds ?? [])])];
    // Use the real account deletion on success AND on failures, not trusted row erasure as proof.
    step = 'cleanup-account'; if (!a.apiDeleted) await deleteOwnAccount(a);
    step = 'cleanup-media';
    await until('owned-late-put-cleanup', async () => (await store.read(a.id)).cleanup.length === 0, 600000);
    await until('owned-scheduled-cleanup-reconciled', async () => {
      const schedules = await ownedSchedules(a);
      proof.cleanupSchedules ??= {}; proof.cleanupSchedules[a.kind] = schedules;
      if (schedules.some(s => s.dueAtMs <= Date.now() + 5000)) return false;
      await discoverCleanupJobs(a);
      for (const [id, expected] of jobs) if (expected.athleteId === a.id && !terminal((await describe(id, expected)).status)) return false;
      return true;
    }, 600000);
    // Unexpired abandoned-upload schedules are unavoidable 24h self-deleting backstops.
    // Report them separately; never remove them early or call them media/account leaks.
    for (const id of ownSessionIds) {
      const r = await s3.send(new S.ListObjectsV2Command({ Bucket: env.RECORDINGS_BUCKET,
        Prefix: `workout-recordings/${id}/`, MaxKeys: 1 }));
      summary.mediaObjectsRemaining += r.KeyCount ?? 0; assert.equal(r.KeyCount ?? 0, 0);
    }
    await assertOwnedAccountAbsent(a);
    for (const pk of [`ath#${a.id}`, `moderation#${a.id}`, `ref#${a.id}`])
      assert.equal((await query('aerobeat-social', 'pk', pk)).length, 0);
    assert.equal((await query('aerobeat-activity', 'athleteId', a.id)).length, 0);
  } catch (error) { errors.push(failure(`owned-cleanup-${a.kind}`, error)); }
  for (const a of actors.filter(a => a.created)) try {
    // Leave a recoverable identity when owned rows/jobs remain. No foreign fallback deletion.
    if (a.recoveryFailed || (a.id && !a.rowsRemoved)) continue;
    if (!a.apiDeleted) await cognito.send(new C.AdminDeleteUserCommand({ UserPoolId: POOL, Username: a.email }));
    try { await cognito.send(new C.AdminGetUserCommand({ UserPoolId: POOL, Username: a.email })); throw new Error('User remains'); }
    catch (error) { if (error.name !== 'UserNotFoundException') throw error; }
    summary.accountsRemoved++;
  } catch (error) { errors.push(failure(`cognito-cleanup-${a.kind}`, error)); }
  if (beforeLedger && store) try {
    const after = (await store.read(PROJECT)).analysisAdmission;
    for (const [key, value] of Object.entries(beforeLedger.jobs ?? {})) {
      assert.ok(after?.jobs?.[key]);
      if (value.status === 'finished') assert.ok(isDeepStrictEqual(after.jobs[key], value));
    }
    for (const [month, value] of Object.entries(beforeLedger.months ?? {})) assert.ok(after.months[month].charged >= value.charged);
    summary.ledgerHistoryPreserved = true;
  } catch (error) { errors.push(failure('ledger-history', error)); }
  if (flagsBefore) try { assert.deepEqual(await flags(), flagsBefore); }
  catch (error) { errors.push(failure('delivery-flags', error)); }
  summary.errors = errors; proof.cleanup = summary;
  if (summary.accountsRemoved !== summary.actorsCreated || errors.length) throw new Error('Cleanup incomplete');
}

// Existing integration static server's CSP/MIME contract, with only C4's installed
// private-recording bucket added to connect-src/media-src. No API/media/auth relay.
const FIXED_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; font-src 'self'; connect-src 'self' blob: data: https://api.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://api.aerobeat-workouts.com https://aerobeat-workouts.auth.us-east-1.amazoncognito.com https://aerobeat-charts-843645575621.s3.amazonaws.com https://aerobeat-charts-843645575621.s3.us-east-1.amazonaws.com https://cdn.jsdelivr.net https://storage.googleapis.com https://aerobeat-recordings-843645575621.s3.amazonaws.com https://aerobeat-recordings-843645575621.s3.us-east-1.amazonaws.com; media-src 'self' blob: https://cfcdn.beatsaver.com https://r2cdn.beatsaver.com https://aerobeat-recordings-843645575621.s3.amazonaws.com https://aerobeat-recordings-843645575621.s3.us-east-1.amazonaws.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.ply': 'application/octet-stream', '.task': 'application/octet-stream', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2' };
async function startFrozenServer() {
  const root = resolve(repo, process.env.AEROBEAT_E2E_DIST ?? '../.form-recording-qa/dist-integration');
  await readFile(join(root, 'integration.html')); // missing frozen artifact fails BEFORE actors
  const port = Number(process.env.AEROBEAT_E2E_PORT ?? 45691);
  assert.ok(Number.isInteger(port) && port > 0 && port < 65536);
  const local = http.createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url ?? '/', 'http://local');
      const rel = decodeURIComponent(pathname.replace(/^\/review\/integration\//u, ''));
      const file = resolve(root, rel === '' || rel === 'index.html' ? 'integration.html' : rel);
      if (!pathname.startsWith('/review/integration/') || !file.startsWith(root + sep)) {
        res.writeHead(404); res.end(); return;
      }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
        'content-security-policy': FIXED_CSP, 'cache-control': 'no-cache' }); res.end(body);
    } catch { res.writeHead(404, { 'content-security-policy': FIXED_CSP }); res.end(); }
  });
  await new Promise((resolve, reject) => {
    local.once('error', reject);
    local.listen(port, '127.0.0.1', () => { local.off('error', reject); resolve(); });
  });
  return local;
}

// Passive native-encoder observation only: no camera, blob, timestamp or recorder method replacement.
function observeMedia() {
  window.__installedMedia = [];
  const Native = window.MediaRecorder;
  window.MediaRecorder = new Proxy(Native, { construct(Target, args) {
    const recorder = Reflect.construct(Target, args);
    const record = { audioTracks: recorder.stream.getAudioTracks().length,
      videoTracks: recorder.stream.getVideoTracks().length, starts: 0, stops: 0, bytes: 0, chunks: 0,
      startTrusted: false, stopTrusted: false };
    window.__installedMedia.push(record);
    recorder.addEventListener('start', e => { record.starts++; record.startTrusted = e.isTrusted; });
    recorder.addEventListener('stop', e => { record.stops++; record.stopTrusted = e.isTrusted; });
    recorder.addEventListener('dataavailable', e => { record.chunks++; record.bytes += e.data.size; });
    return recorder;
  } });
}
const route = name => until(`route-${name}`, () => page.evaluate(name => window.__integration?.round5.route === name, name), 30000, 200);
async function select(key) {
  await until(`target-${key}`, () => page.evaluate(key => {
    const x = window.__integration, p = [...(x?.round5.kit?.items ?? [])]
      .find(p => p.key === key && p.alive && !p.removing && !p.hidden);
    return Boolean(p && p.show >= .99 && p.want === 1 && !p.disabled && p.target?.live && !x.menu.moving);
  }, key), 30000, 200);
  const point = await page.evaluate(key => {
    const x = window.__integration, m = x.menu, p = [...x.round5.kit.items]
      .find(p => p.key === key && p.alive && !p.removing && !p.hidden);
    const canvas = m.app.graphicsDevice.canvas, rect = canvas.getBoundingClientRect();
    const pt = m.context.camera.camera.worldToScreen(p.root.getPosition()), hit = m.hands.targetsOnScreen()[p.id];
    return { x: rect.left + pt.x * rect.width / canvas.width, y: rect.top + pt.y * rect.height / canvas.height,
      inside: Boolean(hit && pt.x >= hit.left && pt.x <= hit.right && pt.y >= hit.top && pt.y <= hit.bottom) };
  }, key);
  assert.ok(point.inside && point.x > 0 && point.x < 1600 && point.y > 0 && point.y < 1000);
  await page.mouse.click(point.x, point.y, { delay: 80 }); await hold(350);
}
async function openForm() {
  await route('home'); await select('strip-settings'); await route('settings');
  await select('settings-more'); await route('more'); await select('more-workout-recording'); await route('workout-recording');
}
async function shot(name) {
  const path = join(out, `${name}.png`); await page.screenshot({ path }); proof.screenshots.push(`${name}.png`);
}
async function sameWorld() {
  assert.ok(await page.evaluate(b => {
    const x = window.__integration, m = x.menu;
    return m.app === b.app && m.context.camera === b.camera && m.rig === b.rig &&
      m.app.root === b.root && m.theme === b.theme && x.game === b.game;
  }, world));
}
async function nativePlayback(id) {
  step = 'playback-id';
  assert.equal(await page.evaluate(() => window.__integration.workoutRecording.recordingId), id);
  step = 'playback-select'; await select('recording-front');
  step = 'playback-ready';
  await until('native-private-video-ready-playing', () => page.evaluate(() => {
    const x = window.__integration, root = x.menu.app.root.findByName('workout-private-video');
    const video = root?.render?.meshInstances?.[0]?.material?.emissiveMap?.getSource?.();
    return Boolean(x.workoutRecording.playback && video && !video.srcObject && video.readyState >= 2 &&
      video.videoWidth > 0 && !video.paused && video.currentTime > .1);
  }), 30000, 200);
  step = 'playback-get';
  const result = await page.evaluate(async () => {
    const root = window.__integration.menu.app.root.findByName('workout-private-video');
    const video = root.render.meshInstances[0].material.emissiveMap.getSource();
    const response = await fetch(video.currentSrc, { redirect: 'error', signal: AbortSignal.timeout(25000) });
    const bytes = (await response.arrayBuffer()).byteLength; // stays native, never crosses Playwright control
    return { status: response.status, bytes, width: video.videoWidth, height: video.videoHeight,
      readyState: video.readyState, currentTime: video.currentTime };
  });
  assert.equal(result.status, 200); assert.ok(result.bytes > 0);
  step = 'playback-pause'; await select('recording-video-pause');
  return result;
}
// Passive, fixed-field view projection only: viewState can be Feedback-projected,
// NOT raw controller state. No app callbacks/hooks or internal target.live access.
async function recBoundarySnapshot(index, ownedId) {
  const unavailable = { unavailable: true };
  let timer;
  try {
    const budget = Math.min(500, Math.max(0, workDeadline - Date.now()));
    if (!budget) return unavailable;
    timer = new AbortController();
    return await Promise.race([page.evaluate(({ index, ownedId }) => {
      const x = window.__integration, view = x?.workoutRecording, menu = x?.menu;
      const targets = menu?.hands?.targets ?? [];
      const isRec = t => typeof t?.name === 'string' && t.name.startsWith('workout-recording-status#');
      const target = targets.find(t => isRec(t) && !t.disabled && t.entity?.enabled) ?? targets.find(isRec);
      let inside = null;
      if (target?.entity && menu?.context?.camera?.camera) try {
        const point = menu.context.camera.camera.worldToScreen(target.entity.getPosition());
        const hit = menu.hands.targetsOnScreen()[target.name];
        inside = Boolean(hit && point.x >= hit.left && point.x <= hit.right && point.y >= hit.top && point.y <= hit.bottom);
      } catch { /* Geometry unavailable, not proof of an outside click. */ }
      const bool = value => typeof value === 'boolean' ? value : null;
      const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
      const owned = typeof ownedId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ownedId);
      const states = ['idle', 'ready', 'scheduled', 'recording', 'paused', 'saving', 'saved', 'ended',
        'failed', 'disposed', 'uploading', 'processing', 'partial', 'unavailable'];
      const errors = ['account_required', 'start_too_late', 'camera_start_failed', 'missing_start_time',
        'camera_resume_failed', 'heartbeat_failed', 'camera_enable_failed', 'playlist_start_failed',
        'playlist_end_failed', 'device_lost', 'upload_backpressure', 'upload_failed', 'capacity_limit',
        'finalize_failed', 'camera_arm_failed', 'encoder_start_failed', 'encoder_stopped',
        'encoder_error', 'encoder_stop_timeout', 'encoder_stop_failed',
        'encoder_pause_failed', 'encoder_resume_failed'];
      const media = window.__installedMedia?.[index];
      return { unavailable: false,
        recordingId: owned && view?.recordingId === ownedId ? ownedId : null,
        recordingIdMatchesOwned: Boolean(owned && view?.recordingId === ownedId),
        viewState: states.includes(view?.state) ? view.state : null,
        errorCode: view?.errorCode == null ? null : errors.includes(view.errorCode) ? view.errorCode : 'other',
        cameraMode: ['play-front', 'front-only', 'side-only'].includes(view?.cameraMode) ? view.cameraMode : null,
        cameraArmed: bool(view?.cameraArmed), menuMoving: bool(menu?.moving),
        feedbackRoute: x?.round5?.route === 'workout-feedback', targetPresent: Boolean(target),
        targetDisabled: bool(target?.disabled), targetEntityEnabled: bool(target?.entity?.enabled), targetInside: inside,
        native: media ? { starts: count(media.starts), stops: count(media.stops), chunks: count(media.chunks),
          bytes: count(media.bytes), startTrusted: bool(media.startTrusted), stopTrusted: bool(media.stopTrusted) } : null };
    }, { index, ownedId }), delay(budget, unavailable, { signal: timer.signal, ref: false })]);
  } catch { return unavailable; }
  finally { timer?.abort(); }
}
async function endNative(index, recBoundary) {
  step = 'native-end';
  if (!slotsOnly && index === 0) {
    await select('hud-pause');
    await until('actual-paused-player', () => page.evaluate(() => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual'), 10000, 200);
    await select('pause-quit');
  } else {
    const pt = await page.evaluate(() => {
      const m = window.__integration.menu;
      const t = m.hands.targets.find(t => t.name.startsWith('workout-recording-status#') && !t.disabled && t.entity.enabled);
      if (!t) return null;
      const canvas = m.app.graphicsDevice.canvas, rect = canvas.getBoundingClientRect();
      const point = m.context.camera.camera.worldToScreen(t.entity.getPosition()), hit = m.hands.targetsOnScreen()[t.name];
      return { x: rect.left + point.x * rect.width / canvas.width, y: rect.top + point.y * rect.height / canvas.height,
        inside: Boolean(hit && point.x >= hit.left && point.x <= hit.right && point.y >= hit.top && point.y <= hit.bottom) };
    });
    assert.ok(pt?.inside); await page.mouse.click(pt.x, pt.y, { delay: 80 });
    if (recBoundary) recBoundary.after = { ...await recBoundarySnapshot(index, recBoundary.ownedRecordingId),
      endRequestSeen: recBoundary.endObservation.requestSeen, endResponseStatus: recBoundary.endObservation.responseStatus };
  }
  await route('workout-feedback'); await sameWorld();
}
async function save(owner, foreign, index, saved) {
  stage = `native-workout-${index + 1}`; step = 'native-session'; console.log(`START native-workout-${index + 1}`);
  if (index) { await select('recording-back'); await openForm(); }
  await select('recording-enable');
  await until('explicit-consent-armed-not-started', () => page.evaluate(index => {
    const s = window.__integration.workoutRecording, r = window.__installedMedia[index];
    return s.cameraArmed && s.cameraMode === 'play-front' && !s.cameraOnly && s.cameras.some(c => c.status === 'ready') &&
      r && r.starts === 0 && r.audioTracks === 0 && r.videoTracks === 1;
  }, index), 30000, 200);
  if (!index) await shot('armed-silent-front');
  // Observe actual finalize response, without delaying it or routing/substituting a request.
  let finalizeResolve, ownedRecordingId = null, ownedEndRequest = null, recBoundary;
  const usesRec = slotsOnly || index !== 0;
  // The actual client SDK posts /sessions/{ownedId}/end; no body inspection is needed.
  // Null status means no response observed within this save's window, NOT no eventual response.
  const endObservation = { requestSeen: false, responseStatus: null, windowClosed: false, unavailable: false };
  const observeEndRequest = request => {
    if (!usesRec || !ownedRecordingId) return;
    try {
      if (request.method() !== 'POST' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ownedRecordingId)) return;
      const u = new URL(request.url()); // Classification in RAM only; never persist URL/headers/body.
      if (u.origin === API && !u.username && !u.password && !u.search && !u.hash &&
          u.pathname === `${BASE}/sessions/${ownedRecordingId}/end`) {
        ownedEndRequest = request; endObservation.requestSeen = true;
      }
    } catch { endObservation.unavailable = true; }
  };
  const finalized = new Promise(resolve => { finalizeResolve = resolve; });
  const observeFinalize = response => {
    if (ownedEndRequest) try {
      if (response.request() === ownedEndRequest) {
        const status = response.status();
        if (Number.isInteger(status) && status >= 100 && status <= 599) endObservation.responseStatus = status;
        else endObservation.unavailable = true;
      }
    } catch { endObservation.unavailable = true; }
    try { const u = new URL(response.url());
      if (u.origin === API && /\/devices\/[^/]+\/finalize$/.test(u.pathname) && response.status() === 200) finalizeResolve(true);
    } catch {} // No URLs/messages are retained.
  };
  page.on('request', observeEndRequest);
  page.on('response', observeFinalize);
  try {
    await select('recording-play');
    await until('actual-scheduled-native-start-and-full-playlist', () => page.evaluate(index => {
      const x = window.__integration, r = window.__installedMedia[index];
      return r?.starts === 1 && r.startTrusted && x.workoutRecording.state === 'recording' &&
        x.state.run?.purpose === 'play' && x.state.run.fullPlaylist === true && x.state.run.queue.length > 0;
    }, index), 150000, 200);
    const id = await page.evaluate(() => window.__integration.workoutRecording.recordingId);
    assert.ok(typeof id === 'string' && id && !sessions.has(id));
    ownedRecordingId = id; // End classification starts only once this save owns its actual ID.
    sessions.add(id); owner.sessionIds ??= new Set(); owner.sessionIds.add(id);
    if (!slotsOnly && !index) {
      await until('genuine-CV-calibration-playing', () => page.evaluate(() => {
        const g = window.__integration.game.graph;
        return g.cv.getStatus().poseFrameCount > 3 && g.gameplay.getSnapshot().session?.state === 'playing';
      }), 150000, 200);
      await shot('first-real-playing'); await hold(30000);
      assert.equal(await page.evaluate(() => window.__integration.game.graph.gameplay.getSnapshot().session?.state), 'playing');
    } else await hold(4000);
    if (index === 3) {
      step = 'oldest-before-finalize';
      assert.deepEqual((await call('GET', BASE, owner)).slots.map(s => s.id), saved);
      const own = await store.read(owner.id); assert.ok(!own.sessions[id].committed);
      assert.equal(own.sessions[id].replacesId, saved[0]);
      // Observe the old durable slot before real End/finalization. A fast worker is allowed
      // to commit immediately after dispatch; do not invent an upload/worker hold to catch it.
      const grant = await call('GET', `${BASE}/${saved[0]}/playback?view=front`, owner);
      const old = await page.evaluate(async url => {
        const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(25000) });
        return { status: r.status, bytes: (await r.arrayBuffer()).byteLength };
      }, grant.url);
      assert.ok(old.status === 200 && old.bytes > 0); check('fourth-pending-oldest-readable-before-finalization');
    }
    if (usesRec) {
      recBoundary = { ownedRecordingId: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : null,
        before: { ...await recBoundarySnapshot(index, id), endRequestSeen: endObservation.requestSeen,
          endResponseStatus: endObservation.responseStatus }, endObservation };
      (proof.recBoundaries ??= []).push(recBoundary); // At most four saves; no per-poll/event timeline.
    }
    try {
      await endNative(index, recBoundary); // Existing geometry, click, route timeout and assertions are unchanged.
    } catch (error) {
      if (recBoundary) {
        recBoundary.failure = { ...await recBoundarySnapshot(index, id),
          endRequestSeen: endObservation.requestSeen, endResponseStatus: endObservation.responseStatus };
        recBoundary.failureScreenshotCaptured = false;
        const timeout = Math.min(3000, Math.max(0, workDeadline - Date.now()));
        if (timeout > 0) try {
          const name = `workout-${index + 1}-rec-boundary-failure.png`;
          await page.screenshot({ path: join(out, name), timeout });
          proof.screenshots.push(name); recBoundary.failureScreenshotCaptured = true;
        } catch { /* A diagnostic failure must never replace the original End failure. */ }
      }
      throw error;
    }
    let dispatched = false; finalized.then(() => { dispatched = true; });
    step = 'finalize-response'; await until('actual-finalize-dispatch-response', () => dispatched, 60000, 100);
    step = 'snapshot'; await shot(`workout-${index + 1}-feedback-saving`);
    await until(slotsOnly ? 'durable-finalized-video' : 'connected-finalize-analysis-and-settlement', async () => {
      const pending = await observeJobs(owner);
      step = 'settlement-own'; const own = await store.read(owner.id), s = own.sessions[id];
      const camera = Object.entries(s?.devices ?? {}).find(([, d]) => d.role === 'front' && d.kind === 'player');
      if (!camera) return false;
      // Library-only acceptance does not wait for automatic model work. Cleanup still
      // reconciles every pending submission, provider job and reservation before deletion.
      if (slotsOnly) return s.committed && camera[1].finalized && Boolean(camera[1].videoKey);
      if (pending) return false;
      step = 'settlement-ledger';
      const admission = (await store.read(PROJECT)).analysisAdmission?.jobs?.[jobKey(owner, id, camera[0])];
      return s.committed && camera[1].analysisCompleted && admission?.status === 'finished';
    }, 300000);
    step = 'durable-media-read'; const own = await store.read(owner.id), session = own.sessions[id];
    const cameras = Object.entries(session.devices).filter(([, d]) => d.role === 'front' && d.kind === 'player');
    assert.equal(cameras.length, 1);
    const [deviceId, camera] = cameras[0];
    step = 'analysis-ledger-read';
    const admission = (await store.read(PROJECT)).analysisAdmission?.jobs?.[jobKey(owner, id, deviceId)];
    step = 'finalize-provider';
    let fj;
    await until('finalize-provider-terminal', async () => {
      fj = await describe(camera.cloudFinalization.id, { kind: 'finalize', athleteId: owner.id, sessionId: id, deviceId });
      return terminal(fj.status);
    }, 300000);
    assert.equal(fj.status, 'SUCCEEDED');
    let aj;
    if (admission?.providerId) {
      step = 'analysis-provider';
      aj = await describe(admission.providerId, { kind: 'analyze', athleteId: owner.id, sessionId: id, deviceId });
    }
    if (!slotsOnly) {
      assert.equal(aj?.status, 'SUCCEEDED');
      assert.ok(admission.chargedMicrousd > 0 && admission.chargedMicrousd <= admission.reserved);
      assert.ok(['ready', 'partial', 'insufficient_visibility'].includes(camera.analysis.status));
    }
    assert.equal(session.reason, 'early_end'); assert.ok(camera.finalized && camera.videoKey);
    step = 'feedback-get'; const feedback = await call('GET', `${BASE}/${id}`, owner);
    step = 'feedback-check';
    assert.equal(feedback.cameraCount, 1);
    assert.ok(feedback.views.some(v => v.view === 'front' && ['complete', 'partial'].includes(v.state)));
    if (!slotsOnly) {
      assert.ok(['ready', 'partial', 'insufficient_visibility'].includes(feedback.analysis.status));
      assert.equal(feedback.analysis.version, 'modest2d-v2');
      assert.ok(feedback.analysis.views.some(v => v.view === 'front' && v.schemaVersion === 1 &&
        v.metricVersion === 'modest2d-v2' && typeof v.modelVersion === 'string' && v.modelVersion.length > 0));
      for (const observation of feedback.analysis.observations ?? [])
        assert.ok(Number.isFinite(observation.confidence) && observation.confidence >= 0 && observation.confidence <= 1);
    }
    step = 'foreign-feedback'; await call('GET', `${BASE}/${id}`, foreign, undefined, 404);
    step = 'foreign-playback'; await call('GET', `${BASE}/${id}/playback?view=front`, foreign, undefined, 404);
    step = 'missing-side'; await call('GET', `${BASE}/${id}/playback?view=side`, owner, undefined, 404);
    step = 'slot-list'; saved.push(id);
    if (saved.length > 3) { const replaced = saved.shift(); await call('GET', `${BASE}/${replaced}/playback?view=front`, owner, undefined, 404); }
    const list = await call('GET', BASE, owner); assert.equal(list.limit, 3);
    assert.deepEqual(list.slots.map(s => s.id), saved);
    step = 'ui-refresh'; await select('recording-refresh');
    step = 'ui-ready';
    await until('real-feedback-front-and-library-slots', () => page.evaluate(({ saved, slotsOnly }) => {
      const s = window.__integration.workoutRecording;
      return s.frontAvailable && !s.sideAvailable && !s.busy && (slotsOnly || !['uploading', 'processing'].includes(s.state)) &&
        JSON.stringify(s.slots.map(s => s.id)) === JSON.stringify(saved);
    }, { saved, slotsOnly }), 30000, 200);
    step = 'ui-read';
    const ui = await page.evaluate(() => {
      const s = window.__integration.workoutRecording;
      return { state: s.state, status: s.status, observations: s.observations.length, slots: s.slots.map(s => s.id) };
    });
    if (!slotsOnly && (feedback.analysis.observations ?? []).some(o => ['lean', 'guard', 'relativeHandActivity', 'armBalance'].includes(o.metric)))
      assert.ok(ui.observations > 0, 'actual measured analysis must reach native Feedback');
    step = 'native-media-read'; const media = await page.evaluate(index => window.__installedMedia[index], index);
    assert.ok(media.starts === 1 && media.stops === 1 && media.startTrusted && media.stopTrusted &&
      media.audioTracks === 0 && media.videoTracks === 1 && media.bytes > 0 && media.chunks > 0);
    const playback = await nativePlayback(id);
    step = 'snapshot'; await shot(`workout-${index + 1}-feedback-private-playback`);
    step = 'same-world'; await sameWorld();
    proof.sessions.push({ id, deviceId, state: session.state, reason: session.reason, media, playback, ui,
      analysis: { required: !slotsOnly, completed: camera.analysisCompleted === true,
        status: feedback.analysis?.status ?? 'not_reported', version: feedback.analysis?.version ?? null,
        views: (feedback.analysis?.views ?? []).map(v => ({ view: v.view, schemaVersion: v.schemaVersion,
          metricVersion: v.metricVersion, modelVersion: v.modelVersion, sampling: v.sampling })),
        observations: feedback.analysis?.observations?.length ?? 0,
        admissionStatus: admission?.status ?? 'not_observed', providerStatus: aj?.status ?? 'not_observed',
        ...(admission?.status === 'finished' ? { chargedMicrousd: admission.chargedMicrousd } : {}) },
      finalizeJobId: fj.jobId, analysisJobId: aj?.jobId ?? null });
    check(slotsOnly ? `native-workout-${index + 1}-silent-save-owner-playback-foreign404`
      : `native-workout-${index + 1}-silent-save-connected-analysis-owner-playback-foreign404`);
  } finally {
    page.off('request', observeEndRequest); page.off('response', observeFinalize);
    endObservation.windowClosed = true; // Detached before outer context/account cleanup, even on failure.
  }
}

try {
  assert.equal(Number(process.versions.node.split('.')[0]), 22);
  process.env.AWS_PROFILE = 'aerobeat'; process.env.AWS_REGION = REGION;
  await mkdir(out, { recursive: true, mode: 0o700 });
  stage = 'frozen-static-server'; server = await startFrozenServer();
  stage = 'installed-preflight';
  [C, D, B, S, Q] = await Promise.all(['@aws-sdk/client-cognito-identity-provider', '@aws-sdk/lib-dynamodb',
    '@aws-sdk/client-batch', '@aws-sdk/client-s3', '@aws-sdk/client-scheduler'].map(name => import(pathToFileURL(vendorRequire.resolve(name)).href)));
  // Read only; never print full Lambda env, credentials or capabilities.
  const { stdout } = await promisify(execFile)('aws', ['lambda', 'get-function-configuration',
    '--function-name', 'aerobeat-api', '--profile', 'aerobeat', '--region', REGION, '--output', 'json'],
  { encoding: 'utf8', timeout: 30000, env: { ...process.env, AWS_PAGER: '' } });
  const installed = JSON.parse(stdout);
  assert.ok(installed.CodeSha256 === SHA && installed.RevisionId === REVISION && installed.State === 'Active' &&
    installed.LastUpdateStatus === 'Successful' && installed.Runtime === 'nodejs22.x');
  env = installed.Environment?.Variables;
  assert.ok(env?.USER_POOL_ID === POOL && env.USER_POOL_CLIENT_ID && env.RECORDINGS_BUCKET === 'aerobeat-recordings-843645575621');
  proof.installed = { codeSha256: installed.CodeSha256, revision: installed.RevisionId };
  const { DynamoDBClient } = await import(pathToFileURL(vendorRequire.resolve('@aws-sdk/client-dynamodb')).href);
  const config = { region: REGION, ignoreConfiguredEndpointUrls: true, maxAttempts: 1,
    requestHandler: { connectionTimeout: 10000, requestTimeout: 25000 } };
  doc = D.DynamoDBDocumentClient.from(new DynamoDBClient(config));
  cognito = new C.CognitoIdentityProviderClient(config); batch = new B.BatchClient(config); s3 = new S.S3Client(config);
  const { createDynamoAthleteStore } = await import(pathToFileURL(join(vendor, 'src/index.js')).href);
  const { createS3WorkoutRecordingStore } = await import(pathToFileURL(join(vendor, 'src/workout-recording-storage.js')).href);
  athletes = createDynamoAthleteStore({ table: 'aerobeat-athletes', doc });
  store = createS3WorkoutRecordingStore({ bucket: env.RECORDINGS_BUCKET, client: s3, prefix: env.RECORDINGS_STATE_PREFIX ?? 'workout-recording-state/' });
  flagsBefore = await flags(); assert.ok(!flagsBefore.email && !flagsBefore.sms);
  beforeLedger = structuredClone((await store.read(PROJECT)).analysisAdmission ?? { jobs: {}, months: {} });
  assert.ok(!beforeLedger.active && !beforeLedger.overrun);
  const balance = beforeLedger.months[new Date().toISOString().slice(0, 7)];
  assert.ok((balance?.charged ?? 0) + (balance?.reserved ?? 0) + 4 * 28 * 7200 <= 10000000);
  for (const id of [...new Set(String(env.USER_POOL_CLIENT_ID).split(';').map(id => id.trim()).filter(Boolean))]) {
    const client = (await cognito.send(new C.DescribeUserPoolClientCommand({ UserPoolId: POOL, ClientId: id }))).UserPoolClient;
    if (!client.ClientSecret && client.ExplicitAuthFlows?.includes('ALLOW_USER_PASSWORD_AUTH')) { singleClientId = id; break; }
  }
  assert.ok(singleClientId); check('installed-exact-sha-revision-existing-budget-password-client-before-actors');
  const { chromium } = await import('playwright');
  browser = await chromium.connect(process.env.AEROBEAT_E2E_BROWSER_WS, { timeout: 30000 });
  assert.equal(browser.contexts().length, 0);
  const cdp = await browser.newBrowserCDPSession();
  try {
    const { arguments: args } = await cdp.send('Browser.getBrowserCommandLine');
    assert.ok(args.includes('--use-fake-device-for-media-stream') && args.includes('--use-fake-ui-for-media-stream') &&
      args.includes(`--use-file-for-fake-video-capture=${process.env.AEROBEAT_E2E_BROWSER_CAMERA_Y4M}`));
  } finally { await cdp.detach(); }
  stage = 'owned-actors';
  const owner = await make('owner'), foreign = await make('foreign');
  // Existing real setup APIs, not a response substitute or store injection. No upload/purchase claim.
  const profile = await call('PUT', '/v1/friends/me', owner, { handle: `Form${randomBytes(5).toString('hex')}` });
  assert.ok(profile.handle);
  assert.ok((await call('PUT', '/v1/me/rights', owner, { accepted: true })).rightsAcceptedAt);
  check('two-new-genuine-owned-adult-pro-actors-real-owner-onboarding');
  context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, permissions: ['camera'] });
  page = await context.newPage(); page.setDefaultTimeout(30000); page.setDefaultNavigationTimeout(90000);
  page.on('pageerror', () => { pageErrorCount++; });
  await page.addInitScript(observeMedia);
  stage = 'native-setup';
  assert.ok((await page.goto(url, { waitUntil: 'load' })).ok());
  await until('actual-built-setup', () => page.evaluate(() => Boolean(window.__integration?.round5?.kit && window.__integration.game.graph)), 90000, 200);
  world = await page.evaluateHandle(() => {
    const x = window.__integration, m = x.menu;
    return { app: m.app, camera: m.context.camera, rig: m.rig, root: m.app.root, theme: m.theme, game: x.game };
  });
  proof.build = await page.evaluate(() => window.__integration.build);
  await route('setup'); await select('setup-webcam'); await route('setup-webcam'); await select('allow-camera');
  await until('real-camera-CV-frames', () => page.evaluate(() => {
    const c = window.__integration.camera; return Boolean(c?.session && c.video?.readyState >= 2 && c.session.cv.getStatus().poseFrameCount > 3);
  }), 120000, 200);
  if (!await page.evaluate(() => window.__integration.round5.route === 'home')) await select('camera-continue');
  await route('home');
  assert.equal(await page.evaluate(token => window.__integration.setApiToken(token), owner.token), 'paid');
  assert.ok(await page.evaluate(id => {
    const x = window.__integration;
    return x.auth.athlete?.athleteId === id && !x.kitHost?.open && !x.setup.ageOpen && !x.setup.handleOpen && !x.setup.rightsOpen;
  }, owner.id));
  await openForm();
  const saved = [];
  for (let index = 0; index < 4; index++) await save(owner, foreign, index, saved);
  assert.equal(saved.length, 3); check('three-slots-durable-fourth-replacement');
  // Do not delete owned rows/media while automatic analysis is still unresolved.
  // This is cleanup reconciliation, not a model-success or analysis benchmark gate.
  if (slotsOnly) await until('owned-jobs-terminal-and-settled', () => reconciled(owner));
  step = 'library-slots'; await select('recording-back'); await openForm();
  await until('actual-three-library-slot-buttons', () => page.evaluate(saved => {
    const x = window.__integration;
    return Boolean(x.workoutRecording.replacesLabel) && JSON.stringify(x.workoutRecording.slots.map(s => s.id)) === JSON.stringify(saved) && [0, 1, 2].every(i =>
      [...x.round5.kit.items].some(p => p.key === `recording-slot-${i}` && p.alive && !p.removing && !p.hidden && !p.disabled));
  }, saved), 30000, 200);
  await shot('library-three-slots-next-replaces-oldest');
  await select('recording-slot-2'); await route('workout-feedback');
  step = 'owner-delete'; await select('recording-delete');
  await until('native-delete-slot-and-private-playback', async () => {
    const slots = (await call('GET', BASE, owner)).slots.map(s => s.id);
    return JSON.stringify(slots) === JSON.stringify(saved.slice(0, -1));
  }, 30000);
  await call('GET', `${BASE}/${saved[2]}/playback?view=front`, owner, undefined, 404);
  await shot('feedback-owner-delete');
  check('native-library-slots-and-owner-delete-playback404');
  assert.equal(pageErrorCount, 0); await sameWorld();
  proof.status = 'passed';
} catch (error) {
  proof.failure = failure(stage, error); proof.status = 'failed';
} finally {
  // Dispose only our page/context. Browser.close disconnects from the parent-owned BrowserServer.
  // Close capture before API cleanup so failed/abandoned native sessions cannot keep uploading.
  try { await context?.close(); } catch (error) { proof.browserCleanupFailure = failure('context-close', error); proof.status = 'failed'; }
  try { await browser?.close(); } catch (error) { proof.browserDisconnectFailure = failure('browser-disconnect', error); proof.status = 'failed'; }
  try {
    if (server) await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve()); server.closeAllConnections();
    });
  } catch (error) { proof.staticServerCleanupFailure = failure('static-server-close', error); proof.status = 'failed'; }
  try { if (doc) await cleanup(); } catch (error) { proof.cleanupFailure = failure('cleanup', error); proof.status = 'failed'; }
  proof.actors = actors.map(a => ({ kind: a.kind, athleteId: a.id, sub: a.sub,
    status: a.rowsRemoved ? 'owned-rows-removed' : a.created ? 'created-see-cleanup' : 'creation-unconfirmed',
    accountApiDelete: a.apiDeleteVerified ? 'verified' : 'not-verified' }));
  proof.jobs = [...jobs].map(([id, j]) => ({ id, kind: j.kind, sessionId: j.sessionId, status: j.status ?? 'unknown' }));
  proof.ownedSessionIds = [...sessions]; proof.pageErrorCount = pageErrorCount;
  proof.finishedAt = new Date().toISOString();
  await mkdir(out, { recursive: true, mode: 0o700 });
  await writeFile(join(out, 'results.json'), JSON.stringify(proof, null, 2) + '\n', { mode: 0o600 });
  console.log(JSON.stringify({ status: proof.status, checks: proof.checks.length, sessions: sessions.size,
    accountsRemoved: proof.cleanup.accountsRemoved ?? 0, cleanupErrors: proof.cleanup.errors?.length ?? 0 }));
  process.exitCode = proof.status === 'passed' ? 0 : 1;
}
