// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { createHazardSong, silentWav, songMs, packageId } from "../src/hazard-feedback/song.js";
import { createAuthoredTransitionTimeline } from "../src/authored-transition-timeline.js";
import { prepareAuthoredTransitionContent } from "../src/authored-transition-runtime.js";
import { createHazardAthlete } from "../src/hazard-feedback/hands.js";

const song = await createHazardSong();
test.after(() => song.content.destroy());
test("native loader owns a 40-second original silent PCM chart", async () => {
  const bytes = silentWav(), view = new DataView(bytes.buffer);
  assert.equal(view.getUint32(40, true), songMs * 8 * 2);
  assert.ok(bytes.subarray(44).every(byte => byte === 0));
  assert.equal(song.content.getSnapshot().packageId, packageId);
  assert.equal(song.content.getSnapshot().song.durationSec, 40);
  assert.deepEqual(await song.content.readAsset("silence.wav"), bytes);
});
test("Flow has early real walls, bombs and hits; Boxing has squat and both weaves", async () => {
  await song.setMode("flow");
  const flow = song.chartFor();
  assert.equal(flow.filter(event => event.authoredBeat.type === "note").length, 15);
  assert.deepEqual(flow.filter(event => event.authoredBeat.type === "obstacle").map(event => event.intervalStartTimestampMs), [5000, 10000]);
  assert.deepEqual(flow.filter(event => event.authoredBeat.type === "bomb").map(event => event.centerTimestampMs), [7000, 12000, 17000]);
  await song.setMode("boxing");
  assert.deepEqual(song.chartFor().filter(event => /squat|weave/.test(event.authoredBeat.type)).map(event => [event.authoredBeat.type, event.intervalStartTimestampMs]), [["squat", 5000], ["weave_left", 10000], ["weave_right", 15000]]);
});
test("native XR timeline keeps Boxing and turns left then right in the same song", async () => {
  await song.setMode("boxing");
  const prepared = await prepareAuthoredTransitionContent(song.content, { selection: { packageId, mode: null, direction: "lane-turns" }, xr: true });
  assert.equal(prepared.initial.selectedVariant.mode, "boxing");
  assert.deepEqual(prepared.timeline.cues.map(cue => [cue.kind, cue.endMs]), [["left", 22500], ["right", 32500]]);
  assert.equal(createAuthoredTransitionTimeline(song.content.getMusicalVariants(), { mode: null, direction: "lane-turns", initialMode: "boxing" }).initialMode, "boxing");
  await assert.rejects(() => prepareAuthoredTransitionContent(song.content, { selection: { packageId, mode: null, direction: "lane-turns" }, xr: false }), /VR input/);
});
for (const hand of ["left", "right"]) test(`native ${hand} one-handed composition removes hazards and keeps both turn finals`, async () => {
  await song.setMode("boxing");
  const prepared = await prepareAuthoredTransitionContent(song.content, { selection: { packageId, mode: null, direction: "lane-turns" }, xr: true, workoutModifiers: { oneHanded: hand } });
  const events = prepared.initial.resolvedEvents;
  assert.ok(events.every(event => event.authoredBeat.type.endsWith(`_${hand}`)));
  assert.ok(!events.some(event => /squat|weave|obstacle|bomb/.test(event.authoredBeat.type)));
  assert.ok(events.find(event => event.centerTimestampMs === 20000));
  assert.ok(events.find(event => event.centerTimestampMs === 30000));
  assert.ok(events.filter(event => [20000, 30000].includes(event.centerTimestampMs)).some(event => event.authoredBeat.type === `straight_${hand}`), "wrong-way hook becomes the real chosen-hand jab");
});
test("simulated contact/avoid changes landmarks, never native scores", async () => {
  await song.setMode("flow"); let contact = true, now = 5100;
  const athlete = createHazardAthlete({ mode: song.mode, notes: song.chartFor, nowMs: () => now, bounds: () => ({ left: .1, right: .9, top: .1, bottom: .9 }), contact: () => contact });
  await athlete.cv.start();
  const nose = frame => frame.landmarks.find(point => point.name === "nose");
  const inside = nose(athlete.cv.getLatestPoseFrame()); contact = false;
  const outside = nose(athlete.cv.getLatestPoseFrame());
  assert.notEqual(inside.x, outside.x);
  now = 7000; contact = true;
  const bombFrame = athlete.cv.getLatestPoseFrame();
  assert.equal(bombFrame.landmarks.find(point => point.name === "left_wrist").x, bombFrame.landmarks.find(point => point.name === "right_wrist").x);
  await athlete.cv.stop(); assert.equal(athlete.cv.getLatestPoseFrame(), null);
});
