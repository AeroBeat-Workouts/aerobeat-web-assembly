// @ts-check
// Real host Continue/poll functions, real local profile; native DTOs are fixtures.
// No actual camera, native measurement, headset or rendered-pixel proof here.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { isBodyMetricsProfile } from '@aerobeat/web-input';
import { isXrBodyMetrics } from '../src/xr-body-metrics.js';
import { createCalibrationProfile } from '../src/integration/calibration-profile.js';

const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function actual(name) {
  const start = source.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  assert.ok(start >= 0, `actual host function ${name}`);
  const rest = source.slice(start), next = /\n(?:async )?function \w+\(/.exec(rest);
  return next ? rest.slice(0, next.index) : rest;
}
const webcam = { version: 1, units: 'projected_world', shoulderWidthWorldUnits: 1.2,
  shoulderToWristWorldUnits: { left: 1.8, right: 1.9 }, padding: { left: .1, right: .1, top: .1, bottom: .1 } };
const xrMetrics = { version: 1, units: 'metres', armSpanM: 1.6, shoulderHeightM: 1.4, eyeToShoulderM: .25, spanMeasurement: 'both' };
async function host({ xr = false, cancelError = null, saved = true } = {}) {
  const rows = new Map(), profile = createCalibrationProfile({ storage: { getItem: k => rows.get(k) ?? null,
    setItem: (k, v) => rows.set(k, v), removeItem: k => rows.delete(k) }, native: { webcam: isBodyMetricsProfile, xr: isXrBodyMetrics } });
  profile.setInputMode(xr ? 'vr' : 'webcam');
  const measured = { source: xr ? 'xr' : 'webcam', status: 'measured', fresh: true, tracking: true,
    calibrationId: 'fixture-measured-one', measuredProfile: xr ? xrMetrics : webcam };
  if (saved) await profile.saveMeasured({ schemaVersion: 1, profiles: { [measured.source]: measured.measuredProfile } }, { calibrationMethod: 'measured_t_pose' });
  let snapshot = { ...measured }, now = 1000, key = 'same'; const calls = [], capture = [], saves = [];
  const saveMeasured = profile.saveMeasured;
  profile.saveMeasured = (...args) => { saves.push(args[0]); return saveMeasured(...args); };
  const ui = { complete: saved, busy: false, recalibrating: false, error: '', status: 'Calibration complete.', generation: 1,
    savedCommit: saved ? measured.measuredProfile : null, native: snapshot, requestKey: 'same', returning: false,
    framingOk: true, inGame: false, lastPoll: 0, trackingPassed: true };
  const vertical = { route: xr ? 'setup-vr' : 'setup-webcam' }, routes = [];
  const context = vm.createContext({ calibrationUi: ui, vertical, state: { mode: 'menu' }, starting: false, auth: { athlete: null },
    menu: { xr: { active: xr } }, Date: { now: () => now }, calibrationProfile: profile,
    calibrationSource: () => xr ? 'xr' : 'webcam', calibrationConfigurationKey: () => key,
    game: { setWebcamCalibrationCaptureEnabled(enabled) { assert.equal(typeof enabled, 'boolean'); capture.push(enabled); },
      captureBodyMetrics: () => snapshot.measuredProfile,
      getWorkoutModifiersSnapshot: () => ({ oneHanded: null }), getBodyTrackingSnapshot: () => ({ feed: null }),
      cancelBodyTracking: async () => {}, getBodyCalibrationSnapshot: () => snapshot,
      getBodyFramingSnapshot: () => ({ fresh: true, fullBodyVisible: true }),
      cancelBodyCalibration: async () => { calls.push(['cancel']); if (cancelError) throw cancelError; } },
    refreshRound5() {}, showRound5: route => { routes.push(route); vertical.route = route; },
    beginCalibrationSetup: () => { throw new Error('unexpected new calibration'); },
    applyAthlete() {}, say: text => calls.push(['say', text]), message: String });
  vm.runInContext(['persistCurrentBodyCalibration', 'nativeCalibrationIsCurrent', 'hasSavedSetupCalibration', 'calibrationDisplayFrame', 'webcamView',
    'pollCalibrationSetup', 'finishCalibrationSetup', 'finishInputSetup', 'releaseCalibrationVrEntry', 'cancelCalibrationSetup'].map(actual).join('\n'), context);
  const call = name => vm.runInContext(`${name}()`, context);
  return { ui, vertical, routes, calls, capture, saves, profile, call, changeConfiguration() { key = 'new-current'; },
    set: patch => { snapshot = { ...snapshot, ...patch }; }, snapshot: () => snapshot,
    poll: () => { now += 100; call('pollCalibrationSetup'); },
    lose: () => { snapshot = { ...snapshot, status: 'pending', fresh: false, tracking: false, calibrationId: null }; } };
}
test('successful XR Continue clears request/native before existing cancel, retaining saved geometry', async () => {
  const h = await host({ xr: true }), saved = h.profile.metrics(); h.call('finishCalibrationSetup');
  assert.deepEqual(h.calls, [['cancel']]); assert.deepEqual(h.routes, ['home']);
  assert.equal(h.ui.requestKey, null); assert.equal(h.ui.native, null); assert.equal(h.ui.complete, true);
  assert.deepEqual(h.profile.metrics(), saved); h.changeConfiguration(); h.poll();
  assert.deepEqual(h.calls, [['cancel']]); assert.deepEqual(h.routes, ['home'], 'Home cannot restart setup after owner release');
});
test('XR finish cancellation errors use normal reporting and never rearm Home measurement', async () => {
  const h = await host({ xr: true, cancelError: new Error('setup owner stop failed') }); h.call('finishCalibrationSetup'); await Promise.resolve();
  assert.ok(h.calls.some(([kind, text]) => kind === 'say' && /setup owner stop failed/.test(text)));
  assert.equal(h.ui.requestKey, null); assert.equal(h.ui.native, null); h.changeConfiguration(); h.poll(); assert.deepEqual(h.routes, ['home']);
});
test('XR Continue refuses unfinished/busy/unsaved/wrong-mode setup before cancellation', async () => {
  for (const change of [h => { h.ui.complete = false; }, h => { h.ui.busy = true; },
    h => { h.profile.clearMode('xr'); }, h => { h.set({ source: 'webcam' }); }]) {
    const h = await host({ xr: true }); change(h); h.call('finishCalibrationSetup');
    assert.deepEqual(h.calls, []); assert.deepEqual(h.routes, []); assert.equal(h.ui.requestKey, 'same');
  }
});
test('webcam Continue retains its existing framing owner and native view', async () => {
  const h = await host(), native = h.ui.native; h.call('finishCalibrationSetup');
  assert.deepEqual(h.calls, []); assert.deepEqual(h.routes, ['home']); assert.equal(h.ui.requestKey, 'same'); assert.equal(h.ui.native, native);
  assert.equal(h.capture.at(-1), false); assert.equal(h.capture.includes(true), false);
});
for (const xr of [false, true]) test(`saved ${xr ? 'XR' : 'webcam'} remains complete and Continue works after arms lower`, async () => {
  const h = await host({ xr }); h.lose(); h.poll();
  assert.equal(h.ui.complete, true); if (!xr) assert.equal(h.call('webcamView').continueEnabled, true);
  assert.deepEqual(h.routes, [], 'completion alone is not an automatic first-run Continue');
  h.call('finishCalibrationSetup'); assert.deepEqual(h.routes, ['home']);
  assert.equal(h.snapshot().fresh, false); assert.equal(h.snapshot().tracking, false);
});
test('pending geometry without a successful local save cannot substitute for completion', async () => {
  const h = await host({ saved: false }); h.lose(); h.poll();
  assert.equal(h.ui.complete, false); assert.equal(h.call('webcamView').continueEnabled, false);
  h.call('finishCalibrationSetup'); assert.deepEqual(h.routes, []);
});
test('tracking recovery alone never navigates without Continue', async () => {
  const h = await host(); h.lose(); h.poll(); h.set({ status: 'measured', fresh: true, tracking: true, calibrationId: 'fixture-measured-one' }); h.poll();
  assert.deepEqual(h.routes, []);
});
test('explicit cancellation disables webcam capture and cannot navigate Home from late tracking', async () => {
  const h = await host(); h.lose(); h.poll(); await h.call('cancelCalibrationSetup');
  h.set({ status: 'measured', fresh: true, tracking: true, calibrationId: 'fixture-measured-one' }); h.poll();
  assert.equal(h.routes.includes('home'), false); assert.equal(h.ui.complete, false);
  assert.equal(h.capture.at(-1), false); assert.equal(h.capture.includes(true), false);
  assert.ok(h.profile.metrics(), 'Back is not a delete-local action');
});
for (const xr of [false, true]) test(`first completed ${xr ? 'XR' : 'webcam'} observation with null live ID durably saves before Continue`, async () => {
  const h = await host({ xr, saved: false }); h.set({ status: 'measured', calibrationId: null, fresh: false, tracking: false });
  const candidate = h.snapshot().measuredProfile; h.poll();
  assert.equal(h.ui.complete, false, 'asynchronous durable-save completion is still required');
  for (let i = 0; i < 12; i++) await Promise.resolve();
  assert.equal(h.ui.complete, true); assert.equal(h.ui.savedCommit, candidate);
  assert.deepEqual(h.profile.metrics().profiles[xr ? 'xr' : 'webcam'], candidate); assert.equal(h.saves.length, 1);
  assert.equal(h.snapshot().calibrationId, null); assert.equal(h.snapshot().fresh, false); assert.equal(h.snapshot().tracking, false);
  if (!xr) assert.equal(h.call('webcamView').continueEnabled, true);
  for (const calibrationId of ['reanchored-id', null, 'another-live-id']) {
    h.set({ calibrationId }); h.poll(); for (let i = 0; i < 12; i++) await Promise.resolve();
  }
  assert.equal(h.saves.length, 1, 'native candidate identity, not transient ID, deduplicates saves');
  h.call('finishCalibrationSetup'); assert.deepEqual(h.routes, ['home']);
  assert.equal(h.capture.includes(true), false, 'completion/Continue never rearms capture');
});
