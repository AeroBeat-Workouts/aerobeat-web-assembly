// The beat lines must fill the lane the renderer draws (eh6w4). Real frame method, beat index and
// renderer scene model; no pixels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGameplaySceneModel } from '@aerobeat/web-renderer';
import { createSessionTargetIndex, guidanceBeatTimestamps } from '../src/session-render-projection.js';
import { defaultKneeStrikeTuning, kneeSpawnTiming } from '../src/knee-strike-tuning.js';
import { defaultWorkoutModifiers } from '../src/workout-modifiers.js';

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const start = source.indexOf('\n  rendererFrame('), end = source.indexOf('\n  }\n', start) + 5;
const TIMING = Symbol('timing');
const imports = { createSessionTargetIndex, defaultKneeStrikeTuning, kneeSpawnTiming, defaultWorkoutModifiers, guidanceBeatTimestamps,
  gameplayRulesetIds: { flow: 'flow' }, prototypeJudgementDefaults: { timingWindowAfterMs: 100 }, canonicalWorldUnitsPerMs: 0.006,
  INTERNAL_CONTENT_RENDER_PROJECTION: Symbol(), INTERNAL_CONTENT_TIMING_MAPPER: TIMING, document: { hidden: false },
  rendererPresentationForVariant: value => value.rulesetId, selectedNormalSpawnDistanceWorldUnits: () => null,
  projectSessionTargets: () => [], projectAftermathEntries: () => [], projectHazardContactEvents: () => [],
  normalizedHazardContactState: () => null, sanitizedNoseCameraDeflection: () => null };
const rendererFrame = Function(...Object.keys(imports), `return ({${source.slice(start, end).trim()}}).rendererFrame;`)(...Object.values(imports));

const NOW = 60_000, EXTENSION = 2, UNITS_PER_MS = 0.006;
// farWU: 43.2 m from the body to the far end, less the contact distance, in each mode's cells.
const lanes = [['flow', (43.2 - 0.9) / 0.6], ['boxing_collider', (43.2 - 0.5425) / 0.4]];
function linesOnLane(presentation, bpm, farWU) {
  const beatMs = 60_000 / bpm, events = [];
  const content = { selectedVariant: { rulesetId: presentation }, resolvedEvents: events, song: { durationSec: 180 } };
  const setup = { obstaclesEnabled: true, flowColliderVolume: {}, boxingColliderVolume: {}, trackExtensionWorldUnits: EXTENSION };
  const frame = rendererFrame.call({
    graph: { content: { getSnapshot: () => content, [TIMING]: () => beat => beat * beatMs }, input: {}, renderer: { currentLaneFarWorldUnits: () => farWU },
      gameplay: { getSnapshot: () => ({ session: { state: 'playing', purpose: 'play', timelinePositionMs: NOW } }) } },
    desiredGameSetup: setup, testPresentationConfig: { skyMode: 'off', bounceLeadBeats: 2, skyPreludeDurationMs: 1000 }, authoredTransitionsForContent: () => null, preparedKneeForContent: () => null,
    syncAuthoredTransitionPresentation() {}, boxingHeightTuning: () => ({ offsets: {} }), visualTrackExtensionWorldUnits: value => value,
  });
  const scene = buildGameplaySceneModel({ presentation, nowMs: NOW, targets: [], trackExtensionWorldUnits: EXTENSION,
    guidanceBandMode: frame.guidanceBandMode, guidanceBeatTimestampsMs: frame.guidanceBeatTimestampsMs,
    ...(farWU ? { flatLane: { farWU, widthWU: 6.3, trackY: -0.8 } } : {}) });
  const z = scene.objects.filter(object => object.kind === 'guidance_band').map(object => object.position.z);
  return { count: z.length, nearest: Math.max(...z), farthest: -Math.min(...z), spacing: beatMs * UNITS_PER_MS };
}

for (const [presentation, farWU] of lanes) for (const bpm of [60, 120, 174, 210])
  test(`${presentation} beat lines reach the lane's far end at ${bpm} BPM`, () => {
    const lines = linesOnLane(presentation, bpm, farWU);
    assert.ok(farWU - lines.farthest < lines.spacing, `last line at ${lines.farthest} of ${farWU}`);
    assert.ok(EXTENSION - lines.nearest < lines.spacing, `first line at ${lines.nearest}`);
  });
test('very fast Boxing songs draw the 64 lines nearest the athlete, without a gap in front', () => {
  for (const bpm of [240, 300, 400]) {
    const lines = linesOnLane('boxing_collider', bpm, lanes[1][1]);
    assert.equal(lines.count, 64);
    assert.ok(EXTENSION - lines.nearest < lines.spacing, `first line at ${lines.nearest}`);
    assert.ok(lines.farthest > 60 * lines.spacing, `last line at ${lines.farthest}`);
  }
});
test('without a lane length the standard 72-unit track stays filled', () => {
  const lines = linesOnLane('flow', 120, null);
  assert.ok(70 - lines.farthest < lines.spacing && EXTENSION - lines.nearest < lines.spacing);
});
