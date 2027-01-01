// @ts-check
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { equipmentEulerDegreesToQuaternion as rotation } from '@aerobeat/web-contracts';
import { boxingUpcomingActions, createGloveRotationTracker } from '../src/glove-rotation-states.js';
import { validateEquipmentConfig } from '../src/equipment-config.js';
import { equipmentConfigDefaults } from '../src/equipment-config-defaults.js';
import { easeValue } from '../src/easing.js';
import { planTurn } from '../src/glove-tuning/turn.js';

const targets = [
  { kind: 'punch', hand: 'left', family: 'hook', beatCenterMs: 1400 },
  { kind: 'guard', hand: 'both', family: 'guard', beatCenterMs: 1300 },
  { kind: 'punch', hand: 'right', family: 'uppercut', beatCenterMs: 1200 },
  { kind: 'punch', hand: 'left', family: 'straight', beatCenterMs: 900 },
  { kind: 'punch', hand: 'right', family: 'unknown', beatCenterMs: 1100 },
  { kind: 'punch', hand: 'left', family: 'uppercut', beatCenterMs: 1601 }
];
assert.deepEqual(boxingUpcomingActions(targets, 1000, 500), { left: targets[1], right: targets[2] });
assert.deepEqual(boxingUpcomingActions(targets, 1200, 0), { left: null, right: targets[2] });
assert.deepEqual(boxingUpcomingActions(targets, 700, 500), { left: targets[3], right: targets[2] });

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const body = name => source.match(new RegExp(`\\n  ${name}\\([^\\n]*\\) \\{([\\s\\S]*?)\\n  \\}`))?.[1] ?? '';
const render = body('renderGameplay');
assert.match(render, /const frame = this\.rendererFrame\(\)/u);
assert.equal(render.match(/this\.rendererFrame\(/gu)?.length, 1);
assert.match(render, /equipmentOverride \?\? this\.resolveEquipmentPoses\(graph, session, fallbackInput, frame\)/u);
assert.match(render, /const displayFrame = menuVisible \? \{ \.\.\.frame,[^}]*\}\s*: [^?;]+\? \{ \.\.\.frame,[^}]*\} : frame;/u);
assert.match(render, /renderGameplayFrameWithCursorsAndEquipment\(displayFrame,/u);
assert.match(body('resolveEquipmentPoses'), /this\.computeBoxingStateRotations\(graph, typeof frame === "function" \? frame\(\) : frame, poseInput\)/u);
const boxingBody = body('computeBoxingStateRotations');
assert.doesNotMatch(boxingBody, /rendererFrame\(/u);
assert.match(boxingBody, /this\.gloveRotationTracker\.tick\(this\.equipmentConfig\.boxing, frame, graph\.gameplay\.getSnapshot\(\), this\.sessionGeneration, poseInput\)/u);
console.log('PASS: one presentation frame, inclusive lookahead and hand-specific targets');

for (const [type, midpoint] of Object.entries({ linear: .5, easeIn: .25, easeOut: .75, easeInOut: .5 })) {
  assert.equal(easeValue(-1, type), 0);
  assert.equal(easeValue(2, type), 1);
  assert.equal(easeValue(.5, type), midpoint);
  for (let i = 1; i <= 20; ++i) assert.ok(easeValue(i / 20, type) >= easeValue((i - 1) / 20, type));
}
assert.throws(() => easeValue(NaN, 'linear'), TypeError);
assert.throws(() => easeValue(.5, 'invalid'), TypeError);

const { boxing } = validateEquipmentConfig(equipmentConfigDefaults);
const tracker = createGloveRotationTracker();
const tick = (nowMs, timestampMs, targets, generation = 1, state = 'playing', x = 2, provenance = 'measured', measurementTimestampMs = timestampMs) => tracker.tick(
  boxing, { nowMs, targets }, { session: { timestampMs, state }, saberWristHistory: null }, generation,
  { latestEvidence: { measurementTimestampMs, provenance, anchors: [
    { anchor: 'left_wrist', valid: true, confidence: .9, x: (x + .5) / 4, y: .65 }
  ] } });
function same(a, b) {
  assert.ok(Math.abs(1 - Math.abs(a.x*b.x + a.y*b.y + a.z*b.z + a.w*b.w)) < 1e-8, `${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
}
const idle = rotation({ x: 90, y: -90, z: 0 });
const rightIdle = rotation({ x: 90, y: 90, z: 0 });
const straight = rotation({ x: 0, y: 0, z: 0 });
const punch = [targets[3]];
const start = tick(399, 5000, punch);
same(start.left, idle);
same(start.right, rightIdle);
same(tick(400, 5010, punch).left, idle);
same(tick(410, 5110, punch).left, planTurn(straight, idle, straight)(.75));
same(tick(420, 5210, punch).left, straight);
same(tick(910, 5700, []).left, straight);
same(tick(1200, 5990, []).left, straight);
tick(1250, 6040, [], 1, 'playing', 1.51);
const partial = tick(1350, 6140, [], 1, 'playing', 1.51).left;
same(partial, planTurn(straight, straight, idle)(.5));
tick(1400, 6190, [], 1, 'playing', .6);
same(tick(1450, 6240, [], 1, 'playing', .6).left, idle);
same(tick(400, 6400, punch).left, straight);
same(tick(401, 6401, [], 2).left, idle);
same(tick(402, 6402, punch, 2, 'paused_manual').left, straight);
same(tick(403, 6403, punch, 2).left, straight);
tracker.reset();
same(tick(404, 6404, [], 2).left, idle);
for (const provenance of ['frozen', 'predicted', 'measured']) {
  tracker.reset();
  same(tick(800, 7000, punch).left, straight);
  // Even a visible extended arm must time out if held, predicted or stale.
  const lost = clock => tick(clock - 6200, clock, [], 1, 'playing', 2, provenance,
    provenance === 'measured' ? 7000 : clock);
  same(lost(7300).left, straight);
  same(lost(7500).left, idle);
}
console.log('PASS: wrist recovery, Idle, separate clocks, 200 ms easeOut, rewind, generation, pause and reset');
