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
const failure = vm.runInNewContext(`(${between('function failure(', 'function remaining()')})`);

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

test('error projection excludes messages, stacks, response bodies and capabilities', () => {
  const secret = 'private-token-or-signed-url';
  const result = failure('native-setup', { name: 'AssertionError', message: secret, stack: secret,
    response: { token: secret }, actual: secret, expected: secret });
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { stage: 'native-setup', status: 'failed', errorType: 'AssertionError' });
  assert.ok(!JSON.stringify(result).includes(secret));
  assert.equal(failure('setup', { name: `Error:${secret}` }).errorType, 'operation_failed');
});

test('safe HTTP diagnostics preserve route/status without raw responses', () => {
  const safeHttp = { method: 'GET', path: '/v1/workout-recordings/owned', status: 404, expected: 200 };
  assert.deepEqual(JSON.parse(JSON.stringify(failure('save', { name: 'ApiStatusError', safeHttp, message: 'secret' }))),
    { stage: 'save', status: 'failed', errorType: 'ApiStatusError', http: safeHttp });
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
