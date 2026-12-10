Files opened: iter/b81/critic/0-PRIMARY-m1-head-neck.png, 0-PRIMARY-m2-shoulders-chest.png, 0-PRIMARY-m3-abs-pelvis.png, 0-PRIMARY-m4-thighs-knees.png, 0-PRIMARY-m5-calves-feet.png, 0-PRIMARY-m6-forearm-hand.png, 1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 18 — b81 vs concept-B front render (adversarial, independent)

The model is not finished. The silhouette is close, but the surface forms read as a soft generic mannequin, not the concept-B heroic athlete. The biggest gaps are the chest, shoulder caps, neck/jaw and thighs. All four are visible at gameplay distance.

## Ranked mismatches

### 1. Pecs: hard horizontal undercut and a flat upper chest — MAJOR
- **Images:** 0-PRIMARY-m2 (right panel), 4-torso (front, 3/4), 1-front-vs-ref (middle), 3-game-lod (front).
- **What is wrong:** The lower border of the pecs is a deep, dark, almost straight horizontal slot that runs across the chest. It reads as a gash or shelf, not as the underside of a muscle. Above it, the pec plate is flat and lumpy. The brightest highlights sit on the clavicle and upper-chest bumps, not on the pec mass. In the reference, each pec is a full, squarish, rounded plate. Its lower contour is soft and curves upward and outward diagonally into the armpit. The fullest point is at nipple height, and the pec turns into the deltoid along a visible front-shoulder groove.
- **Fix:** Cut the undercut depth by about 50–60% and soften its falloff. Angle the lower border so the outer third rises about 3–4 cm toward the armpit; it should not run level. Add about 1–1.5 cm of forward projection to the middle and lower pec, peaking at nipple height. Flatten the bumps along the clavicle and upper chest. In the game LOD, the baked normal map makes the slot even darker, so fix it in the displacement field itself.

### 2. Deltoids and shoulder girdle: no separate round cap, sloped "tube" shoulder, too wide — MAJOR
- **Images:** 0-PRIMARY-m2, 8-shoulders (front, 3/4), 1-front-vs-ref (overlay: blue above the deltoids, red under the upper arm), parts.json.
- **What is wrong:** The reference deltoid is a large, high, ball-shaped cap. Grooves clearly separate it from the pec, and it narrows to a notch where it inserts into the arm, with the biceps beginning below it. On the model, the shoulder is a sloping ramp. A small lump sits near the trap, and the surface then flows into the upper arm as one tube. The 3/4 view shows several small bumps instead of one cap. parts.json gives a deltoid span of 0.658 m against a 0.595 m target, so the shoulders are about 10% too wide. The extra width is in the slope, not in the cap.
- **Fix:** Build one rounded deltoid cap that is about 1.5 cm higher at its top. Move the outer shoulder edge inward by about 3 cm per side. Add a clear groove between the deltoid and pec and a notch where the deltoid inserts into the arm, about 0.12 m out from the shoulder joint. Remove the extra mass from the underside of the upper arm and the armpit web; this is the red area in the overlay.

### 3. Neck, jaw and chin: thick neck, chin merges into the throat, dark blob under the jaw — MAJOR
- **Images:** 0-PRIMARY-m1, 11-face-palm (face front), 7-head (side), 3-game-lod (side).
- **What is wrong:** The reference has a slender, column-shaped neck. Two strong neck muscles (SCMs) form a V that meets at the collarbone notch. The chin projects forward with a clear shadowed underside, and the neck is visibly narrower than the jaw. On the model, the face runs straight into a wide neck with no chin step. A mottled dark shadow blob sits in the throat. The trapezius rises steeply into the head, and the neck bounding box is 0.238 m wide. From the side, the neck tilts forward with no nape, so the head looks pushed forward.
- **Fix:** Narrow the visible neck column by about 15% at mid-neck. Add a chin underside of about 1.5–2 cm and push the jaw/chin ring forward and up. Add two shallow SCM ridges that meet in a notch above the sternum. Lower the trapezius slope where it meets the neck so the trapezius starts lower and farther back. Make the neck more upright in side view and add a slight hollow at the nape.

### 4. Thighs and knees: high "saddlebag" quads and a pit above the knee — MAJOR
- **Images:** 0-PRIMARY-m4, 5-legs (front, 3/4), 10-knees, 1-front-vs-ref.
- **What is wrong:** On the model, the widest point of the thigh sits high on the outer thigh, just below the hip. The thigh then narrows steadily to the knee, like jodhpur trousers. On the inner thigh just above the knee, the teardrop-shaped inner quad (vastus medialis) shows as a dark hollow, not a raised muscle. The knee reads as dark blotches, with no clear kneecap. In the reference, the thigh is a fuller column with a long diagonal groove from hip to inner knee (sartorius). The inner-quad teardrop is a raised bulge just above and inside the knee. The kneecap is visible, and the knee narrows cleanly into the shin.
- **Fix:** Move the outer-thigh peak down about 8–10 cm and reduce it about 1.5 cm per side. Add volume to the inner thigh. Change the inner-knee displacement from a hollow to a raised teardrop about 1 cm high. Add a soft, rounded, slightly squared kneecap, and keep the hollows around it shallow.

### 5. Abs, obliques and pelvis: blurry, low-contrast blocks; no obliques, V-lines or navel — MODERATE
- **Images:** 0-PRIMARY-m2, 0-PRIMARY-m3, 4-torso.
- **What is wrong:** In matched lighting, the abs are soft smudges in about four rows with no crisp center groove. The lower abdomen is flat and featureless. The oblique bulges over the hips and the V-shaped groin lines (inguinal grooves) are missing. The navel is missing. The reference has a crisp six-pack, a clear center line, obliques that flare over the hips, groin lines running down to the pubic area and a distinct navel. The model's lower torso pinches in at the hip, then bulges at the thigh, where the reference transitions smoothly.
- **Fix:** Sharpen the borders between the ab blocks: narrower, about 0.5 cm deeper falloff. Add oblique bulges of about 1 cm over the hip bones. Add groin V-grooves from the front hip points to the pubic mound. Add a small navel. Smooth the pinch where the hip meets the thigh.

### 6. Hands: paddle or glove fingers and a weak thumb — MODERATE
- **Images:** 0-PRIMARY-m6, 6-hands-feet (hand front, hand top), 11-face-palm (palm).
- **What is wrong:** Viewed from the front, the hand is a flat paddle. A short thumb stub hangs below it, and the fingers are hidden. From the top, the five digits are evenly spaced sausages of almost equal length and thickness, splayed like a cartoon glove. The thumb sits like a fifth finger at the far edge, not as an opposed thumb coming from the heel of the palm. In the reference, the hand is relaxed: the index finger extends, the other fingers curl, and the thumb is large and clearly separate. Knuckles are visible, and finger lengths differ.
- **Fix:** Make finger lengths differ (middle > ring > index > little), with a little finger about 25% shorter. Taper each finger toward the tip and add a slight natural curl at rest. Start the thumb farther back near the wrist, give it a fleshy base pad, and rotate it about 30–40° toward the palm. Add a slight knuckle ridge.

### 7. Feet and ankles: thick ankles and short bead toes — MODERATE
- **Images:** 0-PRIMARY-m5, 6-hands-feet (feet), 5-legs.
- **What is wrong:** The ankle runs straight into the foot with no narrowing and no ankle-bone bumps, which gives a stumpy look. The toes are a straight row of small beads of equal size at the very tip of a short, blunt forefoot. There is no dominant big toe and no stepped toe line. The reference foot is long and elegant. The ankle is slim, with visible inner and outer ankle bones. The big toe is clearly larger and separate, the toes step down in size, and the instep and arch are defined. The model also shows white firefly noise on the sides of the feet; that is render noise, not a defect.
- **Fix:** Narrow the ankle loop by about 10–15% and add ankle-bone bumps (inner bone higher). Make the big toe about 1.5 times as wide as the others and separate it with a deeper groove. Slope the toe line downward toward the little toe. Lengthen the toes slightly and add a visible instep ridge.

### 8. Forearms and elbows: no bowling-pin forearm shape, lumpy elbow, thick wrist — MODERATE
- **Images:** 9-elbows, 0-PRIMARY-m6, 1-front-vs-ref.
- **What is wrong:** The reference forearm flares hard just below the elbow (brachioradialis and extensors), then tapers smoothly to a slim wrist, like a bowling pin. The model's forearm tapers evenly and keeps a thick wrist. Around the elbow, the top view shows a double-bump wobble, and the front view shows a dark band. The upper arm lacks biceps and triceps masses and reads as a tube.
- **Fix:** Add about 1 cm of flare on the outer side of the forearm in its first third. Reduce the wrist by about 10%. Smooth the elbow wobble down to one rounded point at the back of the elbow. Add a front biceps bulge and a back triceps mass to the upper arm. Arm length is 0.604 m against a 0.62 m target, so add about 1.5 cm of forearm length.

### 9. Calves from the front: straight tube shins — MODERATE
- **Images:** 0-PRIMARY-m5, 5-legs, 10-knees (3/4).
- **What is wrong:** From the front, the reference shows a strong inner calf bulge high on the shin and a lighter outer bulge. The model's shin is almost parallel from below the knee to the ankle. Some calf shows in 3/4 view, but it is too low and too far toward the back.
- **Fix:** Raise the calf peak by about 4 cm and push the inner calf out about 1 cm. Narrow the lower third of the shin toward the ankle.

### 10. Armpit, lats and back: webbing under the arm, a crease on the torso side, lumpy lats — MODERATE (back is inferred)
- **Images:** 0-PRIMARY-m2 (dark notch on the side of the torso), 4-torso (back), 3-game-lod (back), 2-views (back).
- **What is wrong:** A hard dark crease runs down the side of the torso below the armpit. In the back view, the lats form round bumps at ribcage level and then cut in sharply, like love handles. There is no shoulder-blade (scapula) shape or rear-deltoid separation, and the mid-back is blank except for the spine groove. The Boxing and Flow concepts suggest a broad, wedge-shaped back.
- **Fix:** Blend the lats from the armpit into the waist as a smooth wedge, not bumps. Add a faint shoulder-blade edge and teres muscle masses. Remove the side crease.

### 11. Side profile and depth: shallow chest, forward head — MODERATE
- **Images:** 2-views (model side), 3-game-lod (side), 7-head (side).
- **What is wrong:** From the side, the chest barely projects past the belly, and the head and neck lean forward. The glutes are the most prominent feature. The Flow and Boxing poses show a deep barrel chest and an upright head carriage.
- **Fix:** Add about 1.5–2 cm of front depth from the pecs through the ribcage. Make the neck more upright, about 5–8° back.

### 12. Head shape: light-bulb skull and narrow lower face — MINOR
- **Images:** 0-PRIMARY-m1, 11-face-palm.
- **What is wrong:** The model's cranium is broad and the face tapers to a narrow chin, so the head reads as a light bulb. The reference is a fuller, more even oval with wider cheeks and jaw. The ears are acceptable but slightly low and thick.
- **Fix:** Widen the cheek and jaw rings by about 5% and narrow the top of the cranium slightly.

### 13. Game LOD: faceting and baked shadow — MINOR or MODERATE
- **Images:** 3-game-lod.
- **What is wrong:** The silhouette shows polygon kinks at the shoulders, knees and outer thighs. The baked normal map makes the pec slot darker than in the high-detail model, and the ab blocks are nearly invisible.
- **Fix:** Spend loops on the shoulder and knee silhouettes, and rebake after fixes 1 and 5.

### 14. Overlay misregistration — not a model defect, but invalid evidence
- **Image:** 1-front-vs-ref (overlay panel).
- **What is wrong:** The red and blue difference is mirrored left/right across the legs and torso: red on the outer edge of the left leg, blue on the outer edge of the right leg and torso. The model is symmetric, so this points to a horizontal offset or a slightly asymmetric reference, not real width errors. Do not tune widths from this overlay until the registration is fixed.

## Comparisons made
- **Full body, front, matched framing:** 1-front-vs-ref (reference, model and overlay). The lighting does not match; the model is rendered pale.
- **Full body, posed concept depth:** 2-views (Flow and Boxing against model side, 3/4 and back), and 3-game-lod (game mesh front, side, 3/4 and back). Framing and lighting are not matched.
- **Region, head and neck:** 0-PRIMARY-m1, matched framing and lighting.
- **Region, shoulders and chest:** 0-PRIMARY-m2, matched framing and lighting.
- **Region, abs and pelvis:** 0-PRIMARY-m3, matched framing and lighting.
- **Region, thighs and knees:** 0-PRIMARY-m4, matched framing and lighting.
- **Region, calves and feet:** 0-PRIMARY-m5, matched framing and lighting.
- **Region, forearm and hand:** 0-PRIMARY-m6, matched framing and lighting.
- **Region, torso front, 3/4 and back:** 4-torso. The reference is front only; lighting is not matched.
- **Region, legs front and 3/4:** 5-legs. Lighting is not matched.
- **Close-up, hands:** front, top and palm in 6-hands-feet and 11-face-palm.
- **Close-up, feet:** 6-hands-feet.
- **Close-up, face:** front in 11-face-palm; side in 7-head.
- **Close-up, shoulder:** 8-shoulders.
- **Close-up, elbows:** 9-elbows.
- **Close-up, knees:** 10-knees.
- **Data:** parts.json widths compared with targets: deltoid span +10.6%, chest +4%, neck −3% (box 0.238), arm −2.6%.

VERDICT: SIGNIFICANT ISSUES REMAIN
