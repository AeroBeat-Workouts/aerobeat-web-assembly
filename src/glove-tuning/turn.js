import { pairKey } from './settings-file.js';
import { easeValue } from '../easing.js';
import { equipmentEulerDegreesToQuaternion as rotation, multiplyEquipmentQuaternions as multiply, normalizeEquipmentQuaternion as normalize,
  slerpEquipmentQuaternionShortest as slerp } from '@aerobeat/web-contracts';

// The model's knuckles are -Z, so the cuff is +Z. The right mesh mirrors X only.
// Work in the playfield after the per-hand base rotation. Treat a cuff within
// 45 degrees of either forbidden direction as facing it, including the boundary.
export const cuffRules = [
  { name: 'note', facing: cuff => -cuff.z },
  { name: 'sky', facing: cuff => cuff.y }
];
const length2 = q => q.x*q.x + q.y*q.y + q.z*q.z + q.w*q.w;
const dot = (a, b) => a.x*b.x + a.y*b.y + a.z*b.z + a.w*b.w;
const inverse = q => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
function margin({ x, y, z, w }, rule) {
  const cuff = { x: 2*(x*z + w*y), y: 2*(y*z - w*x), z: w*w + z*z - x*x - y*y };
  return Math.SQRT1_2 * length2({ x, y, z, w }) - rule.facing(cuff);
}
export function checkCuff(q) {
  for (const rule of cuffRules) {
    if (!(margin(q, rule) > 1e-9)) throw new RangeError(`Glove opening faces the ${rule.name}`);
  }
}

// Normalized linear interpolation traces the same arc as slerp at a different speed.
// Before normalization each rule's margin is quadratic. Check its interior minimum
// as well as the endpoints, so even a brief forbidden turn between frames fails.
export function safeArc(a, b) {
  const sign = dot(a, b) < 0 ? -1 : 1;
  const mid = { x: (a.x + sign*b.x)/2, y: (a.y + sign*b.y)/2,
    z: (a.z + sign*b.z)/2, w: (a.w + sign*b.w)/2 };
  return cuffRules.every(rule => {
    const start = margin(a, rule), end = margin(b, rule);
    if (!(start > 1e-9 && end > 1e-9)) return false;
    const quadratic = 2*(start + end - 2*margin(mid, rule));
    const linear = end - start - quadratic;
    if (quadratic <= 0 || linear >= 0 || linear <= -2*quadratic) return true;
    return start - linear*linear/(4*quadratic) > 1e-9;
  });
}

// If the short arc rolls the cuff forward or up, bring it back toward the
// athlete first. Preserve wrist twist at either end and turn it while centered.
const centered = q => normalize({ x: 0, y: 0, z: q.z, w: q.w });
export function planTurn(base, from, to) {
  const a = multiply(base, from), b = multiply(base, to);
  checkCuff(a); checkCuff(b);
  const points = safeArc(a, b) ? [a, b] : [a, centered(a), centered(b), b];
  let total = 0;
  const legs = points.slice(1).map((end, i) => {
    const start = points[i];
    if (!safeArc(start, end)) throw new RangeError('No safe glove turn');
    const angle = 2*Math.acos(Math.min(1, Math.abs(dot(start, end))));
    total += angle;
    return { start, end, angle, until: total };
  });
  return progress => {
    if (progress <= 0) return from;
    if (progress >= 1 || total === 0) return to;
    const at = progress * total;
    const leg = legs.find(part => part.angle > 0 && part.until >= at);
    const pose = slerp(leg.start, leg.end, Math.max(0, 1 - (leg.until - at)/leg.angle));
    checkCuff(pose);
    return multiply(inverse(base), pose);
  };
}

export function poseFor(hand, next) {
  if (!next) return hand === 'left' ? 'idleL' : 'idleR';
  if (next.kind === 'guard') return 'guard';
  return next.family === 'hook' ? (hand === 'left' ? 'hookL' : 'hookR') : next.family;
}

// Compile once per edit, before accepting the new settings. Keep the last actual
// orientation across edits and interrupted punches, not the last requested target.
export function compilePoses(values) {
  const poses = {};
  for (const hand of ['left', 'right']) {
    const base = rotation(values.base[hand]);
    const targets = {};
    for (const key of [poseFor(hand, null), 'guard', 'straight', 'uppercut', hand === 'left' ? 'hookL' : 'hookR']) {
      targets[key] = rotation(values.states[key]);
      checkCuff(multiply(base, targets[key]));
    }
    poses[hand] = { base, targets };
  }
  return poses;
}

export function turnEase(values, hand, from, to) {
  return values.pairs[pairKey(hand, from, to)] ?? values.ease;
}

export function createTurnTracker() {
  const hands = new Map();
  return (hand, poses, key, now, values, generation, limit = 1) => {
    const { base, targets } = poses[hand];
    const target = targets[key];
    let current = hands.get(hand);
    if (!current || current.generation !== generation || current.target !== target) {
      const start = current && current.generation === generation
        ? multiply(inverse(base), current.absolute) : target;
      const from = current?.generation === generation ? current.key : key;
      current = { generation, from, key, target, started: now, turn: planTurn(base, start, target) };
      hands.set(hand, current);
    }
    const ease = turnEase(values, hand, current.from, key);
    const progress = ease.durationMs ? easeValue((now - current.started) / ease.durationMs, ease.type) : 1;
    const result = current.turn(Math.min(progress, limit));
    current.absolute = multiply(base, result);
    checkCuff(current.absolute);
    return result;
  };
}
