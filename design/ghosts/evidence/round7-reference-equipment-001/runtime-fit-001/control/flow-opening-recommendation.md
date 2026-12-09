# Saber005: fit a shaped grip, not another thin circular shaft

**Use an asymmetric/oval section and a changing profile along the grip. Do not turn the old .034 number into a round-shaft target.** The current hand channel is wider in some directions and at some axial positions, but a thumb-side bottleneck restricts a straight shaft. A thin round shaft can visibly float in most of the opening while being too close to tissue elsewhere.

No app or model was changed. No new browser, C workload, render or hardware job was started. The original40 C001 images and negative favicon result remain untouched.

## What the old .034 actually means

It is the **DIAMETER** of the largest approximately inscribed circle in the free region after projecting actual posed hand triangles along the shaft across the entire hand depth. It is NOT a radius, a single slice, the width/depth of the whole opening, or an all-orientation fit result. The old raster searched centers at .001WU spacing.

Reusing that exact geometric method reproduces the old values: LOW-L .0341978, LOW-R .0337543, HIGH-L .0338141 and HIGH-R .0338144WU. Their best centers are approximately `(.042,.073)`, `(-.038,.074)`, `(.042,.073)` and `(-.042,.073)` in Hand-local XY. The current nominal centers are `(±.045,.075)`.

At those CURRENT nominal centers, the nearest projected hand surface is only .0137815/.0109388/.0134871/.0134872WU away respectively. Those are RADII/clearances, not diameters. Thus .034 cannot justify a .034-diameter shaft at the current uncorrected center. Nor does shrinking a circle until it clears the one tight spot make it fill the rest of the hand.

## Exact axes and actual span

These coordinates are **exported GLB coordinates**, not assumed Blender viewport labels. Factory child Y=-90° and socket Y=+90° cancel. GLB X/Y/Z are parallel to the posed Hand X/Y/Z; config scale remains2. The longitudinal shaft direction is -Z. Cross-sections are XY planes at the stated Hand Z. The proposed palm seat is Hand `(±.045,+.075,0)`.

For authored grip distance g=.0554043094, asset origin maps to Hand `(±.045,.075,+.110808619)`. Therefore:

- HandZ = `2*(assetZ+g)`; assetZ = `HandZ/2-g`.
- Actual new hilt span: Hand Z[-.0952565,+.1108086].
- Actual black grip material span: Hand Z[-.0334370,+.0798988]. This is NOT the entire grasp. Across only this shorter span, the free region around the current axis is open to the exterior in the selected hand projection, rather than a single bounded hole.
- GLB nodes have no hidden rotation/scale/translation. The span comes from actual primitive POSITION bounds, not the blade or a hand bounding box.

## Opening bounds and directional limits

The connected through-hilt free region containing the real current axis has these coarse XY bounds (1mm grid):

| Hand | X range WU | Y range WU |
|---|---|---|
| LOW-L | .023 to .090 | .034 to .098 |
| LOW-R | -.086 to -.020 | .034 to .098 |
| HIGH-L | .023 to .089 | .034 to .098 |
| HIGH-R | -.089 to -.023 | .034 to .098 |

**These irregular-region bounds are NOT the dimensions of a usable rectangular or circular grip.** They include side pockets. The narrow circle and radial constraints inside that region remain controlling. The calculation explicitly selects the connected component containing the intended axis, not a different palm pocket.

Actual triangle/plane intersections were also measured at HandZ -.095,-.080,-.060,-.040,-.033437,0,.020,.040,.060,.079899,.095,.110809. At the current palm-centered axis, nearest surface distances are:

| Hand | Z=0 | Z=.020 | Z=.060 | Z=.079899 |
|---|---:|---:|---:|---:|
| LOW-L | .02032 | .02089 | .01381 | .01868 |
| LOW-R | .02415 | .02433 | .01760 | .01169 |
| HIGH-L | .02066 | .02115 | .01662 | .01569 |
| HIGH-R | .02066 | .02115 | .01662 | .01569 |

These are radii to actual nearby triangle segments. They vary substantially along the handle. For example, LOW-L at Z=.020 has walls .02098 toward -X and .03077 toward +X, .03434 toward +Y and .08558 toward -Y from the proposed center. The radial shape is not a centered circle. At Z=0 there is no +X hit on LOW-L's selected hand section; at Z=.060 there is no -Y hit. HIGH also has open sectors. `null`/open directions mean no opposing selected-hand surface on that ray, not permission to grow an arbitrarily large grip.

The JSON records first-hit radii every15°, nearest actual-segment distance, open1° ray directions, cardinal distances and the exact section Z for all four cases. Slice loop/open flags describe the selected hand triangle sheet, which is cut at its wrist boundary; they are NOT a whole-body watertightness or anatomical-hole verdict. In particular, a missing opposing wall must not be replaced with a made-up closed ellipse bound.

## Concrete author starting point

1. **Center before bulking.** For a single center per hand shared by both LODs, source-derived starting seats are LEFT `(.042,.073,0)` and RIGHT `(-.040,.0735,0)`. Relative to current seats these are `(-.003,-.002,0)` and `(+.005,-.0015,0)`WU. In asset-scaled coordinates the corrections are half those values. LOW-R's independently best center is a further2mm inward; do not hide the LOD difference.
2. **Keep the shaft along -Z; make the cross-section longer along exported +Y/-Y than X.** As a readable narrow-section starting envelope, actual radial constraints at the suggested common centers give these zero-margin,1°-sampled oval FULL dimensions:

| Hand | X width × Y depth WU | Exported asset full width × depth |
|---|---|---|
| LOW-L | .02826 × .04175 | .01413 × .02087 |
| HIGH-L | .02787 × .04095 | .01394 × .02048 |
| LOW-R | .02564 × .03767 | .01282 × .01884 |
| HIGH-R | .02836 × .04504 | .01418 × .02252 |

These are directional shape starts, not accepted fit, final targets, or dimensions to exceed blindly. A common narrow neck must respect LOW-R, while its visible body should follow the roomier sections rather than remain a uniform skinny cylinder. The longer Y dimension and per-side center are the important changes; a single diameter discards both. All listed widths/depths are FULL extents: divide by2 for radii, and again by the factory2 when converting a world radius to an asset radius.

3. **Loft the profile, especially around positive HandZ .06–.08.** This is where the current-center thumb-side restriction becomes strong, particularly LOW-R. Other sections have substantially more directional room. Use the recorded per-section wall points to round/bulge the body where there is room, and taper/shift the local section near the restrictive thumb-side surface. Do not scale the whole generated hilt uniformly or enlarge the guard to fake contact. The .027WU round-shaft idea does not describe this opening.
4. **A shared GLB cannot fix opposite-handed XY offsets by translating its mesh once.** Flow has no right-child X mirror. Parent must settle the small per-hand center corrections in its existing socket contract, or explicitly choose handed geometry. Changing g only moves the mesh along Z; it cannot correct XY centering. This note makes no socket/source edit.

## What this measurement is—and is not

This is actual-source-posed geometry, **not a bind-pose approximation**. It uses the existing importer, actual Float32 base+`grip` morph1 (`fist`0), actual Flow clip via `standardSkinPalette`, all four real weights, and inverse actual posed-Hand matrix. Each case has208 hand-majority vertices and398 complete hand triangles, including the weighted seam vertices. Root world translation cancels in the Hand-relative measurement. This reproduces the renderer's actual CPU position/palette formula; it is not a new pose solver or a proxy fist cloud.

It is not GPU readback, continuous collision analysis, contact certification, or a replacement for the parent's eventual real product view. Grid centers are coarse to1mm; displayed extra JSON digits are computational results, not measured physical precision. Radial ovals have zero margin and1° sampling. Hand-majority selection excludes forearm/body triangles; open-direction statements are scoped accordingly.

If the parent needs a minimal in-engine confirmation of the socket mapping later, obtain `inverse(posedHandWorld) * actualSaberMeshWorld` together with active `grip=1/fist=0`, actual selected g/scale and the waist's local-Z range. That one real parent/child transform distinguishes orientation/center errors from geometry sizing. No new test framework or native job is requested here.

Outputs: `flow-opening.mjs` is the one-off adaptation of the old measurement method; `flow-opening.json` holds actual source sections/projections. All product changes remain with the parent and Saber005 author.
