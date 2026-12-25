// @ts-check
// Leaving VR while the menu is turned (j7thg). Flat parts keep the place they are built at, and the
// host rebuilds its page inside onChange, so the design frame must already face forward by then.
// Source regression only: no headset or browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as pc from 'playcanvas';
import { createXr } from '../src/menu/xr.js';

const runtime = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
function part(start, end) {
  const from = runtime.indexOf(start), to = runtime.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `runtime.js still has "${start.trim()}"`);
  return runtime.slice(from, to);
}

for (const restoreFlat of [true, false]) for (const yaw of [90, 180, -90])
  test(`menu faces forward before the page rebuilds on leaving VR (turned ${yaw}, restoreFlat ${restoreFlat})`, async () => {
    const calls = [], ctx = { xr: true };
    const rig = { setPosition: () => calls.push('rig') };
    const cam = { getRotation: () => new pc.Quat().setFromEulerAngles(-6, 0, 0), setLocalPosition() {}, setLocalEulerAngles() {}, camera: {} };
    const menu = new Function('pc', 'ctx', 'rig', 'cam', 'fitView', `
      const DW=1600, DH=1000, TAN=.5, FOCAL=1000, PITCH=-6, CAM_POS=new pc.Vec3(0,1.6,0);
      ${part('  const CAM_ROT =', '  const worldLayer =')}
      ${part('  function setPanelYaw(', '  if (hudYaw)')}
      const { onEnd } = { ${part('    onEnd: (', '\n  });')} };
      return { setPanelYaw, worldAt, onEnd, rotation: CAM_ROT };`)(pc, ctx, rig, cam, () => calls.push('fit'));
    const emitter = () => new pc.EventHandler();
    const xr = Object.assign(emitter(), { supported: true, active: false, type: 'immersive-vr', session: new EventTarget(),
      input: Object.assign(emitter(), { inputSources: [], _getByInputSource: () => null, _addInputSource() {} }),
      views: { list: [] }, xrBridge: { presentationLayer: { framebufferWidth: 2048, framebufferHeight: 1024 } },
      isAvailable: () => true, end(cb) { xr.fire('end'); cb?.(); } });
    const app = Object.assign(emitter(), { xr, graphicsDevice: new pc.NullGraphicsDevice(/** @type {any} */ ({ width: 640, height: 480 })), drawLine() {}, render() {} });
    const api = createXr(/** @type {any} */ ({ pc, app, cam, rig: {}, hands: { setRay() {} }, rayToDesign: () => null, onStart() {}, onEnd: menu.onEnd }));
    const forward = menu.worldAt(800, 500, 2);
    xr.fire('start');
    assert.equal(api.active, true);
    menu.setPanelYaw(yaw);
    assert.ok(menu.worldAt(800, 500, 2).distance(forward) > 1, 'the menu is turned before leaving');
    const seen = [];
    api.onChange(() => seen.push({ active: api.active, centre: menu.worldAt(800, 500, 2), rotation: menu.rotation.clone() }));
    await api.end({ restoreFlat });
    assert.ok(seen.length > 0, 'leaving VR tells the host');
    for (const at of seen) {
      assert.equal(at.active, false);
      assert.ok(at.centre.distance(forward) < 1e-5, 'a part built now is in front of the player');
      assert.ok(Math.abs(at.rotation.getEulerAngles().y) < 1e-4);
    }
    assert.deepEqual(calls, restoreFlat ? ['rig', 'fit'] : []);
  });
