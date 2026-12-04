// Source-only regressions of observed driver checkpoints/attribution, NOT game acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { witnessedCameraContinue, witnessedBetweenResume, witnessedDisabledOptions } from '../scripts/round5-checkpoint-witness.mjs';

const checkpoint = { route: 'setup-webcam', id: 'camera-continue#0:8', startedAt: 6400 };
function cameraEvents() {
  // Existing passive observer array shape, matching A41 frames206–207.
  return [
    { ms: 16541, frame: 206, route: 'setup-webcam', consumed: null,
      arming: { id: checkpoint.id, startedAt: 16044.6 },
      part: { id: checkpoint.id, live: true, blocked: false, show: 1, want: 1, hidden: false, disabled: false, flash: 0 } },
    { ms: 16629, frame: 207, route: 'home', consumed: checkpoint.id, arming: null,
      part: { id: checkpoint.id, live: true, blocked: false, show: 1, want: 0, hidden: false, disabled: false, removing: true, flash: 1 } },
  ];
}

test('Continue accepts exact fresh native consumption into Home, including legitimate retirement', () => {
  const events = cameraEvents();
  assert.equal(witnessedCameraContinue(checkpoint, 'home', events), true);
  assert.equal(events[1].part.want, 0);
  assert.equal(events[1].part.removing, true);
  // Readiness may complete later; the cutoff is the pre-Allow mark, not CV4 time.
  assert.equal(witnessedCameraContinue({ ...checkpoint, startedAt: 17000 }, 'home', events), false);
});

const cameraNegatives = {
  'Home without witness': events => events.splice(0),
  'no native consumption': events => { events[1].consumed = null; },
  'stale arm before fresh Allow mark': events => { events[0].arming.startedAt = 6300; },
  'stale event timestamps': events => { events[0].ms = 6300; events[1].ms = 6350; },
  'wrong consumed generation': events => { events[1].consumed = 'camera-continue#0:7'; },
  'wrong armed generation': events => { events[0].arming.id = 'camera-continue#0:7'; },
  'wrong observed part generation': events => { events[1].part.id = 'camera-continue#0:7'; },
  'no eligible preceding arm': events => events.shift(),
  'disabled arming control': events => { events[0].part.disabled = true; },
  'nonlive arming control': events => { events[0].part.live = false; },
  'hidden arming control': events => { events[0].part.hidden = true; },
  'blocked arming control': events => { events[0].part.blocked = true; },
  'unrevealed arming control': events => { events[0].part.show = 0.5; },
  'retiring before arming': events => { events[0].part.want = 0; events[0].part.removing = true; },
  'disabled consumed control': events => { events[1].part.disabled = true; },
  'nonlive consumed control': events => { events[1].part.live = false; },
  'consumption before arm': events => events.reverse(),
  'consumption without Home': events => { events[1].route = 'setup-webcam'; },
};
for (const [label, mutate] of Object.entries(cameraNegatives)) test(`Continue rejects ${label}`, () => {
  const events = cameraEvents(); mutate(events);
  assert.equal(witnessedCameraContinue(checkpoint, 'home', events), false);
});
test('Continue requires current Home and a captured setup generation', () => {
  assert.equal(witnessedCameraContinue(checkpoint, 'setup-webcam', cameraEvents()), false);
  assert.equal(witnessedCameraContinue({ ...checkpoint, id: null }, 'home', cameraEvents()), false);
  assert.equal(witnessedCameraContinue({ ...checkpoint, route: 'home' }, 'home', cameraEvents()), false);
});

const resume = { key: 'between-pause', id: 'between-pause#0:184', attemptStartedAt: 358522.1 };
function resumeAttempt() {
  // Existing constant-space attempt timeline; native consumption precedes the
  // real state-three observation on trigger-release in the served VR failure.
  return { id: resume.id, startedAt: resume.attemptStartedAt, consumed: true, input: 'ray', timeline: [
    { kind: 'trigger-press', ms: 359446.7, route: 'between', consumed: false, input: null,
      session: 'paused_manual', label: 'Resume', countdown: { state: 'cancelled', value: null } },
    { kind: 'consume', ms: 360069.1, route: 'between', consumed: true, input: 'ray',
      session: 'paused_manual', label: 'Resume', disabled: true, countdown: { state: 'cancelled', value: null } },
    { kind: 'trigger-release', ms: 360606.8, route: 'between', consumed: true, input: 'ray',
      session: 'countdown', label: 'Pause', countdown: { state: 'three', value: 3 } },
    { kind: 'trigger-release', ms: 376336.5, route: null, consumed: true, input: 'ray',
      session: 'playing', label: null, countdown: { state: 'complete', value: null } },
  ] };
}
test('Resume accepts timestamped three after this exact native Resume, even once already playing', () => {
  assert.equal(witnessedBetweenResume(resume, resumeAttempt()), true);
});
const resumeNegatives = {
  'wrong current generation': attempt => { attempt.id = 'between-pause#0:183'; },
  'stale prior attempt': attempt => { attempt.startedAt -= 1; },
  'unconsumed attempt': attempt => { attempt.consumed = false; },
  'no native consume event': attempt => { attempt.timeline.splice(1, 1); },
  'not a Resume action': attempt => { attempt.timeline[1].label = 'Pause'; },
  'not resuming paused session': attempt => { attempt.timeline[1].session = 'playing'; },
  'no three': attempt => { attempt.timeline.splice(2, 1); },
  'stale initial three': attempt => { attempt.timeline[2].ms = 300000; },
  'three before Resume consumption': attempt => { attempt.timeline[2].ms = 359999; },
  'old consumption before attempt': attempt => { attempt.timeline[1].ms = 350000; },
  'wrong countdown value': attempt => { attempt.timeline[2].countdown.value = 2; },
  'wrong countdown state': attempt => { attempt.timeline[2].countdown.state = 'two'; },
  'wrong session state': attempt => { attempt.timeline[2].session = 'playing'; },
  'three not on Between': attempt => { attempt.timeline[2].route = 'home'; },
  'three without consumed native input': attempt => { attempt.timeline[2].consumed = false; },
  'input does not match Resume': attempt => { attempt.timeline[2].input = 'mouse'; },
};
for (const [label, mutate] of Object.entries(resumeNegatives)) test(`Resume rejects ${label}`, () => {
  const attempt = resumeAttempt(); mutate(attempt);
  assert.equal(witnessedBetweenResume(resume, attempt), false);
});
test('Resume requires the actual Between control and fresh target timestamp', () => {
  assert.equal(witnessedBetweenResume({ ...resume, key: 'pause-resume' }, resumeAttempt()), false);
  assert.equal(witnessedBetweenResume({ ...resume, attemptStartedAt: undefined }, resumeAttempt()), false);
  assert.equal(witnessedBetweenResume(resume, null), false);
});

function disabledOptionsEvidence() {
  const id = 'opt-seated#0:162', obstaclesId = 'opt-obstaclesOff#0:160';
  const before = { ms: 116100, nativeFrame: 692, route: 'options', guest: true, difficulty: 'auto', obstaclesEnabled: true,
    parts: [{ key: 'opt-seated', id, disabled: true }, { key: 'opt-obstaclesOff', id: obstaclesId, disabled: false }] };
  const after = { ...structuredClone(before), ms: 119800, nativeFrame: 696, obstaclesEnabled: false };
  const expected = { key: 'opt-seated', id, disabled: true, attemptStartedAt: 116202 };
  const attempt = { id, startedAt: 116202, consumed: false,
    lastRead: { ms: 116202, route: 'options', disabled: true, consumed: false },
    timeline: [{ kind: 'click', ms: 117802.3, route: 'options', disabled: true, consumed: false }] };
  const part = { id: obstaclesId, live: true, blocked: false, show: 1, want: 1, disabled: false, flash: 0 };
  // Actual A43 chronology and observer shape. Snapshot metadata is the driver's
  // new read-only boundary data; the click itself never consumes disabled Seated.
  const events = [
    { ms: 115650, frame: 692, route: 'options', moving: false, consumed: null,
      arming: { id: obstaclesId, startedAt: 115633.1 }, part: { ...part } },
    { ms: 116650, frame: 693, route: 'options', moving: false, consumed: null, arming: null, part: null },
    { ms: 117668, frame: 694, route: 'options', moving: false, consumed: null,
      arming: { id: obstaclesId, startedAt: 117667.6 }, part: { ...part } },
    { ms: 118706, frame: 695, route: 'options', moving: false, consumed: obstaclesId, arming: null, part: { ...part, flash: 1 } },
    { ms: 119701, frame: 696, route: 'options', moving: false, consumed: obstaclesId, arming: null, part: { ...part, flash: 0.75 } },
  ];
  return { before, after, expected, attempt, events };
}
const acceptsDisabled = ({ before, after, expected, attempt, events }) => witnessedDisabledOptions(before, after, expected, attempt, events);
test('disabled Seated remains unconsumed while ONE fresh enabled Obstacles activation explains its flip', () => {
  const evidence = disabledOptionsEvidence();
  assert.equal(acceptsDisabled(evidence), true);
  assert.equal(evidence.events[3].consumed, evidence.events[4].consumed, 'latched rows are one activation');
});
test('disabled control with no other activation still requires original global equality', () => {
  const evidence = disabledOptionsEvidence();
  evidence.events.splice(2);
  evidence.after.nativeFrame = 693;
  evidence.after.obstaclesEnabled = true;
  assert.equal(acceptsDisabled(evidence), true);
  evidence.after.obstaclesEnabled = false;
  assert.equal(acceptsDisabled(evidence), false);
});
test('disabled-options witness accepts an arming timestamp rounded down in native history', () => {
  const evidence = disabledOptionsEvidence();
  evidence.events[2].arming.startedAt = 117667.1;
  evidence.events[2].ms = 117667;
  assert.equal(acceptsDisabled(evidence), true);
});
test('disabled-options witness compares fractional snapshot bounds to rounded boundary samples', () => {
  const evidence = disabledOptionsEvidence();
  evidence.before.ms = 116099.6;
  evidence.events[0].ms = 116100; // Native event raw116099.55 precedes the snapshot.
  evidence.after.ms = 119700.6;
  evidence.events[4].ms = 119701; // Native event raw119700.55 precedes the snapshot.
  assert.equal(acceptsDisabled(evidence), true);
});
test('disabled-options witness accepts a rounded-down event just after fractional before snapshot', () => {
  const evidence = disabledOptionsEvidence();
  evidence.before.ms = 116650.1;
  evidence.expected.attemptStartedAt = evidence.attempt.startedAt = evidence.attempt.lastRead.ms = 116650.15;
  evidence.events[1].ms = 116650; // Native event raw116650.2 follows before/start.
  assert.equal(acceptsDisabled(evidence), true);
});
test('disabled-options witness normalizes consumed sample clock, not exact fresh-arm cutoff', () => {
  const evidence = disabledOptionsEvidence();
  evidence.expected.attemptStartedAt = evidence.attempt.startedAt = evidence.attempt.lastRead.ms = 117667.15;
  evidence.events[2].arming.startedAt = 117667.2;
  evidence.events[2].ms = evidence.events[3].ms = 117667;
  assert.equal(acceptsDisabled(evidence), true);
});
test('disabled-options witness rejects sub-millisecond stale arming even in the same rounded bucket', () => {
  const evidence = disabledOptionsEvidence();
  evidence.expected.attemptStartedAt = evidence.attempt.startedAt = evidence.attempt.lastRead.ms = 117667.2;
  evidence.events[2].arming.startedAt = 117667.1;
  evidence.events[2].ms = 117667;
  assert.equal(acceptsDisabled(evidence), false);
});
const disabledNegatives = {
  'disabled current generation consumed': e => { e.events[3].consumed = e.expected.id; },
  'attempt consumed latch': e => { e.attempt.consumed = true; },
  'wrong attempt generation': e => { e.attempt.id = 'opt-seated#0:161'; },
  'wrong attempt start': e => { e.attempt.startedAt--; },
  'disabled flag lost': e => { e.after.parts[0].disabled = false; },
  'disabled generation changed': e => { e.after.parts[0].id = 'opt-seated#0:163'; },
  'disabled click evidence missing': e => { e.attempt.timeline = []; },
  'disabled click shows consumption': e => { e.attempt.timeline[0].consumed = true; },
  'unknown disabled click state': e => { delete e.attempt.timeline[0].disabled; },
  'disabled last-read shows consumption': e => { e.attempt.lastRead.consumed = true; },
  'wrong Obstacles generation consumed': e => { e.events[3].consumed = 'opt-obstaclesOff#0:159'; },
  'wrong Obstacles generation armed': e => { e.events[2].arming.id = 'opt-obstaclesOff#0:159'; },
  'current Obstacles generation changed': e => { e.after.parts[1].id = 'opt-obstaclesOff#0:170'; },
  'disabled Obstacles arm': e => { e.events[2].part.disabled = true; },
  'disabled Obstacles consumption': e => { e.events[3].part.disabled = true; },
  'nonlive Obstacles': e => { e.events[2].part.live = false; },
  'blocked Obstacles': e => { e.events[2].part.blocked = true; },
  'unknown Obstacles eligibility': e => { delete e.events[2].part.disabled; },
  'missing arm': e => { e.events.splice(2, 1); },
  'stale arm before disabled attempt': e => { e.events[2].arming.startedAt = 116201; },
  'arm timestamp after consumed frame': e => { e.events[2].arming.startedAt = 119000; },
  'consumption outside snapshot interval': e => { e.after.ms = 118000; },
  'prior latch alone': e => { e.events[2].consumed = e.events[3].consumed; e.events[2].arming = null; },
  'explained activation without global flip': e => { e.after.obstaclesEnabled = true; },
  'unknown before boolean': e => { e.before.obstaclesEnabled = null; },
  'unknown after boolean': e => { e.after.obstaclesEnabled = undefined; },
  'Options route changed': e => { e.after.route = 'preview'; },
  'guest difficulty changed': e => { e.after.difficulty = 'hard'; },
  'guest difficulty was not auto': e => { e.before.difficulty = 'hard'; },
  'Premium appeared': e => { e.after.parts.push({ key: 'premium-tip' }); },
  'missing boundary frame': e => { e.events.shift(); },
  'unknown boundary': e => { e.after.nativeFrame = null; },
  'capped potentially incomplete history': e => { e.events.push(...Array.from({ length: 495 }, () => ({ frame: 999 }))); },
  'reordered ambiguous trace': e => { [e.events[2], e.events[3]] = [e.events[3], e.events[2]]; },
  'second fresh native activation': e => {
    e.events.push(
      { ...structuredClone(e.events[2]), frame: 697, ms: 119720, arming: { id: e.events[3].consumed, startedAt: 119719 } },
      { ...structuredClone(e.events[3]), frame: 698, ms: 119750 });
    e.after.nativeFrame = 698;
  },
};
for (const [label, mutate] of Object.entries(disabledNegatives)) test(`disabled-options attribution rejects ${label}`, () => {
  const evidence = disabledOptionsEvidence(); mutate(evidence);
  assert.equal(acceptsDisabled(evidence), false);
});
