# Candidate004 — fresh literal style/proportion review

**Verdict: NOT YET.** One localized drawing blocker remains: the outer pectoral stroke has a conspicuous dogleg and uneven width in three-quarter/side. Correct that surface route, not the body mesh. The remaining differences below are disclosures or non-blocking design deltas, not a demand to remodel b72.

Child Bead: `aerobeat-web-assembly-a2bls`; parent: `aerobeat-web-assembly-t225u`. Reviewed December 9, 2026. No older review was opened or its verdict inherited. Actual004 was opened before reading any review history.

## Evidence and scope

Personally opened the actual 2048×2048 sheet, SHA256 **86196bd755545790435800d1b69f9a106b9bde600df35d22c5af3b4443f60f18**. Its bytes match `render-004/body-turnaround.png`. Opened all four `render-004/{front,side,back,three-quarter}.png` and all four corresponding `-unlabelled.png` images (1024×880 each).

Personally opened ORIGINAL approved012 `trial-012-concept-b-pose-reference/front/front.png`, SHA256 `ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228`, and ORIGINAL round3 `b-contour-flow.png` / `b-contour-boxing.png`; read `reference-spec.md`. b72 is only the immutable projection guide, never style truth. The assigned full native compute return was supplied by the parent; this review did not rerun compute or independently audit it.

Created and opened **all 26 literal 3× crops** in `style-004-crops/`: rectangle extraction followed by nearest-neighbor enlargement only. No paint, overlays, masks, IoU or numerical fidelity gate.

## Five largest visible differences, ranked

1. **Outer pec contour bends and fattens — in-scope drawing blocker.** See `three-quarter-neck-shoulder-pec-3x.png` and `side-neck-shoulder-pec-hand-3x.png` against `original012-neck-shoulder-pec-3x.png` and `original-flow-neck-shoulder-pec-3x.png`. On the image-right pec in three-quarter, the cyan route turns inward just below the shoulder junction, kicks outward again, then turns sharply at its lower end. The side view makes this a thick bright zigzag beside the end-on thumb. The originals show a clean broad shoulder-to-pec sweep, not this short S-shaped detour; normal foreshortening does not explain its abrupt reversals. In the unlabelled three-quarter view this is around x545–553, y224–288. **Action:** locally smooth the painted route and its lower join, keeping it safely on the frontal surface and with comparable apparent weight to the adjacent chest/ab strokes. Preserve shoulder/arm connectivity, body, camera and scale. Do not chase the guide's scalloped chest boundary with the stripe.
2. **Shoulder/pec mass is less smoothly athletic — disclosed guide limitation, non-blocking here.** `front-neck-shoulder-pec-3x.png` shows small shoulder humps separated from the trapezius by dips, and a more vertical slab-like chest. Approved012/Flow have broad round caps and fuller rounded pec lobes. This is visible silhouette/volume drift, not evidence that b72 is the target. Disclose it; no new model request in this drawing lane.
3. **Thigh/knee map is straighter in function but different in placement — non-blocking proposed routing delta.** In `original012-thigh-knee-3x.png`, the diagonal thigh stroke reaches the inner thigh above the knee; the below-knee wrap has a deep curved scoop. In `front-thigh-knee-3x.png`, a long inward-bowed rail continues to the shallow below-knee band. This makes the quadriceps panel longer and the knee treatment more ring-like. The continuous hip→thigh→band route is readable and rounded, not a broken joint. Record this adaptation rather than claiming exact012 line-map fidelity; no extra gate.
4. **Feet read flatter and more wedge-like — disclosed guide limitation, non-blocking.** All actual `*-ankle-foot-3x.png` crops show low toe groups, straight grounded soles and heavy heel/ankle columns compared with approved012/Flow's rounded toe masses and softer instep. Front toe articulation is much smaller. No detached feet or floating soles are visible. Keep this residual distinct from the proposed unseen side/back foot shape; do not remodel for this review.
5. **Material/neck detail is simplified — disclosed lighting/design simplification, non-blocking.** Actual front has darker, lower-contrast graphite shading and subdued teal rims; approved012/Flow have brighter blue-grey mass and stronger cyan edge light. Neck Y is shallower and omits the originals' short inner neck diagonals. Blank head, restrained aqua linework and masculine V-taper remain legible. Do not add nipples, navel detail, glass, bloom or facial features merely to copy baked reference lighting.

## Coverage and positive checks

All crop filenames below end in `-3x.png`; all were opened:

- `original012-`: `neck-shoulder-pec`, `abdomen-hip`, `thigh-knee`, `ankle-foot`, `hand`.
- `original-flow-` and `original-boxing-`: each `neck-shoulder-pec`, `abdomen-hip-thigh-knee`, `ankle-foot`.
- `front-`: `neck-shoulder-pec`, `abdomen-hip`, `thigh-knee`, `ankle-foot`, `hand`.
- `side-`: `neck-shoulder-pec-hand`, `abdomen-hip-thigh-knee`, `ankle-foot`.
- `back-`: `neck-shoulder-pec`, `abdomen-hip-thigh-knee`, `ankle-foot`.
- `three-quarter-`: `neck-shoulder-pec`, `abdomen-hip-thigh-knee`, `ankle-foot`, `hand`.

Shoulder sweep meets the upper-arm bands; sternum/under-chest/ab rails and ab→hip→thigh routes meet without visible open gaps. Knee, ankle, elbow and wrist bands are rounded, not angular cut-outs. Most line weight is restrained; the pec detour above is the exception. No floating part or detached joint is apparent.

The head is bald and featureless; broad shoulders, narrow waist, substantial quads/calves retain an athletic masculine identity. All four views visibly depict the same neutral T-pose and common crown/sole height; the sheet states 1.80 m and 440 px/m. This is visual consistency, not an independent camera/metric test. Side hands are correctly end-on, not lowered arms. Front/three-quarter show a flat adjacent finger group, modest separations and relaxed thumbs; the old pointing/curled012 gesture is deliberately **not** a target.

Sparse back shoulder/flank strokes and unseen depth returns are acceptable **proposals**, not recovered original truth; the sheet explicitly says so. This verdict concerns readiness of a reference drawing for human concept review only. It proves no pixel-exact model, topology, rig, fit, installed/game behavior, performance or human approval.

## Handoff

Parent should make only the localized pec-route correction and inspect the real updated front/side/three-quarter output. No other difference above is a blocking polish demand. No art/code/model/source changes or commits were made by this critic; only this review and its crop evidence were created.
