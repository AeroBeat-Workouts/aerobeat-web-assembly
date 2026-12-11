// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createXrStartupGuard } from '../src/integration/xr-startup-guard.js';

function fixture(autoRender = true, renderNextFrame = false) {
  const app = new EventEmitter();
  app.autoRender = autoRender;
  app.renderNextFrame = renderNextFrame;
  app.xr = new EventEmitter();
  app.xr.active = false;
  app.xr.session = {};
  app.xr.views = { list: [] };
  let draws = 0, updates = 0;
  const render = function (...args) { assert.equal(this, app); draws++; return args; };
  app.render = render;
  // Same relevant order as AppBase.tick: XR update, app update, framerender,
  // render flags/draw. This is a source lifecycle check, not a browser/GPU proof.
  const tick = (views) => {
    if (views !== undefined) {
      app.xr.views.list = views;
      app.xr.emit('update', { session: app.xr.session });
    }
    updates++;
    app.emit('update', 1 / 90);
    app.emit('framerender');
    if (app.autoRender || app.renderNextFrame) {
      app.render();
      app.renderNextFrame = false;
    }
  };
  return { app, render, tick, get draws() { return draws; }, get updates() { return updates; } };
}

function clean(app) {
  for (const event of ['update', 'framerender']) assert.equal(app.listenerCount(event), 0);
  for (const event of ['update', 'end']) assert.equal(app.xr.listenerCount(event), 0);
}

for (const auto of [false, true]) for (const next of [false, true]) {
  test(`restores exact render flags ${auto}/${next} only after real nonempty XR update`, async () => {
    const f = fixture(auto, next), guard = createXrStartupGuard(f.app);
    await guard.run(() => 'started');
    f.app.xr.active = true;
    f.app.xr.views.list = [{}]; // Stale list and active session do not suffice.
    f.app.xr.emit('start');
    f.tick();
    f.tick([]);
    f.app.xr.emit('update'); // Not an XR frame.
    assert.equal(guard.waiting, true);
    assert.equal(f.draws, 0);
    assert.equal(f.updates, 2);
    f.app.xr.views.list = [{}];
    f.app.xr.emit('update', { session: f.app.xr.session });
    assert.equal(guard.waiting, false);
    assert.equal(f.app.autoRender, auto);
    assert.equal(f.app.renderNextFrame, next);
    assert.equal(f.app.render, f.render);
    clean(f.app);
  });
}

test('blocks late update/framerender requests and direct renders without stopping updates', async () => {
  const f = fixture(), guard = createXrStartupGuard(f.app);
  await guard.run(() => {});
  const request = () => { f.app.autoRender = true; f.app.renderNextFrame = true; f.app.render(); };
  f.app.on('update', request);
  f.app.on('framerender', request);
  f.app.xr.active = true;
  for (let i = 0; i < 3; i++) f.tick([]);
  assert.equal(f.updates, 3);
  assert.equal(f.draws, 0);
  assert.equal(f.app.autoRender, false);
  assert.equal(f.app.renderNextFrame, false);
  f.app.off('update', request);
  f.app.off('framerender', request);
  f.tick([{}]);
  assert.equal(f.draws, 1);
  assert.equal(guard.waiting, false);
  clean(f.app);
});

test('invokes entry synchronously; preserves returned value and original sync failure', async () => {
  const f = fixture(false, true), guard = createXrStartupGuard(f.app);
  let invoked = false;
  const result = guard.run(() => { invoked = true; return 42; });
  assert.equal(invoked, true);
  assert.equal(await result, 42);
  guard.cancel();
  const error = new Error('request refused');
  await assert.rejects(guard.run(() => { throw error; }), (e) => e === error);
  assert.equal(f.app.autoRender, false);
  assert.equal(f.app.renderNextFrame, true);
  assert.equal(f.app.render, f.render);
  clean(f.app);
});

test('async failure restores state and propagates the exact error', async () => {
  const f = fixture(), guard = createXrStartupGuard(f.app);
  const error = new Error('async permission failure');
  await assert.rejects(guard.run(() => Promise.reject(error)), (e) => e === error);
  assert.equal(f.app.autoRender, true);
  assert.equal(f.app.render, f.render);
  clean(f.app);
});

test('timeout restores once before notification; late rejection cannot disturb repeated entry', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture(false, true);
  let timeouts = 0;
  const guard = createXrStartupGuard(f.app, { timeoutMs: 10, onTimeout(error) {
    timeouts++;
    assert.equal(error.message, 'xr_first_view_timeout');
    assert.equal(guard.waiting, false);
    assert.equal(f.app.render, f.render);
    assert.equal(f.app.renderNextFrame, true);
  } });
  let rejectStart;
  const failure = new Error('late rejected start');
  const first = guard.run(() => new Promise((resolve, reject) => { rejectStart = reject; }));
  const rejected = assert.rejects(first, (e) => e === failure);
  t.mock.timers.tick(10);
  assert.equal(timeouts, 1);
  clean(f.app);
  await guard.run(() => {});
  rejectStart(failure);
  await rejected;
  assert.equal(guard.waiting, true);
  assert.equal(f.app.autoRender, false);
  assert.equal(f.app.renderNextFrame, false);
  guard.cancel();
  guard.cancel();
  f.app.xr.emit('end');
  t.mock.timers.tick(100);
  assert.equal(timeouts, 1);
  assert.equal(f.app.renderNextFrame, true);
  clean(f.app);
});

test('late successful start after timeout leaves a newer guard untouched', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture();
  let resolveStart, timeouts = 0;
  const guard = createXrStartupGuard(f.app, { timeoutMs: 10, onTimeout() { timeouts++; } });
  const first = guard.run(() => new Promise((resolve) => { resolveStart = resolve; }));
  t.mock.timers.tick(10);
  assert.equal(timeouts, 1);
  await guard.run(() => {});
  resolveStart('late session');
  assert.equal(await first, 'late session');
  assert.equal(guard.waiting, true);
  assert.equal(f.app.autoRender, false);
  guard.cancel();
  t.mock.timers.tick(100);
  assert.equal(timeouts, 1);
  clean(f.app);
});

test('views clear timeout and a late successful start cannot restore a newer guard', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture();
  let timeouts = 0, resolveStart;
  const guard = createXrStartupGuard(f.app, { timeoutMs: 10, onTimeout() { timeouts++; } });
  const first = guard.run(() => new Promise((resolve) => { resolveStart = resolve; }));
  f.app.xr.active = true;
  f.tick([{}]);
  await guard.run(() => {});
  resolveStart('late success');
  assert.equal(await first, 'late success');
  assert.equal(guard.waiting, true);
  guard.cancel();
  t.mock.timers.tick(100);
  assert.equal(timeouts, 0);
  clean(f.app);
});

test('end, cancellation and destruction are idempotent; sequential AR/VR entry is reusable', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture(), guard = createXrStartupGuard(f.app, { timeoutMs: 10, onTimeout() { assert.fail('stale timeout'); } });
  for (const stop of [() => f.app.xr.emit('end'), () => guard.cancel(), () => guard.destroy()]) {
    await guard.run(() => {});
    stop(); stop();
    assert.equal(guard.waiting, false);
    assert.equal(f.app.render, f.render);
    assert.equal(f.app.autoRender, true);
    clean(f.app);
    t.mock.timers.tick(20);
  }
  assert.throws(() => guard.run(() => {}), /xr_startup_guard_destroyed/);
});

test('rejects overlapping entry without changing the pending guard', async () => {
  const f = fixture(), guard = createXrStartupGuard(f.app);
  await guard.run(() => {});
  assert.throws(() => guard.run(() => assert.fail('must not start twice')), /xr_startup_guard_busy/);
  assert.equal(guard.waiting, true);
  guard.cancel();
  clean(f.app);
});

test('restores inherited render without leaving an own property; never swallows graphics errors', async () => {
  const f = fixture();
  delete f.app.render;
  const error = new Error('real graphics error');
  const proto = Object.create(Object.getPrototypeOf(f.app));
  proto.render = function () { assert.equal(this, f.app); throw error; };
  Object.setPrototypeOf(f.app, proto);
  const guard = createXrStartupGuard(f.app);
  await guard.run(() => {});
  f.app.render();
  guard.cancel();
  assert.equal(Object.hasOwn(f.app, 'render'), false);
  assert.throws(() => f.app.render(), (e) => e === error);
  clean(f.app);
});

test('requires current-session views and a non-lost device before restoring the draw boundary', async () => {
  const f = fixture(), guard = createXrStartupGuard(f.app);
  await guard.run(() => {});
  f.app.xr.active = true; f.app.xr.views.list = [{}];
  f.app.xr.emit('update', { session: {} });
  assert.equal(guard.waiting, true);
  f.app.graphicsDevice = { contextLost: true };
  f.app.xr.emit('update', { session: f.app.xr.session });
  assert.equal(guard.waiting, true);
  f.app.graphicsDevice.contextLost = false;
  f.app.xr.emit('update', { session: f.app.xr.session });
  assert.equal(guard.waiting, false); clean(f.app);
});

test('preserves the exact own render descriptor on cancellation', async () => {
  const f = fixture();
  Object.defineProperty(f.app, 'render', { value: f.render, configurable: true, enumerable: false, writable: true });
  const descriptor = Object.getOwnPropertyDescriptor(f.app, 'render');
  const guard = createXrStartupGuard(f.app);
  await guard.run(() => {}); guard.cancel();
  assert.deepEqual(Object.getOwnPropertyDescriptor(f.app, 'render'), descriptor);
  clean(f.app);
});

test('rejects an unbounded/invalid timeout before mutating the host', () => {
  const f = fixture();
  for (const timeoutMs of [0, -1, Infinity, NaN]) {
    assert.throws(() => createXrStartupGuard(f.app, { timeoutMs }), /xr_startup_timeout_invalid/);
  }
  assert.equal(f.app.render, f.render);
  clean(f.app);
});
