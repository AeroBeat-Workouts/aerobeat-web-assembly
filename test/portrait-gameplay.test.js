import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { effectivePortraitTrackExtensionWorldUnits } from '../src/portrait-track-coverage.js';

import { attachPortraitCamera } from '../src/portrait-camera.js';

// Exercise the runtime methods up to frame construction without booting the browser.
const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const extension = source.split('\n  visualTrackExtensionWorldUnits(')[1].split('\n  rendererFrame(')[0];
const render = source.split('\n  renderGameplay(')[1].split('    const frame = this.rendererFrame();')[0];
const runtime = Function('effectivePortraitTrackExtensionWorldUnits', `
  const flatLaneCalibrations = { flow: { cellMetres: .5 }, boxing: { cellMetres: .4 } };
  const gameplayCameraPoseBounds = { rotationEulerDegrees: { xPitch: [-77.349303, 77.349303] } };
  const gameplayWorldGrid = { floorY: 0 }, rendererVisualScalesId = () => 0;
  return { visualTrackExtensionWorldUnits(${extension}, renderGameplay(${render} } };
`)(effectivePortraitTrackExtensionWorldUnits);

for (const [name, hostedFlat, xrPresentation, widthCssPx, heightCssPx, portrait] of [
  ['hosted portrait', true, false, 320, 568, true],
  ['landscape', true, false, 850, 390, false],
  ['square', true, false, 500, 500, false],
  ['XR', true, true, 320, 568, false],
  ['non-hosted', false, false, 320, 568, false]
]) test(`${name}: gameplay pose and visual track extension`, () => {
  const applied = {};
  const renderer = {
    widthCssPx, heightCssPx, applyProductionCameraPose() {},
    setGameplayCameraPose(mode, pose) { applied[mode] = pose; },
    cameraEntity: { getPosition: () => ({ z: 8 }), camera: {
      nearClip: .1, worldToScreen: ({ z }) => ({ y: z * 100 })
    } }
  };
  const pose = xPitch => ({ position: { z: 8 }, rotationEulerDegrees: { xPitch, yYaw: 2 } });
  const cameraPoses = { flow: pose(0), boxing: pose(-5) };
  renderer.hosted = { flat: hostedFlat };
  const owner = hostedFlat && { portraitCamera: attachPortraitCamera(renderer, '') };
  const app = { ...runtime, hostedFlat: owner, xrPresentation, cameraPoses, equipmentModeForSession: () => 'flow',
    graph: { renderer, gameplay: { getSnapshot: () => ({ session: {} }) } } };
  app.renderGameplay();
  for (const mode of ['flow', 'boxing']) {
    if (portrait && mode === 'flow') assert.deepEqual(applied.flow, {position:{x:.05,y:1,z:5},rotationEulerDegrees:{xPitch:0,yYaw:0,zRoll:0}});
    else if (portrait) assert.deepEqual(applied.boxing, {position:{x:.05,y:2,z:3},rotationEulerDegrees:{xPitch:-5,yYaw:0,zRoll:0}});
    else assert.equal(applied[mode], cameraPoses[mode]);
    const previous = effectivePortraitTrackExtensionWorldUnits(1, {
      widthCssPx, heightCssPx, cameraZ: 8, nearClip: .1, projectNearEdgeY: z => z * 100
    });
    assert.equal(app.visualTrackExtensionWorldUnits(1, mode), portrait ? (mode === 'flow' ? 5.4 : 4.75) : previous);
  }
  assert.deepEqual(cameraPoses, { flow: pose(0), boxing: pose(-5) });
  cameraPoses.flow = pose(3);
  cameraPoses.boxing = pose(-75);
  app.renderGameplay();
  assert.equal(applied.flow.rotationEulerDegrees.xPitch, portrait ? 0 : 3);
  if (portrait) assert.equal(applied.boxing.rotationEulerDegrees.xPitch, -5);
  else assert.equal(applied.boxing, cameraPoses.boxing);
});

test('an unchanged camera pose is sent once, and again whenever the renderer no longer holds it', () => {
  const sent = [];
  const renderer = { widthCssPx: 850, heightCssPx: 390, gameplayCameraPoses: {},
    setGameplayCameraPose(mode, pose) { sent.push(mode); this.gameplayCameraPoses = { ...this.gameplayCameraPoses, [mode]: { ...pose } }; } };
  const pose = xPitch => ({ position: { z: 8 }, rotationEulerDegrees: { xPitch, yYaw: 2 } });
  const app = { ...runtime, xrPresentation: true, cameraPoses: { flow: pose(0), boxing: pose(-5) }, equipmentModeForSession: () => 'flow',
    graph: { renderer, gameplay: { getSnapshot: () => ({ session: {} }) } } };
  const frame = () => { sent.length = 0; app.renderGameplay(); return [...sent]; };
  assert.deepEqual(frame(), ['flow', 'boxing']);
  assert.deepEqual(frame(), []);
  app.cameraPoses = { ...app.cameraPoses, flow: pose(3) };
  assert.deepEqual(frame(), ['flow'], 'a changed pose');
  renderer.gameplayCameraPoses = {};
  assert.deepEqual(frame(), ['flow', 'boxing'], 'the same renderer after detaching');
  renderer.setGameplayCameraPose('boxing', pose(9));
  assert.deepEqual(frame(), ['boxing'], 'another caller replaced it');
  assert.deepEqual(frame(), []);
});
