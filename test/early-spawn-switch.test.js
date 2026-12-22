// aerobeat-web-assembly-8b1ut: with Early Spawn, a note stays visible from its early spawn until it
// is hit or missed across a Flow/Boxing cut. Source-only; the VR build check is the Spark D capture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { authoredEarlyRenderEventsAt } from '../src/authored-transition-runtime.js';
import { createXrCalibration, xrEarlySpawnTrackWorldUnits, xrModeCalibration, xrRendererRig } from '../src/xr-equipment-source.js';
import { xrTrackJoinGeometry, defaultRendererTuning } from '@aerobeat/web-renderer';
import { createSessionTargetIndex, projectSessionTargets } from '../src/session-render-projection.js';

const note = (eventId, centerTimestampMs) => Object.freeze({ eventId, centerTimestampMs, authoredBeat: { type: 'note', placement: 5, hand: 'left', requiresDirection: false } });
const flowEvents = [note('f1', 5000), note('f2', 19500)], boxingEvents = [note('b1', 21000), note('b2', 30000)];
// Flow until the cut at 20 s, then Boxing (the shape preparedFamily builds).
const prepared = Object.freeze({ segments: Object.freeze([
  Object.freeze({ startMs: 0, endMs: 20000, mode: 'flow', renderEvents: Object.freeze(flowEvents) }),
  Object.freeze({ startMs: 20000, endMs: Infinity, mode: 'boxing', renderEvents: Object.freeze(boxingEvents) })]) });
const body = createXrCalibration({ shoulderHeightM: 1.45, armSpanM: 1.75, facingYawRad: 0, hitPlaneDistanceM: 0, bodyCentreM: { x: 0, z: 0 }, cellMetres: 1.75 / 4 });
const floor = { radius: 1, topHeight: 0.1, trackJoin: { bearing: 0, width: 2 } };
const joinFor = mode => xrTrackJoinGeometry(floor, xrRendererRig(xrModeCalibration(body, mode)));

test('a Mixed VR run keeps one Early Spawn lead across the Flow/Boxing rig change', () => {
  const flow = xrEarlySpawnTrackWorldUnits(joinFor('flow'), body, ['flow', 'boxing']);
  const boxing = xrEarlySpawnTrackWorldUnits(joinFor('boxing'), body, ['flow', 'boxing']);
  assert.ok(Math.abs(flow - boxing) < 1e-9, `${flow} vs ${boxing}`);
  // It is the shorter mode track, so every note still enters on the visible lane.
  const ownFlow = xrEarlySpawnTrackWorldUnits(joinFor('flow'), body, ['flow']), ownBoxing = xrEarlySpawnTrackWorldUnits(joinFor('boxing'), body, ['boxing']);
  assert.ok(Math.abs(flow - Math.min(ownFlow, ownBoxing)) < 1e-9);
  assert.ok(ownBoxing - ownFlow > 20, 'single-mode tracks really differ (the observed lead jump)');
});

test('next-mode notes are drawn from their own early spawn, before and through the cut', () => {
  const leadMs = 11000, gameplay = { session: { purpose: 'play' } };
  let previous = null;
  const seen = new Map();
  for (let nowMs = 0; nowMs <= 32000; nowMs += 50) {
    const { events, modeByEventId } = authoredEarlyRenderEventsAt(prepared, nowMs, leadMs, 2000);
    if (events !== previous) previous = events;
    const index = createSessionTargetIndex(events, { normalSpawnLeadMs: leadMs, skyMode: 'off', skyPreludeDurationMs: 1000, bounceLeadBeats: 2 });
    for (const target of projectSessionTargets(events, gameplay, nowMs, index)) {
      (seen.get(target.id) ?? seen.set(target.id, []).get(target.id)).push(nowMs);
      assert.equal(modeByEventId.get(target.id), target.id.startsWith('b') ? 'boxing' : 'flow');
    }
  }
  for (const [id, centerMs] of [['f2', 19500], ['b1', 21000], ['b2', 30000]]) {
    const times = seen.get(id);
    assert.ok(times, `${id} drawn`);
    // Continuous from spawn (first 50 ms step at or after center - lead) until its late window.
    assert.equal(times[0], Math.ceil((centerMs - leadMs) / 50) * 50, `${id} appears at its early spawn`);
    for (let i = 1; i < times.length; i++) assert.equal(times[i] - times[i - 1], 50, `${id} never vanishes (gap at ${times[i - 1]})`);
    assert.ok(times.at(-1) >= centerMs, `${id} stays until its hit time`);
  }
  // Same list object for the whole segment: spawn times never change mid-segment.
  assert.equal(authoredEarlyRenderEventsAt(prepared, 1000, leadMs, 2000), authoredEarlyRenderEventsAt(prepared, 19999, leadMs, 2000));
});
