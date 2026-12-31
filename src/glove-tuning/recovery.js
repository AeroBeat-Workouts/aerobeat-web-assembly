import { REST } from './hands.js';
import { poseFor } from './turn.js';

// Wrist history is in body-grid cells, +Y up. Track each punch separately.
// A stationary extended arm is still a follow-through, not a lost wrist.
const restRadius = .42, lostMs = 250;
function retraction(hit, hand, sample, clock) {
  if (!sample || clock - sample.t > lostMs) return clock - hit.seen >= lostMs ? 1 : hit.weight;
  hit.seen = clock;
  const previous = hit.sample;
  if (previous && sample.t <= previous.t) return hit.weight;
  hit.sample = sample;
  const rest = REST[hand];
  const distance = Math.hypot(sample.x - rest.x, sample.y - rest.y);
  hit.reach = Math.max(hit.reach, distance);
  const speed = previous ? 1000 * Math.hypot(sample.x - previous.x, sample.y - previous.y) / (sample.t - previous.t) : 0;
  hit.fastest = Math.max(hit.fastest, speed);
  const back = distance <= restRadius ? 1 : (hit.reach - distance) / (hit.reach - restRadius);
  // Sub-cell jitter at rest must not keep the hand between poses forever.
  const slowing = speed < .35 ? 1 : 1 - speed / hit.fastest;
  // Keep a fast return partly in the strike. Never unwind recovery on jitter.
  return Math.max(hit.weight, back * (.55 + .45 * slowing));
}

export function createRecovery() {
  const hands = new Map();
  return (hand, next, now, clock, sample, generation, duration) => {
    const idle = poseFor(hand, null), key = poseFor(hand, next);
    let hit = hands.get(hand);
    if (hit && (hit.generation !== generation || now < hit.now || clock < hit.clock)) {
      hands.delete(hand);
      hit = null;
    }
    if (hit) {
      hit.now = now;
      hit.clock = clock;
      if (now <= hit.beat && next?.beatCenterMs === hit.beat) {
        retraction(hit, hand, sample, clock);
        return { key: hit.key, limit: 1 };
      }
      const remaining = next ? next.beatCenterMs - now : Infinity;
      // Reserve time for the incoming pose. Never snap through Idle on tight beats.
      const outgoing = duration(hit.key, idle), incoming = duration(idle, key);
      const canReturn = remaining > incoming && (hit.returnedAt !== undefined || remaining >= outgoing + incoming);
      if (canReturn && hit.weight < 1) {
        hit.weight = hit.key === 'guard' ? 1 : retraction(hit, hand, sample, clock);
        if (!hit.weight) return { key: hit.key, limit: 1 };
        hit.returnedAt ??= clock;
        return { key: idle, limit: hit.weight };
      }
      if (remaining > incoming && clock - hit.returnedAt <= outgoing) return { key: idle, limit: 1 };
      hands.delete(hand);
    }
    if (next) {
      hit = { generation, now, clock, key, beat: next.beatCenterMs, seen: clock, weight: 0, reach: 0, fastest: 1 };
      retraction(hit, hand, sample, clock);
      hands.set(hand, hit);
    }
    return { key, limit: 1 };
  };
}
