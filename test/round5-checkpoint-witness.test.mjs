// Source-only regression of the two observed late driver checkpoints, NOT game acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { witnessedCameraContinue, witnessedBetweenResume } from '../scripts/round5-checkpoint-witness.mjs';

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
