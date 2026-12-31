import test from 'node:test';
import assert from 'node:assert/strict';
import { attachPortraitCamera } from '../src/portrait-camera.js';

import { attachPortraitFloorJoin } from '../src/portrait-floor-join.js';

for (const [lanes,k] of [['narrow',.85],['narrower',.7]]) {
  for (const [name,halfWidth,fixed] of [['',null,85],['fill',2.05],['tight',1.95],['low',null]]) {
    test(`${lanes} scales ${name || 'default'} fit and floor only in flat portrait`, t => {
      const label = {style:{},remove(){this.removed=true;}};
      globalThis.document = {createElement:()=>label, body:{append(){}}};
      t.after(()=>delete globalThis.document);
      const flat = {anchor:{y:1,z:5},rigY:1.5,scale:.5,lane:{widthWU:4,farWU:70}};
      const fit = () => 94;
      const r = {hosted:{flat},xr:{},xrFloor:{radius:1,topHeight:.012},currentXrTrackJoin:()=>null,
        responsiveCameraFovDegrees:fit,setHostedFlatLanePitch(value){this.pitch=value;}};
      const cam = attachPortraitCamera(r, `?portraitCam=${name}&portraitLanes=${lanes}`);
      const detach = attachPortraitFloorJoin(r,cam);
      assert.equal(label.textContent, `${name ? `Cam: ${name}\n` : ''}Lanes: ${lanes}`);
      assert.match(label.style.cssText,/white-space:pre-line/);
      for (const [w,h,xr,parked,enabled,active] of [
        [390,850,false,false,true,true],[850,390,false,false,true,false],
        [400,400,false,false,true,false],[0,810,false,false,true,false],
        [390,850,true,false,true,false],[390,850,false,true,true,false],
        [390,850,false,false,false,false],[412,810,false,false,true,true]
      ]) {
        r.widthCssPx=w; r.heightCssPx=h; r.xr.presenting=xr; r.hosted.parked=parked;
        cam.update(enabled,'flow');
        assert.equal(label.hidden,!active);
        assert.equal(r.pitch,active?k:1);
        const fov=r.responsiveCameraFovDegrees();
        if (active) {
          const span=halfWidth || 5*w/h*Math.tan((fixed ?? 94)*Math.PI/360);
          assert.ok(Math.abs(5*w/h*Math.tan(fov*Math.PI/360)-span*k)<1e-10);
          assert.equal(r.currentXrTrackJoin().joinWidthWU,4*k);
        } else assert.equal(fov,94);
      }
      cam.dispose(); detach();
      assert.equal(r.pitch,1);
      assert.equal(label.removed,true);
      assert.equal(r.responsiveCameraFovDegrees,fit);
      assert.equal(r.currentXrTrackJoin(),null);
    });
  }
}

test('missing and unknown choices use the label-free per-sport portrait defaults', () => {
  for (const search of ['', '?portraitCam=', '?portraitCam=constructor', '?portraitCam=Fill']) {
    for (const [w,h] of [[412,810],[320,568]]) {
      const r = { hosted: { flat: {} }, widthCssPx:w, heightCssPx:h, responsiveCameraFovDegrees: () => 94 };
      const cam = attachPortraitCamera(r, search);
      cam.update(true, 'flow');
      assert.deepEqual(cam.variant('flow'), { y: 1, z: 5, pitch: 0, fov: 85 });
      assert.equal(r.responsiveCameraFovDegrees(), 85);
      cam.update(true, 'boxing');
      assert.deepEqual(cam.variant('boxing'), { y: 2, z: 3, pitch: -5, fov: 95 });
      assert.equal(r.responsiveCameraFovDegrees(), 95);
      cam.dispose();
    }
  }
});

for (const [name, y, pitch, halfWidth] of [
  ['current'], ['fill', 1, 0, 2.05], ['tight', 1, 0, 1.95], ['low', .5, -20], ['high', 3, -22]
]) test(`${name} follows hosted portrait and restores fit`, t => {
  const label = { style: {}, remove() { this.removed = true; } };
  globalThis.document = { createElement: () => label, body: { append() {} } };
  t.after(() => delete globalThis.document);
  const fit = () => 94, join = () => null;
  const r = { hosted: {}, xr: {}, responsiveCameraFovDegrees: fit, currentXrTrackJoin: join };
  const cam = attachPortraitCamera(r, `?other=1&portraitCam=${name}`);
  assert.equal(label.textContent, `Cam: ${name}`);
  for (const [w,h,xr,flat] of [[412,810,false,true],[1600,1000,false,true],[850,390,false,true],
    [412,810,true,true],[412,810,false,false],[400,400,false,true],[0,810,false,true]]) {
    r.widthCssPx = w; r.heightCssPx = h; r.xr.presenting = xr; r.hosted.flat = flat;
    const active = w === 412 && !xr && flat;
    cam.update(h > w);
    const result = cam.variant('flow');
    assert.equal(result, cam.variant('boxing'));
    assert.equal(label.hidden, !active);
    if (active && y !== undefined) assert.deepEqual([result.y,result.pitch], [y,pitch]);
    else assert.equal(result?.y, undefined);
    assert.equal(r.responsiveCameraFovDegrees(), active && halfWidth ? 360 / Math.PI * Math.atan(halfWidth*h/(5*w)) : 94);
    assert.equal(r.currentXrTrackJoin, join);
  }
  cam.dispose();
  assert.equal(label.removed, true);
  assert.equal(r.responsiveCameraFovDegrees, fit);
});
