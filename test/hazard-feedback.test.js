// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHazardSong, silentWav, songMs, packageId } from "../src/hazard-feedback/song.js";
import { createAuthoredTransitionTimeline } from "../src/authored-transition-timeline.js";
import { prepareAuthoredTransitionContent } from "../src/authored-transition-runtime.js";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { createAeroBodyGridService } from "@aerobeat/web-input";
import { createHazardAthlete } from "../src/hazard-feedback/hands.js";
import { createSimulatedAthlete } from "../src/knee-tuning/hands.js";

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
for (const hand of [null, "left", "right"]) test(`native gameplay admits the actual ${hand ?? "both hands"} lane plan before XR calibration`, async t => {
  await song.setMode("boxing");
  const prepared = await prepareAuthoredTransitionContent(song.content, { selection: { packageId, mode: null, direction: "lane-turns" }, xr: true, workoutModifiers: { oneHanded: hand } });
  const gameplay = createAeroGameplaySessionCoordinator();
  t.after(() => gameplay.destroy());
  gameplay.configureContent({ packageId, selectedVariant: prepared.initial.selectedVariant, resolvedEvents: prepared.initial.resolvedEvents });
  assert.doesNotThrow(() => gameplay.configureAuthoredHeadingPlan(prepared.headingPlan));
  assert.equal(gameplay.getSnapshot().authoredHeadingPlan.currentState.clockPosition, 12);
  assert.equal(gameplay.getSnapshot().authoredHeadingPlan.nextTransition.cutTimeMs, 22500);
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
test("actual hazard factory supplies a fresh native T-pose after each chosen-hand change", async t => {
  const source = await readFile(new URL("../src/hazard-feedback/main.js", import.meta.url), "utf8");
  const marker = "game.serviceGraphFactory = ";
  const factory = source.slice(source.indexOf(marker) + marker.length, source.indexOf('\ndocument.querySelector("main")')).trim().replace(/;$/, "");
  const input = createAeroBodyGridService();
  t.after(() => input.destroy());
  const nativeGraph = { input, audio: { getClockSnapshot: () => ({ positionSeconds: 0 }) } };
  const localSong = { mode: () => "boxing", chartFor: () => [], content: {}, authoring: {} };
  const makeFactory = new Function("createAeroGameServiceGraph", "createHazardAthlete", "song", "state", `return ${factory}`);
  const graph = makeFactory(() => nativeGraph, createHazardAthlete, localSong, { contact: false })({});
  let now = 0;
  t.mock.method(performance, "now", () => now);
  await graph.cv.start();
  t.after(() => graph.cv.stop());
  let previousId = null;
  for (const hand of [null, "left", "right"]) {
    input.setActiveHand(hand);
    for (let frame = 0; frame < 150; frame++) {
      now += 33;
      input.processPoseSample(graph.cv.getLatestPoseFrame(), { sourceAspectRatio: 4 / 3, sourceChangeId: 1 });
    }
    const snapshot = input.getSnapshot();
    assert.equal(snapshot.tracking.freshCalibrationRequired, false, `${hand ?? "both"} obtains measured calibration`);
    assert.ok(snapshot.calibration.calibrationId);
    assert.notEqual(snapshot.calibration.calibrationId, previousId, "hand change must measure a new calibration");
    previousId = snapshot.calibration.calibrationId;
  }
});
test("runner requires the explicit native Stop contract, not any terminal state", async t => {
  const source = await readFile(new URL("../scripts/qa-hazard-feedback.mjs", import.meta.url), "utf8");
  const helper = source.slice(source.indexOf("function assertStopped("), source.indexOf("\nconst root ="));
  const check = new Function("assert", `${helper};return assertStopped;`)(assert);
  const gameplay = createAeroGameplaySessionCoordinator();
  t.after(() => gameplay.destroy());
  const stopped = { session: gameplay.stop(10).session, audio: { playing: false, positionSeconds: 0 }, transport: { sessionStartRequested: false, activeSessionAction: "", cvRunning: false } };
  assert.doesNotThrow(() => check(stopped));
  for (const bad of [
    { ...stopped, session: { ...stopped.session, state: "paused_manual" } },
    { ...stopped, session: { ...stopped.session, pauseReason: "manual" } },
    { ...stopped, audio: { playing: false, positionSeconds: 40 } },
    { ...stopped, audio: { playing: true, positionSeconds: 0 } },
    ...[{ sessionStartRequested: true }, { activeSessionAction: "start" }, { cvRunning: true }].map(fields => ({ ...stopped, transport: { ...stopped.transport, ...fields } }))
  ]) assert.throws(() => check(bad));
});
test("actual VR click handler rejects handled native failure instead of announcing success", async () => {
  const source = await readFile(new URL("../src/hazard-feedback/main.js", import.meta.url), "utf8");
  const marker = '$("vr").onclick = ';
  const handler = source.slice(source.indexOf(marker) + marker.length, source.indexOf("\nconst changed =")).trim().replace(/;$/, "");
  const makeClick = new Function("game", "selection", "run", "say", `return ${handler}`);
  for (const nativeError of [null, { message: "xr_unavailable" }]) {
    let pending, announced = false;
    const game = { xrPresentation: null, setAuthoredTransitionSelection: async () => {}, playInVr: async () => {}, getSnapshot: () => ({ error: nativeError }) };
    const click = makeClick(game, () => null, task => { pending = task(); }, () => { announced = true; });
    click();
    await assert.rejects(pending, nativeError ? /xr_unavailable/ : /VR did not start/);
    assert.equal(announced, false);
  }
});
test("hazard evidence stays fresh across a bomb deadline while knee cadence is unchanged", async t => {
  let now = 12170;
  t.mock.method(performance, "now", () => now);
  const source = { mode: () => "flow", nowMs: () => now, bounds: () => ({ left: .1, right: .9, top: .1, bottom: .9 }), notes: () => [], contact: () => false };
  const hazard = createHazardAthlete(source);
  const knee = createSimulatedAthlete({ ...source, auto: () => "perfect", strikes: () => [] });
  await hazard.cv.start(); await knee.cv.start();
  assert.equal(hazard.cv.getLatestPoseFrame().timestampMs, 12170);
  assert.equal(knee.cv.getLatestPoseFrame().timestampMs, 12170);
  now = 12184; // first display frame after the native bomb back face at 12180
  assert.equal(hazard.cv.getLatestPoseFrame().timestampMs, now, "do not finalize against a cached pre-deadline pose");
  assert.equal(knee.cv.getLatestPoseFrame().timestampMs, 12170, "retain the existing knee-tuning default");
  await hazard.cv.stop(); await knee.cv.stop();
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
