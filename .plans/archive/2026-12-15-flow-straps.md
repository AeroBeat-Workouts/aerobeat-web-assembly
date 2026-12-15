# Flow hand straps · aerobeat-web-assembly-jm1tj

Approved v5 poses, December 15 at 2:25 PM ET. Pico session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4 owns the static revision on ghosts/helmet-fit. Delivered. Fresh QA 74fb1af1-80b1-477b-887b-ca184ccd4b0c (verified ready) checked twelve final hand views at 100% and both sheets at 89%. All four hands passed. B's tip masks part of the lower emblem rim in projection only. Accepted to keep the fingers clear. Next: static JAB pilot. Independent reviewer c9a9826c-b944-4cc9-ab35-edbde009981d (verified running, asked to inspect revised webbing) passed A and the fabric but saw the lower rim of B's emblem covered. Narrowed the tips and tucked the roots farther down. Initial review found the smooth material rubber-like and the upper tab obscuring B's emblem. Added bound edges and a crossgrain, and lowered B's top mount. QA b83077d7-11eb-458a-9e8d-4490f0e7eb53 verified running, asked to compare all twelve strap views and both pose sheets to the written strap brief, concepts and v5. Spark C CPUs 0–7 only.

1. Measure placement against v5 (831e64ca). Derrick's VR grip-cover reference takes precedence over the angular loop: semi-firm black fabric from the bottom over the back of the hand to its far end.
2. Change only the Flow attachment in tools/base_poses.py and render base-poses-v5.1. Preserve v5 scale, poses, clothes and Boxing.
3. Compare views, reopen and check fit, get one fresh independent review. Tracker keys male-flow, female-flow, male-boxing, female-boxing, local-built only.
4. Document here and in the gallery, deliver Cookie and Explorer, push Assembly. No game changes. Then start the separate five-pose JAB sheet. No in-betweens before Derrick reviews it.

## B tip diagnosis

Problem: clear the emblem without entering B's high grip. Observed symptom: 66 left and 58 right triangle crossings when loading female Flow at a .106 tip. Expected zero. Root cause: the rounded grip_cover subdivision brings the underside into the index finger. Evidence: intersections only at hand-frame Y .103–.118. Narrowing alone and lowering to .106 failed. Lighting cannot cause triangle overlap and the pose was unchanged. A sweep of just the two end controls reduced overlaps monotonically to zero at .119. Corrective action: use that first clear narrow tip. Verification: reopen the saved scene, test both mounts and hand crossings, inspect the projected emblem rim. Remaining uncertainty: perspective overlap at oblique angles.

## Results

The v5 strip was a faceted part of the controller. Removed the strip, closed the openings and fitted a tapered, rounded band to each avatar's hand profile. Used a rough black material with fine grain and cloth sheen. The two avatars hold the grip at different heights, so B has a longer exposed strap below the little finger.

Reopened the Blender scenes on CPU. All four straps intersect their controller at both ends, with no strap/hand triangle crossings. Controller lengths remain 2.0873 (A) and 2.0893 (B). All joint records match v5 exactly. No actions, garment crossings or glove collisions. Boxing views unchanged. All 18 links checked and 22 gallery files match on Cookie and Explorer.
