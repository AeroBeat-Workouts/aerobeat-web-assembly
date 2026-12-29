import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveObstacleGridMask } from '@aerobeat/web-contracts/obstacle-contracts';
import { buildGameplaySceneModel, createTestPresentationConfig, defaultRendererTuning } from '@aerobeat/web-renderer';
import { createSessionTargetIndex, projectSessionTargets } from '../src/session-render-projection.js';

import { earlySpawnDistance } from '../src/gameplay-visual-runtime.js';

test('Half splits the gap between chart distance and Full on each lane', () => {
  for (const [normal, far] of [[11.4, 70], [8, 51], [18, 65]]) {
    assert.equal(earlySpawnDistance('full', normal, far), far - 1);
    assert.equal(earlySpawnDistance('half', normal, far), (normal + far - 1) / 2);
  }
});

const rect = { version: 1, x: 0, y: 0, width: 1, height: 3 };
const sourceGeometry = { ...rect, schema: 'aerobeat/obstacle_source_geometry', coordinateSpace: 'beatsaber_v3_obstacle_rect', kind: 'v3_rect' };
const gameplayGeometry = { ...rect, schema: 'aerobeat/obstacle_gameplay_geometry', coordinateSpace: 'aerobeat_top_left_grid' };
const events = [
  { eventId: 'note', centerTimestampMs: 15000, authoredBeat: { type: 'note', placement: 5, hand: 'left', requiresDirection: false } },
  { eventId: 'bomb', centerTimestampMs: 15000, authoredBeat: { type: 'bomb', placement: 6 } },
  { eventId: 'wall', centerTimestampMs: 16000, intervalStartTimestampMs: 15000, intervalEndTimestampMs: 17000,
    authoredBeat: { type: 'obstacle', sourceGeometry, gameplayGeometry, gridMask: deriveObstacleGridMask(gameplayGeometry) } }
];
const config = createTestPresentationConfig(2, .4, .4, 'out_quad', 'in_quad', 50, 'off', 50, 1000, 'in_out_sine', 1.8);
const gameplay = { session: { purpose: 'play' } };
for (const distance of [earlySpawnDistance('full', 11.4, 70), earlySpawnDistance('half', 11.4, 70)]) test(`Early Spawn: enter together at ${distance} units, reach contact at 15s`, () => {
  const normalSpawnLeadMs = distance / defaultRendererTuning.worldUnitsPerMs;
  const index = createSessionTargetIndex(events, { normalSpawnLeadMs, skyMode: 'off', skyPreludeDurationMs: 1000, bounceLeadBeats: 2 });
  const entry = 15000 - normalSpawnLeadMs;
  const project = nowMs => projectSessionTargets(events, gameplay, nowMs, index);
  const objects = nowMs => buildGameplaySceneModel({ presentation: 'flow', nowMs, targets: project(nowMs), earlySpawnDistanceWorldUnits: distance }, undefined, undefined, config).objects;
  assert.deepEqual(project(entry - 1), []);
  assert.equal(project(entry).length, 3);
  for (const nowMs of [entry, 15000]) {
    const visible = objects(nowMs);
    const expectedZ = nowMs === entry ? -distance : 0;
    for (const id of ['note', 'bomb', 'wall']) {
      const object = visible.find(item => item.targetId === id);
      assert.ok(object, `${id} at ${nowMs}`);
      const front = object.position.z + (id === 'wall' ? object.scale.z / 2 : 0);
      assert.ok(Math.abs(front - expectedZ) < 1e-6, `${id}: ${front} vs ${expectedZ}`);
      if (id === 'wall') {
        assert.deepEqual([object.intervalStartMs, object.intervalEndMs], [15000, 17000]);
        assert.ok(object.position.z - object.scale.z / 2 >= -distance - .500001);
        if (nowMs === 15000) assert.equal(object.scale.z, (object.intervalEndMs - object.intervalStartMs) * defaultRendererTuning.worldUnitsPerMs);
      }
    }
  }
  const exiting = objects(17000).find(item => item.targetId === 'wall');
  assert.ok(exiting, 'wall at interval end');
  assert.ok(Math.abs(exiting.position.z - exiting.scale.z / 2) < 1e-6, 'rear edge at contact plane');
});

for (const choice of ['half', 'full']) test(`${choice}: note, bomb and wall descend before lane entry`, () => {
  const distance = earlySpawnDistance(choice, 11.4, 70);
  const normalSpawnLeadMs = distance / defaultRendererTuning.worldUnitsPerMs;
  const entry = 15000 - normalSpawnLeadMs;
  const mapped = [{ ...events[0], authoredBeat: { ...events[0].authoredBeat, start: 30 } }, ...events.slice(1)];
  const sky = createTestPresentationConfig(2, .4, .4, 'out_quad', 'in_quad', 50, 'prelude', 50, 1000, 'in_out_sine', 1.8);
  const index = createSessionTargetIndex(mapped, { normalSpawnLeadMs, skyMode: 'prelude', skyPreludeDurationMs: 1000, bounceLeadBeats: 2, mapBeatToTimelineMs: beat => beat * 500 });
  const objects = nowMs => buildGameplaySceneModel({ presentation: 'flow', nowMs,
    targets: projectSessionTargets(mapped, gameplay, nowMs, index), earlySpawnDistanceWorldUnits: distance }, undefined, undefined, sky).objects;
  const frames = [entry - 1001, entry - 750, entry - 250, entry, 15000].map(objects);
  for (const id of ['note', 'bomb', 'wall']) {
    const [before, high, low, joined, contact] = frames.map(frame => frame.find(item => item.targetId === id));
    assert.equal(before, undefined);
    assert.ok(high && low && joined && contact, id);
    assert.ok(high.position.y > low.position.y && low.position.y > joined.position.y, `${id} descends`);
    const front = item => item.position.z + (id === 'wall' ? item.scale.z / 2 : 0);
    assert.ok(front(high) < front(low) && front(low) < -distance, `${id} approaches`);
    assert.ok(Math.abs(front(joined) + distance) < 1e-6 && Math.abs(front(contact)) < 1e-6, `${id} timing`);
  }
});
