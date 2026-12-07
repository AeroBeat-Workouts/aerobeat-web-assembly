# Neutral003 topology/collapse: diagnostic preparation

## Exact observed failure / expected behavior

Actual neutral003 exited0 but failed all-view inspection. High surfaces have visible seams and crude volume intersections. Low body and hands collapse into long spiked triangles. Actual final summaries: high119998triangles, low8512 (required<6000), both1021nonmanifold edges and3components. Boundary edges are0, not evidence of a manifold body. Expected: continuous usable body and stable low geometry with proper hands, then separately qualified fit to012.

## Execution path and current evidence

Actual builder creates capped lofts plus closed ellipsoids/digits; object join combines their data without a Boolean union. It recalculates winding, applies native non-VDB SMOOTH Remesh, recalculates winding again, applies two smoothing iterations, decimates high toward120000, copies high and decimates low toward5800, then heat/spatial weights and hinge/wrist fields. It renders neutral through an Armature modifier.

Source inspection of actual `skin_mesh` shows identity-transform assertions, parenting/armature modifier and weight edits; its raw-geometry summary is returned after weighting. The final8512-triangle count is therefore a raw mesh result, not a render-only illusion. Native decimation is ratio-based; the code does not assert the resulting budget. Whether malformed topology first appears at native Remesh, high/low decimation or elsewhere remains **unproven** by the existing final-only summaries. Skinning is still a hypothesis for visible deformation, not an established cause.

## Ranked hypotheses / alternatives

1. Overlapping joined shells are not converted into a clean union by the compatible remesher. High seam locations and final nonmanifold edges support this; no pre/post-remesh summary was retained, so it is not yet root cause.
2. Reduction on malformed/intersecting topology causes or amplifies low spikes. High-to-low visual deterioration and missed target support this; first-bad-stage data are missing.
3. Rest binding/weight evaluation deforms low unexpectedly. Less supported: neutral pose and identity world transforms should preserve coordinates, but no raw/evaluated coordinate comparison exists. Must measure rather than dismiss it.
4. Loft construction/winding defects already exist before remesh. Capped source construction plus winding recalculation argues against open boundaries, but counts at join are not known.

## Previous fixes and remaining unknowns

The OpenVDB fix proved compatible execution on a sphere, not correct union of overlapping character volumes. The pose AST fix removed an unrelated runtime failure. Neither qualified geometry. No further product fix has been attempted after actual003.

Unknowns: earliest stage with nonmanifold edges, triangle-budget failure, large coordinate changes or severe geometric simplification; whether skinning changes raw coordinates; whether evaluated vertices differ from raw in neutral; actual modifier state at each boundary.

## Proposed discriminator / minimal reproduction

One temporary instrumented execution of the **actual builder and actual003 parameters** will log existing `mesh_summary`, finite coordinates, local/world bounds, raw vs evaluated bounds and per-index maximum neutral displacement at: join → native Remesh → smooth → high decimate → low decimate → each skinned mesh. Preserve stage blends for before/after comparison. Stop before pose setup, cameras, rendering or export. Do not change geometry parameters or algorithms. Do not rerun a sphere or introduce a parallel mesh simulation.

Temporary driver `scripts/ghosts-r7-topology-diagnostic.py` now instruments the unchanged actual builder at all requested boundaries. It logs summaries, finite coordinates, local/world raw/evaluated bounds, per-index neutral displacement, object/parent matrices and actual rig-basis error; saves each boundary blend; stops after both skinned meshes, before pose/camera/render/export. The exact instrumented source and driver are retained in the fresh diagnostic output when run.

Ordinary-Python compilation, unique-boundary anchor checks, real31-joint/pose-loader self-check and positive front-only input check using actual003 parameters all PASS with bpy absent. Product builder/geometry remains unchanged. No Blender/native process, remote staging or hardware load was started. Parent GO must follow separate TRELLIS physical cleanup.

## Recommended fix

None selected yet. If join is clean but native Remesh first introduces nonmanifold intersections, a true Boolean union before reduction is a concrete candidate to test. If raw low geometry is sound but evaluated low deforms, repair binding instead. If only decimation first damages geometry, fix that stage rather than changing anatomy. Rounded pectoral/glute volumes, seams and low spikes are unambiguous failures. Body height, leg width and foot shifts inferred solely from the unregistered overlay are NOT proven proportion errors:003 simply resized the complete1536px reference frame to768px. Its margins/framing were not registered. Prior overlay-based proportion statements must not drive bone/body moves.

Later fit work requires one documented uniform scale plus image-XY translation, using measured head width/head center and foot ground at neutral0. Existing calibration is .35worldunits/138reference pixels, with manual endpoint uncertainty±4–8px. Preserve actual review camera and production-score camera/mask; no nonlinear warp. This is a deferred reference alignment, not a geometry change or present acceptance result. Actual003 failed-history outputs remain unaltered. Geometry diagnosis stays first.

## Debugging record

Problem: unusable neutral003 high/low geometry.
Observed symptom: seams, nonmanifold edges, low spikes and8512triangles.
Root cause: not isolated yet.
Evidence: all17 actual images, build.json, inspected actual builder/skin source.
Failed approaches: backend availability and AST execution fixes solved runtime only.
Corrective action: instrument actual stage boundaries, no product fix yet.
Verification test: stage summaries + raw/evaluated coordinate comparison in one separately approved native call.
Related files/components: actual R7 builder, unchanged R6 mesh_summary/skin helpers, temporary diagnostic wrapper.
Remaining uncertainty: first bad stage and contribution of binding versus geometry.
