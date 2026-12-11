# Hand curl volume: diagnosis before the next edit

## Exact observed failure
Fresh critic v46kl.2 actually inspected40 images. Female fist fingers become thin hooks with triangular pinches; male fingers also flatten. Both fists leave the thumb unopposed. These are current pass2 defects, not an art pass. The crossed-leg finding was withdrawn after renderer13ab599 fixed side mapping. Rest bodies are genuinely unclothed; no whole-body rebuild is supported.

## Expected behavior
Grip/fist must retain finger thickness and credible bends. Fist must oppose the thumb across the fingers. Do not hide defects in the boxing glove. Preserve nude rest surfaces and31joint bindings.

## Execution path
`shape_hands.py` reads BASE_WORLD, estimates one hinge and height for each whole hand, then maps every distal point around a circle. For coordinate offset dz, its radius becomes `r+dz`. The existing triangular mesh is not subdivided before this nonlinear warp. Pass2 removes the separate thumb transform entirely to eliminate the earlier index/web flap. Thus it necessarily leaves thumb opposition unresolved.

## Demonstrated causes
1. **Inadequate longitudinal sampling.** Actual individual faces span153–167degrees of the fist curl. Their straight chords replace the intended curved surfaces. Worst measured sagitta is0.0445WU, comparable to a finger thickness. This directly explains a large loss of curved volume.
2. **The constant-height assumption can invert the mapping.** Its exact local area scale is `(r+z-z0)/r`. Read-only measurements find negative values: male right/left fist minima−0.225/−0.490, female−0.170/−0.176. Rest fingers slope downward, but the warp treats this slope as reduced radius rather than centerline shape. Simply adding rings cannot repair that inversion.
3. **Thumb opposition is absent by construction.** Removing the entire faulty thumb mask fixed its index-flap regression, not the intended fist behavior.

Evidence: `inspection/finger-sampling-diagnosis.json`, `tools/diagnose_finger_sampling.py`, and actual `inspection/hand-pass2-{male,female}/` images. The first two causes are measured geometry/math; a final art improvement remains to be shown by controls.

## Alternatives and previous failed approaches
- Lighting alone cannot explain negative mapping scale or multiview silhouette collapse.
- A bad whole-body rest mesh is not established. It cannot explain shared leg artifacts that disappear with the runtime-side fix.
- The earlier overlapping thumb mask stretched an index/web triangle3.622times. Removing it reduced that to1.288, but left the other failures above.
- Global smoothing/decimation does not restore missing bend samples, a positive map or thumb opposition. It is not proposed.

## Unknowns
The best bend profile and exact thumb contact require actual hand-plus-prop views. Local rest-center estimation must remain continuous at the hinge. A new thumb mask must not reach protected index vertices. Edge rings may be sufficient without replacing any original surface; do not assume a larger rebuild is necessary.

## Minimal reproduction
Load either nude source, apply pass2 fist at weight1, view palm/front/three-quarter. No glove or runtime retarget is required to reproduce the hand defects. A zero-weight rest body is the control.

## Proposed verification
First compare a female ring-only copy with the unchanged pass2 mapping. Then compare the same copy using local top/bottom rest-surface midpoints to separate slope from thickness. Keep original radius/material/camera for these controls. Record minimum radius factor and edge stretch. Only then apply an anatomically separated thumb rotation and check protected index weights, thumb/web stretch and actual saber/glove contact. Inspect both sexes/hands before export.

## Recommended correction
Add longitudinal rings in the hands only. Retain the exact existing surface and interpolate original UVs/skin weights. Recenter thickness on the local rest finger section rather than a single global height. Add thumb opposition using actual topology-separated seeds, not the old overlapping coordinate mask. Preserve all original bones/rest transforms and regenerate dense grip/fist normals. C4 approved at most5,000tris for these two bodies10:42ET, conditional on the existing real Quest performance gate; trial rings cost4,966/4,946tris. Other budgets remain unchanged.

## Debugging record
Problem: shaped fingers collapse and fists do not close.
Observed symptom: multiview thin hooks/pinches; open thumb-index aperture.
Root cause: sparse nonlinear sampling plus a measured negative-radius warp; omitted thumb opposition.
Evidence:40-image fresh critique,153–167degree face spans, negative area-scale measurements.
Failed approaches: overlapping thumb blend; removing it alone.
Corrective action: hand-only rings, local rest centerline and isolated thumb opposition.
Verification test: controlled female comparisons, both-hand/sex multiviews and fitted prop contact.
Related files/components: shape_hands.py, diagnose_finger_sampling.py, body GLBs; runtime stance already repaired separately.
Remaining uncertainty: final bend profile/contact and real-game/Quest acceptance.
