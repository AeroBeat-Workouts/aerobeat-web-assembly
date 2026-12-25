// @ts-check
// Batched hand-joint poses for PlayCanvas's XrHand (aerobeat-web-assembly-t4ia3).
//
// WHY: with hand tracking, PlayCanvas 2.21 XrHand.update calls XRFrame.getJointPose once per joint,
// 25 per hand per frame, each allocating a pose and transform (about 0.46 ms per frame on Quest 2).
// Every joint is still wanted: the renderer reads the wrist and middle metacarpal, and PlayCanvas
// derives the hand's fist squeeze and pointer ray from most of the others. So none are skipped;
// they are fetched with one fillPoses (and one fillJointRadii) call, and PlayCanvas's own update
// runs unchanged on the results, keeping its joints, tracking events and squeeze events.
//
// Whenever the batch is unavailable or incomplete (no fillPoses, hidden session, any joint without
// a pose or radius) PlayCanvas reads the real frame, exactly as without this patch.

/** @typedef {{radius: number, transform: {position: {x: number, y: number, z: number}, orientation: import("playcanvas").Quat}}} HandPose */
/** @typedef {{spaces: unknown[], list: HandPose[], matrices: Float32Array, radii: Float32Array, session: unknown, getJointPose: (space: unknown) => HandPose | undefined}} HandBatch */
/** @typedef {{session: {visibilityState: string}, fillPoses?: (spaces: unknown[], base: unknown, out: Float32Array) => boolean, fillJointRadii?: (spaces: unknown[], out: Float32Array) => boolean}} HandFrame */
/** @typedef {{update?: (frame: unknown) => void, aeroBatchedPoses?: boolean, joints?: {id: string}[], _manager?: {_referenceSpace?: unknown}, _inputSource?: {_xrInputSource?: {hand?: Map<string, unknown>}}}} PatchableHand */

/**
 * Patch one input source's XrHand. Safe to call more than once and for sources without a hand.
 * @param {typeof import("playcanvas")} pc
 * @param {unknown} hand `XrInputSource.hand`
 */
export function batchXrHandPoses(pc, hand) {
  const target = /** @type {PatchableHand | null | undefined} */ (hand);
  if (!target || typeof target.update !== "function" || target.aeroBatchedPoses) return;
  target.aeroBatchedPoses = true;
  const update = target.update;
  const matrix = new pc.Mat4();
  /** @type {HandBatch | null} The frame PlayCanvas sees; built on the first batched frame. */
  let batch = null;
  const build = () => {
    const source = target._inputSource?._xrInputSource?.hand;
    /** @type {unknown[]} */
    const spaces = [];
    /** @type {Map<unknown, HandPose>} */
    const poses = new Map();
    for (const joint of target.joints ?? []) {
      const space = source?.get(joint.id);
      if (!space) continue;
      spaces.push(space);
      poses.set(space, { radius: 0, transform: { position: { x: 0, y: 0, z: 0 }, orientation: new pc.Quat() } });
    }
    if (!spaces.length) return null;
    return { spaces, list: [...poses.values()], matrices: new Float32Array(spaces.length * 16), radii: new Float32Array(spaces.length),
      session: null, getJointPose: (space) => poses.get(space) };
  };
  /** @param {HandFrame} frame */
  const fill = (frame) => {
    const base = target._manager?._referenceSpace;
    if (!base || frame.session.visibilityState === "hidden" || typeof frame.fillPoses !== "function" || typeof frame.fillJointRadii !== "function") return null;
    batch ??= build();
    if (!batch || !frame.fillPoses(batch.spaces, base, batch.matrices) || !frame.fillJointRadii(batch.spaces, batch.radii)) return null;
    const { matrices, radii, list } = batch, data = matrix.data;
    for (let i = 0; i < list.length; i++) {
      const at = i * 16, { position, orientation } = list[i].transform;
      for (let k = 0; k < 16; k++) data[k] = matrices[at + k];
      position.x = data[12]; position.y = data[13]; position.z = data[14];
      orientation.setFromMat4(matrix);
      list[i].radius = radii[i];
    }
    batch.session = frame.session;
    return batch;
  };
  target.update = function (/** @type {unknown} */ frame) { return update.call(this, fill(/** @type {HandFrame} */ (frame)) ?? frame); };
}
