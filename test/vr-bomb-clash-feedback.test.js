// @ts-check
// r9y3j / eixjv: bomb explosion frame list, bomb rumble and rate-limited saber clash rumble.
import test from "node:test";
import assert from "node:assert/strict";
import { projectBombExplosions } from "../src/gameplay-frame-effects.js";
import { pulseXrBombContacts, pulseXrSaberClash, XR_BOMB_PULSE, XR_CLASH_PULSE } from "../src/xr-hit-haptics.js";

const bomb = (eventId, placement, centerTimestampMs) => ({ eventId, centerTimestampMs, authoredBeat: { type: "bomb", placement } });
const contact = (eventId, atMs, result = "contact") => ({ kind: "bomb", result, eventId, committedTimelinePositionMs: atMs });
const recorder = () => { const calls = []; return { calls, pulseXrHaptics: (hand, intensity, durationMs) => (calls.push([hand, intensity, durationMs]), true) }; };

test("bomb explosions: recent contacts only, with the bomb's cell and arrival time, newest first, at most 4", () => {
  const events = [bomb("b1", 4, 1000), bomb("b2", 7, 1100), bomb("b3", 1, 1200), bomb("b4", 2, 1300), bomb("b5", 3, 1400), bomb("b6", 5, 1500)];
  const hazardOutcomes = [contact("b1", 900), contact("b2", 1080), contact("b3", 1180, "avoided"), contact("b4", 1290), contact("b5", 1390), contact("b6", 1480), { kind: "wall", result: "contact", eventId: "w", committedTimelinePositionMs: 1490 }];
  assert.deepEqual(projectBombExplosions({ hazardOutcomes }, events, 1600).map((entry) => entry.eventId), ["b6", "b5", "b4", "b2"]);
  assert.deepEqual(projectBombExplosions({ hazardOutcomes }, events, 1600)[0], { eventId: "b6", atMs: 1480, cell: 5, beatCenterMs: 1500 });
  // b1 at 900 is 700 ms old at 1600: gone. Future contacts are ignored too.
  assert.ok(!projectBombExplosions({ hazardOutcomes }, events, 1600).some((entry) => entry.eventId === "b1"));
  assert.deepEqual(projectBombExplosions({ hazardOutcomes: [contact("b1", 2000)] }, events, 1600), []);
  assert.deepEqual(projectBombExplosions({ hazardOutcomes: [] }, events, 1600), []);
  assert.deepEqual(projectBombExplosions({}, events, 1600), []);
  assert.deepEqual(projectBombExplosions({ hazardOutcomes: [contact("missing", 1500)] }, events, 1600), []);
});

test("bomb rumble: each new bomb contact pulses both hands once", () => {
  const renderer = recorder();
  let seen = pulseXrBombContacts(renderer, [contact("b1", 10)], 0);
  assert.equal(seen, 1);
  assert.deepEqual(renderer.calls, [["left", XR_BOMB_PULSE.intensity, XR_BOMB_PULSE.durationMs], ["right", XR_BOMB_PULSE.intensity, XR_BOMB_PULSE.durationMs]]);
  seen = pulseXrBombContacts(renderer, [contact("b1", 10)], seen);
  assert.equal(renderer.calls.length, 2);
  seen = pulseXrBombContacts(renderer, [contact("b1", 10), contact("b2", 20, "avoided"), { kind: "wall", result: "contact" }], seen);
  assert.equal(renderer.calls.length, 2);
  assert.equal(seen, 3);
  // A new session's shorter list restarts without replaying old contacts.
  assert.equal(pulseXrBombContacts(renderer, [], seen), 0);
  assert.equal(renderer.calls.length, 2);
});

test("saber clash rumble: light, both hands, at most every 50 ms, only while clashing", () => {
  const renderer = recorder();
  let last = pulseXrSaberClash(renderer, false, 0, -Infinity);
  assert.equal(renderer.calls.length, 0);
  last = pulseXrSaberClash(renderer, true, 100, last);
  assert.equal(last, 100);
  assert.deepEqual(renderer.calls, [["left", XR_CLASH_PULSE.intensity, XR_CLASH_PULSE.durationMs], ["right", XR_CLASH_PULSE.intensity, XR_CLASH_PULSE.durationMs]]);
  for (let t = 101; t < 150; t += 11) last = pulseXrSaberClash(renderer, true, t, last);
  assert.equal(renderer.calls.length, 2);
  last = pulseXrSaberClash(renderer, true, 150, last);
  assert.equal(renderer.calls.length, 4);
  assert.ok(XR_CLASH_PULSE.intensity <= 0.3 && XR_CLASH_PULSE.durationMs > XR_CLASH_PULSE.everyMs);
});
