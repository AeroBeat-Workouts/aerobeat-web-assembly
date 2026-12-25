// Source-only helper boundary/pose tests, NOT simulated Auto acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { installIwerFlowActor, stopIwerFlowActor, readIwerFlowActorStats } from '../scripts/iwer-flow-actor.mjs';
import { createXrCalibration, xrEquipmentFrame, xrOrientationToJudge, xrSaberGripPose } from '../src/xr-equipment-source.js';
import { resolvedSaberCapsuleContactsFlowTarget } from '@aerobeat/web-gameplay';

const configIdentity = { schema: 'aerobeat/equipment_config_identity', version: 1, algorithm: 'sha256', value: 'c'.repeat(64) };
const freeze = obj => { if (obj && typeof obj === 'object') { Object.values(obj).forEach(freeze); Object.freeze(obj); } return obj; };
function realm({ intent = 'good', yaw = 0.7, modifiers = [] } = {}) {
  const calibration = createXrCalibration({ shoulderHeightM: 1.28, armSpanM: 1.72, facingYawRad: yaw, hitPlaneDistanceM: 0.4, bodyCentreM: { x: 2, z: -3 } });
  const event = freeze({ type: 'note', eventId: 'actual-note', centerTimestampMs: 1000, placement: 5, hand: 'left', direction: 1,
    authoredBeat: { placement: 11, hand: 'right', direction: 0 } });
  let now = 0.9, playing = true, config = freeze({ selectedVariant: { variantId: 'actual-selected', rulesetId: 'flow_colliders_v1', modifierIds: modifiers }, resolvedEvents: [event] });
  let session = freeze({ state: 'playing', purpose: 'play' }), judgements = [], run = freeze({ position: 0, map: { id: 'actual-song' } });
  let tick, cleared = 0;
  const writes = [], poses = {};
  const controllers = Object.fromEntries(['left', 'right'].map(hand => [hand, freeze({
    position: { set: (x,y,z) => { writes.push(`${hand}:position`); poses[hand] ??= {}; poses[hand].position = {x,y,z}; } },
    quaternion: { set: (x,y,z,w) => { writes.push(`${hand}:orientation`); poses[hand] ??= {}; poses[hand].orientation = {x,y,z,w}; } }
  })]));
  const game = Object.freeze({ sessionGeneration: 1, sessionInputKind: 'xr',
    get activeGameplayConfiguration() { return config; },
    xrPresentation: freeze({ calibration, playCalibrationId: 'genuine-calibration' }),
    graph: freeze({ gameplay: { getSnapshot: () => ({ session, judgements }) }, audio: { getClockSnapshot: () => ({ playing, positionSeconds: now }) } }) });
  const context = vm.createContext({ __integration: Object.freeze({ game, menu: freeze({ app: { xr: { active: true } } }), state: Object.freeze({ get run() { return run; } }) }),
    __xrDevice: freeze({ controllers }), setInterval: fn => { tick = fn; return 13; }, clearInterval: id => { assert.equal(id, 13); cleared++; } });
  vm.runInContext('window = globalThis', context);
  const invoke = (fn, arg) => vm.runInContext(`(${fn.toString()})(${arg === undefined ? '' : JSON.stringify(arg)})`, context);
  invoke(installIwerFlowActor, { intent });
  return { calibration, event, poses, writes, invoke, step: ms => { now = ms / 1000; tick(); }, stats: () => invoke(readIwerFlowActorStats), cleared: () => cleared,
    session: s => { session = freeze(s); }, clockPlaying: value => { playing = value; },
    replace: value => { config = freeze(value); }, judgements: value => { judgements = freeze(value); }, nextSong: () => { run = freeze({ position: 1, map: { id: 'next-natural-song' } }); } };
}
function equipment(r, timestampMs, grips = r.poses, controllers = undefined, saberGrip = undefined) {
  return xrEquipmentFrame({ mode: 'flow', grips, controllers, saberGrip, activeHand: grips.right ? null : 'left', calibration: r.calibration, depth: true, configIdentity,
    identity: { frameSequence: Math.floor(timestampMs) + 1, timestampMs, sourceIdentity: 'real-test-source', calibrationId: 'genuine-calibration' } });
}

test('serialized entry writes only poses; native mapping contacts real resolved placement, not authoredBeat', () => {
  const r = realm();
  r.step(990);
  const frame = equipment(r, 990), pose = frame.equipmentPoses[0];
  assert.equal(frame.input.latestEvidence.calibrationId, 'genuine-calibration');
  assert.equal(frame.input.sourceIdentity, 'real-test-source');
  assert.ok(Math.abs(pose.anchor.x - 1) < 1e-9);
  assert.ok(Math.abs(pose.anchor.z) < 1e-9, JSON.stringify(pose.anchor));
  assert.equal(resolvedSaberCapsuleContactsFlowTarget(r.event, pose, 990, 180, {scale:0.5}), true);
  const firstY = pose.anchor.y;
  r.step(1010);
  assert.ok(equipment(r, 1010).equipmentPoses[0].anchor.y < firstY, 'authored down direction');
  assert.deepEqual(Object.keys(r.poses), ['left', 'right']);
  assert.equal(r.stats().error, null);
  assert.equal(r.stats().rows[0].attempted[0], 'actual-note');
  assert.equal(r.stats().rows[0].judgements.length, 0, 'input attempt is NEVER reported as a hit');
});

test('all native direction indices and dot use the actual cell under translated/yawed calibration', () => {
  for (let direction = 0; direction <= 8; direction++) {
    const r = realm();
    const event = {...r.event, direction, placement: direction % 12};
    r.replace({ selectedVariant: { variantId: 'direction-chart', rulesetId: 'flow_colliders_v1', modifierIds: [] }, resolvedEvents: [event] });
    r.step(1000);
    assert.equal(resolvedSaberCapsuleContactsFlowTarget(event, equipment(r, 1000).equipmentPoses[0], 1000, 180, {scale:0.5}), true, `native direction ${direction}`);
    assert.equal(r.stats().error, null);
  }
});

test('conflicting same-hand chords and nonordinary rulesets are explicit unsupported, never fabricated hits', () => {
  const r = realm();
  r.replace({ selectedVariant: { variantId: 'chord', rulesetId: 'flow_colliders_v1', modifierIds: [] }, resolvedEvents: [r.event, {...r.event,eventId:'chord-2',placement:6}] });
  r.step(1000);
  assert.equal(r.stats().rows[0].unsupported['same-hand-chord-or-direction'], 1);
  assert.equal(r.stats().rows[0].attempted.length, 0);
  r.replace({ selectedVariant: { rulesetId: 'boxing_collider_vr_v1' }, resolvedEvents: [] });
  const before = r.writes.length; r.step(1001);
  assert.equal(r.writes.length, before);
  assert.equal(r.stats().waiting, 'ordinary Flow collider ruleset');
});

test('poor retains finite required wrist roles, keeps source identity, and clears ordinary note grid', () => {
  const r = realm({ intent: 'poor', yaw: -1.2 });
  r.step(1000);
  const frame = equipment(r, 1000);
  assert.deepEqual(frame.equipmentPoses.map(p => p.role), ['left_wrist', 'right_wrist']);
  for (const pose of frame.equipmentPoses) {
    assert.equal(resolvedSaberCapsuleContactsFlowTarget(r.event, pose, 1000, 180, {scale:0.5}), false);
    assert.ok(Number.isFinite(pose.anchor.x));
  }
  assert.equal(frame.input.tracking.gameplayPaused, false);
  assert.equal(r.stats().rows[0].attempted.length, 0);
});

test('native state/clock gate pose writes; stop and reinstall own only their interval', () => {
  const r = realm();
  r.session({ state: 'paused_manual', purpose: 'play' }); r.step(1000);
  assert.equal(r.writes.length, 0);
  r.session({ state: 'playing', purpose: 'play' }); r.clockPlaying(false); r.step(1000);
  assert.equal(r.writes.length, 0);
  r.clockPlaying(true); r.step(1000);
  const count = r.writes.length;
  r.invoke(stopIwerFlowActor); r.step(1010);
  assert.equal(r.writes.length, count);
  assert.equal(r.cleared(), 1);
  assert.equal(r.stats().stopped, true);
  assert.throws(() => r.invoke(installIwerFlowActor, {intent:'pretend-hit'}), /Expected good or poor/);
});

test('reads actual post-splice configuration and natural run rows; stats copy only actual judgements', () => {
  const r = realm({ modifiers: ['one_handed_left'] });
  r.step(990);
  assert.deepEqual(Object.keys(r.poses), ['left'], 'does not invent inactive input role');
  r.replace({ selectedVariant: { variantId: 'spliced-chart', rulesetId: 'flow_colliders_v1', modifierIds: ['one_handed_left'] }, resolvedEvents: [{...r.event,eventId:'incoming',placement:6}, {type:'knee_drop_left',eventId:'unsupported-knee'}] });
  r.step(1000);
  assert.ok(Math.abs(equipment(r, 1000).equipmentPoses[0].anchor.x - 2) < 1e-9);
  r.judgements([{eventId:'incoming',result:'miss',tier:'miss',committedTimelinePositionMs:1050}]);
  r.step(1050);
  assert.equal(r.stats().rows[0].unsupported.knee_drop_left, 1);
  assert.equal(r.stats().rows[0].judgements[0].tier, 'miss');
  r.stats().rows[0].judgements[0].tier = 'great';
  assert.equal(r.stats().rows[0].judgements[0].tier, 'miss');
  r.nextSong(); r.judgements([]); r.step(10);
  assert.equal(r.stats().rows.length, 2);
});

// IWER 2.8 Meta Quest Touch Plus gripOffsetMatrix (column-major): the actor writes the controller (pointing-ray)
// pose and the game reads gripSpace = ray x this offset, whose -Z runs 45 deg above the ray.
const TOUCH_PLUS_GRIP = {
  left: [0.9925461411476135, 1.0736208366779465e-8, -0.12186933308839798, 0, 0.08617459982633591, 0.70710688829422, 0.7018360495567322, 0, 0.08617466688156128, -0.7071067094802856, 0.7018362283706665, 0, -0.003979803062975407, -0.015857873484492302, 0.04964187368750572, 1],
  right: [0.9925461411476135, -2.6238110351073374e-8, 0.12186934053897858, 0, -0.0861746147274971, 0.7071067690849304, 0.7018360495567322, 0, -0.08617465943098068, -0.7071067094802856, 0.701836109161377, 0, 0.003979838453233242, -0.015857869759202003, 0.04964182525873184, 1]
};
const qmul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
const qrot = (q, v) => { const p = qmul(qmul(q, { ...v, w: 0 }), { x: -q.x, y: -q.y, z: -q.z, w: q.w }); return { x: p.x, y: p.y, z: p.z }; };
function matQuat(m) { const [m00, m10, m20, , m01, m11, m21, , m02, m12, m22] = m, w = Math.sqrt(Math.max(0, 1 + m00 + m11 + m22)) / 2; return { x: (m21 - m12) / (4 * w), y: (m02 - m20) / (4 * w), z: (m10 - m01) / (4 * w), w }; }
const touchGrip = (pose, hand) => { const m = TOUCH_PLUS_GRIP[hand], t = qrot(pose.orientation, { x: m[12], y: m[13], z: m[14] }); return { position: { x: pose.position.x + t.x, y: pose.position.y + t.y, z: pose.position.z + t.z }, orientation: qmul(pose.orientation, matQuat(m)) }; };

test('held Touch controller (fpq): at a 45 deg grip tilt the actor\'s IWER pose gives a saber pointing down the track through the actual note', () => {
  for (let direction = 0; direction <= 8; direction++) {
    const r = realm();
    const event = {...r.event, direction, placement: direction % 12};
    r.replace({ selectedVariant: { variantId: 'direction-chart', rulesetId: 'flow_colliders_v1', modifierIds: [] }, resolvedEvents: [event] });
    r.step(1000);
    const grips = Object.fromEntries(Object.entries(r.poses).map(([hand, pose]) => [hand, touchGrip(pose, hand)]));
    const pose = equipment(r, 1000, grips, { left: true, right: true }, { pitchDeg: 45, yawDeg: 0, rollDeg: 0, offsetCm: 0 }).equipmentPoses[0];
    const axis = qrot(pose.orientation, { x: 1, y: 0, z: 0 }), yaw = r.calibration.facingYawRad;
    // Judge axes are reference axes turned by the facing yaw: down the track is judge -Z. Within 8 deg (the Touch ray's 7 deg palm lean).
    assert.ok(-axis.z > Math.cos(8 * Math.PI / 180), `blade ${JSON.stringify(axis)} at yaw ${yaw}`);
    assert.equal(resolvedSaberCapsuleContactsFlowTarget(event, pose, 1000, 180, {scale:0.5}), true, `native direction ${direction}`);
  }
});

test('held Touch controller at the tuned grip pose (Dec 25: roll -180, +6 cm): the blade still runs exactly along the Touch handle (grip -Z)', () => {
  assert.deepEqual(xrSaberGripPose, { pitchDeg: 0, yawDeg: 0, rollDeg: -180, offsetCm: 6 });
  const r = realm();
  r.step(1000);
  const grips = Object.fromEntries(Object.entries(r.poses).map(([hand, pose]) => [hand, touchGrip(pose, hand)]));
  const frame = equipment(r, 1000, grips, { left: true, right: true });
  for (const [index, hand] of [[0, 'left'], [1, 'right']]) {
    const axis = qrot(frame.equipmentPoses[index].orientation, { x: 1, y: 0, z: 0 });
    const handle = qrot(xrOrientationToJudge(r.calibration, grips[hand].orientation), { x: 0, y: 0, z: -1 });
    assert.ok(axis.x * handle.x + axis.y * handle.y + axis.z * handle.z > 1 - 1e-9, `${hand} blade ${JSON.stringify(axis)} along handle ${JSON.stringify(handle)}`);
    // The Touch handle runs 45 deg above the pointing ray (here level, down the track).
    assert.ok(Math.abs(Math.asin(axis.y) * 180 / Math.PI - 45) < 8, `${hand} blade ${JSON.stringify(axis)} rises ~45 deg`);
  }
});
