// @ts-check
// Batched hand joints (src/menu/xr-hand-batch.js): every joint PlayCanvas asks for is answered from
// one fillPoses / fillJointRadii pair; anything incomplete falls back to the real frame.
import test from "node:test";
import assert from "node:assert/strict";
import * as pc from "playcanvas";
import { batchXrHandPoses } from "../src/menu/xr-hand-batch.js";

function setup() {
  const ids = ["wrist", "middle-finger-metacarpal", "index-finger-tip"];
  const spaces = new Map(ids.map((id) => [id, { id }]));
  /** @type {Record<string, unknown>} */
  const seen = {};
  const hand = {
    joints: ids.map((id) => ({ id })), _manager: { _referenceSpace: {} }, _inputSource: { _xrInputSource: { hand: spaces } },
    /** @param {{getJointPose: (space: unknown, base: unknown) => unknown}} frame */
    update(frame) { for (const id of ids) seen[id] = frame.getJointPose(spaces.get(id), this._manager._referenceSpace); }
  };
  const calls = { single: 0, poses: 0, radii: 0 };
  const session = { visibilityState: "visible" };
  const matrix = new pc.Mat4();
  const frame = {
    session, valid: true,
    getJointPose() { calls.single++; return "native"; },
    fillPoses(/** @type {{id: string}[]} */ list, /** @type {unknown} */ _base, /** @type {Float32Array} */ out) {
      calls.poses++;
      list.forEach((space, i) => out.set(matrix.setTRS(new pc.Vec3(ids.indexOf(space.id), 2, 3), new pc.Quat().setFromEulerAngles(10, 20, 30), pc.Vec3.ONE).data, i * 16));
      return this.valid;
    },
    fillJointRadii(/** @type {unknown[]} */ list, /** @type {Float32Array} */ out) { calls.radii++; list.forEach((_, i) => { out[i] = .01 * (i + 1); }); return true; }
  };
  return { ids, hand, frame, calls, seen };
}

test("a tracked hand reads all its joints with one batched call", () => {
  const { ids, hand, frame, calls, seen } = setup();
  batchXrHandPoses(pc, hand);
  const patched = hand.update;
  batchXrHandPoses(pc, hand);
  assert.equal(hand.update, patched, "patched once");
  for (let n = 1; n <= 2; n++) {
    hand.update(frame);
    assert.deepEqual(calls, { single: 0, poses: n, radii: n });
  }
  const want = new pc.Quat().setFromEulerAngles(10, 20, 30);
  ids.forEach((id, i) => {
    const pose = /** @type {{radius: number, transform: {position: pc.Vec3, orientation: pc.Quat}}} */ (seen[id]);
    assert.deepEqual([pose.transform.position.x, pose.transform.position.y, pose.transform.position.z], [i, 2, 3]);
    assert.ok(pose.transform.orientation.equalsApprox(want, 1e-6));
    assert.ok(Math.abs(pose.radius - .01 * (i + 1)) < 1e-7);
  });
});

test("incomplete, hidden or unsupported frames are read as PlayCanvas reads them", () => {
  const { hand, frame, calls, seen } = setup();
  batchXrHandPoses(pc, hand);
  frame.valid = false;
  hand.update(frame);
  assert.equal(seen.wrist, "native");
  assert.equal(calls.single, 3);
  frame.valid = true; frame.session.visibilityState = "hidden";
  hand.update(frame);
  assert.equal(calls.poses, 1, "no batch while hidden");
  frame.session.visibilityState = "visible";
  hand.update({ ...frame, fillPoses: undefined });
  assert.equal(calls.single, 9);
  batchXrHandPoses(pc, null);
});
