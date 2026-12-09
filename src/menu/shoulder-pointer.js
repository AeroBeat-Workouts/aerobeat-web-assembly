// @ts-check
// Menu-only comfort boxes from the approved webcam-menu-reach-merge plan.
// Raw camera x is mirrored once, matching markerCoverPosition's player-facing direction.

/**
 * @param {{landmarks?: ReadonlyArray<{name: string, x: number, y: number, confidence: number}>} | null | undefined} pose
 * @param {{videoWidth: number, videoHeight: number, width: number, height: number}} size
 * @returns {[{x:number,y:number}|null, {x:number,y:number}|null]} Canvas CSS pixels, left wrist first.
 */
export function wristsOnShoulderCanvas(pose, { videoWidth, videoHeight, width, height }) {
  if (![videoWidth, videoHeight, width, height].every((n) => Number.isFinite(n) && n > 0)) {
    return [null, null];
  }
  /** @param {string} name */
  const landmark = (name) => pose?.landmarks?.find((point) => point.name === name);
  /** @param {ReturnType<typeof landmark>} point @returns {point is NonNullable<ReturnType<typeof landmark>>} */
  const valid = (point) => !!point && Number.isFinite(point.x) && Number.isFinite(point.y)
    && Number.isFinite(point.confidence) && point.confidence >= 0.5;
  const left = landmark("left_shoulder"), right = landmark("right_shoulder");
  if (!valid(left) || !valid(right)) return [null, null];
  const span = Math.hypot((right.x - left.x) * videoWidth, (right.y - left.y) * videoHeight);
  if (!Number.isFinite(span) || span <= 0) return [null, null];
  /** @param {number} n */
  const clamp = (n) => Math.max(0, Math.min(1, n));
  // No calibrated per-hand metric is available before Play: use the approved fallback.
  const reach = 1.6 * span;
  /** @param {string} name @param {NonNullable<typeof left>} shoulder @param {number} leftReach */
  const wrist = (name, shoulder, leftReach) => {
    const point = landmark(name);
    if (!valid(point)) return null;
    // In player-facing pixels, left X=[-.85R,+.15R], right X=[-.15R,+.85R].
    // Both Y=[-.6R,+.7R]. Subtraction cancels any cover-fit translation/scale.
    return {
      x: clamp(leftReach - (point.x - shoulder.x) * videoWidth / reach) * width,
      y: clamp(((point.y - shoulder.y) * videoHeight / reach + 0.6) / 1.3) * height
    };
  };
  return [wrist("left_wrist", left, 0.85), wrist("right_wrist", right, 0.15)];
}
