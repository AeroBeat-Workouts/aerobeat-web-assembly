// Source-only checks: never import or execute the installed runner's entry point.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { resolve, join, extname, sep } from 'node:path';

const source = readFileSync(new URL('../scripts/e2e-workout-recording-installed.mjs', import.meta.url), 'utf8');
function between(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `actual helper boundary: ${start}`);
  return source.slice(a, b);
}
function projectFailure(step, error, stage = 'native-workout-2') {
  const context = vm.createContext({ selectedStep: step });
  return vm.runInContext(`(() => { ${between('const SAFE_STEPS =', 'function remaining()')}
    step = selectedStep; return failure; })()`, context)(stage, error);
}

test('frozen static handler uses supplied root/loopback port, MIME and private-video CSP without API relay', async () => {
  let handler, listening; const reads = [];
  const local = { once() {}, off() {}, listen(port, host, ready) { listening = { port, host }; ready(); } };
  const start = vm.runInNewContext(`(() => { ${between('const FIXED_CSP =', '// Passive native-encoder')} return startFrozenServer; })()`, {
    resolve, join, extname, sep, URL, assert, repo: '/owned/host',
    process: { env: { AEROBEAT_E2E_DIST: '../frozen/dist-integration', AEROBEAT_E2E_PORT: '45691' } },
    http: { createServer(fn) { handler = fn; return local; } },
    async readFile(path) { reads.push(path); return 'frozen-bytes'; }
  });
  assert.equal(await start(), local);
  assert.deepEqual(listening, { port: 45691, host: '127.0.0.1' });
  async function request(url) {
    const response = { writeHead(status, headers) { this.status = status; this.headers = headers; }, end(body) { this.body = body; } };
    await handler({ url }, response); return response;
  }
  const index = await request('/review/integration/');
  assert.equal(reads[0], '/owned/frozen/dist-integration/integration.html');
  assert.equal(index.status, 200); assert.equal(index.body, 'frozen-bytes');
  assert.equal(index.headers['content-type'], 'text/html; charset=utf-8');
  const wasm = await request('/review/integration/assets/model.wasm');
  assert.equal(wasm.headers['content-type'], 'application/wasm');
  const csp = wasm.headers['content-security-policy'];
  assert.ok(csp.includes("default-src 'none'") && csp.includes("worker-src 'self' blob:"));
  for (const directive of ['connect-src', 'media-src']) {
    const rule = csp.split(';').find(rule => rule.trim().startsWith(directive));
    assert.ok(rule.includes('https://aerobeat-recordings-843645575621.s3.us-east-1.amazonaws.com'));
  }
  const before = reads.length;
  assert.equal((await request('/v1/me')).status, 404);
  assert.equal((await request('/review/integration/%2f..%2fprivate')).status, 404);
  assert.equal(reads.length, before, 'no API proxy or outside-root file read');
});

test('error projection retains only stage/status/type and an allowlisted global operation', () => {
  const secret = 'https://private.invalid/video?token=private-token';
  const error = { name: 'AssertionError', message: secret, stack: secret, src: secret, url: secret,
    headers: { authorization: secret }, body: secret, response: { token: secret }, actual: secret, expected: secret,
    step: secret, safeHttp: { method: 'GET', path: secret, status: 404, expected: 200 } };
  for (const step of ['job-inventory-own', 'job-inventory-ledger', 'job-inventory-participants',
    'cleanup-provider-jobs', 'cleanup-ledger', 'cleanup-owned-state', 'settlement-own', 'settlement-ledger',
    'native-media-read', 'playback-ready', 'playback-get', 'playback-pause']) {
    const result = projectFailure(step, error);
    assert.deepEqual(JSON.parse(JSON.stringify(result)),
      { stage: 'native-workout-2', status: 'failed', errorType: 'AssertionError', step });
    assert.ok(!JSON.stringify(result).includes(secret));
  }
  assert.equal(projectFailure('preflight', { name: `Error:${secret}` }).errorType, 'operation_failed');
});

test('HTTP errors drop even safeHttp objects and hostile global operation labels', () => {
  const secret = 'https://private.invalid/credential';
  const error = { name: 'ApiStatusError', safeHttp: { method: 'GET', path: secret, status: 404, expected: 200 },
    message: secret, stack: secret, src: secret, url: secret, headers: { authorization: secret }, body: secret,
    response: { headers: secret, body: secret }, step: 'playback-get' };
  for (const step of [secret, 'playback-get?token=secret', 'unknown-operation', undefined]) {
    assert.deepEqual(JSON.parse(JSON.stringify(projectFailure(step, error, 'save'))),
      { stage: 'save', status: 'failed', errorType: 'ApiStatusError' });
  }
  assert.deepEqual(JSON.parse(JSON.stringify(projectFailure('playback-get', error, 'save'))),
    { stage: 'save', status: 'failed', errorType: 'ApiStatusError', step: 'playback-get' });
});

test('cleanup discovery paginates the repaired 100-result inventory and retains only owned cleanup jobs', async () => {
  const requests = [], jobs = new Map();
  class ListJobsCommand { constructor(input) { this.input = input; } }
  class DescribeJobsCommand { constructor(input) { this.input = input; } }
  const batch = { async send(command) {
    requests.push(command.input);
    if (command instanceof ListJobsCommand) return command.input.nextToken
      ? { jobSummaryList: [{ jobId: 'foreign' }] }
      : { jobSummaryList: [{ jobId: 'own' }, { jobId: 'analysis' }], nextToken: 'page2' };
    return { jobs: command.input.jobs.map(jobId => ({ jobId, status: 'SUCCEEDED', parameters: {
      athleteId: jobId === 'foreign' ? 'other' : 'owned', kind: jobId === 'analysis' ? 'analyze' : 'cleanup' } })) };
  } };
  const discover = vm.runInNewContext(`(${between('async function discoverCleanupJobs(', 'async function ownedSchedules(')})`,
    { batch, B: { ListJobsCommand, DescribeJobsCommand }, env: { RECORDINGS_FINALIZE_QUEUE_ARN: 'queue' }, began: 123, jobs });
  await discover({ id: 'owned' });
  assert.deepEqual([...jobs.keys()], ['own']);
  const lists = requests.filter(r => r.jobQueue);
  assert.deepEqual(lists.map(r => r.maxResults), [100, 100]);
  assert.equal(lists[1].nextToken, 'page2');
  assert.equal(lists[0].filters[0].values[0], '123');
});

// Evaluate only these actual declarations with in-memory dependencies, never the runner entry point.
function inventoryFixture(kind) {
  const actor = { id: 'owned' }, jobs = new Map(), sessions = new Set();
  const proof = { pendingSubmissionSeen: { analysis: false, finalize: false } };
  const pendingDevice = kind === 'finalize' ? { cloudFinalization: { name: 'submitting' } } : {};
  const own = { sessions: { session: { devices: {
    pending: pendingDevice,
    known: { cloudFinalization: { id: 'known-finalize' } }
  } } } };
  const ledger = { analysisAdmission: { jobs: {
    'session:known': { providerId: 'known-analysis', status: 'finished' },
    ...(kind === 'analysis' ? { 'session:pending': { providerName: 'submitting', status: 'finished' } } : {})
  } }, recordingCloudPending: {} };
  const context = vm.createContext({ jobs, sessions, proof, step: 'preflight', store: { async read(id) { return id === 'project' ? ledger : own; } },
    PROJECT: 'project', jobKey: (_a, id, device) => `${id}:${device}`,
    terminal: status => ['SUCCEEDED', 'FAILED'].includes(status), describe: async () => ({ status: 'SUCCEEDED' }) });
  vm.runInContext(`${between('async function observeJobs(', 'async function discoverCleanupJobs(')}
    ${between('async function reconciled(', 'async function assertOwnedAccountAbsent(')}`, context);
  return { actor, jobs, sessions, proof, context, resolveSubmission() {
    if (kind === 'analysis') ledger.analysisAdmission.jobs['session:pending'].providerId = 'new-analysis';
    else pendingDevice.cloudFinalization.id = 'new-finalize';
  } };
}

for (const kind of ['analysis', 'finalize']) {
  test(`actual inventory tolerates pending ${kind}, collects known jobs and observes the later ID`, async () => {
    const fixture = inventoryFixture(kind);
    const { actor, context, jobs, sessions, proof } = fixture;
    assert.equal(await context.observeJobs(actor), true);
    assert.deepEqual([...jobs.keys()].sort(), ['known-analysis', 'known-finalize']);
    for (const [id, job] of jobs) assert.deepEqual(JSON.parse(JSON.stringify(job)), {
      kind: id === 'known-analysis' ? 'analyze' : 'finalize', athleteId: 'owned', sessionId: 'session', deviceId: 'known'
    });
    assert.equal(proof.pendingSubmissionSeen[kind === 'analysis' ? 'finalize' : 'analysis'], false);
    assert.deepEqual([...sessions], ['session']);
    assert.deepEqual([...actor.sessionIds], ['session']);
    assert.equal(proof.pendingSubmissionSeen[kind], true);
    fixture.resolveSubmission();
    assert.equal(await context.observeJobs(actor), false);
    assert.ok(jobs.has(kind === 'analysis' ? 'new-analysis' : 'new-finalize'));
    assert.equal(proof.pendingSubmissionSeen[kind], true, 'pending observation remains in proof');
  });

  test(`actual reconciliation holds cleanup for pending ${kind} despite terminal jobs and settled reservations`, async () => {
    const fixture = inventoryFixture(kind);
    assert.equal(await fixture.context.reconciled(fixture.actor), false);
    fixture.resolveSubmission();
    assert.equal(await fixture.context.reconciled(fixture.actor), true);
  });
}

test('actual inventory returns false without an actor ID or store', async () => {
  const fixture = inventoryFixture('analysis');
  assert.equal(await fixture.context.observeJobs({}), false);
  vm.runInContext('store = undefined', fixture.context);
  assert.equal(await fixture.context.observeJobs(fixture.actor), false);
});

test('reconciliation does not erase an account with a running provider or unsettled reservation', async () => {
  const jobs = new Map([['job', { athleteId: 'owned' }]]);
  let status = 'RUNNING', admissionStatus = 'reserved', pending = false;
  const own = { sessions: { session: { devices: { device: {} } } } };
  const store = { async read(id) { return id === 'project' ? {
    analysisAdmission: { jobs: { key: { status: admissionStatus } } },
    recordingCloudPending: pending ? { key: { athleteId: 'owned' } } : {}
  } : own; } };
  const reconciled = vm.runInNewContext(`(${between('async function reconciled(', 'async function assertOwnedAccountAbsent(')})`, {
    observeJobs: async () => {}, jobs, terminal: s => ['SUCCEEDED', 'FAILED'].includes(s),
    describe: async () => ({ status }), store, PROJECT: 'project', jobKey: () => 'key'
  });
  assert.equal(await reconciled({ id: 'owned' }), false);
  status = 'SUCCEEDED';
  assert.equal(await reconciled({ id: 'owned' }), false);
  admissionStatus = 'finished'; pending = true;
  assert.equal(await reconciled({ id: 'owned' }), false);
  pending = false;
  assert.equal(await reconciled({ id: 'owned' }), true);
});

test('actual slots/full settlement and UI branches preserve media gates and honest missing-analysis proof', async () => {
  const camera = { role: 'front', kind: 'player', finalized: true, videoKey: 'owned-video' };
  const session = { committed: true, devices: { front: camera } }, ledger = {};
  const ui = { frontAvailable: true, sideAvailable: false, busy: false, state: 'processing', slots: [{ id: 'session' }] };
  const context = vm.createContext({ slotsOnly: true, step: 'preflight', owner: { id: 'owned' }, id: 'session',
    PROJECT: 'project', saved: ['session'], pending: true, session, camera,
    store: { async read(id) { return id === 'project' ? ledger : { sessions: { session } }; } },
    jobKey: () => 'key', until: async (_label, fn) => fn(), window: { __integration: { workoutRecording: ui } } });
  vm.runInContext(`observeJobs = async () => pending; page = { evaluate: (fn, arg) => fn(arg) };
    settle = async () => { return ${between("await until(slotsOnly ? 'durable-finalized-video'", "step = 'durable-media-read'").trim()} };
    ready = async () => { return ${between("await until('real-feedback-front-and-library-slots'", "step = 'ui-read'").trim()} };`, context);
  for (const admission of [undefined, { status: 'reserved' }]) {
    ledger.analysisAdmission = { jobs: { key: admission } };
    assert.equal(await context.settle(), true, 'slots passes absent/pending analysis with durable media');
  }
  for (const field of ['committed', 'finalized', 'videoKey']) {
    const target = field === 'committed' ? session : camera, prior = target[field]; target[field] = false;
    assert.equal(await context.settle(), false, `slots requires ${field}`); target[field] = prior;
  }
  assert.equal(await context.ready(), true, 'slots allows processing with available front media');
  context.slotsOnly = false;
  assert.equal(await context.settle(), false, 'full holds pending submission');
  context.pending = false;
  assert.ok(!await context.settle(), 'full holds incomplete analysis');
  camera.analysisCompleted = true;
  assert.equal(await context.settle(), false, 'full holds reserved admission');
  ledger.analysisAdmission.jobs.key.status = 'finished'; assert.equal(await context.settle(), true);
  assert.equal(await context.ready(), false, 'full holds processing UI');
  ui.state = 'ready'; assert.equal(await context.ready(), true);
  ui.frontAvailable = false;
  for (const mode of [true, false]) { context.slotsOnly = mode; assert.equal(await context.ready(), false); }
  Object.assign(context, { slotsOnly: true, proof: { sessions: [] }, deviceId: 'front', media: {}, playback: {}, ui: {},
    feedback: {}, admission: undefined, aj: undefined, fj: { jobId: 'finalize' } });
  camera.analysisCompleted = false;
  vm.runInContext(between('proof.sessions.push({ id, deviceId, state:', 'check(slotsOnly ?'), context);
  const recorded = JSON.parse(JSON.stringify(context.proof.sessions[0]));
  assert.deepEqual(recorded.analysis, { required: false, completed: false, status: 'not_reported', version: null,
    views: [], observations: 0, admissionStatus: 'not_observed', providerStatus: 'not_observed' });
  assert.equal(recorded.analysisJobId, null); assert.equal(recorded.finalizeJobId, 'finalize');
});

test('actual endNative uses REC for all four slots workouts and pause/quit for the first full workout', async () => {
  const selected = [], clicks = [], routes = []; let worlds = 0;
  const canvas = { width: 100, height: 100, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
  const target = { name: 'workout-recording-status#end', entity: { enabled: true, getPosition: () => ({}) } };
  const context = vm.createContext({ slotsOnly: true, step: 'preflight', assert, clicks,
    select: async name => selected.push(name), until: async (_label, fn) => assert.equal(await fn(), true),
    route: async name => routes.push(name), sameWorld: async () => { worlds++; },
    window: { __integration: {
      menu: { hands: { targets: [target], targetsOnScreen: () => ({ [target.name]: { left: 0, top: 0, right: 100, bottom: 100 } }) },
        app: { graphicsDevice: { canvas } }, context: { camera: { camera: { worldToScreen: () => ({ x: 25, y: 50 }) } } } },
      game: { graph: { gameplay: { getSnapshot: () => ({ session: { state: 'paused_manual' } }) } } }
    } } });
  vm.runInContext('page = { evaluate: fn => fn(), mouse: { click: async (x, y) => clicks.push([x, y]) } };', context);
  const end = vm.runInContext(`(${between('async function endNative(', 'async function save(')})`, context);
  for (let index = 0; index < 4; index++) await end(index);
  assert.deepEqual(JSON.parse(JSON.stringify(clicks)), [[25, 50], [25, 50], [25, 50], [25, 50]]);
  assert.deepEqual(selected, []);
  context.slotsOnly = false; await end(0);
  assert.deepEqual(selected, ['hud-pause', 'pause-quit']); assert.equal(clicks.length, 4);
  assert.deepEqual(routes, Array(5).fill('workout-feedback')); assert.equal(worlds, 5);
});

for (const finalStatus of ['SUCCEEDED', 'FAILED']) {
  test(`actual finalizer gate waits through RUNNING and ${finalStatus === 'SUCCEEDED' ? 'accepts SUCCEEDED' : 'rejects FAILED'}`, async () => {
    let calls = 0, waits = 0;
    const run = vm.runInNewContext(`(async () => {
      ${between('const terminal =', '// Fixed operation names')}
      ${between("step = 'finalize-provider';", '    let aj;')}
      return fj;
    })`, {
      assert, step: 'preflight', camera: { cloudFinalization: { id: 'owned-finalize' } },
      owner: { id: 'owned-owner' }, id: 'owned-session', deviceId: 'front-device',
      async describe(job, expected) {
        assert.equal(job, 'owned-finalize');
        const ownership = { kind: 'finalize', athleteId: 'owned-owner', sessionId: 'owned-session', deviceId: 'front-device' };
        assert.equal(Object.keys(expected).length, 4);
        for (const [key, value] of Object.entries(ownership)) assert.equal(expected[key], value);
        return { jobId: job, status: ++calls === 1 ? 'RUNNING' : finalStatus };
      },
      async until(label, poll, limit) {
        waits++;
        assert.equal(label, 'finalize-provider-terminal'); assert.equal(limit, 300000);
        assert.equal(await poll(), false, 'durable media with RUNNING provider must not pass');
        assert.equal(await poll(), true, 'the actual terminal state ends polling');
      }
    });
    if (finalStatus === 'FAILED') {
      await assert.rejects(run(), { name: 'AssertionError', actual: 'FAILED', expected: 'SUCCEEDED' });
    } else {
      assert.equal((await run()).status, 'SUCCEEDED');
    }
    assert.equal(calls, 2); assert.equal(waits, 1);
  });
}

test('passive recorder observer forwards constructor and counts native events without replacing methods', () => {
  class NativeRecorder {
    static isTypeSupported() { return true; }
    constructor(stream, options) { this.stream = stream; this.options = options; this.listeners = {}; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    start() {}
    stop() {}
  }
  const window = { MediaRecorder: NativeRecorder };
  const observe = vm.runInNewContext(`(${between('function observeMedia()', 'const route =')})`, { window });
  observe();
  const stream = { getAudioTracks: () => [], getVideoTracks: () => [{}] }, options = { mimeType: 'video/webm' };
  const recorder = new window.MediaRecorder(stream, options);
  assert.equal(recorder.stream, stream); assert.equal(recorder.options, options);
  assert.equal(recorder.start, NativeRecorder.prototype.start);
  assert.equal(recorder.stop, NativeRecorder.prototype.stop);
  assert.equal(window.MediaRecorder.isTypeSupported(), true);
  recorder.listeners.start({ isTrusted: true });
  recorder.listeners.dataavailable({ data: { size: 42 } });
  recorder.listeners.stop({ isTrusted: true });
  assert.deepEqual(JSON.parse(JSON.stringify(window.__installedMedia)), [{ audioTracks: 0, videoTracks: 1,
    starts: 1, stops: 1, bytes: 42, chunks: 1, startTrusted: true, stopTrusted: true }]);
});

const OWNED_RECORDING_ID = '11111111-1111-4111-8111-111111111111';
const PRIVATE_VALUE = 'https://private.invalid/video?token=private-token';
const plain = value => JSON.parse(JSON.stringify(value));
function recSnapshotHarness() {
  let evaluations = 0, actions = 0;
  const signals = [], budgets = [];
  const target = { name: 'workout-recording-status#end', disabled: false,
    entity: { enabled: true, getPosition: () => ({}) }, onSelect() { actions++; } };
  Object.defineProperty(target, 'live', { get() { throw new Error('internal live is not exposed'); } });
  const window = { __integration: {
    workoutRecording: { recordingId: OWNED_RECORDING_ID, state: 'recording', errorCode: null,
      cameraMode: 'play-front', cameraArmed: true, status: PRIVATE_VALUE, playback: { url: PRIVATE_VALUE } },
    round5: { route: 'hud' },
    menu: { moving: false, hands: { targets: [target],
      targetsOnScreen: () => ({ [target.name]: { left: 10, right: 30, top: 10, bottom: 30 } }) },
    context: { camera: { camera: { worldToScreen: () => ({ x: 20, y: 20 }) } } } }
  }, __installedMedia: [{ starts: 1, stops: 1 }, { starts: 1, stops: 0, chunks: 3, bytes: 42,
    startTrusted: true, stopTrusted: false, src: PRIVATE_VALUE }] };
  const context = vm.createContext({ window, AbortController, Date: { now: () => 100 }, workDeadline: 1000,
    page: { evaluate(fn, arg) { evaluations++; return Promise.resolve(fn(arg)); } },
    delay(ms, _value, { signal }) { budgets.push(ms); signals.push(signal); return new Promise(() => {}); } });
  const snapshot = vm.runInContext(`(${between('async function recBoundarySnapshot(', 'async function endNative(')})`, context);
  return { window, context, target, signals, budgets, snapshot: (index = 1, id = OWNED_RECORDING_ID) => snapshot(index, id),
    get evaluations() { return evaluations; }, get actions() { return actions; } };
}

test('actual REC snapshot is passive, fixed-field and explicitly a projected view, not raw controller state', async () => {
  const h = recSnapshotHarness(), value = plain(await h.snapshot());
  assert.deepEqual(value, { unavailable: false, recordingId: OWNED_RECORDING_ID, recordingIdMatchesOwned: true,
    viewState: 'recording', errorCode: null, cameraMode: 'play-front', cameraArmed: true, menuMoving: false,
    feedbackRoute: false, targetPresent: true, targetDisabled: false, targetEntityEnabled: true, targetInside: true,
    native: { starts: 1, stops: 0, chunks: 3, bytes: 42, startTrusted: true, stopTrusted: false } });
  assert.equal(h.actions, 0); assert.equal(h.evaluations, 1);
  assert.deepEqual(h.budgets, [500]); assert.ok(h.signals.every(signal => signal.aborted));
  assert.ok(!JSON.stringify(value).includes(PRIVATE_VALUE));
  assert.equal('state' in value, false, 'do not mislabel a Feedback-projected view as controller state');
  assert.equal('targetLive' in value, false, 'hands target does not expose runtime target.live');
});

test('actual REC snapshot preserves known failure codes but drops hostile IDs, state and nonfinite fields', async () => {
  const h = recSnapshotHarness(), view = h.window.__integration.workoutRecording;
  for (const code of ['heartbeat_failed', 'device_lost', 'upload_failed',
    'camera_arm_failed', 'encoder_start_failed', 'encoder_stopped']) {
    view.state = 'failed'; view.errorCode = code;
    const value = plain(await h.snapshot());
    assert.equal(value.viewState, 'failed'); assert.equal(value.errorCode, code);
  }
  Object.assign(view, { recordingId: PRIVATE_VALUE, state: PRIVATE_VALUE, errorCode: PRIVATE_VALUE,
    cameraMode: PRIVATE_VALUE, cameraArmed: PRIVATE_VALUE });
  Object.assign(h.window.__installedMedia[1], { starts: -1, stops: Infinity, chunks: NaN, bytes: 2 ** 53,
    startTrusted: PRIVATE_VALUE, stopTrusted: PRIVATE_VALUE });
  h.target.disabled = PRIVATE_VALUE; h.window.__integration.menu.moving = PRIVATE_VALUE;
  const value = plain(await h.snapshot());
  assert.equal(value.recordingId, null); assert.equal(value.recordingIdMatchesOwned, false);
  assert.equal(value.viewState, null); assert.equal(value.errorCode, 'other'); assert.equal(value.cameraMode, null);
  assert.equal(value.cameraArmed, null); assert.equal(value.menuMoving, null); assert.equal(value.targetDisabled, null);
  assert.deepEqual(value.native, { starts: null, stops: null, chunks: null, bytes: null, startTrusted: null, stopTrusted: null });
  assert.ok(!JSON.stringify(value).includes(PRIVATE_VALUE));
});

test('actual REC snapshot is unavailable rather than throwing on read failure or exhausted work budget', async () => {
  const expired = recSnapshotHarness(); expired.context.workDeadline = 100;
  assert.deepEqual(plain(await expired.snapshot()), { unavailable: true });
  assert.equal(expired.evaluations, 0); assert.equal(expired.budgets.length, 0);
  const broken = recSnapshotHarness(); broken.context.page.evaluate = async () => { throw new Error(PRIVATE_VALUE); };
  assert.deepEqual(plain(await broken.snapshot()), { unavailable: true });
  assert.ok(broken.signals.every(signal => signal.aborted));
  const short = recSnapshotHarness(); short.context.workDeadline = 350;
  await short.snapshot(); assert.deepEqual(short.budgets, [250]);
  const hung = recSnapshotHarness(); let timerSignal;
  hung.context.page.evaluate = () => new Promise(() => {});
  hung.context.delay = async (_ms, value, options) => {
    timerSignal = options.signal; assert.equal(options.ref, false); return value;
  };
  assert.deepEqual(plain(await hung.snapshot()), { unavailable: true }, 'the bounded timer can win over a hung read');
  assert.equal(timerSignal.aborted, true);
});

function endObserverHarness(slotsOnly = true, index = 1) {
  const listeners = new Map(), removed = [];
  const context = vm.createContext({ slotsOnly, index, URL, API: 'https://api.example.invalid', BASE: '/v1/workout-recordings',
    page: { on(name, fn) { listeners.set(name, fn); }, off(name, fn) {
      assert.equal(listeners.get(name), fn); listeners.delete(name); removed.push(name);
    } } });
  const initialization = between('  let finalizeResolve, ownedRecordingId', "  try {\n    await select('recording-play');");
  const closing = between("    page.off('request', observeEndRequest);", '\n  }\n}\n\ntry {');
  const observer = vm.runInContext(`(() => { ${initialization}
    return { observation: endObservation, finalized, setOwned(id) { ownedRecordingId = id; }, close() { ${closing}
    } };
  })()`, context);
  observer.setOwned(OWNED_RECORDING_ID);
  return { ...observer, removed, listeners, emit: (event, value) => listeners.get(event)?.(value) };
}
function endRequest(url = `https://api.example.invalid/v1/workout-recordings/sessions/${OWNED_RECORDING_ID}/end`, method = 'POST') {
  return { url: () => url, method: () => method,
    headers() { throw new Error('must never read headers'); }, postDataJSON() { throw new Error('must never read body'); } };
}

test('actual save observer classifies only owned POST End, uses request identity and closes before cleanup', async () => {
  const h = endObserverHarness(), endpoint = `https://api.example.invalid/v1/workout-recordings/sessions/${OWNED_RECORDING_ID}/end`;
  for (const request of [endRequest(endpoint, 'GET'), endRequest(`${endpoint}?token=private-token`),
    endRequest(`${endpoint}#private-token`), endRequest(endpoint.replace('api.example.invalid', 'foreign.invalid')),
    endRequest(endpoint.replace(OWNED_RECORDING_ID, '22222222-2222-4222-8222-222222222222'))]) h.emit('request', request);
  assert.equal(h.observation.requestSeen, false);
  const actual = endRequest(); h.emit('request', actual);
  assert.equal(h.observation.requestSeen, true); assert.equal(h.observation.responseStatus, null, 'pending is not absence of End');
  const response = (request, status, url = endpoint) => ({ request: () => request, status: () => status, url: () => url });
  h.emit('response', response(endRequest(), 200));
  assert.equal(h.observation.responseStatus, null, 'same URL on another request is not the observed native response');
  h.emit('response', response(actual, 503)); assert.equal(h.observation.responseStatus, 503);
  h.emit('response', response(endRequest(), 200, endpoint.replace(/\/end$/, '/devices/front/finalize')));
  assert.equal(await h.finalized, true, 'existing finalizer observation remains independent');
  assert.equal(h.observation.responseStatus, 503);
  h.close(); assert.deepEqual(h.removed, ['request', 'response']); assert.equal(h.listeners.size, 0);
  assert.equal(h.observation.windowClosed, true);
  h.emit('response', response(actual, 200)); assert.equal(h.observation.responseStatus, 503, 'cleanup cannot be misclassified later');
  assert.ok(!JSON.stringify(h.observation).includes('private-token'));
  const fullFirst = endObserverHarness(false, 0); fullFirst.emit('request', endRequest());
  assert.equal(fullFirst.observation.requestSeen, false); fullFirst.close();
});

test('actual REC failure wrapper screenshots before teardown and rethrows the same error even if capture fails', async () => {
  for (const capture of ['success', 'failure', 'expired']) {
    const events = [], original = Object.assign(new Error(PRIVATE_VALUE), { name: 'TimeoutError' });
    const proof = { screenshots: [] }, observation = { requestSeen: false, responseStatus: null };
    const context = vm.createContext({ usesRec: true, recBoundary: undefined, id: OWNED_RECORDING_ID, index: 1,
      proof, endObservation: observation, workDeadline: capture === 'expired' ? 100 : 10000, Date: { now: () => 100 },
      out: '/owned/results', join,
      recBoundarySnapshot: async () => { events.push('snapshot'); return { unavailable: false, viewState: 'recording' }; },
      endNative: async () => { events.push('native-end'); throw original; },
      page: { screenshot: async ({ path, timeout }) => {
        events.push('screenshot'); assert.equal(path, '/owned/results/workout-2-rec-boundary-failure.png');
        assert.equal(timeout, 3000); if (capture === 'failure') throw new Error(PRIVATE_VALUE);
      } },
      after() { events.push('outer-cleanup'); } });
    const operation = vm.runInContext(`(async () => { try {
      ${between('    if (usesRec) {\n      recBoundary =', '    let dispatched = false;')}
    } finally { after(); } })`, context);
    await assert.rejects(operation(), error => error === original);
    assert.deepEqual(events, capture === 'expired' ? ['snapshot', 'native-end', 'snapshot', 'outer-cleanup']
      : ['snapshot', 'native-end', 'snapshot', 'screenshot', 'outer-cleanup']);
    assert.equal(proof.recBoundaries.length, 1);
    const record = proof.recBoundaries[0];
    assert.equal(record.ownedRecordingId, OWNED_RECORDING_ID);
    assert.equal(record.before.endRequestSeen, false); assert.equal(record.failure.endRequestSeen, false);
    assert.equal(record.failureScreenshotCaptured, capture === 'success');
    assert.deepEqual(proof.screenshots, capture === 'success' ? ['workout-2-rec-boundary-failure.png'] : []);
    assert.ok(!JSON.stringify(proof).includes(PRIVATE_VALUE));
  }
});

test('actual REC after snapshot follows the unchanged click and precedes the route wait', async () => {
  const h = recSnapshotHarness(), events = [];
  h.window.__integration.menu.app = { graphicsDevice: { canvas: { width: 100, height: 100,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) } } };
  const boundary = { ownedRecordingId: OWNED_RECORDING_ID,
    endObservation: { requestSeen: true, responseStatus: null } };
  Object.assign(h.context, { slotsOnly: true, step: 'preflight', assert,
    recBoundarySnapshot: async (index, id) => {
      assert.equal(index, 1); assert.equal(id, OWNED_RECORDING_ID); events.push('after');
      return { unavailable: false, viewState: 'uploading' };
    }, route: async name => {
      assert.equal(name, 'workout-feedback'); assert.equal(boundary.after.viewState, 'uploading'); events.push('route');
    }, sameWorld: async () => { events.push('same-world'); } });
  h.context.page.mouse = { click: async (x, y, options) => {
    assert.equal(x, 20); assert.equal(y, 20); assert.equal(options.delay, 80); events.push('click');
  } };
  const end = vm.runInContext(`(${between('async function endNative(', 'async function save(')})`, h.context);
  await end(1, boundary);
  assert.deepEqual(events, ['click', 'after', 'route', 'same-world']);
  assert.equal(boundary.after.endRequestSeen, true); assert.equal(boundary.after.endResponseStatus, null);
});
