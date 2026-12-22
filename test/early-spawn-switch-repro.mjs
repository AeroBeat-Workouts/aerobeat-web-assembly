// Diagnostic repro (temporary): measure the Early Spawn lead that 06b64673 derives per VR mode,
// and what the pinned renderer shows at a Flow->Boxing cut for a note spawned under Flow's lead.
import { buildGameplaySceneModel, createTestPresentationConfig, defaultRendererTuning, xrTrackJoinGeometry } from '@aerobeat/web-renderer';
import { xrModeCalibration, xrRendererRig, createXrCalibration } from '../src/xr-equipment-source.js';
import { createSessionTargetIndex, projectSessionTargets } from '../src/session-render-projection.js';

const wupms = defaultRendererTuning.worldUnitsPerMs;
const body = createXrCalibration({ shoulderHeightM: 1.45, armSpanM: 1.75, facingYawRad: 0, hitPlaneDistanceM: 0, bodyCentreM: { x: 0, z: 0 }, cellMetres: 1.75 / 4 });
// Same floor shape as a theme platform (radius/top only feed edgeZ/floorTopY, not depth/nearZ).
const floor = { radius: 1, topHeight: 0.1, trackJoin: { bearing: 0, width: 2 } };
const lead = {};
for (const mode of ['flow', 'boxing']) {
  const rig = xrRendererRig(xrModeCalibration(body, mode));
  const join = xrTrackJoinGeometry(floor, rig);
  const distance = join.depthWU - join.nearZ - 1; // index.js rendererFrame Early Spawn formula
  lead[mode] = distance / wupms;
  console.log(mode, { scale: rig.scale.toFixed(3), depthWU: join.depthWU.toFixed(2), nearZ: join.nearZ.toFixed(2), distanceWU: distance.toFixed(2), leadMs: Math.round(lead[mode]) });
}
// A Boxing note 2 s after a Flow->Boxing cut at 20 s, rendered across the cut.
const cutMs = 20000, noteMs = 22000;
const events = [{ eventId: 'n', centerTimestampMs: noteMs, authoredBeat: { type: 'note', placement: 5, hand: 'left', requiresDirection: false } }];
const config = createTestPresentationConfig(2, .4, .4, 'out_quad', 'in_quad', 50, 'off', 50, 1000, 'in_out_sine', 1.8);
const gameplay = { session: { purpose: 'play' } };
const visibleAt = (mode, nowMs) => {
  const d = lead[mode] * wupms;
  const index = createSessionTargetIndex(events, { normalSpawnLeadMs: lead[mode], skyMode: 'off', skyPreludeDurationMs: 1000, bounceLeadBeats: 2 });
  const targets = projectSessionTargets(events, gameplay, nowMs, index);
  return buildGameplaySceneModel({ presentation: 'flow', nowMs, targets, earlySpawnDistanceWorldUnits: d }, undefined, undefined, config).objects.some(o => o.targetId === 'n');
};
console.log('lead jump at mode switch (ms):', Math.round(lead.boxing - lead.flow));
