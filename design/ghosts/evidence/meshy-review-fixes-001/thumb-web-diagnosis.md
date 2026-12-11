# Remaining thumb/web flap — pass4 diagnosis

## Exact observed failure

`inspection/hand-pass4-female/fist-palm.png` shows a large triangular ridge at the thumb root. The three-quarter view shows a sharp lifted web, not a soft fist. Both controls without thumb opposition lack this flap. No pass4 body has been exported over the checked4K integration files.

## Expected behavior

A closed, opposed thumb must remain connected through a rounded web, without pulling palm skin into a wing. The original rest surface,31-joint rig and≤5000tri hand-only budget remain fixed.

## Execution path

`repair_hands.py` copies immutable4K sources, inserts finger/thumb support cuts, preserves original-face normals, builds the positional surface graph, and creates grip/fist targets. Finger curl uses the local section midpoint. Thumb opposition then blends a rigid rotation around a hardcoded pivot `(wristX+.10,wristY+.065,z0-.015)` through a geodesic mask, wrist fade and Y gate. The pivot comes from wrist/global hand values, not the actual thumb root.

## Most likely root cause

The thumb rotation is centered too far into the palm for these actual tilted Meshy hands. The influence gradient therefore translates the root strongly instead of rotating locally, stretching the web into a ridge. `thumb-web-pass4-diagnosis.json` localizes the strongest male-right absolute stretch to the inserted root strip at wristX+.12/.15: rest edge0.03286 becomes0.06698. Those actual root points lie at wristY+.141–.149 and z≈2.732, while the current pivot has wristY+.065 and z≈2.769. Its radial offset from the root is consequently large. Female geometry has different local root coordinates; one wrist-relative Y/Z cannot fit both.

The exact best anatomical pivot is not established. A local cross-section center is a measured candidate, not a claimed final solution. The female web's hard Y gate can also pin a connected root point while the distal thumb moves; keep that as a separate hypothesis rather than change two variables at once.

## Alternatives, ranked

1. Influence transition/root support may remain too abrupt. Female stretched edge connects rootX+.15/Y.11289 to distalX+.20653/Y.14741; the Y gate suppresses the former. Test separately if pivot correction does not remove the ridge.
2. Sparse web faces may require cuts selected by intersecting bounds rather than face center. Existing cuts can miss a wide crossing face. Do not add triangles without showing which face needs them and retaining the5K limit.
3. UV-seam opening is ruled out by the targeted current-morph test: zero near-coincident rest pairs separate by>1mm in either morph for either sex. Female duplicate pairs remain coincident; male maximum is≈1e-5. Do not add a speculative weld/union layer.
4. Finger radial inversion was a separate proven cause and is removed by local-volume mapping: minimum factors now0.338–0.503. Rings/volume controls do not show this thumb-root wing.

## Why previous fixes failed

Rings improved sparse finger sampling but did not correct the old negative-radius map. Local-volume curl corrected that map but did not oppose the thumb. Pass3's broad thumb influence lifted palm skin. Pass4 anchored the wrist and added two thumb strips, reducing maximum stretch but leaving the incorrect wrist-derived rotation center. Protecting finger seeds avoids the old index shear; it does not establish a correct thumb pivot or soft-tissue transition.

## Unknowns

Measure each actual thumb-root section center. Then inspect whether keeping the existing rotations/mask around that center closes the web and still reaches the grip. If not, distinguish a pinned Y-gate point from inadequate local support with a single controlled ablation. Do not assume distant glove fit proves contact.

## Minimal reproduction and verification

In the persistent Blender, run pass4 on immutable PRE_RING_BODIES; view female fist from palm/three-quarter. Keep topology, finger curl, masks and thumb angles fixed. Change only the thumb pivot to the center of the existing root cross-section at wristX+.12, measured from its actual vertices. Log old/new centers, edge stretch and the same four views. Confirm rounded connection and retained volume, not merely a lower scalar stretch. Recheck all four hands and actual props afterward.

## Recommended fix

Try the measured local pivot, without changing other variables. If the web remains visibly faulty, stop calling it solved and test the specific transition/support hypotheses above. No base-body reshape, glove enlargement or extra acceptance gate is warranted.

## Controlled trial results

Pass5 measured actual root centers. Male fist edges>2x fell32→8; female27→4. Nevertheless the female palm silhouette still has the pointed web. The old pivot contributed stretch but is NOT the complete cause. Pass6 removed only the Y gate while retaining the measured pivot/topology/angles; the flap persisted and the web crease broadened. Reject that ablation and restore the pass5 mask. Do not add speculative welds or keep changing rotation centers.

The remaining observed defect is a sharply peaked posed web surface. The next bounded modelling correction is local volume-preserving Taubin fairing of that posed root, with fixed finger seeds, wrist and distal thumb, never the rest mesh. Compare against pass5 with identical cameras. This is a direct shape correction, not a claim that a scalar stretch metric proves anatomy. If the shape still fails, hand back the exact two hero body assets for manual thumb/web artistry instead of certifying them.

## Debugging record

Problem: recurring thumb/web ridge after finger repair.
Observed symptom: triangular lifted palm/web in actual pass4 images.
Root cause: leading hypothesis is wrist-derived thumb pivot remote from actual root; transition may contribute.
Evidence: controls omit ridge; exact root edges double length; actual root Y/Z differ from pivot; seam test disproves cracks.
Failed approaches: rings alone, global-radius curl, broad thumb blending, root strips with unchanged pivot.
Corrective action: one measured local-pivot trial.
Verification test: fixed topology/mask/angles, compare same actual views and edge data across all hands.
Related files/components: repair_hands.py, diagnose_thumb_web.py, diagnose_hand_seams.py, inspection/hand-pass4-*.
Remaining uncertainty: final soft-web transition and grip contact still unaccepted.
