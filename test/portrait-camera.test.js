import test from 'node:test';
import assert from 'node:assert/strict';
import { portraitChoice, attachPortraitCamera } from '../src/portrait-camera.js';

test('only explicit portrait camera choices opt in', () => {
  for (const name of ['current','fill','tight','low','high']) assert.equal(portraitChoice(`?portraitCam=${name}`), name);
  for (const search of ['', '?portraitCam=', '?portraitCam=constructor']) assert.equal(attachPortraitCamera({}, search), null);
});

test('flat portrait fit and centre underlap leave landscape, desktop and XR alone', t => {
  const label = {style:{}, remove(){}};
  globalThis.document = {createElement:()=>label, body:{append(){}}};
  t.after(() => delete globalThis.document);
  const flat = {anchor:{y:1,z:5}, scale:.6, rigY:1.6, lane:{farWU:67,widthWU:4.2}};
  const r = {hosted:{flat}, xr:{presenting:false}, xrFloor:{radius:1.5,topHeight:.012},
    currentXrTrackJoin:()=>null, responsiveCameraFovDegrees:()=>94};
  const cam = attachPortraitCamera(r,'?portraitCam=fill');
  for (const [width,height,xr] of [[1600,1000,false],[850,390,false],[412,810,true],[400,400,false]]) {
    r.widthCssPx=width; r.heightCssPx=height; r.xr.presenting=xr;
    assert.equal(cam.update(true),null);
    assert.equal(label.hidden,true);
    assert.equal(r.currentXrTrackJoin(),null);
    assert.equal(r.responsiveCameraFovDegrees(),94);
  }
  r.widthCssPx=412; r.heightCssPx=810;
  assert.equal(cam.update(true).pitch,0);
  assert.equal(label.hidden,false);
  assert.ok(Math.abs(r.responsiveCameraFovDegrees()-77.74)<.02);
  const join=r.currentXrTrackJoin();
  assert.equal(join.nearZ,5);
  assert.equal(join.depthWU-join.nearZ,67);
  assert.ok(Math.abs((join.floorTopY-join.trackY)*flat.scale-.011)<1e-8);
  cam.dispose();
  assert.equal(r.currentXrTrackJoin(),null);
  assert.equal(r.responsiveCameraFovDegrees(),94);
});
