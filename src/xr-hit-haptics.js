// @ts-check

/**
 * Translate one native hit to controller feedback. The caller owns the existing
 * post-advance judgement range; this function never judges, queues or retries.
 * Kept outside the shared Root file so its small correction can be handed off
 * independently while other Root regions are being edited.
 * @param {{pulseXrHaptics:(hand:"left"|"right",intensity:number,durationMs:number)=>boolean}} renderer
 * @param {import("@aerobeat/web-contracts").AeroGameplayJudgement} judgement
 * @param {Record<string,unknown>|null|undefined} event
 */
export function pulseXrJudgement(renderer, judgement, event) {
  if (judgement.shadow || judgement.result !== "hit") return;
  const beat = /** @type {Record<string,unknown>|null|undefined} */ (event?.authoredBeat) ?? event;
  const required = event?.hands ?? beat?.hands;
  const hand = event?.hand ?? beat?.hand ?? /_(left|right)$/u.exec(String(event?.type ?? beat?.type ?? ""))?.[1];
  // Canonical sequences name all required physical hands; their endpoint-side
  // suffix is NOT the hitting hand. Ordinary timelines carry the authored beat.
  const sides = Array.isArray(required) ? required : hand === "left" || hand === "right" ? [hand] : ["left", "right"];
  for (const side of sides) if (side === "left" || side === "right") {
    renderer.pulseXrHaptics(side, judgement.tier === "great" ? 1 : 0.7, 60);
  }
}
