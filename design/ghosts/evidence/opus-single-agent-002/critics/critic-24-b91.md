Files opened (all in iter/b91/critic/): 0-PRIMARY-m1-head-neck.png, 0-PRIMARY-m2-shoulders-chest.png, 0-PRIMARY-m3-abs-pelvis.png, 0-PRIMARY-m4-thighs-knees.png, 0-PRIMARY-m5-calves-feet.png, 0-PRIMARY-m6-forearm-hand.png, 1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 24: b91 compared with the concept-B front render

Reviewer: independent adversarial critic. This is a review only. Nothing was modified.

## Ranked mismatches

### 1. Pecs, deltoids and the shoulder yoke: MAJOR
- **Images:** 0-PRIMARY-m2 (matched framing and lighting), 4-torso front, 8-shoulders, 1-front.
- **Reference:**
  - The pecs are two large, square, thick plates.
  - Each pec has a clear lower border that rises diagonally into the armpit and casts a soft shadow under it.
  - A clear groove separates each pec from a big, round deltoid cap.
  - The clavicle line sits low. From there the traps fall at a shallow angle to the deltoid.
- **Model:**
  - The upper chest is one broad, soft dome that runs from shoulder to shoulder. The pec/deltoid groove is missing, so the deltoid does not read as its own cap.
  - The shoulder top is a high, rounded "yoke" hump that starts almost at chin level.
  - The pec lower border is a short, deep, black horizontal slash across the middle of the chest (very visible in 4-torso front). It looks like a cut, not an under-pec shadow. The border does not sweep up to the armpit.
  - The pecs are thin from the front and show no mass or squareness.
  - The deltoid span is 0.656 m against a 0.595 m target, so it is about 10% too wide (parts.json). The overlay also shows the model sticking out past the reference at the shoulders.
- **Fix:**
  - Narrow the deltoid span by about 0.05–0.06 m.
  - Lower the top of the trap/shoulder by about 1–1.5 cm at the outer shoulder.
  - Cut a pec/deltoid groove that runs from the clavicle down to the armpit.
  - Build the pecs forward by about 1–1.5 cm with a flatter, squarer front plane.
  - Replace the central gash with a soft lower border that curves upward toward the armpit.

### 2. Thighs, knees and lower legs: MAJOR
- **Images:** 0-PRIMARY-m4 (matched), 0-PRIMARY-m5 (matched), 5-legs, 10-knees, 1-front.
- **Reference:**
  - The quads sweep outward (vastus lateralis) and taper smoothly to a narrow knee.
  - The vastus medialis forms a clear teardrop above and inside the knee, and the kneecap has a defined shape.
  - Below the knee, the calves visibly flare in the front view (inner gastrocnemius bulge) before narrowing to slim ankles.
- **Model:**
  - Each upper thigh is a round "balloon" or saddlebag with a large lateral hump right under the hip. From there it pinches sharply into the knee.
  - The knee is a blurry dark blob. The inner knee has a lumpy dent (5-legs front, 10-knee front) that looks like damage, not a vastus medialis teardrop.
  - Below the knee, the lower legs are nearly straight, thin tubes with almost no calf flare in front view. The ankles stay thick.
  - The result reads as a "bulging thigh on a stick", while the reference reads as a balanced athletic leg.
  - In 3/4 views (5-legs, 10-knees), the calf is a sudden lump at the back of the knee instead of a long belly.
- **Fix:**
  - Reduce the top-outer thigh hump by about 1–1.5 cm and move the widest point of the quad down to mid-thigh.
  - Model a clean vastus medialis teardrop just above the inner knee and a defined kneecap plane. Remove the dent.
  - Add about 1 cm of medial calf flare in front view and lengthen the gastrocnemius belly so it peaks about one third of the way down the shin.
  - Slim the ankle.

### 3. Abs, obliques and pelvis: MAJOR
- **Images:** 0-PRIMARY-m3 (matched), 0-PRIMARY-m2, 4-torso.
- **Reference:**
  - A subtle 6-pack in the upper half, a linea alba groove and a clear navel.
  - Below that, a smooth lower belly that flows into the inguinal V and a modest groin bulge.
  - The obliques make a soft bulge over the hip line.
- **Model:**
  - The abs are a grid of blurred, smudged rectangles that runs too far down. They read as 8 blocky lumps rather than a crisp 6-pack.
  - The navel is barely visible in m3.
  - The lower abdomen, the inguinal V and the groin form are absent. The pelvis is a featureless tube ending in a plain inverted-U crotch.
  - There are no oblique masses.
  - At gameplay distance the abs read as dirty shading, not sculpted forms.
- **Fix:**
  - End the ab blocks at the navel and use three rows with sharper, shallower separations.
  - Add the navel as a visible pit.
  - Add the inguinal grooves running from the iliac crest to the pubis, plus a soft groin mound.
  - Add oblique bulges of about 0.5–1 cm over the hip.

### 4. Head-to-neck junction and neck posture: MAJOR/MODERATE
- **Images:** 0-PRIMARY-m1 (matched), 11-face-palm, 7-head side, 2-views side, 3-game-lod side.
- **Reference:**
  - The egg head has a crisp chin with a clear underplane and shadow.
  - The neck is clearly narrower than the jaw, with sternocleidomastoid cords forming a V into the sternal notch.
  - The neck sits upright in the posed Flow and Boxing images.
- **Model:**
  - The lower face flows straight into a wide, tapering neck with no chin underplane. In front view this reads as a light bulb on a stalk (11 model face front).
  - The neck has no sternocleidomastoid V. There is only a dark smear under the chin.
  - In side view (7, 2, 3), the head and neck pitch noticeably forward, like a vulture. The chin juts forward and the back of the neck slopes, which is not heroic posture.
  - The head mesh is short: the head bounding box is 0.234 m against a 0.262 m target, and the chin sits at z 1.577 instead of the 1.543 target.
- **Fix:**
  - Define the chin underplane with about a 1 cm overhang.
  - Narrow the upper neck just under the jaw. parts.json gives the neck width as 0.115 m against a 0.128 m target, but the visible width under the jaw reads wider. Fix the shape, not the ring width.
  - Add sternocleidomastoid cords.
  - Rotate the head and neck back about 8–12° so they stack upright over the chest.
  - Bring the chin down about 3 cm toward the target.

### 5. Hands: MODERATE
- **Images:** 0-PRIMARY-m6 (matched), 6-hands-feet, 11-face-palm.
- **Reference:**
  - The hand is natural, with tapered fingers of graded length.
  - The thumb is a separate, opposed mass under the palm.
  - Knuckles are defined and the fingers are relaxed and curled (index extended).
- **Model:**
  - The hand is a flat paddle with five near-identical sausage fingers fanned in one plane.
  - The thumb lies in the same plane as the fingers, as a fifth finger (6 top view, 11 palm). In front view it is a lower lobe, so the hand reads as a mitten (m6).
  - The fingers do not taper and have no knuckle or joint breaks.
  - The palm is long and thick and the wrist is heavy.
- **Fix:**
  - Rotate the thumb about 40–60° down and forward out of the palm plane and give it a thenar pad.
  - Grade the finger lengths so the middle finger is longest and the pinky about 70% of it.
  - Taper each finger toward the tip and add a slight curl. The reference pose has curled fingers; a relaxed half-curl is acceptable for a base mesh.
  - Thin the wrist.

### 6. Feet and toes: MODERATE
- **Images:** 0-PRIMARY-m5 (matched), 6-hands-feet, 5-legs.
- **Reference:**
  - The feet are long and turned out about 20°.
  - The big toe is distinct and the toes fan out in graded sizes.
  - The arch is visible and the ankle shows malleolus bumps.
- **Model:**
  - The feet are short and block-like. The toes are a row of equal-size round beads glued to the front edge (6 model feet 3/4).
  - The big toe is not distinct and the toes do not fan.
  - The ankles are thick, with no inner or outer ankle bones.
  - In front view the foot looks stubby and tall.
- **Fix:**
  - Lengthen the forefoot by about 1–1.5 cm.
  - Make the big toe about 1.5 times the width of the others and separate it with a gap.
  - Grade the toes smaller toward the outside and splay them slightly.
  - Add the ankle bumps and slim the ankle.

### 7. Back and lats: MODERATE
- **Images:** 4-torso back, 3-game-lod back and tq, 2-views back.
- **Model:**
  - Below each armpit, a rounded lat bulge sticks out sideways like a side "breast" (4-torso back, left edge). It reads as fat, not as a wing-shaped lat that tapers to the waist.
  - In the 3-game-lod tq view, the side waist has a "love-handle" lump.
  - The spine groove is good, but there are no shoulder-blade or teres planes.
- **Fix:**
  - Flatten the lateral lat bulge by about 1 cm and turn it into a long wedge that tapers into the waist.
  - Add soft shoulder-blade and teres forms.

### 8. Overall V-taper and torso mass: MODERATE
- **Images:** 1-front, 0-PRIMARY-m2, 4-torso.
- **Problem:** The reference torso is a strong heroic V, with a massive chest over a narrow waist. The model torso reads more rectangular: soft chest, straight flanks and heavy hips and thighs. The ratios in parts.json are close (chest 0.379 m, waist 0.281 m), so the problem is surface mass, not ring widths. The chest lacks forward projection, and the hips and thighs look heavier than the shoulders.
- **Fix:** Push chest depth forward. Pull in the lower ribcage flank slightly. Combine with the thigh reduction in item 2.

### 9. Arms (biceps, elbow, forearm): MODERATE
- **Images:** 0-PRIMARY-m6 (matched), 9-elbows, 8-shoulders.
- **Reference:** The forearm swells clearly near the elbow (brachioradialis/extensor mass) and tapers to a slim wrist. The upper arm shows biceps and triceps mass, with a deltoid insertion notch.
- **Model:**
  - The forearm is a nearly uniform tube.
  - The elbow area is a series of soft, wavy lumps (9 top view) with no olecranon or elbow-pit definition.
  - The biceps have no clear belly.
  - Arm length is 0.604 m against a 0.62 m target, so the arm is slightly short.
- **Fix:**
  - Add about 0.8 cm of forearm swell in the top third and taper to the wrist.
  - Add a biceps belly and a clear deltoid insertion notch.
  - Add a clean elbow point.
  - Lengthen the forearm by about 1.5 cm.

### 10. Dark crease lines along the torso flanks and armpits: MODERATE (artefact)
- **Images:** 0-PRIMARY-m2, 8-shoulders.
- **Problem:** Thin black, outline-like creases run down both sides of the torso from the armpit (m2 at the lat edges) and form a dark slit in the armpit. They look like a mesh fold or normal-map seam, not anatomy.
- **Fix:** Relax the armpit socket and flank topology, and check for normal-map bake cage errors.

### 11. Blurry, smeared baked surface detail overall: MODERATE
- **Images:** 0-PRIMARY-m3, 4-torso, 5-legs.
- **Problem:** Muscle separations (abs, knees, quads) are wide, soft, dark blurs rather than crisp, shallow grooves. The forms look out of focus compared with the reference's clean planes. This is a likely cause of the "dirty" read in items 2 and 3.
- **Fix:** Tighten the falloff radius of the displacement grooves. Use broader planes with narrower separations.

### 12. Ears: MINOR
- **Images:** 11-face-palm, 7-head.
- **Problem:** The ears are slightly smaller and flatter than the reference and sit about right. Acceptable.

### 13. Glutes: MINOR
- **Images:** 3-game-lod back and side, 2-views side.
- **Problem:** The glutes project adequately, but the lower glute crease shelf is abrupt in side view and the glutes sit slightly low. This is polish.

### 14. Ankles: MINOR
- **Problem:** Thick, with no malleoli. This overlaps with item 6.

## Comparisons made
- **0-PRIMARY-m1, head and neck:** reference and model at matched framing and lighting.
- **0-PRIMARY-m2, shoulders and chest:** matched framing and lighting.
- **0-PRIMARY-m3, abs and pelvis:** matched framing and lighting.
- **0-PRIMARY-m4, thighs and knees:** matched framing and lighting.
- **0-PRIMARY-m5, calves and feet:** matched framing and lighting.
- **0-PRIMARY-m6, forearm and hand:** matched framing and lighting.
- **1-front-vs-ref:** full front reference, model and overlay. Framing is approximately matched; lighting and material are NOT matched (white model on black). The overlay was used only for two-sided outer extents (shoulders, thighs). One-sided bands were ignored because of possible misregistration.
- **2-views-vs-conceptB:** posed Flow and Boxing references against model side, 3/4 and back, used for depth, neck posture and calves. Framing and lighting are not matched.
- **3-game-lod:** 8.9k game mesh front, side, 3/4 and back, used to check the in-game read. Not matched to the reference.
- **4-torso:** reference torso crop against model torso front, 3/4 and back. Not matched; this was the zoom on the pec gash, the abs and the lat bulges.
- **5-legs:** reference legs against model legs front and 3/4. Approximate framing, unmatched lighting.
- **6-hands-feet:** reference hand and feet against model hand front and top, and model feet 3/4. This was the close-up of the hands, thumb and toes. Not matched.
- **7-head:** reference head front and posed Flow head against model head side. This was the close-up of neck posture and ears.
- **8-shoulders:** reference shoulder against model shoulder front and 3/4. This was the close-up of the deltoids and armpit. Not matched lighting.
- **9-elbows:** reference elbow and forearm against model elbow front and top. Close-up; not matched lighting.
- **10-knees:** reference knee against model knee front and 3/4. Close-up; not matched lighting.
- **11-face-palm:** reference face against model face front, plus model palm. This was the close-up of the face, chin, neck and thumb.
- **parts.json:** checked against what was visible:
  - Deltoid span is about 10% too wide.
  - Head height and chin position are short of target.
  - Arm length is slightly short.
  - Neck width is close to target (0.115 m measured against 0.128 m), so the neck problem is shape, not width.

Close-ups covered shoulders, hands, feet, face and joints. Several are rated MAJOR.

SIGNIFICANT ISSUES REMAIN
