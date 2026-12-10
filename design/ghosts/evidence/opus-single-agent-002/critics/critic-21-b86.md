Files opened: critic/parts.json, critic/0-PRIMARY-m1-head-neck.png, critic/0-PRIMARY-m2-shoulders-chest.png, critic/0-PRIMARY-m3-abs-pelvis.png, critic/0-PRIMARY-m4-thighs-knees.png, critic/0-PRIMARY-m5-calves-feet.png, critic/0-PRIMARY-m6-forearm-hand.png, critic/1-front-vs-ref.png, critic/2-views-vs-conceptB.png, critic/3-game-lod.png, critic/4-torso.png, critic/5-legs.png, critic/6-hands-feet.png, critic/7-head.png, critic/8-shoulders.png, critic/9-elbows.png, critic/10-knees.png, critic/11-face-palm.png (all under design/ghosts/evidence/opus-single-agent-002/iter/b86/critic/)

# Critic 21 — iteration b86 vs concept-B front render

Reviewer: independent adversarial critic. This is a review only; I changed nothing. I had not seen any earlier reviews.

## Ranked mismatches

### 1. Head–jaw–neck merge into one "thumb" shape — MAJOR
- **Region:** head, chin, neck.
- **What is wrong:** In the reference the head is an egg. It is widest across the upper cranium and narrows to a distinct rounded chin. The underside of the jaw casts a hard shadow onto a clearly narrower neck. The model head has a pear or bowling-pin outline: the cranium is narrow and the lower face keeps its width down to the jaw. There is no chin break and no under-jaw plane, so the face plane runs straight into the neck column. In front view the neck reads as wide as the jaw (m1, 11 middle). In side view (7-head right) the face slopes forward and the chin projects forward and down into the throat, so the head looks like a thumb on a stalk. In 2-views side and 3-game-lod side, the whole head and neck also juts forward (forward-head posture). The posed Flow/Boxing heads sit upright over the neck.
- **Fix direction:**
  - Widen the upper cranium by about 8–10% at temple and ear level, and narrow the jaw/chin region by about 15–20%, so the egg narrows downward.
  - Add a real chin underside: pull the jaw ring up and in by about 1.5–2 cm under the chin so that a shadow plane forms.
  - Rotate the head and neck back about 8–12° so the neck sits vertically over the torso.
  - Make the neck visibly narrower than the jaw. Parts.json gives neck 0.109 m against a 0.128 m target, so the problem is the jaw being too wide, not the neck.
- **Evidence:** m1 (left vs right), 11-face-palm (REF face vs MODEL face front), 7-head (MODEL side), 2-views (MODEL side), 3-game-lod (side).

### 2. Shoulder girdle: traps too low and flat, deltoid a high lump that does not wrap — MAJOR
- **Region:** traps, deltoids, shoulder silhouette.
- **What is wrong:** In the reference the trapezius rises steeply from mid-neck and sweeps down into a large round deltoid. The deltoid caps the shoulder, wraps forward over the arm and ends in a V insertion about a third of the way down the upper arm, with a clear deltopectoral groove at the front. The model's neck-to-shoulder line is nearly horizontal, so the traps barely rise (m1, m2). The deltoid is a separate bump sitting on top of the arm (8-shoulders middle), and the arm continues as a tube beneath it. There is no forward wrap over the front of the arm and no groove dividing deltoid from pec. The top silhouette is lumpy (neck, dip, deltoid bump, dip, arm) where the reference has one continuous heroic arc. The measured span is 0.658 m against a 0.595 m target (+11%), but the mass sits in the wrong place: high and outboard instead of rounded and forward.
- **Fix direction:**
  - Raise the trap insertion on the neck by about 2–3 cm and steepen the trap slope.
  - Move deltoid volume forward and down by about 1.5–2 cm so it wraps the arm front, and carve a deltopectoral groove.
  - Pull the outer shoulder in by about 3 cm to meet the span target.
- **Evidence:** m2, m1, 8-shoulders (REF vs MODEL front, MODEL 3/4), 1-front.

### 3. Pectorals small, blob-like and lacking the armpit sweep — MAJOR
- **Region:** chest.
- **What is wrong:** The reference pecs are broad, flat, squarish slabs. They fill the chest from sternum to armpit, with a strong, crisp lower border that rises diagonally into the armpit, a flat upper-pec plane under the clavicle, and a hard shadow underneath. On the model the pecs read as two rounded highlight blobs high on the chest (m2). Their lower border is a soft dark sagging crescent that reads more like breasts than slabs (4-torso MODEL front). They stop well short of the armpit, and the outer chest falls away to a weak vertical crease. The sternal valley is a narrow pinch at the top instead of a clean central line along the whole pec.
- **Fix direction:**
  - Flatten the pec dome and spread the volume laterally about 3–4 cm toward the armpit.
  - Sharpen the lower border into a straight-ish diagonal rising to the armpit with a crisp shadow step of about 1 cm.
  - Flatten the upper pec plane, and run the sternal line evenly from clavicles to the bottom of the pecs.
- **Evidence:** m2, 4-torso, 3-game-lod front (still reads as a dark crescent at game LOD).

### 4. Knees: no patella, dark hole above the knee, oversized inner quad bulge — MAJOR
- **Region:** quads, knees.
- **What is wrong:** The reference has a clear outer quad (vastus lateralis) sweep, a moderate inner teardrop (vastus medialis) and a distinct kneecap with a tendon plane below. On the model the inner teardrop is a large balloon, and a deep dark cavity sits where the kneecap should be (m4 right, both legs). The front of the knee is a smooth tube with a dark smudge, with no patella shape (10-knees MODEL front). The overall leg shape (5-legs) is a heavy bulbous upper thigh, a pinched knee and a straight shin, close to a knock-kneed "turkey leg". The outer-thigh silhouette bulges near the hip instead of the gradual quad sweep down the outside.
- **Fix direction:**
  - Reduce the inner teardrop volume by about 30–40% and move it slightly lower and inward.
  - Fill the dark socket and model a rounded kneecap of about 5–6 cm, with a flat tendon plane below.
  - Move outer-thigh mass from the hip region down to the mid-thigh so the sweep peaks around mid-quad.
- **Evidence:** m4, 10-knees, 5-legs (front and 3/4).

### 5. Abdomen and obliques mushy; inguinal V and pelvis forms missing — MAJOR (MODERATE at game distance)
- **Region:** abs, obliques, lower abdomen, pelvis.
- **What is wrong:** The reference shows a crisp three-row six-pack with a straight linea alba, a navel and oblique/serratus bulges at the flanks. Inguinal V lines run from the iliac crest to the groin, with a soft groin bulge between the thighs. The model's abs are blurred, uneven rectangles: the upper rows show, but the lower half of the abdomen is flat and featureless. There is no clear navel and no oblique bulge over the iliac crest (m2, m3, 4-torso). The pelvis is a straight column ending in a high, rounded arch-shaped crotch gap (m3). In the reference the inner thighs nearly meet up to the groin under a defined mound.
- **Fix direction:**
  - Deepen the ab grooves to give crisp edges, and make the linea alba continuous down to the navel.
  - Add the navel, an oblique roll over the iliac crest about 1 cm proud, and inguinal V grooves.
  - Lower the crotch apex by about 2–3 cm, fill the inner-thigh tops so the gap is a narrow V rather than an arch, and add a smooth groin mound.
- **Evidence:** m3, m2, 4-torso, 1-front.

### 6. Armpit and lat edge: dark seam artefact and lumpy side flare — MODERATE
- **Region:** armpit, lats, side torso.
- **What is wrong:** There is a thin dark vertical crease or notch where the lat meets the arm on both sides (m2 at the outer chest edges, 4-torso MODEL front, 8-shoulders middle under the arm). It looks broken rather than anatomical. Below it the lat bulges outward and then tucks in, giving a bumpy side contour. The reference side contour runs cleanly from armpit to waist in one taper.
- **Fix direction:** Smooth the armpit socket topology and displacement so the seam disappears. Reshape the lat as one clean wedge that tapers from the armpit to the waist.
- **Evidence:** m2, 4-torso, 8-shoulders.

### 7. Back reads flat apart from a spine groove — MODERATE (inferred anatomy)
- **Region:** upper back, lats, glutes.
- **What is wrong:** In the back view (4-torso MODEL back, 2-views MODEL back, 3-game-lod back) the only form is a long spine groove plus soft lat bulges low on the ribcage. There is no trapezius diamond, no shoulder-blade, infraspinatus or teres masses, and no spinal erector columns in the lower back. The glutes are rounded and acceptable, though in side view they are fairly small for a heroic athlete.
- **Fix direction:** Add a trap diamond, mild shoulder-blade/teres masses (about 0.5–1 cm) and erector columns either side of the spine. Add about 1 cm of back projection to the glutes.
- **Evidence:** 4-torso back, 2-views back and side, 3-game-lod back.

### 8. Forearm: uniform segmented tube, no taper from elbow to wrist — MODERATE
- **Region:** forearm, elbow, upper arm.
- **What is wrong:** The reference forearm bulges strongly just below the elbow (brachioradialis and extensors), then tapers hard to a slim wrist about 55–60% of the forearm's maximum width. The model forearm is nearly the same thickness from elbow to wrist. The top view shows regular wave bumps like sausage links rather than one forearm mass (9-elbows MODEL top). The elbow is a soft pinch with no olecranon. The biceps barely reads, and the upper arm is thinner than the reference relative to the deltoid (m6, 1-front).
- **Fix direction:**
  - Add 1–1.5 cm of radius to the upper third of the forearm and reduce the wrist by about 15%.
  - Merge the bumps into one tapered mass.
  - Add a small olecranon point and about 1 cm more biceps belly at the front.
- **Evidence:** m6, 9-elbows, 1-front.

### 9. Hands: sausage fingers and a stub thumb — MODERATE
- **Region:** hands and thumb.
- **What is wrong:** The reference hand is posed as pointing, so finger pose cannot be compared. The forms can: knuckles, a thick thenar pad and a long thumb set at an angle. The model hand is flat and thin in front view (m6, 6-hands-feet MODEL hand front), with the fingers fused into one paddle. From the top and palm (6-hands-feet top, 11-face-palm palm) the fingers are uniform cylinders with no knuckle segments and blunt round tips. The thumb is a short stub that sticks out sideways in the palm plane rather than pointing forward and down from a thenar pad. There is no thenar mass and no wrist narrowing before the hand.
- **Fix direction:**
  - Lengthen the thumb by about 20% and rotate it about 30–45° forward, out of the palm plane.
  - Add a thenar pad, knuckle bumps and a slight taper toward the fingertips.
  - Thicken the palm by about 10%.
- **Evidence:** m6, 6-hands-feet, 11-face-palm.

### 10. Feet and toes: blunt foot with a row of identical "bead" toes; thick ankle — MODERATE
- **Region:** feet, toes, ankles, calves.
- **What is wrong:** The reference foot is slender with a high arch and visible ankle bones. Its toes are long and well separated, with a distinctly larger big toe and the smaller toes fanning out. The model's forefoot is a wide blunt slab ending in five small round beads of nearly equal size in a straight line (m5, 6-hands-feet MODEL feet, 5-legs). The big toe is not distinguished, there is no arch lift, and the ankle runs into the foot as a thick column. The lower leg is a straight shin tube: the reference calf flares on both sides below the knee and narrows clearly to the ankle (m5, 1-front).
- **Fix direction:**
  - Enlarge the big toe by about 40% and separate it with a deeper gap.
  - Grade the toe sizes and lengths down toward the little toe, angled along a sloping toe line.
  - Narrow the ankle by about 10–15%, add the ankle-bone bumps and lift the inner arch by about 1 cm.
  - Add about 1 cm of medial and lateral calf bulge in the upper shin.
- **Evidence:** m5, 6-hands-feet, 5-legs.

### 11. Ears small and low-profile — MINOR
- **Region:** ears.
- **What is wrong:** The reference ears are tall, flat ovals of about 25–28% of head height, set high at mid-face. The model ears are shorter, rounder knobs of roughly 18–20% of head height (11 middle, 7-head side).
- **Fix direction:** Make the ears about 30% taller and slightly flatter against the head.
- **Evidence:** m1, 11-face-palm, 7-head.

### 12. Proportion numbers off target — MINOR to MODERATE
- From parts.json: deltoid span 0.658 m against 0.595 m (+11%); neck 0.109 m against 0.128 m (−15%); head width 0.71 heads against 0.61 heads (+16%; the lower-face width is the culprit); arm length 0.604 m against 0.62 m (−3%). Chest, waist, hip and height are within about 2–4%.
- **Fix direction:** Follow items 1 and 2 to correct the head, neck and shoulder values. The arm length is acceptable.

## Comparisons made
1. m1 head-neck: reference render vs model, matched framing and lighting. Covered cranium/jaw outline, chin break, neck width and trap slope.
2. m2 shoulders-chest: matched framing and lighting. Covered pec slabs, lower pec border, deltoids, deltopectoral groove, armpit seam, abs and lat outline.
3. m3 abs-pelvis: matched framing and lighting. Covered abs, navel, obliques, inguinal V, groin and crotch arch.
4. m4 thighs-knees: matched framing and lighting. Covered quad sweep, vastus medialis teardrop, kneecap and the dark cavity.
5. m5 calves-feet: matched framing and lighting. Covered calf flare, ankle, toes and arch.
6. m6 forearm-hand: matched framing and lighting. Covered forearm taper, wrist, hand thickness and thumb.
7. 1-front-vs-ref: full-body front at matched framing but not matched material (model lit white). Used for overall proportions only; one-sided overlay bands were ignored as misregistration.
8. 2-views-vs-conceptB: Flow and Boxing posed references vs model side, 3/4 and back. Not matched; used for depth, head posture and back.
9. 3-game-lod: game mesh (8.9k triangles plus normal map) front, side, 3/4 and back. Not matched; confirms the pec crescent, head jut and weak abs survive at game LOD.
10. 4-torso: reference torso vs model front, 3/4 and back, zoomed. Not matched lighting.
11. 5-legs: reference legs vs model front and 3/4, zoomed. Not matched lighting.
12. 6-hands-feet: reference hand and feet vs model hand front, top and feet 3/4, close-up zoom. Not matched lighting.
13. 7-head: reference head front and Flow head vs model head side, close-up.
14. 8-shoulders: reference shoulder vs model shoulder front and 3/4, close-up.
15. 9-elbows: reference elbow and forearm vs model elbow front and top, close-up.
16. 10-knees: reference knee vs model knee front and 3/4, close-up.
17. 11-face-palm: reference face vs model face front, plus model palm, close-up.
18. parts.json: measured widths vs targets.

Close-ups compared: shoulders (8), hands (6, 11, m6), feet (6, m5), face (7, 11, m1) and joints (9 elbows, 10 knees).

SIGNIFICANT ISSUES REMAIN
