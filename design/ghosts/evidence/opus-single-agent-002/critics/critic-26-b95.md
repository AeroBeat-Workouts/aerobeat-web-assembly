Files opened (all in iter/b95/critic/): 0-PRIMARY-m1-head-neck.png, 0-PRIMARY-m2-shoulders-chest.png, 0-PRIMARY-m3-abs-pelvis.png, 0-PRIMARY-m4-thighs-knees.png, 0-PRIMARY-m5-calves-feet.png, 0-PRIMARY-m6-forearm-hand.png, 0-SECONDARY-turnaround-side-back.png, 1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 26 — iteration b95 vs concept-B front render

Reviewer: independent adversarial critic. This is a review only; I changed nothing.
Primary truth: concept-B front render, using the m1–m6 matched panels. Secondary truth: the proposed turnaround, for side and back views only.

## Ranked mismatches

### 1. Neck is effectively missing; the head sinks into high traps — MAJOR
- **Where:** neck and trapezius.
- **Evidence:** m1-head-neck; 1-front-vs-ref (middle panel); 3-game-lod (front).
- **Reference:**
  - A clear neck column shows between chin and clavicles, about 0.2 head of visible length.
  - The sternocleidomastoid planes form a V into the pit of the neck.
  - The traps slope down and outward from the neck base.
- **Model:**
  - The trap line reaches almost to the chin. In m1 the chin is at about y≈275 and the trap ridge at about y≈290, so the visible neck is near zero.
  - A dark, noisy collar crease runs around the neck base, where the head appears to plug into the shoulders.
  - The overall read is a hunched, no-neck "linebacker" pose, not a heroic athlete.
- **Fix:**
  - Lower the trap and neck-base ring by about 0.03–0.04 m, about 0.12–0.15 head.
  - Equivalently, raise the chin/head so the neck between chin and the top of the clavicle is about 0.2 head.
  - Make the trap slope fall from the neck base to the deltoid; it should not form a raised shelf.
  - Remove the collar crease.
  - Neck width (0.12 vs 0.128 target) is fine. The problem is length and trap height.

### 2. Head surface artifacts and a hood-like lower face — MAJOR
- **Where:** head and face.
- **Evidence:** m1-head-neck; 11-face-palm (model face front); 7-head (model head side); 3-game-lod front.
- **Reference:**
  - The head is a smooth, unbroken egg with soft brow and cheek planes.
  - The lower face tapers to a rounded chin, with a distinct underplane that casts shadow onto the neck.
- **Model:**
  - (a) Three converging creases pinch the crown pole. They are visible as bright and dark streaks at the top of the head.
  - (b) A long diagonal fold runs from crown to chin across the face. It is also visible in the game LOD as a dark vertical streak.
  - (c) The lower face runs straight down into the neck with no jaw or chin underplane.
  - (d) In side view (7-head) the back of the skull slopes and the face is a flat plane, so the head reads as a hooded cowl rather than an egg.
- **Fix:**
  - Relax or retopologize the crown pole so it has no visible pinch; for example, use a quad-sphere-style cap.
  - Remove the diagonal displacement or normal error on the face.
  - Add a chin underplane that turns back about 0.04 m before meeting the neck. This also depends on item 1.
  - Round the occiput so the side profile is an egg tilted slightly forward. Use the Flow head as a guide for depth.

### 3. Pectorals: round domes with a deep horizontal undercut, not broad plates — MAJOR
- **Where:** chest.
- **Evidence:** m2-shoulders-chest; 4-torso (model front, 3/4); 8-shoulders (3/4).
- **Reference:**
  - The pecs are broad, fairly flat, slightly squared plates.
  - The lower border runs diagonally and rises toward the armpit, where the pec wraps into the anterior deltoid.
  - The under-pec shadow is moderate and follows that diagonal.
  - A shallow sternum groove runs the full height.
- **Model:**
  - The pecs are glossy round mounds with their peak near the centre.
  - The lower border is a nearly horizontal, very dark undercut, which reads as "breasts" in both front and 3/4 views.
  - The sternum groove is deep only at the top.
  - At the pec–deltoid junction the forms separate instead of fusing.
  - A dark vertical crevice runs down the lateral chest and armpit (m2, model x≈830–860).
- **Fix:**
  - Flatten the pec dome by about 30–40%. Move the mass upward and outward so the pec is fullest in its upper-outer third.
  - Tilt the lower border so it rises about 15–20° toward the armpit.
  - Reduce undercut depth by about half.
  - Blend the outer pec into the anterior deltoid.
  - Fix the lateral crevice. It looks like a sign-flipped displacement or near self-intersection along the lat.

### 4. Abdomen: six-pack unreadable, with no navel, rib, serratus or inguinal structure — MAJOR
- **Where:** abs, obliques, lower abdomen.
- **Evidence:** m3-abs-pelvis; m2 (lower half); 4-torso; 1-front-vs-ref.
- **Reference:**
  - Three clean rows of rectus pads sit symmetrically about a clear linea alba.
  - The navel sits under the third row.
  - The rib-cage edge flares under the pecs.
  - Obliques bulge at the sides.
  - Inguinal "V" grooves run from the iliac crest to the groin.
  - The smooth pubic mound is a form, not genital detail.
- **Model:**
  - The abs are blurry, noisy, irregular blocks. The rows are not distinct or evenly spaced, and the linea alba is faint and wavy.
  - There is no navel.
  - Below the abs the lower belly is flat and featureless, with no inguinal V and no oblique bulge.
  - The crotch is a tall, narrow inverted-U slot rather than a rounded mound between inguinal lines.
- **Fix:**
  - Rebuild the rectus as 3 rows × 2 pads with a crisp, straight midline groove. Pad grooves should be about 4–6 mm deep in the high mesh and follow the reference row heights.
  - Add a navel dimple.
  - Add an oblique swell and inguinal grooves angled at about 45° to the groin.
  - Soften the crotch slot into a rounded, smooth mound.

### 5. Thighs: high "saddlebag" bulge, missing medial teardrop, knee reads as a hole — MAJOR
- **Where:** thighs and knees.
- **Evidence:** m4-thighs-knees; 5-legs (front); 10-knees.
- **Reference:**
  - The quads sweep outward with the outer width at mid-thigh.
  - The vastus medialis forms a clear teardrop on the inner thigh just above the knee.
  - The patella is a defined, slightly squarish cap with a soft hollow on each side.
  - The thigh narrows decisively into the knee.
- **Model:**
  - Maximum width sits in the upper-outer thigh near the hip, which gives a jodhpur or saddlebag outline.
  - The inner thigh is nearly straight, with no teardrop.
  - The knee is a pale blob over a dark pit (10-knees), which reads as a dent or injury rather than a kneecap.
- **Fix:**
  - Move peak outer width down by about 0.08–0.10 m, from about z0.70 to about z0.60–0.62.
  - Reduce upper-outer bulge by about 10–15 mm per side.
  - Add a medial teardrop of about +8–12 mm at z≈0.50–0.55.
  - Replace the knee pit with a raised patella and shallow, broad flanking hollows.

### 6. Torso silhouette is too tubular, with weak V-taper and lat flare — MODERATE
- **Where:** ribcage, waist and hip transition.
- **Evidence:** m2; m3; 1-front-vs-ref (middle panel); 4-torso.
- **Reference:** Lats flare just below the armpit, the waist pinches clearly above the iliac crest, and the outline flares again into the hips and upper thighs.
- **Model:**
  - The torso sides run nearly straight from armpit to hip.
  - In m3 the waist reads about 8–10% wider than the reference at navel height.
  - The waist pinch is weak.
  - parts.json says waist 0.281 m vs 0.287 m target. The measured width is close, so the problem is the lack of lat flare above the waist and the flat profile, not raw waist width.
- **Fix:**
  - Add about +8–10 mm of lat flare per side at z≈1.20–1.25.
  - Pinch the waist profile by about 5 mm per side at z≈1.05–1.08.
  - Let the obliques round over the iliac crest.

### 7. Shoulders: deltoid span too wide, with a stepped shelf instead of a round cap — MODERATE
- **Where:** deltoids and armpit.
- **Evidence:** 8-shoulders (front, 3/4); m2; parts.json.
- **Reference:**
  - The deltoid is one big, rounded cap continuous with the trap slope.
  - The anterior deltoid wraps into the pec.
  - The armpit is a deep axilla bounded by the pec edge.
- **Model:**
  - Deltoid span is 0.656 m vs 0.595 m target, about 10% too wide.
  - From front the shoulder has a peak followed by a stepped drop to the arm, a shelf, rather than a smooth dome.
  - The underarm is a shallow web from arm to torso with no axilla depth.
- **Fix:**
  - Narrow deltoid span by about 0.03 m per side.
  - Merge the shelf into one convex cap, with its peak at the deltoid's mid-length.
  - Deepen the axilla hollow by about 10 mm and bring the pec's lateral edge forward over it.

### 8. Forearm: no bottle taper; double-hump lumps — MODERATE
- **Where:** elbow and forearm.
- **Evidence:** m6-forearm-hand; 9-elbows.
- **Reference:** The forearm has a strong brachioradialis and extensor bulge just below the elbow, then tapers steadily to a slim wrist.
- **Model:**
  - The forearm is close to a uniform tube.
  - The top view shows two separate bumps with a dip between them, a lumpy "sausage link" read.
  - The wrist is thick and blends into the hand like a flipper.
- **Fix:**
  - Make the forearm one smooth bulge peaking about 1/4 of the way down from the elbow.
  - Taper to a wrist about 20–25% narrower than the current wrist.
  - Remove the second hump.

### 9. Hands: paddle or mitten read — MODERATE
- **Where:** hands.
- **Evidence:** m6; 6-hands-feet (model front, top); 11-face-palm (palm).
- **Reference:**
  - The fingers have joints and knuckles, and taper toward the tips.
  - The fingers differ in length.
  - The thumb is a separate, opposed mass with a thenar pad.
- **Model:**
  - The fingers are uniform-thickness sausages, evenly spaced and parallel.
  - Knuckles and a knuckle line are absent.
  - The thumb reads as a short sixth finger in plane with the others, not opposed.
  - The palm is flat, with no thenar or hypothenar pads.
  - In front view the hand reads as a mitten.
- **Fix:**
  - Taper the fingers by about 20% to the tips and give them length variation.
  - Add a knuckle ridge.
  - Rotate the thumb about 30–45° out of the palm plane, with a thenar mound.
  - Narrow the wrist. This matters for a hand-tracked rhythm game.

### 10. Feet and ankles: thick ankles, "bead" toes, no big-toe separation — MODERATE
- **Where:** ankles and feet.
- **Evidence:** m5-calves-feet; 5-legs; 6-hands-feet (feet).
- **Reference:**
  - Ankles are slim with visible malleoli.
  - The foot is long, with an arch and instep.
  - The big toe is clearly larger and separated, and the smaller toes step down in size and fan outward.
- **Model:**
  - The ankle is thick and merges into the heel.
  - The toes are a row of equal-sized round beads glued to the tip of a blunt foot.
  - The big toe is not distinguished.
  - The foot looks short and blocky.
- **Fix:**
  - Slim the ankle by about 10–15%.
  - Add malleolus bumps.
  - Make the big toe about 1.5× the width of the other toes, with a gap.
  - Grade the other toes in size and length.
  - Lengthen the forefoot slightly. The foot is 0.95 head vs 1.0 head target.

### 11. Calves lack the medial gastrocnemius bulge from the front — MODERATE
- **Where:** lower legs.
- **Evidence:** m5; m4 (lower); 5-legs.
- **Reference:** A strong inner calf bulge is visible in the front view below the knee, and the shin narrows to the ankle.
- **Model:** The lower leg is nearly straight-sided from front.
- **Fix:** Add about +8 mm of inner calf bulge per side at z≈0.36–0.40. Taper more firmly to the ankle.

### 12. Back has a horizontal ridge and winged lats — MODERATE (secondary reference)
- **Where:** upper and mid back.
- **Evidence:** 0-SECONDARY (model back); 4-torso (back); 2-views (back).
- **Reference (proposed turnaround):** A smooth trap diamond, scapular planes, and lats tapering into the waist.
- **Model:**
  - A hard horizontal ridge or step runs across the upper back, at the lower edge of the trap/scapula.
  - The lats stick out as separate rounded bulges, a "wing" or breast-like read.
- **Fix:** Soften the ridge into a scapular plane, and fair the lats into the waist taper. This shares a cause with item 6.

### 13. Upper arm lacks biceps and triceps read — MINOR
- **Evidence:** m2 (arms); 8-shoulders.
- **Issue:** The reference shows a biceps bulge in front, a triceps mass below, and the deltoid insertion notch. The model's upper arm is a mildly lumpy tube.
- **Fix:** Add a front biceps swell and a lower triceps swell, with a soft notch at the deltoid insertion.

### 14. Ears are slightly larger and more flared than the reference — MINOR
- **Evidence:** m1; 11-face-palm.
- **Issue:** The ears sit at a similar height but flare outward a little more.
- **Fix:** Tuck them about 2–3 mm closer to the head.

### 15. Silhouette fireflies and white speckle — not a model defect
- **Evidence:** m1, m2.
- **Note:** White sparkle on upper silhouettes is render noise, as allowed by the brief. Ignored.

## Comparisons made
- **Matched framing and lighting:**
  - m1 head–neck, compared reference vs model directly.
  - m2 shoulders–chest.
  - m3 abs–pelvis.
  - m4 thighs–knees.
  - m5 calves–feet.
  - m6 forearm–hand.
- **Full front:** 1-front-vs-ref, reference vs model at the same scale. I used the middle panel. I did not use the overlay's one-sided red/blue bands as evidence because of possible horizontal misregistration.
- **Not matched lighting (close-up form study), including shoulder, hand, foot, face and joint close-ups:**
  - 4-torso: reference torso vs model front, 3/4 and back.
  - 5-legs: reference legs vs model front and 3/4.
  - 6-hands-feet: reference hand and feet vs model hand front/top and feet 3/4.
  - 7-head: reference head front and Flow head vs model head side.
  - 8-shoulders: reference shoulder vs model front and 3/4.
  - 9-elbows: reference elbow/forearm vs model front and top.
  - 10-knees: reference knee vs model front and 3/4.
  - 11-face-palm: reference face vs model face, plus the model palm.
- **Depth and volume (posed, not matched):** 2-views-vs-conceptB, comparing Flow and Boxing vs model side, 3/4 and back.
- **Secondary side and back (not matched lighting; proposed turnaround):** 0-SECONDARY-turnaround-side-back.
- **Game LOD check:** 3-game-lod at 8.9k triangles. The neck, pec undercut and face-streak problems persist at game LOD.
- **Numeric check:** parts.json targets vs actuals.
  - Deltoid span +10%.
  - Head is 0.90 head tall and 0.73 head wide (including ears) vs 1.0 × 0.61 targets.
  - Foot is 0.95 head long.

SIGNIFICANT ISSUES REMAIN
