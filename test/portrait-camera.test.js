import test from 'node:test';
import assert from 'node:assert/strict';
import { attachPortraitFloorJoin } from '../src/portrait-floor-join.js';

const flat = { anchor: { y: 1, z: 5 }, rigY: 1.5, scale: .5,
  lane: { widthWU: 4, farWU: 70.5 } };
function renderer(widthCssPx, heightCssPx) {
  return { widthCssPx, heightCssPx, hosted: { flat }, xr: { presenting: false },
    xrFloor: { radius: 1, topHeight: .012 },
    currentXrTrackJoin() { return this.xr.presenting ? 'xr' : null; } };
}

test('hosted portrait joins under the platform cap and restores on disposal', () => {
  const r = renderer(412, 810), original = r.currentXrTrackJoin;
  const dispose = attachPortraitFloorJoin(r);
  assert.deepEqual(r.currentXrTrackJoin(), { nearZ: 5, edgeZ: 3, floorTopY: -1.976,
    trackY: -1.998, joinWidthWU: 4, depthWU: 75.5 });
  r.xr.presenting = true;
  assert.equal(r.currentXrTrackJoin(), 'xr');
  r.xr.presenting = false;
  r.widthCssPx = 850;
  assert.equal(r.currentXrTrackJoin(), null);
  r.widthCssPx = 412;
  dispose();
  assert.equal(r.currentXrTrackJoin, original);
  assert.equal(r.currentXrTrackJoin(), null);
});

for (const [w, h] of [[850, 390], [1600, 1000], [400, 400]]) {
  test(`unchanged flat join at ${w}x${h}`, () => {
    const r = renderer(w, h);
    attachPortraitFloorJoin(r);
    assert.equal(r.currentXrTrackJoin(), null);
  });
}

test('portrait without hosted flat state delegates to renderer', () => {
  const r = renderer(320, 568);
  attachPortraitFloorJoin(r);
  r.hosted = null;
  assert.equal(r.currentXrTrackJoin(), null);
});
