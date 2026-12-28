import test from 'node:test';
import assert from 'node:assert/strict';
import { attachPortraitCamera } from '../src/portrait-camera.js';

test('missing and unknown choices use label-free Flow fill and desktop Boxing', () => {
  for (const search of ['', '?portraitCam=', '?portraitCam=constructor', '?portraitCam=Fill']) {
    for (const [w,h] of [[412,810],[320,568]]) {
      const r = { hosted: { flat: {} }, widthCssPx:w, heightCssPx:h, responsiveCameraFovDegrees: () => 94 };
      const cam = attachPortraitCamera(r, search);
      cam.update(true, 'flow');
      assert.deepEqual(cam.variant('flow'), { y:1, pitch:0, halfWidth:2.05 });
      assert.equal(r.responsiveCameraFovDegrees(), 360 / Math.PI * Math.atan(2.05*h/(5*w)));
      cam.update(true, 'boxing');
      assert.equal(cam.variant('boxing'), null);
      assert.equal(r.responsiveCameraFovDegrees(), 94);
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
