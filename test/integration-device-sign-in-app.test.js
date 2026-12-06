// @ts-check
// Actual app.js device sign-in block (deviceFlow, startDeviceSignIn, cancelDeviceSignIn,
// openBrowserSignIn) run against synthetic auth/DOM/XR/runDeviceSignIn ports. Source regression only:
// no account, network, browser, COOP behaviour or genuine end-to-end sign-in is exercised here.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const start = source.indexOf('const deviceFlow =');
const end = source.indexOf('\n// ---------------------------------------------------------------------------\n// "Play in this playlist');
assert.ok(start > 0 && end > start, 'device sign-in block present');
const block = source.slice(start, end);

// Synthetic display fields. The complete link deliberately differs from verificationUri + userCode,
// so any query reconstruction would open a different URL.
const START = Object.freeze({ userCode: 'SYNTH-DISPLAY', verificationUri: 'https://auth.example.test/device',
  verificationUriComplete: 'https://auth.example.test/device?user_code=SYNTH-LINK&keep=1', expiresIn: 600 });
const flush = () => new Promise((resolve) => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
function tabFixture(events, name = 'tab') {
  return { closed: false, focuses: 0, closes: 0, focus() { this.focuses++; events.push(`${name}:focus`); }, close() { this.closes++; this.closed = true; events.push(`${name}:close`); } };
}

function fixture({ xrActive = false } = {}) {
  const events = [], says = [], runs = [];
  const exit = deferred();
  const context = {
    events, says, runs, exit,
    auth: { device: { synthetic: true }, athlete: null, signedInResult: { athlete: { id: 'synthetic-athlete' } }, signedIn: null,
      deviceSignedIn() { events.push('auth:deviceSignedIn'); this.signedIn = deferred(); return this.signedIn.promise; } },
    applying: null,
    applyAthlete() { events.push('applyAthlete:start'); context.applying = deferred(); return context.applying.promise.then(() => { events.push('applyAthlete:end'); }); },
    runDeviceSignIn(options) { const run = { options, done: deferred() }; runs.push(run); events.push('run:start'); return run.done.promise; },
    kitHost: { close() { events.push('kit:close'); } },
    vertical: {}, state: { athleteTier: 'paid' },
    round5Host: { route: null, updates: [], update(view) { this.updates.push(view); } },
    showRound5(route) { context.round5Host.route = route; events.push(`route:${route}`); },
    tierLabel: (tier) => tier === 'paid' ? 'Premium' : 'Guest',
    say(text) { says.push(text); },
    menu: { xr: { active: xrActive, exit() { events.push('xr:exit'); return exit.promise; } } },
    nextTab: null, opens: [],
    window: { open(url, target) { context.opens.push([url, target]); events.push('window:open'); return context.nextTab; } },
  };
  vm.createContext(context);
  vm.runInContext(`${block}\nthis.probe = { deviceFlow, startDeviceSignIn, cancelDeviceSignIn, openBrowserSignIn };`, context);
  return context;
}
/** Start the actual flow and deliver the synthetic start record through the real onStart. */
async function started(c) {
  const flow = c.probe.startDeviceSignIn();
  const run = c.runs.at(-1);
  run.options.onStart(START);
  return { flow, run, signal: run.options.signal };
}
/** Settle the actual approval path: run approved, auth refreshes with a real athlete, applyAthlete completes. */
async function approve(c, run, { athlete = c.auth.signedInResult.athlete } = {}) {
  run.done.resolve('approved'); await flush();
  c.auth.athlete = athlete; c.auth.signedIn.resolve(); await flush();
}

test('Open in browser opens the exact current complete link synchronously, before awaiting XR exit', async () => {
  const c = fixture({ xrActive: true });
  const { signal } = await started(c);
  const tab = tabFixture(c.events); c.nextTab = tab;
  c.events.length = 0;
  const opening = c.probe.openBrowserSignIn();
  // Both happened synchronously inside the gesture: open first, then the exit request.
  assert.deepEqual(c.events, ['window:open', 'xr:exit']);
  assert.deepEqual(c.opens, [[START.verificationUriComplete, '_blank']]);
  assert.notEqual(c.opens[0][0], `${START.verificationUri}?user_code=${START.userCode}`);
  assert.equal(c.probe.deviceFlow.tab, tab); assert.equal(c.probe.deviceFlow.tabSignal, signal);
  // The original poll keeps running on the same signal and route while XR exits.
  assert.equal(c.probe.deviceFlow.signal, signal); assert.equal(signal.cancelled, false);
  assert.equal(c.runs.length, 1); assert.equal(c.round5Host.route, 'sign-in');
  assert.equal(c.says.length, 0);
  c.exit.resolve(); await opening;
  assert.match(c.says.at(-1), /new tab/);
  assert.equal(c.probe.deviceFlow.signal, signal);
});

test('a second Open in browser focuses the same owned tab; a closed tab reopens', async () => {
  const c = fixture();
  await started(c);
  const tab = tabFixture(c.events); c.nextTab = tab;
  await c.probe.openBrowserSignIn();
  await c.probe.openBrowserSignIn();
  assert.equal(c.opens.length, 1); assert.equal(tab.focuses, 1);
  tab.closed = true;
  const second = tabFixture(c.events, 'second'); c.nextTab = second;
  await c.probe.openBrowserSignIn();
  assert.equal(c.opens.length, 2); assert.equal(c.probe.deviceFlow.tab, second);
});

test('a blocked popup leaves the original poll active and a retry opens and owns the tab', async () => {
  const c = fixture();
  const { signal } = await started(c);
  c.nextTab = null;
  await c.probe.openBrowserSignIn();
  assert.match(c.says.at(-1), /blocked/);
  assert.equal(c.probe.deviceFlow.tab, null); assert.equal(c.probe.deviceFlow.tabSignal, null);
  assert.equal(c.probe.deviceFlow.signal, signal); assert.equal(signal.cancelled, false); assert.equal(c.runs.length, 1);
  const tab = tabFixture(c.events); c.nextTab = tab;
  await c.probe.openBrowserSignIn();
  assert.equal(c.opens.length, 2); assert.equal(c.probe.deviceFlow.tab, tab); assert.equal(c.probe.deviceFlow.tabSignal, signal);
});

test('approval refreshes and applies the original athlete before closing only its owned tab', async () => {
  const c = fixture();
  const { flow, run } = await started(c);
  const tab = tabFixture(c.events); c.nextTab = tab;
  await c.probe.openBrowserSignIn();
  c.events.length = 0;
  await approve(c, run);
  // applyAthlete is still pending: the tab must remain open.
  assert.deepEqual(c.events, ['auth:deviceSignedIn', 'applyAthlete:start']);
  assert.equal(tab.closes, 0);
  c.applying.resolve(); await flow;
  assert.deepEqual(c.events, ['auth:deviceSignedIn', 'applyAthlete:start', 'applyAthlete:end', 'tab:close', 'route:settings']);
  assert.equal(c.probe.deviceFlow.tab, null); assert.equal(c.probe.deviceFlow.signal, null);
  assert.equal(c.probe.deviceFlow.result, 'approved');
  assert.match(c.says.at(-1), /Signed in · Premium/);
});

test('approval without a real athlete never applies and never closes the tab', async () => {
  const c = fixture();
  const { flow, run } = await started(c);
  const tab = tabFixture(c.events); c.nextTab = tab;
  await c.probe.openBrowserSignIn();
  await approve(c, run, { athlete: null }); await flow;
  assert.equal(c.events.includes('applyAthlete:start'), false);
  assert.equal(tab.closes, 0); assert.equal(c.probe.deviceFlow.tab, null);
  assert.equal(c.vertical.device.status, 'error');
});

test('refresh failure, poll error, expiry and cancellation never close the owned tab', async () => {
  for (const outcome of ['refresh-rejects', 'error', 'expired', 'run-throws', 'cancel']) {
    const c = fixture();
    const { flow, run } = await started(c);
    const tab = tabFixture(c.events); c.nextTab = tab;
    await c.probe.openBrowserSignIn();
    if (outcome === 'refresh-rejects') { run.done.resolve('approved'); await flush(); c.auth.signedIn.reject(new Error('synthetic')); }
    else if (outcome === 'run-throws') run.done.reject(new Error('synthetic'));
    else if (outcome === 'cancel') { c.probe.cancelDeviceSignIn(); run.done.resolve('approved'); }
    else run.done.resolve(outcome);
    await flow; await flush();
    assert.equal(tab.closes, 0, `${outcome}: owned tab stays open`);
    assert.equal(c.events.includes('applyAthlete:start'), false, `${outcome}: no athlete applied`);
    assert.equal(c.probe.deviceFlow.tab, null, `${outcome}: ownership revoked`);
    assert.equal(c.probe.deviceFlow.tabSignal, null);
    if (outcome === 'cancel') assert.equal(c.events.includes('auth:deviceSignedIn'), false, 'a cancelled flow ignores its late approval');
  }
});

test('a new sign-in revokes the old tab: the old late approval and the new approval never close it', async () => {
  const c = fixture();
  const first = await started(c);
  const oldTab = tabFixture(c.events, 'old'); c.nextTab = oldTab;
  await c.probe.openBrowserSignIn();
  const second = await started(c);
  assert.equal(first.signal.cancelled, true); assert.equal(c.probe.deviceFlow.tab, null);
  first.run.done.resolve('approved'); await first.flow;
  assert.equal(c.events.includes('auth:deviceSignedIn'), false, 'the superseded flow does nothing');
  await approve(c, second.run); c.applying.resolve(); await second.flow;
  assert.equal(oldTab.closes, 0);
  assert.equal(c.round5Host.route, 'settings');
});

test('approval on a phone or manually opened tab updates this page without closing any foreign tab', async () => {
  const c = fixture();
  const { flow, run } = await started(c);
  const foreign = tabFixture(c.events, 'foreign'); // never opened by this flow, so never tracked
  await approve(c, run); c.applying.resolve(); await flow;
  assert.deepEqual(c.opens, []);
  assert.equal(foreign.closes, 0);
  assert.ok(c.events.indexOf('applyAthlete:end') > c.events.indexOf('auth:deviceSignedIn'));
  assert.equal(c.round5Host.route, 'settings');
  assert.equal(c.events.some((event) => event.endsWith(':close') && event !== 'kit:close'), false);
});

test('Open in browser before the link exists opens nothing; the legacy ?signin=1 auto route is gone', async () => {
  const c = fixture();
  c.probe.startDeviceSignIn();
  await c.probe.openBrowserSignIn();
  assert.deepEqual(c.opens, []); assert.match(c.says.at(-1), /Wait for the sign-in link/);
  assert.doesNotMatch(source, /signin=1|get\(["']signin["']\)/);
});
