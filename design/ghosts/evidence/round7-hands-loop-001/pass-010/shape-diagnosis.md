# Pass010 — why the thumb silhouette still misses

## Exact observed failure
Both fresh critics reject all eight mode/detail/side cases. Flow is a high-confidence FRONT mismatch: a horizontal overhanging thumb remains instead of B's short upright opposed oval. Boxing's front guard is broadly accepted; both critics now question the projecting thumb-side bar and angular return in SIDE/TOP, with moderate confidence and explicitly inferred anatomy. B has no original side/top views and Boxing is gloved. This is not hidden-glove ground truth.

Parent read critic-a.md (100 lines) and critic-b.md (135 lines), including all eight panel names and 24 specific row pairs in each. Each critic independently opened42 images. Parent independently opened40 files, including all24 original hand views and all eight literal panels. No artist supplied an acceptance verdict.

## Expected behavior
Flow should retain the readable lateral wrist and curled finger stack, with a compact viewer-facing thumb pad at the inner upper grip edge. Boxing should retain its convincing front guard and knuckle crown while reading as a compact bare fist from inferred side/top views. Neither requires adding a handle, glove, anatomy detail or a new acceptance gate.

## Execution path
Original003 neutral geometry and static hand keys feed the existing close-up helper. `update_existing` regenerates only the existing digit keys through `target_positions`; `_thumb` places four existing sections using center points, radii and section directions. The existing adapter applies the frozen31-joint animations and exports dense Float32 POSITION/NORMAL keys. The native diagnostic cameras skin and render that actual pair. The literal plates pair untouched B front crops with the actual front/side/top originals. Critics judge those images, not source or predicted points.

## Most likely cause
The remaining Flow problem is the distal course and presentation of the thumb, not merely the height of its intermediate fold. Source010 lowered/slimmed the intermediate section and enlarged the terminal radius. However, its last TWO center points stayed `(-.008,-.116,.014)` and `(.010,-.128,.020)`. Therefore its final direction, the normalized chord `(.018,-.012,.006)`, stayed unchanged from009. A fuller terminal in that same frame did not turn the visible horizontal span into B's upright pad. This explains why lowering the peak changed the shape without resolving the direct reference mismatch. It does NOT yet prove that changing only the last section direction will suffice; adjacent sections and their actual posed presentation must be inspected together.

Boxing POSITION is byte-identical to009;010 deliberately did not alter it while009 critics disagreed. Thus the current common Boxing concern is not an010 export regression. Its unchanged thumb course is the smallest place to address the newly common inferred-plausibility finding. Preserve the accepted finger crown and wrist first.

## Alternative hypotheses
1. Distal centerline/section facing still presents the wrong thumb mass: strongest hypothesis, supported by unchanged final course and actual silhouettes.
2. Adjacent thumb-section width/transition also contributes: plausible; actual whole-section bounds and plane facing can distinguish it from an endpoint-only problem.
3. A wrist/animation/export-axis defect: weak for this residual mismatch. Parent verified ALL009 animation metadata/accessor bytes and original003 neutral base/rest/skin preservation. Both critics accept the broad wrist and finger gesture. Do not undo those successes.
4. NORMAL/topology defects: no demonstrated cause. Dark areas alone do not prove holes, bad normals or intersections. Existing strict geometry checks have zero transverse/degenerate cases. No normal or topology repair is justified by this feedback.

## Why previous fixes failed
009 moved the endpoint but retained a high intermediate arch and a small cap.010 addressed that intermediate height and cap size, but left the distal centerline and terminal frame unchanged. These changes treated visible height/size without fully resolving the pad's presentation. Repeating another endpoint move or cap enlargement without inspecting the posed sections would repeat the same assumption. Boxing remained frozen intentionally; its newly common moderate-confidence concern has not yet received a targeted correction.

## Unknowns and proposed verification BEFORE edits
Use actual010 EXPORTED base+POSITION, actual skin transforms and the unchanged diagnostic camera to inspect ALL four thumb-section centers, full extents and section-plane facing relative to the upper index. Do this for Flow FRONT and Boxing SIDE/TOP, both hands and both detail levels. Include the adjacent finger sections as context, not permission to edit them. Distinguish a wrong centerline from a pad viewed edge-on. This is ordinary shape diagnosis, not a numerical acceptance threshold or a new framework. Native010 remains the visual baseline.

## Minimal reproduction
Open either Flow010 FRONT original beside the same-side untouched B crop: the horizontal upper extension is visible at both detail levels. Open either Boxing010 SIDE original: the projecting thumb-side bar/abrupt return is visible. Whole-front context alone is less diagnostic for the Boxing concern. Different lighting, LOW faceting and absent equipment are accepted differences.

## Recommended smallest next correction
After the actual-section inspection, change only existing thumb path/section radii/facing where needed. Flow: shorten/reorient the exposed distal course into a compact upright opposed pad rather than only flattening another roof. Boxing: tuck/shorten the projecting thumb-side bar and ease its return toward the existing curled-finger mass. Preserve ALL256 finger POSITION rows in BOTH keys and ALL31 animations. Allow a free thumb-root section adjustment only if essential; never move the frozen palm/cuff or add joints, geometry, weights, APIs or machinery. The critics' secondary finger-rhythm suggestion is not common feedback and does not expand this next slice.

Use the existing strict/source/actual preservation checks, one new native candidate with all48 originals/eight literal plates, personal40-image review, then2–3 NEW blind critics. Existing source checks cannot establish an art match or installed-product acceptance. Watch for pad clipping, a new pinch silhouette, or loss of the accepted front gesture. No production/browser/score before real consensus.

## Debugging record
Problem: Hand thumbs remain visually wrong after010.
Observed symptom: Flow horizontal overhang; Boxing inferred projecting bar/angular return.
Root cause: Leading diagnosis is unresolved distal course/section presentation; terminal-frame sufficiency is unconfirmed.
Evidence: Actual010 views, both fresh reviews, unchanged final Flow centers/direction, exact009 Boxing POSITION.
Failed approaches: Endpoint-only009 and intermediate-height/cap-size010 did not resolve presentation.
Corrective action: Inspect actual posed whole sections/facing, then smallest thumb-only correction in both modes.
Verification test: Existing preservation/strict checks plus ONE actual candidate and fresh independent image judgments.
Related files/components: scripts/ghosts-r7-hand-morphs.py; existing helper/adapter; pass-010 actuals and critics.
Remaining uncertainty: B side/top and hidden Boxing fingers are unknowable; contact/surface cleanliness are not certified.
