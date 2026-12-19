// @ts-check
// Consume renderer.gameplayRoot's full native matrix: its pivoted lane yaw and
// the parent rig are ALREADY included. Never apply lane.yawDegrees a second time.
// Keep this plane anchored to the lane, never to the moving head/camera.
export function arThemeWindowForLane({ pc, worldTransform, lane }) {
  if (!lane) return null;
  const right = worldTransform.transformVector(new pc.Vec3(1, 0, 0)).normalize();
  const up = worldTransform.transformVector(new pc.Vec3(0, 1, 0)).normalize();
  const forward = worldTransform.transformVector(new pc.Vec3(0, 0, -1)).normalize();
  const centerM = worldTransform.transformPoint(new pc.Vec3(lane.pivot.x, lane.pivot.y, lane.pivot.z));
  centerM.add(forward.mulScalar(3)).add(up.clone().mulScalar(1.4));
  // Initial recovered tuning; real Quest video/fresh review must judge the result.
  // The renderer accepts plain vector records, not PlayCanvas Vec3 instances.
  return { centerM: { ...centerM }, right: { ...right }, up: { ...up }, radiusM: 2.5, featherM: 0.5 };
}
