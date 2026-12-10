# Localized outer-pec paint failure — diagnosis before005

## Exact observed failure

Both fresh004 critics report one blocker: “outer pectoral stroke has a conspicuous dogleg and uneven width in three-quarter/side.” Actual004 SHA25686196bd755545790435800d1b69f9a106b9bde600df35d22c5af3b4443f60f18. Region: three-quarter x540–558/y210–292; side x462–477/y222–300. Parent opened the actual sheet; no model defect is being newly asserted.

## Expected behavior

A clean, connected, smoothly turning shoulder-to-pec stroke with comparable weight to adjacent chest/ab lines. One shared surface map, unchanged body/cameras/scale. This is the existing literal-review requirement, not a new gate.

## Execution path

Read immutable b72 positions/normals → display-only world transform → four orthographic projections → visible triangle/barycentric world sample → `stroke_distance(world)` → cyan blend. Lighting reads normals, but painted width currently does not. The outgoing `chest(q)` branch meets a separate quadratic outer-pec route; both are measured in the X/Z plane.

## Most likely root cause

Two code-level causes are confirmed. At the lower join, `chest(.155)` has dz/dq=1.1380244, requiring dq/dz=0.8787158 for a smooth continuation. The outer quadratic instead starts with dq/dz=0: position joins, tangent does not. Also, X/Z distance is not distance along the curved surface. Actual source inspection found54 vertices within the004 ink core: implied surface-width amplification median1.87716×, maximum2.65485×. Thus a constant planar width creates the observed thick patch on the sloping/grazing guide.

## Alternatives

1. Guide pec scallops influence projection: real, but they do not excuse the confirmed tangent/width errors; avoid the upper crease with the authored route.
2. Wrong camera/scale/body: contradicted by identical source hash, bases, silhouette bounds and actual792px heights in all views.
3. Lighting: cannot explain flat cyan stripe swelling; color is blended independently of illumination.
4. Vertex sampling:002 already replaced it with per-fragment paint;004 lines are continuous, not the001 dashed failure.

## Why previous fixes failed

003 connected separate strokes but left a tangent break.004 moved the outer route inward and narrowed it by a constant1.30 factor. That treated grazing appearance without fixing either the non-smooth join or surface-dependent width.

## Unknowns

The exact final projected curve still requires an actual render: source curvature may leave a visible residual despite a smooth planar route. Resolve with005 front/side/3q and the same two independent critics' focused follow-up. No geometry change is proposed.

## Minimal reproduction and proposed verification

Run the existing contained drawing launcher on the pinned b72 source, then open actual side/35°3q after full return. The current004 reproduces the local bright zigzag while front/back/body scale pass. Before code change, the scalar derivative calculation and actual source-normal measurement above distinguish this cause from camera/lighting alternatives. After correction, inspect actual route/join/width, recheck unchanged silhouette/cameras/source, and obtain literal follow-up verdicts.

## Recommended fix

Replace the separate outgoing chest branch/quadratic with one quarter-ellipse from the central arch's flat minimum to the shoulder sweep. Its lower tangent matches the arch. For that route only, measure implicit-curve distance using its gradient projected onto the existing interpolated surface normal. This corrects physical line width without deforming the guide or tuning a camera. Leave other accepted artwork and all geometry untouched. Check connectivity, no new gaps, all four views and source identity afterward.

## Debugging record

Problem: localized shared paint route.
Observed symptom: thick/kinked004 outer pec in side/3q.
Root cause: mismatched route tangents plus planar rather than surface line distance.
Evidence: two literal critics; exact derivative mismatch;54 real near-ink vertices show1.88× median/2.65× max width amplification.
Failed approaches: connect endpoints; move/narrow by a constant.
Corrective action: one smooth quarter-ellipse and normal-aware surface distance.
Verification test: actual005 multiview/join/width inspection and focused independent follow-up; unchanged source/cameras/silhouettes.
Related files/components: draw-body-turnaround-002.py, render-004, style-proportions-004.md, cross-view-004.md.
Remaining uncertainty: final projected appearance until005 is rendered and inspected.
