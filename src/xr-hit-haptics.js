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

/** r9y3j: strong short rumble on both hands when a bomb is touched. */
export const XR_BOMB_PULSE = Object.freeze({ intensity: 1, durationMs: 120 });

/**
 * r9y3j: pulse both controllers once for each bomb contact appended by this advance
 * (outcomes from index `before` on; the caller captures the length before advancing).
 * @param {{pulseXrHaptics:(hand:"left"|"right",intensity:number,durationMs:number)=>boolean}} renderer
 * @param {readonly unknown[]|null|undefined} hazardOutcomes @param {number} before
 */
export function pulseXrBombContacts(renderer, hazardOutcomes, before) {
  if (!Array.isArray(hazardOutcomes)) return;
  for (let index = Math.max(0, before); index < hazardOutcomes.length; index += 1) {
    const outcome = /** @type {Record<string,unknown>|null} */ (hazardOutcomes[index]);
    if (outcome?.kind !== "bomb" || outcome?.result !== "contact") continue;
    renderer.pulseXrHaptics("left", XR_BOMB_PULSE.intensity, XR_BOMB_PULSE.durationMs);
    renderer.pulseXrHaptics("right", XR_BOMB_PULSE.intensity, XR_BOMB_PULSE.durationMs);
  }
}

/** eixjv: light continuous rumble while the two Flow sabers overlap, re-armed every 50 ms. */
export const XR_CLASH_PULSE = Object.freeze({ intensity: 0.2, durationMs: 60, everyMs: 50 });

/**
 * eixjv: rate-limited clash rumble on both hands. Returns the time of the last pulse
 * (unchanged when not clashing or within the rate limit).
 * @param {{pulseXrHaptics:(hand:"left"|"right",intensity:number,durationMs:number)=>boolean}} renderer
 * @param {boolean} clashing @param {number} nowMs @param {number} lastPulseMs @returns {number}
 */
export function pulseXrSaberClash(renderer, clashing, nowMs, lastPulseMs) {
  return pulseBothRateLimited(renderer, clashing, nowMs, lastPulseMs, XR_CLASH_PULSE);
}

/** os91s: light continuous rumble while the headset is inside a wall, re-armed every 100 ms. */
export const XR_WALL_PULSE = Object.freeze({ intensity: 0.15, durationMs: 120, everyMs: 100 });

/**
 * os91s: rate-limited wall rumble on both hands while the head is inside an obstacle. XR only:
 * webcam play has no controllers and never calls it. Returns the time of the last pulse.
 * @param {{pulseXrHaptics:(hand:"left"|"right",intensity:number,durationMs:number)=>boolean}} renderer
 * @param {boolean} inside @param {number} nowMs @param {number} lastPulseMs @returns {number}
 */
export function pulseXrWallInside(renderer, inside, nowMs, lastPulseMs) {
  return pulseBothRateLimited(renderer, inside, nowMs, lastPulseMs, XR_WALL_PULSE);
}

/**
 * @param {{pulseXrHaptics:(hand:"left"|"right",intensity:number,durationMs:number)=>boolean}} renderer
 * @param {boolean} on @param {number} nowMs @param {number} lastPulseMs
 * @param {Readonly<{intensity:number,durationMs:number,everyMs:number}>} pulse @returns {number}
 */
function pulseBothRateLimited(renderer, on, nowMs, lastPulseMs, pulse) {
  if (!on || !Number.isFinite(nowMs) || nowMs - lastPulseMs < pulse.everyMs && nowMs >= lastPulseMs) return lastPulseMs;
  renderer.pulseXrHaptics("left", pulse.intensity, pulse.durationMs);
  renderer.pulseXrHaptics("right", pulse.intensity, pulse.durationMs);
  return nowMs;
}

/** ffqhu: light rumble on a hand while its caught knee ring follows that hand's guide dots, re-armed every 50 ms. */
export const XR_KNEE_GUIDE_PULSE = Object.freeze({ intensity: 0.25, durationMs: 60, everyMs: 50 });

/**
 * ffqhu (Derrick 9:49 PM ET Dec 30): which hands are close to their guide dots this frame. A hand counts
 * only while the judge holds it (actualPosition non-null) in the hold, wait or descent phase. Its dot is
 * the point on that hand's trail at the renderer's own eased guide progress (the trail start before the
 * slam), and "close" is the strike's pathRadius (the Closeness setting). Judge space throughout.
 * Pure: never judges, scores or changes the strike.
 * @param {readonly {eventId:string,phases:{descentStartMs:number,contactMs:number},trails:Partial<Record<"left"|"right",readonly {x:number,y:number}[]>>,view:{sequencePhase:string,hands:Partial<Record<"left"|"right",{actualPosition:{x:number,y:number}|null}>>}}[]|null|undefined} sequences
 * @param {number} songMs Authoritative song time.
 * @param {(phases:{descentStartMs:number,contactMs:number},nowMs:number)=>number} guideProgress The renderer's kneeGuideProgress with the current look bound.
 * @param {(eventId:string)=>number} pathRadiusFor The strike's judge pathRadius.
 * @returns {Set<"left"|"right">}
 */
export function kneeGuideHandsInRange(sequences, songMs, guideProgress, pathRadiusFor) {
  /** @type {Set<"left"|"right">} */ const hands = new Set();
  if (!Array.isArray(sequences) || !Number.isFinite(songMs)) return hands;
  for (const { eventId, phases, trails, view } of sequences) {
    if (!["hold", "wait", "descent"].includes(view?.sequencePhase)) continue;
    const radius = pathRadiusFor(eventId);
    if (!Number.isFinite(radius) || radius <= 0) continue;
    const progress = guideProgress(phases, songMs);
    for (const hand of /** @type {const} */ (["left", "right"])) {
      const actual = view.hands?.[hand]?.actualPosition, trail = trails?.[hand];
      if (!actual || !Array.isArray(trail) || trail.length < 2) continue;
      const dot = trailPoint(trail, progress);
      if (Math.hypot(actual.x - dot.x, actual.y - dot.y) <= radius) hands.add(hand);
    }
  }
  return hands;
}

/**
 * ffqhu: rate-limited guide rumble, per hand. XR only. Returns each hand's last pulse time.
 * @param {{pulseXrHaptics:(hand:"left"|"right",intensity:number,durationMs:number)=>boolean}} renderer
 * @param {ReadonlySet<"left"|"right">} hands @param {number} nowMs
 * @param {Readonly<{left:number,right:number}>} lastPulseMs @returns {{left:number,right:number}}
 */
export function pulseXrKneeGuide(renderer, hands, nowMs, lastPulseMs, pulse = XR_KNEE_GUIDE_PULSE) {
  const next = { ...lastPulseMs };
  if (!Number.isFinite(nowMs) || !(pulse.intensity > 0)) return next;
  for (const hand of hands) {
    if (nowMs - next[hand] < pulse.everyMs && nowMs >= next[hand]) continue;
    renderer.pulseXrHaptics(hand, pulse.intensity, pulse.durationMs);
    next[hand] = nowMs;
  }
  return next;
}

/** Arc-length point on a judge-space trail, as the judge samples it. @param {readonly {x:number,y:number}[]} trail @param {number} progress */
function trailPoint(trail, progress) {
  const lengths = trail.slice(1).map((p, i) => Math.hypot(p.x - trail[i].x, p.y - trail[i].y));
  let remaining = Math.max(0, Math.min(1, progress)) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i += 1) {
    if (remaining <= lengths[i]) { const t = lengths[i] > 0 ? remaining / lengths[i] : 0, a = trail[i], b = trail[i + 1]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
    remaining -= lengths[i];
  }
  return trail[trail.length - 1];
}
