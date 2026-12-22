// @ts-check
// Source-only checks of actual Root methods with synthetic service boundaries.
// No renderer pixels, native scoring, browser or installed acceptance.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { defaultKneeStrikeTuning, kneeSpawnTiming } from "../src/knee-strike-tuning.js";
import { defaultWorkoutModifiers, normalizeWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from "../src/workout-modifiers.js";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
function method(name, imports = {}) {
  const start = [source.indexOf(`\n  ${name}(`), source.indexOf(`\n  async ${name}(`)].find(index => index >= 0) ?? -1;
  const end = source.indexOf("\n  }\n", start) + 5;
  assert.ok(start >= 0 && end > start, `actual Root ${name} exists`);
  return Function(...Object.keys(imports), `return ({${source.slice(start, end).trim()}}).${name};`)(...Object.values(imports));
}
const imports = { defaultWorkoutModifiers, normalizeWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds };

test("Ghost Notes accepts only Boolean data values, defaults off and never adds content IDs", () => {
  assert.equal(defaultWorkoutModifiers.ghostNotes, false);
  for (const ghostNotes of [false, true]) {
    const choices = normalizeWorkoutModifiers({ ghostNotes });
    assert.equal(choices.ghostNotes, ghostNotes);
    assert.ok(Object.isFrozen(choices));
    for (const mode of [undefined, "flow", "boxing"]) assert.deepEqual(workoutModifierIds(choices, mode), []);
  }
  assert.equal(normalizeWorkoutModifiers({ mirror: true }).ghostNotes, false);
  for (const ghostNotes of [undefined, null, 0, 1, "true", [], {}]) assert.throws(() => normalizeWorkoutModifiers({ ghostNotes }), TypeError);
  let invoked = false;
  assert.throws(() => normalizeWorkoutModifiers({ get ghostNotes() { invoked = true; return true; } }), TypeError);
  assert.throws(() => normalizeWorkoutModifiers(Object.defineProperty({}, "ghostNotes", { value: true })), TypeError);
  assert.equal(invoked, false);
});

function publicHarness() {
  let state = "idle";
  const selections = [];
  const selected = { variantId: "flow", mode: "flow", modifierIds: [] };
  const graph = {
    gameplay: { getSnapshot: () => ({ session: { state } }) },
    content: { getSnapshot: () => ({ selectedVariant: selected }), async selectVariant(id, options) { selections.push({ id, options }); } },
    input: {}, audio: {}
  };
  const host = {
    graph, workoutModifiers: defaultWorkoutModifiers,
    assertConnected() {}, invalidatePendingSessionStart() {},
    isLifecycleIntentOwner: () => true, enqueueLifecycleIntent: (_name, action) => action({ graph }),
    syncContentPlayback() {}, syncAuthoredTransitionPresentation() {}, renderGameSetupControls() {}, configureGameplayFromContent() {}
  };
  host.getWorkoutModifiersSnapshot = method("getWorkoutModifiersSnapshot", imports);
  host.setWorkoutModifiers = method("setWorkoutModifiers", imports);
  return { host, graph, selections, setState(value) { state = value; } };
}

test("public replacement freezes Ghost Notes, defaults omissions and keeps content IDs unchanged", async () => {
  const { host, selections } = publicHarness(), requested = { ghostNotes: true };
  const initial = host.getWorkoutModifiersSnapshot();
  const enabled = await host.setWorkoutModifiers(requested);
  requested.ghostNotes = false;
  assert.deepEqual(enabled, { ...defaultWorkoutModifiers, ghostNotes: true, locked: false });
  assert.ok(Object.isFrozen(enabled));
  assert.throws(() => { enabled.ghostNotes = false; }, TypeError);
  assert.deepEqual(selections, [{ id: "flow", options: { modifierIds: [] } }]);
  await host.setWorkoutModifiers({});
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), initial);
  assert.equal(enabled.ghostNotes, true, "previous snapshots are immutable");
});

test("Ghost Notes honors run locks and preserves accepted preference on selection failure", async () => {
  const { host, graph, setState } = publicHarness();
  await host.setWorkoutModifiers({ ghostNotes: true });
  for (const state of ["countdown", "playing", "paused_manual", "paused_tracking"]) {
    setState(state);
    await assert.rejects(host.setWorkoutModifiers({ ghostNotes: false }), /locked/);
    assert.equal(host.getWorkoutModifiersSnapshot().ghostNotes, true);
  }
  setState("idle");
  graph.content.selectVariant = async () => { throw new Error("selection refused"); };
  await assert.rejects(host.setWorkoutModifiers({ ghostNotes: false }), /selection refused/);
  assert.equal(host.getWorkoutModifiersSnapshot().ghostNotes, true);
});

// Execute the complete production frame method. Projection/service stubs keep
// this narrowly about forwarding; they do not pretend to prove rendering/scoring.
for (const presentation of ["flow", "boxing_collider"]) test(`${presentation} frame forwards Ghost Notes without changing targets or other frame fields`, () => {
  const events = Object.freeze([{ eventId: "note" }, { eventId: "obstacle" }]);
  const targets = Object.freeze([{ id: "note", kind: "note" }, { id: "obstacle", kind: "obstacle" }]);
  const content = { selectedVariant: { rulesetId: presentation }, resolvedEvents: events };
  const frameMethod = method("rendererFrame", { defaultKneeStrikeTuning, kneeSpawnTiming,
    defaultWorkoutModifiers, gameplayRulesetIds: { flow: "flow" },
    rendererPresentationForVariant: () => presentation,
    prototypeJudgementDefaults: { timingWindowAfterMs: 100 },
    selectedNormalSpawnDistanceWorldUnits: () => null,
    INTERNAL_CONTENT_RENDER_PROJECTION: Symbol(), INTERNAL_CONTENT_TIMING_MAPPER: Symbol(),
    canonicalWorldUnitsPerMs: .01,
    projectSessionTargets: () => targets,
    projectAftermathEntries: () => [], projectHazardContactEvents: () => [],
    normalizedHazardContactState: () => null,
    sanitizedNoseCameraDeflection: () => null, guidanceBeatTimestamps: () => [],
    document: { hidden: false }
  });
  const setup = { obstaclesEnabled: true, flowColliderVolume: {}, boxingColliderVolume: {} };
  const phases=Object.freeze({prepareStartMs:600,holdStartMs:800,descentStartMs:1100,contactMs:1400,recoveryEndMs:1600});
  const trails=Object.freeze({}),view=Object.freeze({}),sequence=Object.freeze({eventId:"knee",phases,trails,view});
  const gameplay=Object.freeze({session:{state:"playing",purpose:"play",timelinePositionMs:123},kneeHandSequences:Object.freeze([sequence])});
  const host = {
    graph: { content: { getSnapshot: () => content }, gameplay: { getSnapshot: () => gameplay }, input: {} },
    desiredGameSetup: setup, renderEventSource: events, testPresentationConfig: {},
    renderSpawnDistanceWorldUnits: null, renderEventIndex: {},
    authoredTransitionsForContent: () => null, preparedKneeForContent: () => null,
    syncAuthoredTransitionPresentation() {}, boxingHeightTuning: () => ({ offsets: {} }),
    visualTrackExtensionWorldUnits: value => value
  };
  host.renderPresentationConfig = host.testPresentationConfig;
  const off = frameMethod.call(host);
  assert.equal(off.ghostNotes, false);
  host.workoutModifiers = normalizeWorkoutModifiers({ ghostNotes: true });
  const on = frameMethod.call(host);
  assert.equal(on.ghostNotes, true);
  assert.deepEqual({ ...on, ghostNotes: false }, off);
  assert.deepEqual(on.targets, targets);
  assert.deepEqual(on.kneeHandSequences.map(({eventId,beatCenterMs,ghostStartMs,trails,view})=>({eventId,beatCenterMs,ghostStartMs,trails,view})),[{eventId:"knee",beatCenterMs:1400,ghostStartMs:600,trails,view}]);
  assert.equal(on.kneeHandSequences[0].phases,phases,"knee rows carry the native phases the renderer draws from");
  assert.equal(on.kneeHandSequences[0].trails,trails);assert.equal(on.kneeHandSequences[0].view,view);
  assert.equal(sequence.phases,phases,"Ghost presentation cannot rewrite native knee phases");
  assert.equal(content.resolvedEvents, events);
  host.workoutModifiers = normalizeWorkoutModifiers({});
  assert.deepEqual(frameMethod.call(host), off, "next default frame clears the presentation flag");
});
