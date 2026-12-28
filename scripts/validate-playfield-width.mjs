// Source geometry only. No chart generation, browser or device is involved.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BoundingBox, GraphNode, Mat4, Vec3 } from 'playcanvas';
import { difficultyLevels, initialPreparedDifficulty } from '../src/athlete-adaptive.js';
import { createRunRecipe, authoredSelectionForRun } from '../src/integration/run-recipe.js';
import { assertAuthoredTransitionInput } from '../src/authored-transition-runtime.js';
import { authoredTransitionStateAt, authoredXrLaneFrames, createAuthoredTransitionTimeline } from '../src/authored-transition-timeline.js';
import { rendererPresentationForVariant, preferredBoxingColliderVariant, exactGameplayVariant, gameplayRulesetIds } from '../src/gameplay-mode-selection.js';
import { createXrCalibration, xrModeCalibration, xrRendererRig } from '../src/xr-equipment-source.js';
import { buildGameplaySceneModel, createAeroPlayCanvasRenderer, gameplayAssets, gameplayAssetReleaseVersion, xrTrackJoinGeometry } from '@aerobeat/web-renderer';

const rendererRoot = new URL('../', import.meta.resolve('@aerobeat/web-renderer'));

const renderer = createAeroPlayCanvasRenderer();
// Transform-only host: no canvas, GPU, or animation loop.
renderer.app = { root: new GraphNode('world') };
renderer.gameplayLaneRoot = new GraphNode('lane');
renderer.app.root.addChild(renderer.gameplayRoot);
const assets = new Map();
// Use the shipped GLB position bounds, not a unit box: the wall is .94 wide,
// the track is 4.2, and the two-hand assets have per-hand child transforms.
function loadAsset(id) {
  const asset = gameplayAssets.find(a => a.id === id);
  const path = asset.packagePath ?? `assets/gameplay/${gameplayAssetReleaseVersion}/${asset.path}`;
  const bytes = readFileSync(new URL(path, rendererRoot));
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  const root = new GraphNode(id), parts = [];
  function attach(index, parent) {
    const source = gltf.nodes[index], node = new GraphNode(source.name);
    parent.addChild(node);
    assert(!source.matrix);
    if (source.translation) node.setLocalPosition(...source.translation);
    if (source.rotation) node.setLocalRotation(...source.rotation);
    if (source.scale) node.setLocalScale(...source.scale);
    for (const primitive of gltf.meshes[source.mesh]?.primitives ?? []) {
      const { min, max } = gltf.accessors[primitive.attributes.POSITION];
      const box = new BoundingBox();
      box.setMinMax(new Vec3(...min), new Vec3(...max));
      parts.push({ node, box });
    }
    for (const child of source.children ?? []) attach(child, node);
  }
  for (const index of gltf.scenes[gltf.scene ?? 0].nodes) attach(index, root);
  renderer.gameplayRoot.addChild(root);
  return { root, parts };
}

// All actors and glass share the same lane root. Compare along that lane's
// lateral axis, not world X (which becomes the depth axis in a 90° turn).
function edges(object, worldToLane) {
  const { assetId, position, scale, rotationZRad } = object;
  if (!assets.has(assetId)) assets.set(assetId, loadAsset(assetId));
  const { root, parts } = assets.get(assetId);
  root.setLocalPosition(position.x, position.y, position.z);
  root.setLocalScale(scale.x, scale.y, scale.z);
  root.setLocalEulerAngles(0, 0, rotationZRad * 180 / Math.PI);
  if (object.kneeHand) renderer.applyKneeHandAsset(root, object);
  let left = Infinity, right = -Infinity;
  for (const { node, box } of parts) {
    if (object.kneeHand && node.parent.name !== object.kneeHand) continue;
    const bounds = new BoundingBox();
    bounds.setFromTransformedAabb(box, new Mat4().mul2(worldToLane, node.getWorldTransform()));
    left = Math.min(left, bounds.getMin().x);
    right = Math.max(right, bounds.getMax().x);
  }
  assert(left < right, `Missing visible mesh for ${assetId}`);
  return [left, right];
}

const bundle = JSON.parse(readFileSync(new URL('../design/integration-research/b2b-shadowboxr.json', import.meta.url)));
const { charts, packageId } = bundle.packages[0].package;
const flow = charts.find(c => c.mode === 'flow');
const boxing = charts.find(c => c.chartId.includes('boxing-collider-expert'));
const knee = charts.find(c => c.chartId.includes('boxing-collider-knee'));
const walls = flow.beats.filter(b => b.type === 'obstacle');
// The research package is Expert only. Five synthetic density samples exercise
// fixed difficulty selection, not service availability. VR uses the real stored
// package fallback (no dedicated VR stream in this fixture).
const family = Object.keys(difficultyLevels).map((difficultyId, index) => ({
  packageId: `${packageId}-${difficultyId}`, difficultyId,
  variants: [flow, { ...boxing, rulesetId: gameplayRulesetIds.boxingCollider },
    { ...knee, rulesetId: gameplayRulesetIds.boxingColliderKnee }].map(chart => ({
    ...chart, punches: chart.beats.filter(b => b.spatialTarget).slice(0, index + 1),
    cells: Array.from({ length: index + 1 }, (_, i) => (flow.beats[0].placement + i) % 12)
  }))
}));

function targetsFor(variant, nowMs) {
  const targets = walls.map(({ gameplayGeometry, gridMask, start, end }, i) => ({
    id: `wall-${i}`, kind: 'obstacle', family: 'obstacle', hand: 'neutral', cell: null,
    cells: gridMask, gameplayGeometry, beatCenterMs: nowMs, endMs: nowMs + (end - start) * 1000
  }));
  // Stress both outside columns even when the authored punches are all central.
  const isFlow = variant.mode === 'flow';
  for (const [cell, hand] of [[4, 'left'], [7, 'right']]) {
    targets.push({ id: hand, kind: isFlow ? 'flow' : 'punch', family: isFlow ? 'flow' : 'straight',
      cell, hand, cells: [], beatCenterMs: nowMs });
    targets.push({ id: `bomb-${hand}`, kind: 'bomb', family: 'bomb', hand: 'neutral', cell, cells: [], beatCenterMs: nowMs + 400 });
  }
  if (isFlow) {
    variant.cells.forEach((cell, i) => targets.push({ id: `note-${i}`, kind: 'flow', family: 'flow', hand: flow.beats[0].hand,
      cell, cells: [], beatCenterMs: nowMs + 200 * (i + 1) }));
  } else {
    for (const beat of variant.punches) {
      const [family, hand] = beat.type.split('_');
      targets.push({ id: beat.eventId, kind: 'punch', family, hand, cells: [], cell: beat.spatialTarget.targetCell,
        beatCenterMs: nowMs + Math.round((beat.start - variant.punches[0].start) * 1000) });
    }
    const { leftCell, rightCell } = variant.beats.find(b => b.guardTarget).guardTarget;
    targets.push({ id: 'guard', kind: 'guard', family: 'guard', hand: 'both', cell: null, cells: [leftCell, rightCell], beatCenterMs: nowMs });
  }
  return targets;
}

function kneeSequence(nowMs, endpointSide) {
  const beatCenterMs = nowMs + 400;
  const phases = { prepareStartMs: nowMs - 400, holdStartMs: nowMs, descentStartMs: nowMs + 200,
    contactMs: beatCenterMs, recoveryEndMs: beatCenterMs + 300 };
  const trails = { left: [{ x: 1, y: 2 }, { x: 1, y: 0 }], right: [{ x: 2, y: 2 }, { x: 2, y: 0 }] };
  const hands = Object.fromEntries(Object.entries(trails).map(([hand, points]) => [hand,
    { cuePosition: points[0], actualPosition: null, actualProgress: null }]));
  return { eventId: 'knee', beatCenterMs, endpointSide, phases, trails,
    view: { cuePhase: 'hold', sequencePhase: 'wait', active: true, expectedProgress: 0, contactTimeMs: null, hands } };
}

const cut = (id, cutTimeMs, state) => ({ id, cueTimeMs: cutTimeMs - 1000, cutTimeMs, state });
function timelineFor(selection, mode) {
  const turns = selection?.direction === 'full-circle' ? [30, 60, 90, 120] : [30, 0, 330, 0];
  const annotations = { schema: 'aerobeat.musical-variants', schemaVersion: 4, plannerVersion: '4.0.0', durationMs: 40000,
    plans: [
      { variant: 'mixed', initialState: { mode: 'flow' }, transitions: [cut('boxing', 10000, { mode: 'boxing' }), cut('flow', 23000, { mode: 'flow' })] },
      { variant: 'lane-turns', initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: turns.map((headingDegrees, i) =>
        cut(`turn-${i}`, 5000 + i * 4000, { headingDegrees, clockPosition: headingDegrees / 30 || 12 })) }
    ] };
  return createAuthoredTransitionTimeline(annotations, { initialMode: mode, mode: selection?.mode === 'mixed' ? 'mixed' : null,
    direction: selection?.direction ? 'lane-turns' : null });
}

let frames = 0, actors = 0, supported = 0, rejected = 0;
const epsilon = 1e-5; // float32 mesh bounds
function checkFrame(frame, rig, label) {
  const { objects } = buildGameplaySceneModel(frame);
  const track = objects.find(o => o.kind === 'track' && o.alpha > 0);
  assert(track, label);
  renderer.applyGameplayLaneFrame(frame.gameplayLaneFrame);
  const worldToLane = new Mat4().setFromEulerAngles(0, -(frame.gameplayLaneFrame?.yawDegrees ?? 0), 0);
  const [left, right] = edges(track, worldToLane);
  const visible = objects.filter(o => ['icon', 'obstacle'].includes(o.kind) && o.alpha > 0);
  for (const target of frame.targets) assert(visible.some(o => o.targetId === target.id), `${label}: missing ${target.id}`);
  const kneeIds = visible.filter(o => o.kneeHand).map(o => o.id).sort();
  assert.deepEqual(kneeIds, frame.kneeEnabled ? [
    'knee-hand-knee-left-cue', 'knee-hand-knee-left-trail', 'knee-hand-knee-right-cue', 'knee-hand-knee-right-trail',
    `knee-hand-knee-${frame.kneeHandSequences[0].endpointSide}-endpoint`
  ].sort() : [], label);
  for (const object of visible) {
    const [a, b] = edges(object, worldToLane);
    assert(a >= left - epsilon && b <= right + epsilon, `${label}: ${object.id} [${a}, ${b}] outside glass [${left}, ${right}]`);
  }
  const width = right - left;
  assert(width >= 4.2 - epsilon, `${label}: ${width} WU < 4.2`);
  if (rig) assert(width / rig.scale >= 2.52 - epsilon, `${label}: ${width / rig.scale} m < 2.52`);
  frames++;
  actors += visible.length;
}

for (const mode of ['flow', 'boxing', 'mixed']) for (const lane of ['off', '90', '360'])
for (const knees of [false, true]) for (const xr of [false, true]) for (let level = 1; level <= 5; level++) {
  const entry = initialPreparedDifficulty(family, level);
  assert.equal(entry, family[level - 1]);
  const recipe = createRunRecipe({ mode, lane, knees });
  const selection = authoredSelectionForRun(recipe, entry);
  if (!xr && lane !== 'off') {
    assert.throws(() => assertAuthoredTransitionInput(selection, xr), /webcam heading is unsupported/);
    rejected++;
    continue;
  }
  assertAuthoredTransitionInput(selection, xr);
  const timeline = timelineFor(selection, mode);
  assert.equal(timeline.headingTransitions.length, lane === 'off' ? 0 : 4);
  assert.deepEqual(timeline.modeTransitions.map(t => t.mode), mode === 'mixed' ? ['boxing', 'flow'] : []);
  const samples = [3000, ...timeline.cues.flatMap(cue => [cue.endMs - 1, cue.endMs])];
  // Each strike has one endpoint. Exercise both sides at every sampled transition.
  for (const nowMs of samples) for (const endpointSide of knees ? ['left', 'right'] : [null]) {
    const state = authoredTransitionStateAt(timeline, nowMs);
    const variant = state.mode === 'flow' ? exactGameplayVariant(entry.variants, gameplayRulesetIds.flow, null)
      : preferredBoxingColliderVariant(entry.variants, knees, xr);
    assert.equal(variant.mode, state.mode);
    const frame = { nowMs, presentation: rendererPresentationForVariant(variant), targets: targetsFor(variant, nowMs),
      kneeEnabled: knees, kneeHandSequences: knees ? [kneeSequence(nowMs, endpointSide)] : [] };
    const label = `${mode}/${lane}/knees=${endpointSide ?? 'off'}/${entry.difficultyId}/${nowMs}ms/${state.mode}`;
    if (!xr) checkFrame(frame, null, `${label}/webcam`);
    else for (const armSpanM of mode === 'flow' ? [1.7] : [1.7, 2.8]) {
      const calibration = xrModeCalibration(createXrCalibration({ armSpanM }), state.mode);
      const rig = xrRendererRig(calibration);
      const lanes = authoredXrLaneFrames(timeline, nowMs, calibration);
      const join = xrTrackJoinGeometry({ radius: 1.5, topHeight: .012 }, rig);
      const { nearZ, edgeZ, floorTopY, trackY, depthWU, joinWidthWU: joinWidth } = join;
      checkFrame({ ...frame, ...lanes, xrTrackJoin: { nearZ, edgeZ, floorTopY, trackY, depthWU, joinWidth } }, rig,
        `${label}/VR/${calibration.cellMetres}m/yaw=${lanes.gameplayLaneFrame.yawDegrees}`);
    }
  }
  supported++;
}
assert.equal(supported, 120);
assert.equal(rejected, 60);
console.log(`Playfield width: ${supported} supported selectors, ${rejected} webcam turns rejected as required; ${frames} scene frames, ${actors} visible objects.`);
