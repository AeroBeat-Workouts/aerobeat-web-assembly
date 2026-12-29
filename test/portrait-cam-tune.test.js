import test from 'node:test';
import assert from 'node:assert/strict';
import { attachPortraitCamera } from '../src/portrait-camera.js';
import { createCamTune, CAM_TUNE_KEY } from '../src/portrait-cam-tune.js';

const memory = (initial = null) => { const m = new Map(initial ? [[CAM_TUNE_KEY, initial]] : []); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const poses = { flow: { position: { x: .05, y: 1, z: 5 }, rotationEulerDegrees: { xPitch: 0, yYaw: 0, zRoll: 0 } },
  boxing: { position: { x: .05, y: 2, z: 5 }, rotationEulerDegrees: { xPitch: -5, yYaw: 0, zRoll: 0 } } };

function fakeDocument() {
  const made = [];
  const node = tag => { const n = { tag, style: {}, dataset: {}, children: [], hidden: false, listeners: {},
    append(...c) { this.children.push(...c); }, remove() { this.removed = true; }, setAttribute() {},
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); } }; made.push(n); return n; };
  return { made, createElement: node, body: node('body'), activeElement: null };
}
const renderer = (w = 412, h = 810) => ({ hosted: { flat: {} }, xr: {}, widthCssPx: w, heightCssPx: h, responsiveCameraFovDegrees: () => 94 });

test('without camTune the defaults and labels are unchanged', t => {
  globalThis.document = fakeDocument(); t.after(() => delete globalThis.document);
  for (const search of ['', '?camTune=', '?portraitCam=low']) {
    const r = renderer(), cam = attachPortraitCamera(r, search.replace('?camTune=', ''), s => poses[s]);
    cam.update(true, 'boxing');
    assert.equal(document.made.some(n => n.id === 'cam-tune-panel'), false);
    if (!search) { assert.deepEqual(cam.variant('boxing'), { y: 2, z: 3, pitch: -5, fov: 95 }); assert.deepEqual(cam.variant('flow'), { y: 1, z: 5, pitch: 0, fov: 85 }); }
    cam.dispose();
  }
});

test('camTune starts from the current portrait defaults for both sports', t => {
  globalThis.document = fakeDocument(); t.after(() => delete globalThis.document);
  globalThis.localStorage = memory(); t.after(() => delete globalThis.localStorage);
  const r = renderer(), cam = attachPortraitCamera(r, '?camTune=1', s => poses[s]);
  cam.update(true, 'flow');
  assert.deepEqual(cam.variant('flow'), { y: 1, z: 5, pitch: 0, tuned: true });
  assert.equal(r.responsiveCameraFovDegrees(), 85);
  cam.update(true, 'boxing');
  assert.deepEqual(cam.variant('boxing'), { y: 2, z: 3, pitch: -5, tuned: true });
  assert.equal(r.responsiveCameraFovDegrees(), 95);
  const panel = document.made.find(n => n.id === 'cam-tune-panel');
  assert.equal(panel.hidden, false);
  // Landscape, XR and ended play hide the panel and use the renderer unchanged.
  for (const change of [() => { r.widthCssPx = 850; r.heightCssPx = 390; }, () => { r.xr.presenting = true; }, () => { r.hosted.parked = true; }]) {
    const saved = { ...r, xr: { ...r.xr }, hosted: { ...r.hosted } };
    change(); cam.update(true, 'boxing');
    assert.equal(cam.variant('boxing'), null); assert.equal(r.responsiveCameraFovDegrees(), 94); assert.equal(panel.hidden, true);
    Object.assign(r, saved); cam.update(true, 'boxing'); assert.equal(panel.hidden, false);
  }
  cam.dispose();
  assert.equal(panel.removed, true);
});

test('edits apply live per sport, persist, reset and export one JSON', () => {
  const storage = memory();
  const make = () => createCamTune({ storage, defaults: s => ({ y: poses[s].position.y, z: 5, pitch: poses[s].rotationEulerDegrees.xPitch }), autoFov: s => s === 'flow' ? 77.74 : 94.47, viewport: () => ({ width: 412, height: 810 }) });
  const tune = make();
  tune.set('boxing', 'z', 3.5); tune.set('boxing', 'fov', 70); tune.set('boxing', 'pitch', -400);
  assert.deepEqual(tune.values('boxing'), { y: 2, z: 3.5, pitch: -60, fov: 70 });
  assert.deepEqual(tune.values('flow'), { y: 1, z: 5, pitch: 0, fov: null });
  const again = make();
  assert.deepEqual(again.values('boxing'), { y: 2, z: 3.5, pitch: -60, fov: 70 });
  const json = again.json();
  assert.equal(json.schema, 'aerobeat/portrait-camera-tune');
  assert.deepEqual(json.viewport, { width: 412, height: 810 });
  assert.deepEqual(json.boxing, { height: 2, distance: 3.5, pitchDegrees: -60, fovDegrees: 70, fovAuto: false });
  assert.equal(json.flow.fovAuto, true); assert.equal(json.flow.fovDegrees, 77.74);
  again.reset('boxing');
  assert.deepEqual(make().values('boxing'), { y: 2, z: 5, pitch: -5, fov: null });
});

test('Boxing closer preset moves the Boxing camera toward the gloves and keeps Flow', () => {
  const storage = memory(JSON.stringify({ flow: { y: 1.2 } }));
  const tune = createCamTune({ storage, preset: 'boxing-closer', defaults: s => ({ y: poses[s].position.y, z: 5, pitch: poses[s].rotationEulerDegrees.xPitch }), autoFov: () => 94, viewport: () => ({ width: 412, height: 810 }) });
  const boxing = tune.values('boxing');
  assert.ok(boxing.z < 5 && boxing.y < 2);
  assert.equal(tune.values('flow').y, 1.2);
  assert.ok(JSON.parse(storage.getItem(CAM_TUNE_KEY)).boxing);
  assert.equal(createCamTune({ storage: memory('{bad'), defaults: () => ({ y: 1, z: 5, pitch: 0 }), autoFov: () => 90, viewport: () => ({ width: 1, height: 2 }) }).values('flow').y, 1);
});

test('HUD scale: URL variants, camTune slider wins, reset and export', async () => {
  const { portraitHudScale, portraitHudLabel, setTunedPortraitHudScale } = await import('../src/portrait-hud.js');
  for (const [q, k, tag] of [['', 1, null], ['?portraitHud=110', 1.1, 'HUD: 110'], ['?portraitHud=125', 1.25, 'HUD: 125'], ['?portraitHud=140', 1.4, 'HUD: 140'], ['?portraitHud=999', 1, null]]) {
    assert.equal(portraitHudScale(q), k); assert.equal(portraitHudLabel(q), tag);
  }
  const storage = memory();
  const tune = createCamTune({ storage, hudDefault: 1.25, onHudScale: setTunedPortraitHudScale, defaults: () => ({ y: 1, z: 5, pitch: 0 }), autoFov: () => 90, viewport: () => ({ width: 412, height: 810 }) });
  assert.equal(tune.hudScale, 1.25); assert.equal(portraitHudScale('?portraitHud=125'), 1.25);
  tune.hudScale = 1.6;
  assert.equal(portraitHudScale('?portraitHud=125'), 1.6);
  assert.equal(tune.json().hudScale, 1.6);
  assert.equal(JSON.parse(storage.getItem(CAM_TUNE_KEY)).hudScale, 1.6);
  tune.reset('flow');
  assert.equal(tune.hudScale, 1.25); assert.equal(portraitHudScale(''), 1);
  setTunedPortraitHudScale(null);
});

test('camTune default FOV keeps the narrow-lane scaling', t => {
  globalThis.document = fakeDocument(); t.after(() => delete globalThis.document);
  globalThis.localStorage = memory(); t.after(() => delete globalThis.localStorage);
  const r = renderer(); r.setHostedFlatLanePitch = () => {};
  const plain = attachPortraitCamera(renderer(), '', s => poses[s]), narrow = attachPortraitCamera(r, '?camTune=1&portraitLanes=narrow', s => poses[s]);
  plain.update(true, 'flow'); narrow.update(true, 'flow');
  const expected = 360 / Math.PI * Math.atan(.85 * Math.tan(85 * Math.PI / 360));
  assert.ok(Math.abs(r.responsiveCameraFovDegrees() - expected) < 1e-9);
  plain.dispose(); narrow.dispose();
});
