Files opened: iter/b45/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 07 — iteration b45 vs concept B (adversarial review)

Reviewer: independent critic; I had not seen earlier reviews. Review only; nothing was modelled or run.
Ignored as instructed: cyan contour lines, colour/lighting, render grain, nipples/genitals.

## Evidence caveat (read first)

- **Overlay registration offset (1-front-vs-ref, panel 3).** There is a continuous red band down the image-left edge of the legs and a blue band down the whole image-right edge from head to calf. That pattern is a horizontal offset of about 10–15 px (the model sits left of the reference), not a shape error. So I treated those side bands as misregistration. I only counted overlay colour as a real mismatch where it shows on **both** sides or does not fit a simple shift: the blue above both trapezius/shoulder lines and the red triangle under the arm on the image-left. Please re-centre the overlay before the next pass.
- **Triangle count label mismatch (3-game-lod, all panel titles).** The panels say "7.5k tris". The brief says 8,888. Either the renders or the brief are stale. This does not affect the visual verdict, but the evidence should agree.
- **parts.json** says "status: in progress" for every part. The head and neck boxes are sliced at fixed heights: the head box starts at z 1.578, but the target chin is z 1.543. That makes head height and width (0.76 heads wide, including ears) unreliable, so I did not base any finding on them.

## Ranked mismatches (largest visual impact first)

### 1. Deltoids and shoulder line: no deltoid caps; the shoulder is one sloping coat-hanger yoke — **MAJOR**
- **Seen in:** 1-front-vs-ref panels 2 and 3; 8-shoulders all panels; 3-game-lod front and tq; 2-views MODEL 3/4.
- **What is wrong:** Concept B has large, round deltoid caps. Each cap rises above the arm line, has a clear deltopectoral groove where it meets the pec, and has a visible insertion notch where it meets the biceps. On the model, the line runs smoothly from the neck, down the trapezius, onto the arm with no cap at all. In 8-shoulders, MODEL shoulder front is a smooth tube with faint blotchy shading, while REF shows a distinct domed mass. In the overlay, **blue (missing) sits above both shoulders, between the neck and the deltoid**, so the shoulder top is too low and flat on both sides. parts.json gives a deltoid span of **0.658 m against a 0.595 m target (+10.6%)**. The width is there, but it comes from pushing the arm root outward, not from cap volume.
- **Fix:**
  - Pull the outer shoulder joint in about 3 cm per side, toward 0.595 m.
  - Add a real cap: raise its top by about 1.5–2 cm and bulge it about 1.5 cm front and side.
  - Cut a deltopectoral groove and the insertion notch at about x 0.385.
  - Raise the upper trapezius slightly, so the neck-to-delt line is a short slope, not a long ramp.

### 2. Head–neck junction and posture: cone neck, no chin undercut, head pushed forward in profile — **MAJOR**
- **Seen in:** 11-face-palm panels 1–2; 7-head MODEL head side; 3-game-lod side; 2-views MODEL side.
- **What is wrong:**
  - **Front:** REF shows a narrow egg with a defined chin and a dark undercut, sitting on a clearly narrower neck. The neck has a sternocleidomastoid V. The model's jaw flows straight into a neck that widens from directly under the chin into the trapezius, like a funnel or bowling pin. There is no chin plane and no neck columns.
  - **Side (3-game-lod side, 2 MODEL side):** The head sits forward of the chest line. The back of the neck slopes at about 45° into the upper back, which reads as a hunched, forward-head ("vulture") posture. The egg's long axis also tilts back. The Flow and Boxing references show an upright neck under the skull.
- **Fix:**
  - Move the head and upper neck back about 3–4 cm so the ear sits roughly over the shoulder joint, and stand the neck up vertically.
  - Add a chin undercut: about 1–1.5 cm of overhang with a shadow plane under the jaw.
  - Keep the neck a near-straight column (target 0.128 m) for about 0.2 head lengths before the trapezius flare.
  - Add soft sternocleidomastoid ridges into the normal map.

### 3. Hands: rake of equal sausage fingers, flat thumb, no wrist — **MODERATE** (borderline MAJOR, because hands are the main focus in a punching/fitness game)
- **Seen in:** 6-hands-feet MODEL hand top and hand front; 11-face-palm MODEL hand palm; 3-game-lod tq and 2-views MODEL 3/4 (hands read as thin flat flippers).
- **What is wrong:**
  - The four fingers are identical, untapered tubes with round tips, evenly spaced like a comb or cartoon glove.
  - The middle finger is not longest and the little finger is not clearly shorter.
  - There are no knuckle bumps and no finger taper.
  - The thumb sticks straight out sideways in the same plane as the fingers. It is not opposed (rotated about 45° forward/down and set low on the palm) like REF.
  - From the top, the forearm meets the palm at full width: there is no wrist narrowing.
  - At game distance the hand reads as a thin paddle.
- **Fix:**
  - Stagger finger lengths (middle about 105%, ring 100%, index 95%, little about 80%).
  - Taper each finger to about 75% width at the tip and add slight downward curl.
  - Rotate the thumb about 40–50° toward the palm side, start it lower on the heel of the hand, and make it thicker at the base.
  - Narrow the wrist about 15–20% relative to palm width.
  - Give the back of the hand a slight dome and add a thenar pad.

### 4. Feet and toes: claw-like toes, no big toe, thick ankle — **MODERATE**
- **Seen in:** 6-hands-feet MODEL feet 3/4 vs REF feet; 5-legs MODEL legs front and 3/4.
- **What is wrong:**
  - In the 3/4 close-up, the five toes are pointed, hooked and separated by deep dark slots. They read as talons or claws.
  - REF toes are short, plump, rounded and grouped, with a clearly bigger big toe that leads the foot.
  - Model toes are all the same size.
  - The forefoot is narrow and the arch and heel are barely visible; the foot reads as a column ending in spikes.
  - The ankle is thick, with little narrowing above the malleoli.
- **Fix:**
  - Round the toe tips into pads and make the slots shallower (keep slots only on the top surface).
  - Enlarge the big toe to about 1.6× the width of the others and separate it a little more.
  - Lower and widen the forefoot (ball) by about 10–15%.
  - Carve a medial arch.
  - Slim the ankle about 10% and add malleolus bumps.

### 5. Underarm webbing and side silhouette of the torso — **MODERATE**
- **Seen in:** 1-front-vs-ref overlay (red triangle under the image-left upper arm, red band under the image-right arm); 1 MODEL front; 4-torso MODEL torso front.
- **What is wrong:**
  - The armpit is webbed and too low: model surface hangs below the reference arm and armpit.
  - On the model, the torso is narrow right at the armpit, then bulges sideways at about pec-bottom height (a lat lump), then pinches. The flank becomes lumpy.
  - REF's torso is widest at the armpit and lat top and tapers in one clean line to the waist, giving a single V-taper.
- **Fix:**
  - Raise the armpit apex about 2 cm and tighten the webbing.
  - Move the widest lat point up to the armpit.
  - Smooth the flank into one convex-to-straight taper.
  - Add the anterior axillary fold (pec edge wrapping into the armpit).

### 6. Arms: lumpy sausage-link profile, weak biceps, forearm does not taper — **MODERATE**
- **Seen in:** 9-elbows all panels; 1-front-vs-ref; 3-game-lod front.
- **What is wrong:**
  - Seen from the top, the arm has three similar undulations (link-sausage rhythm) with no clear elbow landmark.
  - REF has a full biceps and triceps mass, a pinch at the elbow, a strong brachioradialis/forearm bulge just below the elbow, and then a long taper to a slim wrist.
  - The model forearm stays roughly the same thickness to the wrist.
  - The upper arm reads thinner than REF at full body; the overlay shows blue above the arm near the deltoid insertion.
  - Arm length is 0.597 m against a 0.62 m target (−3.7%).
- **Fix:**
  - Make the biceps 10–15% thicker in the front–back direction (y depth), with its peak about mid-humerus.
  - Pinch the elbow.
  - Put the forearm's maximum girth within about 3–4 cm below the elbow and taper about 30% to the wrist.
  - Lengthen the arm about 2 cm (part of the shoulder pull-in from item 1 can be returned to the arm).

### 7. Knees, calves and lower-leg taper — **MODERATE**
- **Seen in:** 10-knees MODEL knee front and knee 3/4; 5-legs MODEL legs front and 3/4; 3-game-lod side.
- **What is wrong:**
  - **Knee front:** a soft dark blotch with no readable kneecap and no clean vastus-medialis-to-knee transition. REF shows a clear inner-knee teardrop over a defined kneecap, then the shin.
  - **Calf (knee 3/4, back leg):** the inner calf bulge is small, sharp and high, like a knot just under the knee. REF has a big diamond-shaped gastrocnemius that bulges both outward and inward through the upper half of the shin.
  - **Game side view:** there is a kink in the silhouette at the back and front of the knee, which reads as a hyperextended or broken knee.
  - **Lower leg:** a near-cylinder down to a thick ankle, instead of REF's strong calf-to-ankle taper.
- **Fix:**
  - Add a kneecap form (about 1 cm proud) with a soft infrapatellar dip.
  - Make the calf longer and lower: peak about 1/3 down the shin, extending outward and inward by about 1–1.5 cm each, blended over about 12 cm.
  - Taper to the ankle (target 0.29 heads).
  - Add one or two edge loops at the knee on the game mesh to remove the kink.

### 8. Back: blank slab with no traps, scapulae or lat sweep — **MODERATE** (back is inferred, but it is a common camera angle)
- **Seen in:** 4-torso MODEL torso back; 2-views MODEL back; 3-game-lod back.
- **What is wrong:**
  - Apart from a spine groove and a faint highlight, the back is smooth.
  - There is no upper-trapezius diamond, no shoulder-blade/teres/infraspinatus shapes and no rear deltoid.
  - The lats do not sweep from the armpit to the waist.
  - With a massive front body, this flat back reads as unfinished.
- **Fix:**
  - Add a trapezius diamond in the normal map and displacement.
  - Add a shoulder-blade ridge and the teres/infraspinatus bulge near the armpit.
  - Add a rear deltoid cap (ties to item 1).
  - Add a lat sweep, plus spinal erector columns in the lower back either side of the groove.

### 9. Quads and outer thigh sweep — **MINOR/MODERATE**
- **Seen in:** 5-legs REF legs vs MODEL legs front; 1-front-vs-ref.
- **What is wrong:**
  - The vastus medialis teardrop is present, which is good.
  - The outer thigh (vastus lateralis) sweep is weak near the top, so the thigh narrows toward the hip and reads like a stovepipe.
  - REF thighs are widest at mid-thigh on the outside and bulge both ways.
- **Fix:** Add about 1–1.5 cm of outward sweep centred at about z 0.62, plus a faint separation groove between the outer and front quad.

### 10. Pecs: soft lower edge, no tie-in to the deltoid — **MINOR**
- **Seen in:** 4-torso REF torso vs MODEL torso front and 3/4; 8-shoulders MODEL 3/4.
- **What is wrong:**
  - Pec volume is present and reads at distance.
  - The lower border is a blurry shadow rather than a crisp diagonal rising to the armpit.
  - The upper chest under the collarbone is flat, and the outer pec fades out instead of wrapping into the deltoid and armpit.
- **Fix:** Sharpen the lower-border falloff, fill the upper pec about 0.5–1 cm, and wrap the outer edge (shared with items 1 and 5).

### 11. Abs and obliques: blurry, slightly narrow, no iliac (Apollo's belt) lines — **MINOR**
- **Seen in:** 4-torso MODEL torso front vs REF torso.
- **What is wrong:**
  - The six-pack reads but is soft and smudgy, and the block grid is narrower than REF's.
  - The obliques and the iliac V lines over the hips are missing; REF shows them clearly.
- **Fix:**
  - Widen the ab block about 10%.
  - Make the tendon grooves crisper in the bake.
  - Add oblique bulges above the hip bones and the inguinal V.

### 12. Ears: round knobs set low and sticking out — **MINOR**
- **Seen in:** 7-head MODEL head side; 11-face-palm MODEL face front; 3-game-lod front.
- **What is wrong:**
  - The model's ears are small round tabs that stick out sideways and sit below mid-head.
  - REF ears are tall, flat ovals, pressed close to the head at mid-height (eye level).
- **Fix:** Raise them about 1.5 cm, stretch them vertically about 1.5×, and flatten them against the skull.

### 13. Face: vertical crease and pinched chin in game LOD — **MINOR**
- **Seen in:** 3-game-lod front; 11-face-palm MODEL face front.
- **What is wrong:** A sharp central ridge with a dark notch at the chin reads as a small beak or nose at game LOD. REF's centre-line plane change is much softer.
- **Fix:** Soften the central ridge in the high mesh and the bake, and round the chin tip.

### 14. Glutes and flank: pasted-on balls and a hip bump — **MINOR**
- **Seen in:** 3-game-lod back; 2-views MODEL side and 3/4; 4-torso MODEL torso 3/4.
- **What is wrong:**
  - In the game back view, the glutes read as two separate spheres with a hard crease underneath.
  - In side view the glutes barely project.
  - In 3/4 views there is a love-handle or hip bump on the flank.
- **Fix:**
  - Blend the glute top into the lower back.
  - Add about 1 cm of rearward projection at mid-glute.
  - Soften the lower fold.
  - Flatten the flank bump.

### 15. Game LOD silhouette faceting — **MINOR**
- **Seen in:** 3-game-lod front, side and back.
- **What is wrong:** Visible polygon corners on the knee outlines, the top edge of the upper arm, the calf and the head crown.
- **Fix:** Use the remaining triangle budget (up to about 1.1k if 8,888 is correct; much more if the true count is 7.5k) on extra loops at knees, shoulders and calves.

## Comparisons made

| # | Reference | Model | Zoom |
|---|-----------|-------|------|
| 1 | REF T-pose front | MODEL front + silhouette overlay (1-front-vs-ref) | full body |
| 2 | REF concept B Flow / Boxing (posed) | MODEL side, 3/4, back (2-views) | full body (depth, posture) |
| 3 | REF front / Flow (by memory of 1–2) | GAME LOD front, side, tq, back (3-game-lod) | full body, game mesh |
| 4 | REF torso | MODEL torso front, 3/4, back (4-torso) | region |
| 5 | REF legs | MODEL legs front, 3/4 (5-legs) | region |
| 6 | REF hand (front) | MODEL hand front, hand top (6-hands-feet) | close-up |
| 7 | REF feet | MODEL feet 3/4 (6-hands-feet) | close-up |
| 8 | REF head/neck front, REF B head (Flow) | MODEL head side (7-head) | close-up |
| 9 | REF shoulder (front, same side) | MODEL shoulder front, 3/4 (8-shoulders) | close-up |
| 10 | REF elbow/forearm | MODEL elbow front, top (9-elbows) | close-up (joint) |
| 11 | REF knee | MODEL knee front, 3/4 (10-knees) | close-up (joint) |
| 12 | REF face (front) | MODEL face front (11-face-palm) | close-up |
| 13 | REF hand (front) | MODEL hand palm (11-face-palm) | close-up |
| 14 | parts.json targets | parts.json actuals (deltoid span +10.6%, neck −8%, waist −4%, arm length −3.7%; head box unreliable) | numeric |

Close-up comparisons are documented for shoulders (9), hands (6, 13), feet (7), face (8, 12) and joints (10 elbow, 11 knee).

**Verdict: SIGNIFICANT ISSUES REMAIN**
