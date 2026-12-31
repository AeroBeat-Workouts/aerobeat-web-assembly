import { createRecovery } from './glove-tuning/recovery.js';
import { defaultGloveValues } from './glove-tuning/settings-file.js';
import { compilePoses, createTurnTracker, turnEase } from './glove-tuning/turn.js';

// Use the earliest applicable action per hand, retaining the first equal-time target.
export function boxingUpcomingActions(targets, nowMs, windowMs) {
  const out = { left: null, right: null };
  for (const target of Array.isArray(targets) ? targets : []) {
    const kind = String(target?.kind);
    const family = String(target?.family);
    const hand = String(target?.hand);
    const centerMs = Number(target?.beatCenterMs);
    if (!Number.isFinite(centerMs)) continue;
    if (centerMs < nowMs || centerMs > nowMs + windowMs) continue;
    let appliesTo = null;
    if (kind === "punch" && ["straight", "hook", "uppercut"].includes(family) && ["left", "right"].includes(hand)) appliesTo = [hand];
    else if (kind === "guard" && (hand === "both" || hand === "left" || hand === "right")) appliesTo = hand === "both" ? ["left", "right"] : [hand];
    else continue;
    for (const selectedHand of appliesTo) {
      if (out[selectedHand] === null || centerMs < out[selectedHand].beatCenterMs) {
        out[selectedHand] = Object.freeze({ kind, hand, family, beatCenterMs: centerMs });
      }
    }
  }
  return out;
}

export function createGloveRotationTracker() {
  let config, values, poses, lastClock, lastSong;
  let recover = createRecovery(), turn = createTurnTracker();
  function reset() {
    recover = createRecovery();
    turn = createTurnTracker();
  }
  function configure(boxing) {
    if (config === boxing) return;
    const candidate = defaultGloveValues(boxing);
    // Validate the full cuff geometry before replacing a working configuration.
    poses = compilePoses(candidate);
    values = candidate;
    config = boxing;
  }
  function tick(boxing, frame, snapshot, generation) {
    configure(boxing);
    const now = Number(frame.nowMs);
    const clock = Number(snapshot.session?.timestampMs ?? 0);
    if (now < lastSong || clock < lastClock) reset();
    lastSong = now;
    lastClock = clock;
    // Manual pause previews the endpoint, not an unfinished turn.
    if (snapshot.session?.state === 'paused_manual') turn = createTurnTracker();
    const upcoming = boxingUpcomingActions(frame.targets, now, values.upcomingBeatWindowMs);
    function resolve(hand) {
      const sample = snapshot.saberWristHistory?.[`${hand}_wrist`]?.at(-1);
      const duration = (from, to) => turnEase(values, hand, from, to).durationMs;
      const { key, limit } = recover(hand, upcoming[hand], now, clock, sample, generation, duration);
      return turn(hand, poses, key, clock, values, generation, limit);
    }
    return { left: resolve('left'), right: resolve('right') };
  }
  return { configure, tick, reset };
}
