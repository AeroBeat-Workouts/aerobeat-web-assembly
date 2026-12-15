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
    const dy = Math.max(-0.6, Math.min(0.7, (point.y - shoulder.y) * videoHeight / reach));
    const dx = -(point.x - shoulder.x) * videoWidth / reach;
    // Fit the outward edge to a shoulder arc with 10% reach in reserve.
    // Keep the original horizontal range at shoulder height and across the body.
    const outward = Math.min(0.85, Math.sqrt(0.9 ** 2 - dy ** 2));
    const sameSide = name === 'left_wrist' ? dx < 0 : dx > 0;
    return {
      x: clamp(leftReach + dx * (sameSide ? 0.85 / outward : 1)) * width,
      y: (dy + 0.6) / 1.3 * height
    };
  };
  return [wrist("left_wrist", left, 0.85), wrist("right_wrist", right, 0.15)];
}
