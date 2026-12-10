Files opened: iter/b82/critic/0-PRIMARY-m1-head-neck.png, 0-PRIMARY-m2-shoulders-chest.png, 0-PRIMARY-m3-abs-pelvis.png, 0-PRIMARY-m4-thighs-knees.png, 0-PRIMARY-m5-calves-feet.png, 0-PRIMARY-m6-forearm-hand.png, 1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 19: b82 vs concept B (adversarial, independent)

Scope: I only reviewed images. I did not model, edit or run anything. I ignored render grain, white rim-light speckles and the dark noisy fringe under the arms, because they come from the renderer. I ignored the cyan seam lines but used the forms underneath them. I did not use the one-sided red/blue bands in the 1-front overlay as evidence, because the overlay is visibly offset horizontally.

## Ranked mismatches

### 1. Pecs and chest: the form is wrong. MAJOR
- **Images:** 0-PRIMARY-m2 (matched), 4-torso (REF vs MODEL torso front), 1-front.
- **What is wrong:** The reference pecs are two full, rounded slabs. Each has a clear lower edge that runs diagonally from the sternum and rises into the armpit, where it wraps into the front deltoid. The upper chest is full from the clavicle down. The model's upper chest is flat, and its pec reads as a single **horizontal dark trench** across both sides at mid-chest, like a bra line. That lower edge is almost level and does not rise to the armpit. The pec does not tuck under the deltoid: the chest runs straight into the arm with no armpit fold or pec–delt groove. A small, lumpy highlight on the sternum sits where the reference has a smooth sternal valley.
- **Fix:** Rebuild the pec as a convex mass. Add about 1–1.5 cm of forward projection at the lower-outer pec, and use less inward displacement along the bottom edge. Tilt the lower border about 20–25° so it rises toward the armpit. Make the pec fold into the armpit and pass under the front deltoid. Fill the upper chest below the clavicle.

### 2. Shoulders, traps and deltoids: lumpy, too wide, traps too low. MAJOR
- **Images:** 0-PRIMARY-m2 and m1 (matched), 8-shoulders, 3-game-lod front, parts.json.
- **What is wrong:**
  - **Width:** The deltoid span measures 0.658 m against a 0.595 target (+10.6%). This is the largest proportion error in parts.json.
  - **Silhouette:** From neck to elbow, the top edge is a string of 4–5 separate bumps (trap → acromion → deltoid → mid-upper-arm → elbow). The reference has one clean sweep: a high trap slope that runs into a single large, round deltoid cap.
  - **Traps:** In the reference, the traps start just under the ears and fall steeply. In the model they start lower, so the line from neck to shoulder reads as a bumpy flat shelf instead of a heroic slope.
  - **Front deltoid (8-shoulders):** The reference front deltoid is a big round mass with a deep armpit and pec–delt notch. The model's front deltoid is a soft hump with no notch, and the arm comes straight out of the torso.
  - **Game LOD:** At game LOD (3-game-lod front) the top of the shoulder shows angular kinks.
- **Fix:** Narrow the deltoid span by about 5–6 cm in total, mostly by pulling in the outer deltoid. Merge the acromion and mid-arm bumps into one round deltoid cap that ends at its insertion about a third of the way down the upper arm. Raise the trap's attachment on the neck by about 1.5–2 cm and smooth it into one convex slope. Cut an armpit hollow and a pec–delt groove.

### 3. Thighs and knees: ballooned quads and dented knees. MAJOR
- **Images:** 0-PRIMARY-m4 (matched), 5-legs, 10-knees, 1-front, 3-game-lod front.
- **What is wrong:**
  - **Thighs:** The model's outer thigh bulges out like a balloon at mid-thigh, then pinches hard at the knee, so the leg reads as a drumstick. The reference thigh is a firmer column with a gentle outer sweep that stays wide down to the knee. In the reference, the inner vastus medialis forms a teardrop just above and inside the knee.
  - **Knees:** In the reference the knee has a readable kneecap, with the teardrop above it and the patellar tendon below. The model knee is a set of **irregular dark dents and blobs** (10-knees MODEL knee front) with no kneecap. It looks like a hole or damage, not anatomy. The game LOD also shows the knees as dark hollows.
- **Fix:** Reduce the outer bulge at mid-thigh by about 1.5–2 cm per side and carry that width lower toward the knee. Make the knee *wider*: add about 1 cm, and remove the narrow pinch. Replace the inward dents with a raised, rounded kneecap, a teardrop bulge above and inside it, and a shallow groove for the tendon below.

### 4. Head, chin and neck junction: no chin, the jaw merges into the neck, the head juts forward. MODERATE (close to MAJOR)
- **Images:** 0-PRIMARY-m1 (matched), 11-face-palm (REF face vs MODEL face), 7-head (MODEL head side), 2-views side, 3-game-lod side.
- **What is wrong:**
  - **Front:** The reference is a clean egg that tapers to a narrow, rounded chin. A clearly narrower neck sits behind and below the chin, with the V of the neck muscles (sternocleidomastoids) running down to the notch between the collarbones. The model's lower face stays wide, a rounded rectangle like a bullet. Its chin merges into a dark, smudgy neck band, so you cannot see where the head ends (m1). The neck has no muscle V.
  - **Side:** The face is a flat vertical plane. The lower face pushes forward and down, the back of the skull runs straight into the neck, and the whole head sits forward of the shoulders, giving a "vulture neck" posture.
- **Fix:** Taper the lower third of the face about 10–15% narrower toward the chin. Cut an undercut of about 1 cm under the jaw so the chin separates from the neck. Add two gentle neck-muscle ridges that meet at the collarbone notch. In side view, move the head back about 2–3 cm over the neck axis and round the back of the skull so it does not continue straight into the neck.

### 5. Hands: paddle fingers, no opposed thumb mass. MODERATE
- **Images:** 0-PRIMARY-m6 (matched), 6-hands-feet (REF hand vs MODEL hand front/top), 11-face-palm (MODEL palm).
- **What is wrong:** The model's fingers are straight, evenly spaced, equal-thickness tubes, like a rubber glove or rake. They have no knuckles, and their lengths are about equal. The thumb sits in the same plane, parallel to the fingers, at the side of the palm. It is not opposed and has no thumb-base (thenar) mass. The palm is a thin plate. From the front (m6) the hand reads as a thin flipper ending in a blob. The reference hand has a thick palm, a big thumb mass with the thumb clearly separate, and fingers that taper and show joint breaks.
- **Fix:** Make the palm about 30% thicker. Add a thenar bulge and rotate the thumb about 30–45° out of the palm plane, pointing forward. Stagger finger lengths (middle finger longest, little finger about 75% of it). Taper each finger and add slight curl or knuckle bumps. An open T-pose hand is fine.

### 6. Feet, toes and ankles: stubby pegs and a thick ankle. MODERATE
- **Images:** 0-PRIMARY-m5 (matched), 6-hands-feet (REF feet vs MODEL feet 3/4), 5-legs.
- **What is wrong:** The reference feet are long and slender and splay out. They have a visible arch and instep, ankle bones (malleoli), a big toe that is clearly larger and separate, and toes that get smaller toward the little toe. The model ankle flares straight into a wide, blunt heel and foot. The toes are **five identical round pegs in a straight row**, like pearls, across a forefoot cut off flat. The big toe is not larger and not separated.
- **Fix:** Slim the ankle by about 10–15% and add bumps for the ankle bones. Lengthen the forefoot and curve the toe line back toward the little toe. Make the big toe about 1.5× the width of the others, with a gap after it. Raise the instep and arch.

### 7. Lower abdomen and pelvis: no navel, no V-lines, no pubic mound, boxy abs. MODERATE
- **Images:** 0-PRIMARY-m3 (matched), m2, 4-torso.
- **What is wrong:** The reference has subtle abs that blend into the lower pecs, a visible navel, clear V-shaped groin lines (inguinal "Adonis" lines) curving to the groin, and a small pubic mound above a soft crotch. The model's abs are three rows of blurry, boxy blocks placed high. Below them the lower abdomen is a flat, featureless plane. It has no navel, no V-lines and no mound, and the crotch is a plain inverted-U arch. The flank or oblique flare toward the hip in the reference is also weaker in the model.
- **Fix:** Add a navel dimple at about the reference height. Add two V-line grooves running from the front hip points (ASIS) down to the groin, plus a small rounded pubic mound. Soften the edges of the ab blocks. Add slight oblique fullness above the hip.

### 8. Back and lats: barrel flare, no shoulder-blade forms (inferred, because the reference is front-only). MODERATE
- **Images:** 4-torso (MODEL torso back), 2-views back, 3-game-lod back.
- **What is wrong:** The lats bulge out as round balloons at mid-back, almost like love handles placed too high, instead of a V-taper that starts high under the armpit. Apart from a good spine groove, the upper back has no forms: no shoulder-blade edges and no teres or rhomboid forms, and the traps are small. The shoulder line from the back is the same lumpy shelf seen from the front. The glutes are acceptable but read as two plain spheres.
- **Fix:** Move the widest point of the lats up toward the armpit, about 5–8 cm higher, and taper straight down to the waist. Add shoulder-blade edges and a trap diamond. Give the glutes a slightly squarer upper-outer shape.

### 9. Arms and elbows: wavy upper arm, weak forearm bulge. MODERATE
- **Images:** 0-PRIMARY-m6 and m2 (matched), 9-elbows, 1-front.
- **What is wrong:** The reference forearm bulges strongly near the elbow (brachioradialis and extensors) and tapers smoothly to a slim wrist. The model forearm's top edge is nearly flat, and it tapers late. At the elbow, the model shows a double hump with a constriction between (9-elbows top view), which looks like a sausage link. The upper arm has a separate bump halfway along the biceps instead of one smooth biceps belly.
- **Fix:** Add about 0.8–1 cm of bulge to the forearm's upper and outer side, just past the elbow, and start the taper to the wrist from there. Blend the elbow bumps into one subtle elbow point. Merge the mid-arm bump into the biceps belly.

### 10. Calves: weak bulge on the inner calf. MINOR to MODERATE
- **Images:** 0-PRIMARY-m5, 5-legs, 10-knees 3/4.
- **What is wrong:** In the reference, the inner calf (medial gastrocnemius) swells visibly from the front, and the shin is thick down to a defined ankle. The model's lower leg is a smooth tube. The calf reads in 3/4 view but hardly at all from the front.
- **Fix:** Add about 0.5–0.8 cm to the inner calf at its upper third.

### 11. Ears: too small and too round. MINOR
- **Images:** 11-face-palm, 7-head, m1.
- **What is wrong:** The reference ears are flat, tall ovals running from about eye level to the jaw line. The model's ears are small round knobs, about 70% of the reference height.
- **Fix:** Lengthen the ears vertically by about 30% and flatten them against the head.

### 12. Game LOD artefacts. MINOR
- **Images:** 3-game-lod.
- **What is wrong:** There are angular facets on top of the shoulders and isolated bright specks on the side view at the hip and chest, which may be normal-map seam or shading spikes. The dark knee dents from item 3 carry through to the game mesh.
- **Fix:** Look for normal-map seam spikes. Add a support loop across the top of the deltoid.

### 13. Arm length slightly short. MINOR
- **Source:** parts.json gives 0.604 m against a 0.62 target (−2.6%). Not visible at gameplay distance.

## Comparisons made
- **0-PRIMARY-m1 head-neck:** reference render vs model at **matched framing and lighting**. Head width, chin, neck junction, traps.
- **0-PRIMARY-m2 shoulders-chest:** **matched framing and lighting**. Pecs, deltoids, traps, upper abs, shoulder silhouette.
- **0-PRIMARY-m3 abs-pelvis:** **matched framing and lighting**. Abs, navel, V-lines, crotch, flank.
- **0-PRIMARY-m4 thighs-knees:** **matched framing and lighting**. Quad sweep, teardrop above the knee, kneecap.
- **0-PRIMARY-m5 calves-feet:** **matched framing and lighting**. Calf, ankle, toes, foot length.
- **0-PRIMARY-m6 forearm-hand:** **matched framing and lighting**. Forearm taper, hand mass, thumb.
- **1-front-vs-ref:** full-body front comparison. The model render uses brighter, different lighting, so it is not matched. I used it for overall proportions and ignored the misregistered overlay bands.
- **2-views-vs-conceptB:** posed Flow and Boxing references against the model's side, 3/4 and back views. Not matched; I used it to judge depth: head-forward posture, back, glutes.
- **3-game-lod:** game mesh front, side, 3/4 and back, with no reference. Checked faceting, artefacts, and whether the forms still read at 8.9k triangles.
- **4-torso:** reference torso vs model torso front, 3/4 and back. Close-up of the chest, a second look at the pec trench, and the lat flare.
- **5-legs:** reference legs vs model legs front and 3/4. Close-up of the balloon thighs and stubby feet.
- **6-hands-feet:** reference hand vs model hand front and top; reference feet vs model feet 3/4. Close-ups of the hands and feet.
- **7-head:** reference head front, reference Flow head and model head side. Close-up of the profile and forward head.
- **8-shoulders:** reference shoulder (same side) vs model shoulder front and 3/4. Close-up of the deltoid and armpit.
- **9-elbows:** reference elbow and forearm vs model elbow front and top. Close-up of the joint.
- **10-knees:** reference knee vs model knee front and 3/4. Close-up of the joint.
- **11-face-palm:** reference face vs model face front, plus the model palm. Close-ups of the face and hand.
- **parts.json:** measured widths against targets. The deltoid span is +10.6% over target, the arm is −2.6%, and the other widths are within about 4%.

I compared close-ups of the shoulders, hands, feet, face and joints (elbows and knees).

**Verdict: SIGNIFICANT ISSUES REMAIN**
