Files opened: iter/b39/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json (all under design/ghosts/evidence/opus-single-agent-002/iter/b39/critic/)

# Critic 06 — b39 ghost base body vs concept B (adversarial review)

Reviewer: independent adversarial critic. Review only; no model edits. I ignored the reference's cyan contour lines, colour/lighting and render grain (including the speckled dark noise under the arms and around the silhouette in the model renders).

## Summary

The overall build reads as an athletic male and the triangle budget is met. It still does **not** match concept B. The worst problems are the extremities (claw-like toes and a glove-like hand with a dewclaw thumb), the shoulder mass (too wide, too high, and reading as pads rather than deltoid caps), and the chest/abs balance (mushy pecs against over-deep bubble abs). After those come a webbed armpit, a featureless flat back, low stub ears, and blurry, dented knees.

## Mismatches, ranked by visual impact

### 1. Feet/toes read as claws — MAJOR
- **Seen in:** 6-hands-feet.png, panel "MODEL feet 3/4" against "REF feet"; also 5-legs.png "MODEL legs front".
- **What is wrong:** The five toes are tapered, pointed cones with dark wedges between them, so they read as talons or claws. The reference toes are plump and round-tipped, with a clearly larger big toe and a soft toe pad line. In front view (5-legs) the toes are tiny bumps on a flat, wide slab, and the big toe does not stand out.
- **Fix:** Make the toe tips round and blunt, about 60–70% of the current taper. Shorten the inter-toe grooves to under half their depth and close them at the tips. Make the big toe roughly 1.5× the width of the second toe and set it slightly apart. The ball of the foot should lift into the toes as in the reference.

### 2. Shoulders/deltoids too wide, too high, pad-like, without a cap structure — MAJOR
- **Seen in:**
  - 1-front-vs-ref.png overlay panel: red bands run along the top of both shoulders and upper arms.
  - 8-shoulders.png: "MODEL shoulder front" and "MODEL shoulder 3/4" against "REF shoulder".
  - parts.json: deltoid span is 0.658 m against a 0.595 m target, which is **+10.6%**.
- **What is wrong:** The top contour rises to a bump at the trap/deltoid junction, then slides down the arm as one long slab. In 3/4 view (8, right panel) the caps sit up on top like shoulder pads, forming a shelf above the trap line. The reference deltoid is a round cap: a deltopectoral groove separates it from the pec, and an insertion notch separates it from the biceps. Neither groove reads on the model (8, middle panel), even with the normal map.
- **Fix:** Narrow the outer deltoid span by about 3 cm per side, to the 0.595 m target. Lower the top of the cap by about 1.5–2 cm so the trap slopes continuously into the deltoid. Carve a deltopectoral groove and a deltoid insertion notch about 40% down the upper arm. That turns the slab into a teardrop cap.

### 3. Hands: glove/mitten look, with a dewclaw thumb — MAJOR
- **Seen in:** 6-hands-feet.png, "MODEL hand top" and "MODEL hand front" against "REF hand"; 11-face-palm.png, "MODEL hand palm (bottom)".
- **What is wrong:**
  - The thumb comes out at the wrist and hooks backward and down (hand top). It reads as a dewclaw, not an opposable thumb that sits next to the index finger at the base of the palm.
  - The four fingers are short sausages of equal width and almost equal length. They are evenly splayed like a comb, with deep webbing between them.
  - Fingers are about one third of hand length; a natural hand is about 45%. The middle finger is not the longest.
  - In edge view the hand is a thin paddle with the thumb drooping below it.
- **Fix:** Move the thumb root forward and toward the palm by about 30–35% of palm length, so it starts at the thenar pad. Angle it about 30–40° forward/down from the palm plane. Lengthen the fingers by about 25% and shorten the palm to match. Stagger the finger lengths (middle > ring ≈ index > little). Taper the fingers slightly toward the tips, and reduce the splay and web depth.

### 4. Pecs mushy and weak, set against over-deep "bubble" abs — MAJOR
- **Seen in:** 4-torso.png, "REF torso" against "MODEL torso front"; 1-front-vs-ref.png middle panel; 3-game-lod.png front.
- **What is wrong:**
  - The reference pecs are heavy, squared plates with a crisp lower border that rises diagonally to the armpit, plus a clear sternal line.
  - The model pecs are a soft, low-contrast shadow blob. The lower border is diffuse, the outer pec does not sweep up into the armpit, and the upper chest is flat.
  - Meanwhile the abs are carved much deeper than the pecs. They read as six puffy, jelly-like bubbles with dark gaps, which inverts the reference's emphasis (big pecs, subtle flat abs).
  - The ab column is also narrower than the reference and its outer edges are vague. There is no oblique/serratus transition and no inguinal V-line at the lower abs.
- **Fix:**
  - Raise pec projection by about 1–1.5 cm and sharpen the lower border into a defined shelf that angles up to the armpit.
  - Cut the ab groove depth by about 40–50% and flatten each block's dome so they read as plates.
  - Widen the ab column by about 10%. Add a soft external-oblique edge and the V-line toward the groin.

### 5. Armpit filled in / underarm webbing — MAJOR (borderline MODERATE)
- **Seen in:** 1-front-vs-ref.png overlay, a large red wedge under the viewer-left arm between arm and lat; 1-front-vs-ref.png middle; 3-game-lod.png front; 8-shoulders.png front, lower-left.
- **What is wrong:** The arm underside sags into the torso side as a web. The armpit apex sits roughly 3–4 cm too low. The reference shows a clean armpit hollow bounded by the pec fold in front and the lat fold behind.
- **Fix:** Raise the armpit apex 3–4 cm. Tighten the underside of the upper arm so it runs nearly parallel to the top contour. Carve the pec and lat folds as two separate edges into the axilla.

### 6. Back is a flat slab: no lats, scapulae or trap diamond; stray side lumps — MODERATE
- **Seen in:** 4-torso.png "MODEL torso back"; 2-views-vs-conceptB.png "MODEL back"; 3-game-lod.png back.
- **What is wrong:**
  - The back has only a spine groove. There is no lat sweep giving a V from behind, no scapula/teres shapes, and no trapezius diamond.
  - Isolated bumps at the armpit level of the torso sides (4 back, left edge; 3 back, viewer-left) look like random lumps, not lats.
  - From behind, the silhouette widens again at the hips, so the back V-taper is weak.
  - Back anatomy is inferred, but concept B's heroic build implies strong lats; the Flow pose shows a wide back mass.
- **Fix:** Add lat masses that flare out from the waist up to under the armpit, giving about 2–3 cm of extra width per side at z≈1.25. Add soft scapula plates and a trap diamond. Merge the stray side lumps into those lats.

### 7. Head/ears/neck: ears too low and stub-like, no jaw/chin separation, short neck — MODERATE
- **Seen in:** 11-face-palm.png, "REF face" against "MODEL face front"; 7-head.png, "MODEL head side" against both reference heads; 1-front-vs-ref.png.
- **What is wrong:**
  - **Ears:** On the model they sit at about 70–82% of head height, measured from the crown, at the jaw. On the reference they sit at about 40–63%, mid-head and level with the brow/cheek. In side view (7) the ear is a small cylindrical horn stub. The reference ears are flat, taller ovals hugging the head.
  - **Head shape:** The cranium is broad and the sides run straight down into the neck. The head joins the neck like a bowling pin, with no chin underside or jaw shadow. The reference has a clear tapered egg with a defined chin and a shadow under it.
  - **parts.json:** Head width is 0.66 heads against a 0.61 target (**+8%**). Measured head height is 0.234 m against 0.262 m, so the head reads squat.
  - **Front view (1-front):** The chin nearly sits on the traps. The reference shows a visible neck with sternocleidomastoid lines between chin and clavicle.
  - **Face:** A hard vertical crease runs down the face slightly off centre (11, middle). The reference has only a soft central plane change.
- **Fix:**
  - Raise the ears by about 0.2 head (≈5 cm). Make them about 1.5× taller and flatter against the skull.
  - Narrow the cranium by about 8% and give the lower face a tapered egg chin with an undercut jaw/chin plane, so a shadow separates head from neck.
  - Expose about 2 cm more neck in front view by lowering the traps or lifting the head.
  - Soften the face crease.

### 8. Knees: blurry dark dents, no patella — MODERATE
- **Seen in:** 10-knees.png, "REF knee" against "MODEL knee front"; 5-legs.png "MODEL legs front" (dark smudges on the inner knees).
- **What is wrong:** The vastus medialis teardrop and knee area read as a dark smeared hole. There is no patella, no patellar tendon plane, and no lateral knee notch. The reference knee has a crisp teardrop above a clear kneecap, with a sharp lateral indentation where the cyan line crosses.
- **Fix:** Add a convex patella about 5–6 cm wide. Keep the vastus medialis as a positive bulge above-medial to it, not a cavity. Make the infrapatellar dip shallower, and sharpen the lateral notch at the knee.

### 9. Calves/ankles: tubular lower legs, lumpy calf, thick ankles — MODERATE
- **Seen in:** 5-legs.png, "REF legs" against "MODEL legs front" and "MODEL legs 3/4"; 10-knees.png "MODEL knee 3/4"; 3-game-lod.png side.
- **What is wrong:**
  - In front view the reference calves flare clearly beyond the shin on both sides (medial gastrocnemius in particular). The model lower legs run almost straight from knee to ankle.
  - In 3/4 view there is a sharp isolated nodule on the back of the calf (10, right panel). The calf profile has a kink in the game LOD side view.
  - The ankles are thick with no malleoli. The reference ankle is narrow and boned.
- **Fix:** Move calf mass up toward the upper third and push it about 1–1.5 cm medially and laterally, so it reads in front view. Smooth the posterior nodule into one gastrocnemius belly. Narrow the ankle by about 10% and add inner and outer malleolus bumps.

### 10. Elbows/forearms: "sausage link" pinch — MODERATE
- **Seen in:** 9-elbows.png, "REF elbow/forearm" against "MODEL elbow front" and "MODEL elbow top".
- **What is wrong:** In top view the upper arm and forearm are two near-equal sausages pinched at the elbow. The lower contour in front view is wavy, with three bumps. In the reference the forearm flares just below the elbow (brachioradialis) and tapers smoothly and noticeably to a slim wrist. The upper arm is clearly thicker, with a biceps bulge.
- **Fix:** Reduce the elbow pinch by about 50%. Shift forearm maximum width to just below the elbow, then taper about 35–40% to the wrist. Add biceps fullness to the front of the upper arm, and smooth the wavy underside.

### 11. Side silhouette: pouter-pigeon chest, flat back, head forward — MODERATE
- **Seen in:** 2-views-vs-conceptB.png "MODEL side", compared for depth against REF Flow/Boxing; 3-game-lod.png side.
- **What is wrong:** The front shoulder and chest project as one large bulge while the back is flat, so the depth is lopsided. The head and neck sit forward of the torso line, and the nape is thick ("bull neck"). In the posed reference the torso depth is balanced by back and lat volume.
- **Fix:** Pull the front deltoid and upper chest back about 1 cm. Add about 1.5–2 cm of upper-back/lat volume. Move the head back about 1–1.5 cm and slim the nape.

### 12. Thighs/crotch: no outer quad sweep, filled crotch — MODERATE/MINOR
- **Seen in:** 1-front-vs-ref.png overlay, with red fill at the crotch/inner-thigh junction. The outer-thigh contours on one side are red (extra) and on the other blue (missing). That pattern suggests a registration offset or stance-width difference rather than true symmetric extra width, but the stance or registration should be checked. Also 5-legs.png front.
- **What is wrong:** The crotch and inner thighs meet lower and more filled than in the reference. The reference shows a small gap just below the crotch. The outer thigh runs fairly straight from the hip, while the reference vastus lateralis sweeps out in a convex curve.
- **Fix:** Raise and narrow the crotch junction by about 1–2 cm. Add a convex outer-quad sweep peaking at mid-thigh. Check the stance width against the reference foot spacing; the overlay offset is about 10 px at the feet.

### 13. Glutes/hamstrings — MINOR/MODERATE
- **Seen in:** 2-views-vs-conceptB.png "MODEL back" and "MODEL side"; 3-game-lod.png back.
- **What is wrong:** The glutes are two separate round balls sitting low, with a deep cleft. The hamstrings below are undefined tubes. The side view shows a sharp angular corner at the lower-back/glute transition in the game LOD.
- **Fix:** Raise the glute mass by about 2 cm, merge it into a heart-shaped pair with a shallower cleft, add a gluteal fold, and give the hamstrings a soft medial/lateral split.

### 14. Pinch/crease artefacts at the pec–arm junction — MINOR (visible)
- **Seen in:** 8-shoulders.png "MODEL shoulder front", a vertical dark crease line near the armpit/pec edge; 4-torso.png "MODEL torso front", the same vertical shading seam on the chest side.
- **What is wrong:** There is a hard vertical seam or pinch in the shading, probably a displacement-field boundary or a pole in the armpit socket.
- **Fix:** Smooth the displacement falloff across that boundary, and check the topology and baked normals for that seam.

### 15. Game LOD faceting — MINOR
- **Seen in:** 3-game-lod.png side (kinks at knee front, calf back and lower-back/glute) and front (angular armpit).
- **Fix:** Spend a few hundred of the remaining ~1.1k triangles on extra loops at the knee, calf and glute silhouette edges.

### 16. Small proportion deltas from parts.json — MINOR
- Arm length is 0.597 m against 0.62 m (−3.7%).
- Neck width is 0.119 m against 0.128 m (−7%).
- Waist is 0.276 m against 0.287 m (−3.8%).
- Chest is 0.381 m against 0.375 m (+1.6%).
- Hip is 0.329 m against 0.327 m (OK).
- Total height is 1.81 m against 1.805 m (OK).
- Deltoid span and head width are covered above.

### 17. Nipples absent; navel OK — MINOR
- **Seen in:** 4-torso.png. The reference shows nipples. That is acceptable to omit on a featureless ghost if intended, but it is a mismatch.

## Comparisons made

| # | Reference | Model | Zoom |
|---|-----------|-------|------|
| 1 | Concept B T-pose front | Model front + silhouette overlay (1-front-vs-ref) | Full body |
| 2 | Concept B Flow, Boxing (posed, for depth) | Model side, 3/4, back (2-views) | Full body |
| 3 | Reference front and side, by memory from 1/2 | Game LOD front/side/3/4/back (3-game-lod) | Full body |
| 4 | REF torso | Model torso front, 3/4, back (4-torso) | Region |
| 5 | REF legs | Model legs front, 3/4 (5-legs) | Region |
| 6 | REF hand (front) | Model hand front, hand top (6-hands-feet) | Close-up |
| 7 | REF feet | Model feet 3/4 (6-hands-feet) | Close-up |
| 8 | REF head/neck front + REF B head (Flow) | Model head side (7-head) | Close-up |
| 9 | REF shoulder (front, same side) | Model shoulder front, 3/4 (8-shoulders) | Close-up |
| 10 | REF elbow/forearm | Model elbow front, top (9-elbows) | Close-up |
| 11 | REF knee | Model knee front, 3/4 (10-knees) | Close-up |
| 12 | REF face front | Model face front (11-face-palm) | Close-up |
| 13 | REF hand (6-hands-feet) | Model palm/bottom (11-face-palm) | Close-up |
| 14 | parts.json targets | parts.json measured actuals (numeric widths/heights) | Numeric |

Close-ups are documented for the shoulders, hands, feet, face and joints (elbows, knees). Several items above are MAJOR, so the NOTHING SIGNIFICANT condition is not met.

**Verdict: SIGNIFICANT ISSUES REMAIN**
