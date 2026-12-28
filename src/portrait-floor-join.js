// The pinned renderer normally consults the theme floor only for XR. Adapt
// this instance for the hosted flat session, checking orientation on each fit.
export function attachPortraitFloorJoin(renderer, camera) {
  const original = renderer.currentXrTrackJoin;
  renderer.currentXrTrackJoin = () => {
    const flat = renderer.hosted?.flat, floor = renderer.xrFloor;
    if (!flat?.lane || !floor || renderer.xr?.presenting ||
        !(renderer.widthCssPx > 0 && renderer.heightCssPx > renderer.widthCssPx)) {
      return original.call(renderer);
    }
    // Convert platform metres to lane units. Underlap the cap while keeping
    // the flat hit plane and far endpoint unchanged.
    const nearZ = flat.anchor.z, scale = 1 / flat.scale;
    const base = flat.anchor.y - flat.rigY * scale;
    return { nearZ, edgeZ: nearZ - floor.radius * scale,
      floorTopY: base + floor.topHeight * scale,
      trackY: base + Math.min(.001, floor.topHeight - .001) * scale,
      joinWidthWU: flat.lane.widthWU * (camera?.lanePitch ?? 1), depthWU: nearZ + flat.lane.farWU };
  };
  return () => { renderer.currentXrTrackJoin = original; };
}
