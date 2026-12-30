// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthoredTransitionTimeline, nextRenderCutMs, authoredTransitionStateAt, authoredXrLaneState, authoredXrLaneFrames, authoredHudYawAt } from '../src/authored-transition-timeline.js';

test('Early Spawn stops at real mode and lane cuts, not announcements, repeated headings or stance', () => {
  const source = annotations();
  source.plans[1].transitions.push(cut('same', 12000, 13000, { clockPosition: 12, headingDegrees: 0 }));
  const timeline = createAuthoredTransitionTimeline(source);
  for (const [now, end] of [[0, 4000], [3999, 4000], [4000, 7000], [6999, 7000], [7000, 11000], [11000, 23000], [14500, 23000], [23000, Infinity], [6500, 7000]]) {
    assert.equal(nextRenderCutMs(timeline, now), end, `at ${now}`);
  }
});

test('XR Early Spawn admits only the incoming lane at warning start without moving judgement', () => {
  const timeline = createAuthoredTransitionTimeline(annotations());
  for (const [now, end] of [[1000, 4000], [5999, 7000], [6000, 11000], [6999, 11000], [7000, 11000], [9999, 11000], [10000, 23000], [11000, 23000], [14500, 23000], [20000, 23000], [23000, Infinity], [5999, 7000]]) {
    assert.equal(nextRenderCutMs(timeline, now, true), end, `at ${now}`);
  }
  assert.equal(authoredTransitionStateAt(timeline, 6999).headingDegrees, 0);
  assert.equal(authoredTransitionStateAt(timeline, 7000).headingDegrees, 330);
});

test('HUD turns both ways across north, reaches the lane at cut and rewinds with audio', () => {
  const timeline = createAuthoredTransitionTimeline(annotations());
  for (const [ms, yaw] of [[4000, 0], [6650, 0], [6825, 15], [7000, 30], [10650, 30], [10825, 15], [11000, 0], [14500, 0], [6825, 15]]) {
    assert.equal(authoredHudYawAt(timeline, ms), yaw);
  }
  assert.equal(authoredTransitionStateAt(timeline, 6825).headingDegrees, 0, 'judge stays on departing lane');
});

const cut = (id, cueTimeMs, cutTimeMs, state) => ({ id, sourceCandidateId: id, sourceCandidateKind: 'section', cueTimeMs, cutTimeMs, authoredBeat: cutTimeMs / 500, state });
function annotations() {
  return {
    schema: 'aerobeat.musical-variants', schemaVersion: 3, plannerVersion: '3.0.0', durationMs: 30000,
    plans: [
      { variant: 'mixed', initialState: { mode: 'flow' }, transitions: [cut('mixed:boxing', 1000, 4000, { mode: 'boxing' }), cut('mixed:flow', 20000, 23000, { mode: 'flow' })] },
      { variant: 'ninety', initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: [cut('ninety:left', 6000, 7000, { clockPosition: 11, headingDegrees: 330 }), cut('ninety:right', 10000, 11000, { clockPosition: 12, headingDegrees: 0 })] }
    ],
    stanceActions: [
      { id: 'stance:right', actionType: 'stance_switch', targetStance: 'right-front', authoredBeat: 28, startTimeMs: 14000, endTimeMs: 15000 },
      { id: 'stance:left', actionType: 'stance_switch', targetStance: 'left-front', authoredBeat: 32, startTimeMs: 16000, endTimeMs: 17000 }
    ]
  };
}

test('independent timeline compilation uses only chosen plans and the actual base mode', () => {
  // la63h: knee-strike selected packages are annotation v5 (v3/v4 routes plus kneePlans).
  for (const schemaVersion of [2, 3, 5]) {
    const source = annotations(); source.schemaVersion = schemaVersion; source.plannerVersion = `${schemaVersion}.0.0`;
    if (schemaVersion === 2) delete source.stanceActions;
    const mixed = createAuthoredTransitionTimeline(source, { mode: 'mixed', direction: null, initialMode: 'boxing' });
    assert.equal(mixed.initialMode, 'flow', 'selected Mixed plan owns its initial mode');
    assert.deepEqual(mixed.headingTransitions, []);
    assert.ok(mixed.cues.every(cue => !['left', 'right'].includes(cue.kind)));
    assert.equal(authoredTransitionStateAt(mixed, 7000).headingDegrees, 0);
    for (const initialMode of ['flow', 'boxing']) {
      const heading = createAuthoredTransitionTimeline(source, { mode: null, direction: 'ninety', initialMode });
      assert.deepEqual(heading.modeTransitions, []);
      assert.ok(heading.cues.every(cue => !['flow', 'boxing'].includes(cue.kind)));
      assert.equal(authoredTransitionStateAt(heading, 7000).mode, initialMode);
      assert.equal(authoredTransitionStateAt(heading, 7000).headingDegrees, 330);
    }
    source.plans[1].transitions = [];
    const safe = createAuthoredTransitionTimeline(source, { mode: null, direction: 'ninety', initialMode: 'boxing' });
    assert.deepEqual(safe.headingTransitions, [], 'empty safe plan does not fabricate turns');
    assert.ok(safe.cues.every(cue => cue.kind === 'stance'));
  }
});

test('maps actual v3 Mixed, ninety and stance fields to sorted native renderer cues', () => {
  const source = annotations(), before = structuredClone(source);
  const timeline = createAuthoredTransitionTimeline(source);
  assert.deepEqual(timeline.cues, [
    { id: 'mixed:boxing', kind: 'boxing', startMs: 1000, endMs: 4000 },
    { id: 'ninety:left', kind: 'left', startMs: 6000, endMs: 7000 },
    { id: 'ninety:right', kind: 'right', startMs: 10000, endMs: 11000 },
    { id: 'stance:right', kind: 'stance', startMs: 14000, endMs: 15000, targetStance: 'right_front' },
    { id: 'stance:left', kind: 'stance', startMs: 16000, endMs: 17000, targetStance: 'left_front' },
    { id: 'mixed:flow', kind: 'flow', startMs: 20000, endMs: 23000 }
  ]);
  assert.deepEqual(source, before);
  source.plans[0].transitions[0].state.mode = 'flow';
  assert.equal(authoredTransitionStateAt(timeline, 4000).mode, 'boxing');
  assert.ok(Object.isFrozen(timeline) && Object.isFrozen(timeline.cues) && Object.isFrozen(timeline.cues[0]));
});

test('accepts closed producer v2 Mixed cuts without inventing headings or stance actions', () => {
  const { stanceActions: _v3Only, ...source } = annotations();
  source.schemaVersion = 2;
  source.plannerVersion = '2.0.0';
  source.durationMs = 207000;
  source.plans[0].transitions = [
    cut('generated:boxing:1', 76783, 77283, { mode: 'boxing' }),
    cut('generated:flow', 134174, 134674, { mode: 'flow' }),
    cut('generated:boxing:2', 164174, 164674, { mode: 'boxing' })
  ];
  source.plans[1].transitions = [];
  const before = structuredClone(source);
  const timeline = createAuthoredTransitionTimeline(source);
  assert.deepEqual(timeline.cues, source.plans[0].transitions.map(c => ({ id: c.id, kind: c.state.mode, startMs: c.cueTimeMs, endMs: c.cutTimeMs })));
  assert.deepEqual(timeline.stanceActions, []);
  assert.deepEqual(timeline.headingTransitions, []);
  assert.deepEqual(source, before);
  for (const c of source.plans[0].transitions) {
    assert.equal(authoredTransitionStateAt(timeline, c.cueTimeMs).cue.id, c.id);
    assert.equal(authoredTransitionStateAt(timeline, c.cutTimeMs).mode, c.state.mode);
    assert.equal(authoredTransitionStateAt(timeline, c.cutTimeMs).cue, null);
    assert.equal(authoredTransitionStateAt(timeline, c.cutTimeMs).targetStance, null);
    assert.equal(authoredTransitionStateAt(timeline, c.cutTimeMs).headingDegrees, 0);
  }
});

test('closed v4 lane-turns preserves literal ninety-degree cuts and selected modes', () => {
  const source = annotations();
  source.schemaVersion = 4; source.plannerVersion = '4.0.0';
  source.stanceActions = []; // Heading-only fixture: retain the strict overlap guard.
  source.plans[1] = { variant: 'lane-turns', initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: [
    cut('lane-turns:out', 5500, 10000, { clockPosition: 3, headingDegrees: 90 }),
    cut('lane-turns:return', 15500, 20000, { clockPosition: 12, headingDegrees: 0 })
  ] };
  const before = structuredClone(source);
  const timeline = createAuthoredTransitionTimeline(source, { mode: null, direction: 'lane-turns', initialMode: 'boxing' });
  assert.equal(authoredTransitionStateAt(timeline, 9999).headingDegrees, 0);
  assert.equal(authoredTransitionStateAt(timeline, 10000).headingDegrees, 90);
  assert.equal(authoredTransitionStateAt(timeline, 19999).headingDegrees, 90);
  assert.equal(authoredTransitionStateAt(timeline, 20000).headingDegrees, 0);
  assert.equal(authoredTransitionStateAt(timeline, 10000).mode, 'boxing');
  assert.deepEqual(timeline.modeTransitions, []);
  assert.deepEqual(source, before);
  const ordinary = createAuthoredTransitionTimeline(source, { mode: null, direction: null, initialMode: 'flow' });
  assert.deepEqual(ordinary.headingTransitions, [], 'an unselected carrier never activates headings');
});

test('rejects unknown and mismatched producer schema/planner pairs', () => {
  for (const [schemaVersion, plannerVersion] of [[2, '3.0.0'], [3, '2.0.0'], [1, '1.0.0'], [4, '3.0.0'], [3, '4.0.0'], [5, '4.0.0'], [6, '6.0.0'], [2, '2.1.0']]) {
    const source = { ...annotations(), schemaVersion, plannerVersion };
    assert.throws(() => createAuthoredTransitionTimeline(source), /Unsupported authored transition annotations/);
  }
  const source = { ...annotations(), schema: 'other.annotations' };
  assert.throws(() => createAuthoredTransitionTimeline(source), /Unsupported authored transition annotations/);
});

test('EVERY display window equals its actual source timestamps, never cue plus animation duration', () => {
  const source = annotations();
  const timeline = createAuthoredTransitionTimeline(source);
  for (const plan of source.plans) for (const transition of plan.transitions) {
    const cue = timeline.cues.find(item => item.id === transition.id);
    assert.ok(cue);
    assert.equal(cue.startMs, transition.cueTimeMs);
    assert.equal(cue.endMs, transition.cutTimeMs);
    assert.equal(authoredTransitionStateAt(timeline, transition.cutTimeMs - .001).cue.id, transition.id);
    assert.notEqual(authoredTransitionStateAt(timeline, transition.cutTimeMs).cue?.id, transition.id);
  }
  for (const action of source.stanceActions) {
    const cue = timeline.cues.find(item => item.id === action.id);
    assert.ok(cue);
    assert.equal(cue.startMs, action.startTimeMs);
    assert.equal(cue.endMs, action.endTimeMs);
    assert.equal(cue.endMs - cue.startMs, 1000);
  }
});

test('cue half-open edges and state cut edges are independent, seek/pause/restart deterministic', () => {
  const timeline = createAuthoredTransitionTimeline(annotations());
  assert.equal(authoredTransitionStateAt(timeline, 999).cue, null);
  assert.equal(authoredTransitionStateAt(timeline, 1000).cue.kind, 'boxing');
  assert.equal(authoredTransitionStateAt(timeline, 3399.999).cue.kind, 'boxing');
  // Animation has finished at 3400, but sign stays until the authored cut.
  assert.equal(authoredTransitionStateAt(timeline, 3400).cue.kind, 'boxing');
  assert.equal(authoredTransitionStateAt(timeline, 3999.999).cue.kind, 'boxing');
  assert.equal(authoredTransitionStateAt(timeline, 4000).cue, null);
  assert.equal(authoredTransitionStateAt(timeline, 6600).cue.kind, 'left');
  assert.equal(authoredTransitionStateAt(timeline, 6999.999).cue.kind, 'left');
  assert.equal(authoredTransitionStateAt(timeline, 7000).cue, null);
  assert.equal(authoredTransitionStateAt(timeline, 3999.999).mode, 'flow');
  assert.equal(authoredTransitionStateAt(timeline, 4000).mode, 'boxing');
  assert.equal(authoredTransitionStateAt(timeline, 6999).headingDegrees, 0);
  assert.equal(authoredTransitionStateAt(timeline, 7000).clockPosition, 11);
  assert.equal(authoredTransitionStateAt(timeline, 7000).headingDegrees, 330);
  assert.equal(authoredTransitionStateAt(timeline, 11000).headingDegrees, 0);
  assert.equal(authoredTransitionStateAt(timeline, 14999).targetStance, null);
  assert.equal(authoredTransitionStateAt(timeline, 15000).targetStance, 'right_front');
  assert.equal(authoredTransitionStateAt(timeline, 17000).targetStance, 'left_front');
  const paused = authoredTransitionStateAt(timeline, 14100);
  assert.deepEqual(authoredTransitionStateAt(timeline, 14100), paused);
  authoredTransitionStateAt(timeline, 29000);
  assert.deepEqual(authoredTransitionStateAt(timeline, 14100), paused);
  assert.deepEqual(authoredTransitionStateAt(timeline, 0), { mode: 'flow', clockPosition: 12, headingDegrees: 0, targetStance: null, cue: null });
  assert.equal(authoredTransitionStateAt(timeline, 100000).cue, null);
  assert.throws(() => authoredTransitionStateAt(timeline, NaN), TypeError);
});

test('uses clockwise enum degrees across both zero wrap directions', () => {
  const a = annotations();
  a.plans[1].transitions = [cut('right', 6000, 7000, { clockPosition: 1, headingDegrees: 30 }), cut('left', 10000, 11000, { clockPosition: 12, headingDegrees: 0 })];
  assert.deepEqual(createAuthoredTransitionTimeline(a).cues.filter(c => ['left', 'right'].includes(c.kind)).map(c => c.kind), ['right', 'left']);
});

test('rejects renderer overlaps, bad stance span/version, invalid heading and song overrun', () => {
  for (const change of [
    a => { a.plans[1].transitions[0].cueTimeMs = 3000; },
    a => { a.stanceActions[0].endTimeMs++; },
    a => { a.plannerVersion = '2.0.0'; },
    a => { a.plans[1].transitions[0].state.headingDegrees = -30; },
    a => { a.durationMs = 22300; },
    a => { a.plans[0].transitions[0].cueTimeMs = a.plans[0].transitions[0].cutTimeMs; }
  ]) {
    const a = annotations(); change(a);
    assert.throws(() => createAuthoredTransitionTimeline(a));
  }
});

test('adjacent cue windows are legal and null annotations preserve ordinary state', () => {
  const a = annotations();
  a.plans[1].transitions[0].cueTimeMs = 4000;
  const t = createAuthoredTransitionTimeline(a);
  assert.equal(authoredTransitionStateAt(t, 4000).cue.kind, 'left');
  assert.deepEqual(authoredTransitionStateAt(createAuthoredTransitionTimeline(null), -100), { mode: 'flow', clockPosition: 12, headingDegrees: 0, targetStance: null, cue: null });
});

const base = Object.freeze({ shoulderHeightM: 1.45, armSpanM: 1.8, facingYawRad: .71, hitPlaneDistanceM: .9, cellMetres: .6, bodyCentreM: Object.freeze({ x: 2.3, z: -1.7 }) });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);
// Independent point projection from xr-equipment-source.js, including baseline X shift.
test('XR sign previews only actual turns while gameplay waits for the cut', () => {
  const timeline = createAuthoredTransitionTimeline(annotations());
  const frames = ms => authoredXrLaneFrames(timeline, ms, base);
  const front = authoredXrLaneState(base, 0).lane;
  const left = authoredXrLaneState(base, 330).lane;
  for (const ms of [0, 1000, 5999, 11000, 14000, 20000]) {
    assert.deepEqual(frames(ms), { gameplayLaneFrame: front });
  }
  for (const ms of [6000, 6999.999]) {
    assert.deepEqual(frames(ms), { gameplayLaneFrame: front, transitionDestinationLaneFrame: left });
  }
  assert.deepEqual(frames(7000), { gameplayLaneFrame: left });
  assert.deepEqual(frames(10000), { gameplayLaneFrame: left, transitionDestinationLaneFrame: front });
});

function project(cal, point) {
  const dx = point.x - cal.bodyCentreM.x, dz = point.z - cal.bodyCentreM.z;
  const c = Math.cos(cal.facingYawRad), s = Math.sin(cal.facingYawRad);
  return { x: (dx * c - dz * s) / cal.cellMetres, y: 1 + (point.y - cal.shoulderHeightM) / cal.cellMetres, z: (cal.hitPlaneDistanceM + dx * s + dz * c) / cal.cellMetres };
}
function apply(lane, p) {
  const a = lane.yawDegrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const x = p.x - lane.pivot.x, z = p.z - lane.pivot.z;
  return { x: lane.pivot.x + c * x + s * z, y: p.y, z: lane.pivot.z - s * x + c * z };
}

test('XR headed judge projection and renderer lane agree in fixed baseline WU for arbitrary body/yaw', () => {
  const before = structuredClone(base);
  for (const degrees of [0, 30, 60, 300, 330, -30, 360]) {
    const { calibration, lane } = authoredXrLaneState(base, degrees);
    near(calibration.facingYawRad, base.facingYawRad + lane.yawDegrees * Math.PI / 180);
    assert.deepEqual(calibration.bodyCentreM, base.bodyCentreM);
    for (const p of [{ x: 1.1, y: 1.2, z: -3 }, { x: 2.3, y: 1.45, z: -1.7 }, { x: -1, y: .2, z: 4 }]) {
      const expected = project(base, p), actual = apply(lane, project(calibration, p));
      for (const axis of ['x', 'y', 'z']) near(actual[axis], expected[axis]);
    }
    const pivot = { x: 0, y: 0, z: base.hitPlaneDistanceM / base.cellMetres };
    const held = apply(lane, pivot);
    near(held.x, pivot.x); near(held.z, pivot.z);
  }
  assert.deepEqual(base, before);
});

test('XR clockwise right and wrapped left move lane toward the correct body side', () => {
  const distance = base.hitPlaneDistanceM / base.cellMetres;
  const right = authoredXrLaneState(base, 30), left = authoredXrLaneState(base, 330);
  const rightOrigin = apply(right.lane, {x:0,y:0,z:0}), leftOrigin = apply(left.lane, {x:0,y:0,z:0});
  assert.ok(rightOrigin.x > 0);
  assert.ok(leftOrigin.x < 0);
  assert.equal(left.lane.yawDegrees, 30, 'clock11=330 clockwise maps once to native PC yaw+30');
  assert.equal(right.lane.yawDegrees, -30, 'clock1=30 clockwise maps once to native PC yaw-30');
  near(rightOrigin.x, distance * .5);
  near(leftOrigin.x, -distance * .5);
  near(rightOrigin.z, leftOrigin.z);
  const quarterTurn = authoredXrLaneState(base, 90), quarterOrigin = apply(quarterTurn.lane, {x:0,y:0,z:0});
  near(quarterOrigin.x, distance);
  near(quarterOrigin.z, distance);
  assert.equal(quarterTurn.lane.yawDegrees, -90);
  // A point ahead of the hit plane now lies to the body's right, not left.
  const ahead = apply(quarterTurn.lane, { x: 0, y: 1, z: -2 });
  near(ahead.x, distance + 2);
  near(ahead.z, distance);
});

test('XR starts/returns identity without drift and never changes body or world calibration', () => {
  const forward = authoredXrLaneState(base, 0);
  assert.deepEqual(forward.lane, { pivot: { x: 0, y: 0, z: base.hitPlaneDistanceM / base.cellMetres }, yawDegrees: 0 });
  assert.deepEqual(forward.calibration, base);
  authoredXrLaneState(base, 330);
  assert.deepEqual(authoredXrLaneState(base, 0), forward);
  assert.ok(Object.isFrozen(forward.calibration.bodyCentreM));
  assert.ok(Object.isFrozen(forward.lane.pivot));
  assert.throws(() => authoredXrLaneState({ ...base, cellMetres: 0 }, 30), TypeError);
  assert.throws(() => authoredXrLaneState(base, Infinity), TypeError);
});

test("lss: AR portal/HUD yaw follows the visible lane reveal, before and after the cut", async () => {
  const { laneSwitchYawOffset } = await import("../src/authored-transition-timeline.js");
  assert.equal(laneSwitchYawOffset(null, 90), 0);
  const view = (progress) => ({ fromYawDegrees: 0, toYawDegrees: 90, progress });
  // Before the cut the submitted lane is still the old one (0).
  assert.equal(laneSwitchYawOffset(view(0), 0), 0);
  assert.equal(laneSwitchYawOffset(view(0.5), 0), 45);
  assert.equal(laneSwitchYawOffset(view(1), 0), 90);
  // After the cut the submitted lane is the new one (90); a finished reveal adds nothing.
  assert.equal(laneSwitchYawOffset(view(1), 90), 0);
  // Wraps the short way across +/-180.
  assert.equal(laneSwitchYawOffset({ fromYawDegrees: 150, toYawDegrees: -150, progress: 0.5 }, 150), 30);
});
