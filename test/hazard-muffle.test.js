// @ts-check
// os91s / gkgix: shared hazard muffle (head inside a wall, bomb touch), wall rumble and triggers.
// SOURCE ONLY: fake AudioParam recorder; no browser audio graph, no claim about how it sounds.
import test from "node:test";
import assert from "node:assert/strict";
import { createHazardMuffle, createMuffledAudioContext, hasNewBombContact, headInsideObstacle, HAZARD_MUFFLE, muffleNewBombContacts, syncHazardHeadFeedback } from "../src/hazard-muffle.js";
import { XR_WALL_PULSE } from "../src/xr-hit-haptics.js";

/** AudioParam recorder: logs every automation call as [method, ...args]. */
function param(value) {
  const calls = [];
  return { value, calls, automationRate: "a-rate",
    setTargetAtTime: (...args) => calls.push(["setTargetAtTime", ...args]),
    setValueAtTime: (...args) => calls.push(["setValueAtTime", ...args]),
    cancelScheduledValues: (...args) => calls.push(["cancelScheduledValues", ...args]),
    cancelAndHoldAtTime: (...args) => calls.push(["cancelAndHoldAtTime", ...args]) };
}
function fakeContext({ biquad = true } = {}) {
  const created = [], destination = { id: "speakers" };
  const node = (kind, extra) => { const entry = { kind, connections: [], connect(target) { entry.connections.push(target); return target; }, disconnect() {}, ...extra }; created.push(entry); return entry; };
  const context = { currentTime: 10, sampleRate: 48000, state: "running", destination, created,
    createGain: () => node("gain", { gain: param(1) }),
    resume: async () => {}, suspend: async () => {}, close: async () => {} };
  if (biquad) context.createBiquadFilter = () => node("biquad", { type: "", frequency: param(350), detune: param(0), Q: param(1) });
  return context;
}
const near = (actual, expected, epsilon = 1e-6) => assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≈ ${expected}`);
const dipGain = 10 ** (HAZARD_MUFFLE.dipDb / 20);
const cents = 1200 * Math.log2(HAZARD_MUFFLE.cutoffHz / 24000);
const attackTau = HAZARD_MUFFLE.attackMs / 3000, releaseTau = HAZARD_MUFFLE.releaseMs / 3000;
const recorder = () => { const calls = []; return { calls, pulseXrHaptics: (hand, intensity, durationMs) => (calls.push([hand, intensity, durationMs]), true) }; };
const playing = (active) => ({ session: { purpose: "play", state: "playing" }, hazardContact: { active, sinceMs: active ? 1 : null, releasedAtMs: null } });

test("approved defaults: lowpass to 750 Hz with a -12 dB dip, ~70 ms in, ~300 ms back", () => {
  assert.equal(HAZARD_MUFFLE.kind, "lowpass");
  assert.ok(HAZARD_MUFFLE.cutoffHz >= 600 && HAZARD_MUFFLE.cutoffHz <= 900);
  assert.equal(HAZARD_MUFFLE.dipDb, -12);
  assert.ok(HAZARD_MUFFLE.attackMs >= 60 && HAZARD_MUFFLE.attackMs <= 80);
  assert.ok(HAZARD_MUFFLE.releaseMs >= 250 && HAZARD_MUFFLE.releaseMs <= 350);
});

test("graph built once: dip gain -> lowpass -> output, idle open (unity gain, filter at Nyquist)", () => {
  const context = fakeContext(), muffle = createHazardMuffle(context, context.destination);
  assert.ok(muffle);
  const [gain, filter] = context.created;
  assert.deepEqual(context.created.map((entry) => entry.kind), ["gain", "biquad"]);
  assert.equal(muffle.input, gain);
  assert.deepEqual(gain.connections, [filter]);
  assert.deepEqual(filter.connections, [context.destination]);
  assert.equal(filter.type, "lowpass");
  assert.equal(gain.gain.value, 1); assert.equal(filter.frequency.value, 24000); assert.equal(filter.detune.value, 0);
  assert.equal(filter.frequency.automationRate, "k-rate"); assert.equal(filter.detune.automationRate, "k-rate");
  assert.equal(muffle.kind, "lowpass"); assert.equal(muffle.muffled, false);
  // Idle frames schedule nothing and create nothing.
  for (let frame = 0; frame < 90; frame += 1) muffle.update(false);
  assert.equal(gain.gain.calls.length + filter.detune.calls.length, 0);
  assert.equal(context.created.length, 2);
});

test("enter, hold, exit: one ramp in on entry, nothing while inside, one recovery on exit", () => {
  const context = fakeContext(), muffle = createHazardMuffle(context, context.destination);
  const [gain, filter] = context.created;
  muffle.update(true);
  assert.equal(muffle.muffled, true);
  assert.deepEqual(gain.gain.calls[0], ["cancelAndHoldAtTime", 10]);
  assert.equal(gain.gain.calls[1][0], "setTargetAtTime"); near(gain.gain.calls[1][1], dipGain); assert.equal(gain.gain.calls[1][2], 10); near(gain.gain.calls[1][3], attackTau);
  assert.equal(filter.detune.calls[1][0], "setTargetAtTime"); near(filter.detune.calls[1][1], cents); near(filter.detune.calls[1][3], attackTau);
  // ~95% of the way in by attackMs (three time constants).
  near(3 * gain.gain.calls[1][3] * 1000, HAZARD_MUFFLE.attackMs);
  const afterEnter = gain.gain.calls.length;
  for (let frame = 0; frame < 180; frame += 1) { context.currentTime += 1 / 90; muffle.update(true); }
  assert.equal(gain.gain.calls.length, afterEnter, "holding inside schedules nothing per frame");
  const exitAt = context.currentTime;
  muffle.update(false);
  assert.equal(muffle.muffled, false);
  const exit = gain.gain.calls.slice(afterEnter);
  assert.deepEqual(exit[0], ["cancelAndHoldAtTime", exitAt]);
  assert.equal(exit[1][0], "setTargetAtTime"); assert.equal(exit[1][1], 1); assert.equal(exit[1][2], exitAt); near(exit[1][3], releaseTau);
  near(3 * exit[1][3] * 1000, HAZARD_MUFFLE.releaseMs);
  // The open-ended glide is closed with an exact value once settled.
  assert.equal(exit[2][0], "setValueAtTime"); assert.equal(exit[2][1], 1); near(exit[2][2], exitAt + releaseTau * 6);
  const filterExit = filter.detune.calls.at(-2);
  assert.equal(filterExit[0], "setTargetAtTime"); assert.equal(filterExit[1], 0);
});

test("bomb: brief muffle whose recovery is scheduled on the audio clock without later frames", () => {
  const context = fakeContext(), muffle = createHazardMuffle(context, context.destination);
  const [gain] = context.created;
  muffle.bomb();
  assert.equal(muffle.muffled, true);
  const calls = gain.gain.calls;
  assert.deepEqual(calls[0], ["cancelAndHoldAtTime", 10]);
  assert.equal(calls[1][0], "setTargetAtTime"); near(calls[1][1], dipGain); near(calls[1][3], attackTau);
  assert.equal(calls[2][0], "setTargetAtTime"); assert.equal(calls[2][1], 1); near(calls[2][2], 10 + HAZARD_MUFFLE.bombHoldMs / 1000); near(calls[2][3], releaseTau);
  assert.equal(calls[3][0], "setValueAtTime"); assert.equal(calls[3][1], 1);
  assert.equal(calls.length, 4);
  context.currentTime += HAZARD_MUFFLE.bombHoldMs / 1000 + 0.001;
  assert.equal(muffle.muffled, false);
  // A second bomb during the hold extends it.
  context.currentTime = 20; muffle.bomb(); context.currentTime = 20.1; muffle.bomb();
  near(gain.gain.calls.at(-2)[2], 20.1 + HAZARD_MUFFLE.bombHoldMs / 1000);
});

test("bomb while inside a wall stays muffled; leaving waits out the bomb hold, then recovers", () => {
  const context = fakeContext(), muffle = createHazardMuffle(context, context.destination);
  const [gain] = context.created;
  muffle.update(true);
  const before = gain.gain.calls.length;
  muffle.bomb();
  assert.equal(gain.gain.calls.length, before, "already muffled: nothing new scheduled");
  context.currentTime += 0.05;
  muffle.update(false);
  const exit = gain.gain.calls.slice(before);
  assert.equal(exit[1][0], "setTargetAtTime"); near(exit[1][1], dipGain);
  assert.equal(exit[2][0], "setTargetAtTime"); assert.equal(exit[2][1], 1); near(exit[2][2], 10 + HAZARD_MUFFLE.bombHoldMs / 1000);
});

test("swap to a plain volume dip: one option, no filter node, same envelope", () => {
  const context = fakeContext(), muffle = createHazardMuffle(context, context.destination, { ...HAZARD_MUFFLE, kind: "volume" });
  assert.equal(muffle.kind, "volume");
  assert.deepEqual(context.created.map((entry) => entry.kind), ["gain"]);
  assert.deepEqual(context.created[0].connections, [context.destination]);
  muffle.update(true);
  near(context.created[0].gain.calls[1][1], dipGain);
  // No BiquadFilter support degrades lowpass to the same volume dip.
  const legacy = fakeContext({ biquad: false });
  assert.equal(createHazardMuffle(legacy, legacy.destination).kind, "volume");
  // Older browsers without cancelAndHoldAtTime fall back to cancelScheduledValues.
  const old = fakeContext(), oldMuffle = createHazardMuffle(old, old.destination);
  delete old.created[0].gain.cancelAndHoldAtTime;
  oldMuffle.update(true);
  assert.deepEqual(old.created[0].gain.calls[0], ["cancelScheduledValues", 10]);
});

test("the web-audio service's Music and SFX buses connect to the muffle, the muffle to the speakers", async () => {
  const raw = fakeContext();
  const { context, muffle } = createMuffledAudioContext(HAZARD_MUFFLE, () => raw);
  assert.ok(muffle);
  assert.equal(context.destination, muffle.input);
  assert.equal(context.currentTime, 10); assert.equal(context.state, "running");
  assert.equal(context.createGain, context.createGain, "bound methods are cached, not rebuilt per access");
  const { createAeroWebAudioService } = await import("@aerobeat/web-audio");
  const audio = createAeroWebAudioService({ initialLeaseActive: false, audioContextFactory: () => context });
  const buses = raw.created.slice(2);
  assert.deepEqual(buses.map((entry) => entry.kind), ["gain", "gain"], "Music and SFX buses");
  for (const bus of buses) assert.deepEqual(bus.connections, [muffle.input]);
  assert.deepEqual(raw.created[1].connections, [raw.destination]);
  await audio.destroy();
  // Without Web Audio the service keeps its unsupported path; without gain nodes, the raw context.
  assert.deepEqual(createMuffledAudioContext(HAZARD_MUFFLE, () => undefined), { context: undefined, muffle: null });
  const bare = { destination: {} };
  assert.deepEqual(createMuffledAudioContext(HAZARD_MUFFLE, () => bare), { context: bare, muffle: null });
});

test("obstacle-inside trigger: live Play run with walls on only", () => {
  assert.equal(headInsideObstacle(playing(true), true), true);
  assert.equal(headInsideObstacle(playing(false), true), false);
  assert.equal(headInsideObstacle(playing(true), false), false, "walls off");
  assert.equal(headInsideObstacle({ ...playing(true), session: { purpose: "play", state: "paused_manual" } }, true), false);
  assert.equal(headInsideObstacle({ ...playing(true), session: { purpose: "visual_test", state: "playing" } }, true), false);
  assert.equal(headInsideObstacle({ session: { purpose: "play", state: "playing" }, hazardContact: { active: false, sinceMs: 1, releasedAtMs: 5 } }, true), false, "released");
  assert.equal(headInsideObstacle(null, true), false);
});

test("bomb trigger: only bomb contacts appended by this advance", () => {
  const bomb = (result = "contact") => ({ kind: "bomb", result });
  assert.equal(hasNewBombContact([bomb()], 0), true);
  assert.equal(hasNewBombContact([bomb()], 1), false);
  assert.equal(hasNewBombContact([bomb(), bomb("avoided"), { kind: "wall", result: "contact" }], 1), false);
  assert.equal(hasNewBombContact(undefined, 0), false);
  let bombs = 0; const muffle = { bomb: () => { bombs += 1; } };
  muffleNewBombContacts(muffle, { hazardOutcomes: [bomb(), bomb()] }, 0);
  muffleNewBombContacts(muffle, { hazardOutcomes: [bomb(), bomb()] }, 2);
  muffleNewBombContacts(null, { hazardOutcomes: [bomb()] }, 0);
  assert.equal(bombs, 1, "one muffle per advance with a new touch");
});

test("webcam: wall muffles with no rumble; XR: same muffle plus a light rate-limited rumble", () => {
  for (const xr of [false, true]) {
    const context = fakeContext(), muffle = createHazardMuffle(context, context.destination), renderer = recorder();
    let last = -Infinity;
    last = syncHazardHeadFeedback(muffle, renderer, playing(true), true, xr, false, 1000, last);
    assert.equal(muffle.muffled, true, `${xr ? "XR" : "webcam"} muffles`);
    for (let t = 1011; t < 1100; t += 11) last = syncHazardHeadFeedback(muffle, renderer, playing(true), true, xr, false, t, last);
    last = syncHazardHeadFeedback(muffle, renderer, playing(true), true, xr, false, 1100, last);
    if (!xr) assert.deepEqual(renderer.calls, [], "webcam never rumbles");
    else {
      assert.deepEqual(renderer.calls.slice(0, 2), [["left", XR_WALL_PULSE.intensity, XR_WALL_PULSE.durationMs], ["right", XR_WALL_PULSE.intensity, XR_WALL_PULSE.durationMs]]);
      assert.equal(renderer.calls.length, 4, "re-armed only every 100 ms");
      assert.ok(XR_WALL_PULSE.intensity <= 0.3 && XR_WALL_PULSE.durationMs > XR_WALL_PULSE.everyMs, "light and continuous");
    }
    const pulses = renderer.calls.length;
    syncHazardHeadFeedback(muffle, renderer, playing(false), true, xr, false, 1300, last);
    assert.equal(muffle.muffled, false, "exit recovers");
    assert.equal(renderer.calls.length, pulses, "no rumble after exit");
    syncHazardHeadFeedback(muffle, renderer, playing(true), true, xr, true, 1400, last);
    assert.equal(muffle.muffled, false, "the hosted VR menu never muffles");
  }
  // Without Web Audio the frame still runs (no muffle), and XR still rumbles.
  const renderer = recorder();
  assert.equal(syncHazardHeadFeedback(null, renderer, playing(true), true, true, false, 5, -Infinity), 5);
  assert.equal(renderer.calls.length, 2);
});
