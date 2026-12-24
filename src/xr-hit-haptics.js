// @ts-check

/** Light pulse for a Flow Almost: the swing reached the note's cell but missed its collider (5ovqk). */
export const XR_ALMOST_PULSE = Object.freeze({ intensity: 0.3, durationMs: 40 });

/**
 * Translate one native hit (or Flow Almost) to controller feedback. The caller owns the existing
 * post-advance judgement range; this function never judges, queues or retries.
 * Kept outside the shared Root file so its small correction can be handed off
 * independently while other Root regions are being edited.
 * @param {{pulseXrHaptics:(hand:"left"|"right",intensity:number,durationMs:number)=>boolean}} renderer
 * @param {import("@aerobeat/web-contracts").AeroGameplayJudgement} judgement
 * @param {Record<string,unknown>|null|undefined} event
 */
export function pulseXrJudgement(renderer, judgement, event) {
  if (judgement.shadow) return;
  // An Almost stays a miss in the judge record; it only gets a lighter pulse than a hit.
  const almost = judgement.result === "miss" && judgement.tier === "almost";
  if (judgement.result !== "hit" && !almost) return;
  const beat = /** @type {Record<string,unknown>|null|undefined} */ (event?.authoredBeat) ?? event;
  const required = event?.hands ?? beat?.hands;
  const hand = event?.hand ?? beat?.hand ?? /_(left|right)$/u.exec(String(event?.type ?? beat?.type ?? ""))?.[1];
  // Canonical sequences name all required physical hands; their endpoint-side
  // suffix is NOT the hitting hand. Ordinary timelines carry the authored beat.
  const sides = Array.isArray(required) ? required : hand === "left" || hand === "right" ? [hand] : ["left", "right"];
  for (const side of sides) if (side === "left" || side === "right") {
    if (almost) renderer.pulseXrHaptics(side, XR_ALMOST_PULSE.intensity, XR_ALMOST_PULSE.durationMs);
    else renderer.pulseXrHaptics(side, judgement.tier === "great" ? 1 : 0.7, 60);
  }
}
