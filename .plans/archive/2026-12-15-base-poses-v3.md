# Static base poses v3 · aerobeat-web-assembly-58qtl

Owner session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4. Derrick’s review of 467ccb38 requests fit changes only. Keep both B Contour references, equipment and poses. Tracker: male-boxing, female-boxing, male-flow, female-flow (local Blender). No motion or release.

1. Reproduce the collar strip, ankle narrowing, waistband and hem defects in the v2 generator. Inspect geometry and weights.
2. Repair fit in tools/base_poses.py, regenerate four static scenes in base-poses-v3 on Spark C CPU.
3. Reopen and verify pose, clearance, gallery views and independent close-ups.
4. Deliver to Cookie and Explorer, document here, push ghosts/helmet-fit. Await static approval.

## Diagnosis before edits

Problem: `base_poses.load` should dress both posed rigs with continuous seams and natural leg widths. Observed symptom: reproduce v2 at 1024, A Flow front (512,279) strip, (512,524) shorts over shirt, A Boxing side (508,450) torn waist and (496,593) hem teeth. Root cause: ray hits show the fitted neutral A shirt has a two-face tab (772/774) up to 2.994 above the 2.924 neck edge. B has a smaller raised lip. Not just weights or lighting. Shorts face 598 lies 0.028 ahead of shirt 505, while side faces 501/488 differ by only 0.001. Adjacent thigh triangles 303,335,312 are transparent next to opaque 313 below the hem. Failed approaches: v2 waist scaling left crossings, face-center coverage removed exposed leg, and ankle tuck compressed both axes. Evidence: disabling the tuck doubles A ankle width at 0.28 above sole (0.052 to 0.113 Flow, 0.051 to 0.116 Boxing) with unchanged shoes. Oversized shoes are not the main cause.

Corrective action: trim and level neck edges, fit waist under shirt, restore thigh beneath hems, center ankles without hard compression. Verification test: rerender same front and side pixels, inspect rear openings and both styles. Related components: neutral garment meshes, body coverage and Ankle fit key. Remaining uncertainty: clearance after bends; test both endpoints, not motion.

## Results

Trimmed the A collar tab and leveled both necklines. The two garments now follow the pelvis at their overlap, with a longer fade on A where long triangles rose into the shirt during Flow. Recentered A’s ankles without resizing either shoe. At the same sample height, width returned to 0.104 in both stances. The geometry check found zero shirt/shorts intersections across four poses.

Independent QA 1f0b04c2-b02c-4f49-bed9-530929bf2f1c (verified running, completed) inspected 12 views, concept sheets, enlarged seams and feet against the v2 defects. GO for requested corrections. Existing B thigh shadows are not a regression; inspect separately in oqw5b. Lead additionally found that restoring too much of A’s thigh exposed skin through Flow shorts at (445,584) and (590,583). Limited restored faces to those reaching below 1.47. Rays at those points and (570,583), (427,577) now see shorts only. Rerendered both affected scenes for final review.

Final QA b3ba4bc3-847d-4001-8e75-3c72a6151560 (verified running, completed) compared the regenerated male priority views, both comparison sheets and four close-up sheets with v2. GO: no in-scope changes. All four local static scenes reopened with 31 matching rotations, no actions or shirt/shorts crossings. Glove clearance passed. All eight soles were within 0.000003 of ground. Hands remain inside both handle spans. All 12 gallery PNGs passed framing and link checks. Cookie’s 15 files match Explorer byte for byte. Spark C CPU session stopped and scratch removed. Await Derrick’s static review before motion.
