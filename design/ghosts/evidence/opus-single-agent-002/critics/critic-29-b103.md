Files opened: critic/parts.json, critic/0-PRIMARY-m1-head-neck.png, critic/0-PRIMARY-m2-shoulders-chest.png, critic/0-PRIMARY-m3-abs-pelvis.png, critic/0-PRIMARY-m4-thighs-knees.png, critic/0-PRIMARY-m5-calves-feet.png, critic/0-PRIMARY-m6-forearm-hand.png, critic/0-SECONDARY-turnaround-side-back.png, critic/1-front-vs-ref.png, critic/2-views-vs-conceptB.png, critic/3-game-lod.png, critic/4-torso.png, critic/5-legs.png, critic/6-hands-feet.png, critic/7-head.png, critic/8-shoulders.png, critic/9-elbows.png, critic/10-knees.png, critic/11-face-palm.png (plus a 2x upscale of m1, written to /tmp only for zoom inspection)

# Critic 29 — iteration b103 vs concept-B front render

Reviewer: independent adversarial critic. This is a review only; nothing was modelled or edited.
Primary basis: the six 0-PRIMARY panels, where the reference render and the model share framing and lighting. The other panels are supporting evidence.

## Ranked mismatches

### 1. Head and chin: the head reads as a bulb on a stalk, with no chin and no jaw underside — MAJOR
- **Evidence:** m1-head-neck; 11-face-palm (face front); 7-head (side).
- **What is wrong:**
  - In the reference, the egg head is widest at mid-cranium. Its sides run nearly parallel down to the cheeks, then close in a rounded chin. A clear chin rim casts a shadow onto the neck, and the neck is clearly narrower than the head.
  - The model is widest near the temples and tapers steadily down the face. That taper continues straight into the neck, so there is no chin and no under-jaw plane. The front silhouette reads as a lightbulb or peanut, not an egg.
  - From the side (7-head), the face plane drops vertically into the throat with no chin projection or jaw shelf.
- **Fix:**
  - Keep the lower half of the face wider, roughly +10–15% width at mouth/jaw height, so the cheek sides stay near-parallel.
  - Close the chin as a rounded cap about 0.04–0.05 head-heights above the neck junction.
  - Add an under-jaw plane that recedes back about 0.25 head-depth to the throat, which separates the chin from the neck in front view.
  - The crown is slightly too broad and flat on top versus the reference's taller oval. Round it a little narrower.

### 2. Neck, traps and clavicle region: flat and featureless, with no sternocleidomastoid V and no trapezius slope — MAJOR
- **Evidence:** m1-head-neck; m2-shoulders-chest; 4-torso.
- **What is wrong:**
  - The reference neck shows strong sternocleidomastoid (SCM) columns forming a V into a jugular notch. Its traps slope diagonally from the neck to the deltoid, and a visible clavicle/upper-pec shelf sits below.
  - The model neck is a smooth cylinder with no SCM forms and no jugular notch.
  - The model's trap line is an almost horizontal shelf that meets a separate lump at the deltoid, so the shoulder line reads as "bump – flat – bump".
  - The neck also looks short, because the chin problem in item 1 hides its top.
  - parts.json gives neck width 0.115 m against a 0.128 m target, so the neck is also about 10% thin.
- **Fix:**
  - Sculpt SCM ridges from behind the ear to the sternal notch at a 0.003–0.005 m relief, with a notch depression between them.
  - Make the trap edge a continuous diagonal falling about 0.04–0.05 m from neck base to acromion, instead of a flat shelf.
  - Widen the neck to about 0.128 m.

### 3. Pectorals: shallow and droopy, not the reference's big squared plates — MAJOR
- **Evidence:** m2-shoulders-chest; 4-torso (front); 1-front-vs-ref.
- **What is wrong:**
  - The reference pecs are large, full plates with a flat upper chest. Each has a strong, nearly horizontal lower border with a hard shadow shelf, rising at the outer edge into the armpit. The centre sternum groove is clear, and the pec mass reads as the dominant chest form.
  - On the model, the upper chest is flat and almost blends into the shoulders. The highlights sit high, near the clavicles.
  - The lower pec border is a soft, rounded, sagging shadow that curves down and outward toward the flanks, which gives a slightly "breast-like" read in 4-torso front.
  - The pecs project too little from the ribcage, and the sternal groove is faint.
- **Fix:**
  - Add pec projection of about 0.015–0.02 m at the lower-mid pec.
  - Square off the lower border into a straighter edge that rises toward the armpit, removing the downward outer droop.
  - Fill the upper chest beneath the clavicle.
  - Deepen the sternal groove a little.

### 4. Deltoid cap and armpit junction: lumpy shoulder line, no separated rounded cap, hard crease/notch in the armpit — MAJOR
- **Evidence:** m2-shoulders-chest; 8-shoulders (front and 3/4); 1-front-vs-ref.
- **What is wrong:**
  - The reference deltoid is a big rounded ball cap, separated from the pec by a clear groove (deltopectoral line). It wraps over the arm and tapers to an insertion. The armpit is a smooth hollow, with the pec and lat folding into it.
  - On the model, the deltoid is a flattish bump on the shoulder shelf with no deltopectoral groove.
  - Under the arm, a dark hard crease or notch runs along the torso side where the arm joins. In m2 it is clearly visible on both sides, and 8-shoulders front shows it as a stepped edge. This looks like a geometry fold or pinch, not anatomy.
  - The upper arm right after the deltoid is thin versus the reference. It lacks biceps/triceps fullness.
- **Fix:**
  - Build a convex deltoid cap that bulges about 0.015 m outward and upward past the acromion line.
  - Add a groove of about 0.004 m between the deltoid and the pec.
  - Relax the armpit loop so the pec and lat curve into a smooth hollow. Remove the hard dark crease by spreading the edge loops or smoothing the displacement falloff.
  - Thicken the upper arm by about 8–10% in its first third.

### 5. Thigh mass distribution: widest at the hip/saddlebag instead of mid-thigh; knee has no patella or vastus-medialis teardrop — MAJOR
- **Evidence:** m4-thighs-knees; 5-legs (front and 3/4); 10-knees; 1-front-vs-ref.
- **What is wrong:**
  - In the reference, each quad sweeps out to its widest point at mid/upper-mid thigh, crossed by the diagonal sartorius plane. A clear vastus medialis teardrop sits on the inner knee. A distinct patella and knee box sit above a narrower joint.
  - The model's thighs are widest right at the top (hip/saddlebag), with strong shiny outer bulges, then taper linearly to the knee. This gives a jodhpur or ball-on-stick silhouette.
  - The knee shows only a dark smudge on the inner side, with no patella and no teardrop. 10-knees front shows a soft shadow blob where the reference has a crisp patella and an outer knee edge.
- **Fix:**
  - Move the maximum outer-thigh width down about 0.08–0.10 m (to about z0.60–0.64).
  - Reduce the hip-level outer bulge by about 0.01–0.015 m.
  - Add an inner-knee vastus medialis teardrop: about 0.01 m bulge, centred about 0.05 m above the joint line.
  - Add a raised, slightly squared patella (about 0.006 m relief) with a small dip beneath it.

### 6. Torso side silhouette and back: lat bulges read as lumps, weak waist pinch, harsh spine trench — MODERATE
- **Evidence:** m2-shoulders-chest; 4-torso (back); 0-SECONDARY back; 3-game-lod back.
- **What is wrong:**
  - The reference torso flares from the armpit through the lats, then tapers smoothly to a narrow waist (V-taper).
  - On the model, rounded bulges protrude at the sides just below the armpits. In the back view they read as "side boobs", followed by near-straight sides down to the hip.
  - The waist numbers match (0.281 m vs 0.287 m target), but visually the V is lost because the bulge is localized rather than a long smooth sweep.
  - The back has two deep, harsh parallel erector grooves running the full spine length. The secondary reference shows a softer channel.
- **Fix:**
  - Spread the lat displacement vertically: longer falloff, peak height ending about 0.03 m lower.
  - Pinch the waist profile curve, not just the waist value.
  - Halve the spine groove depth and soften its edges.

### 7. Abdominals: stamped blocky decal look, placed high, no obliques or pelvic V — MODERATE
- **Evidence:** m2-shoulders-chest; m3-abs-pelvis; 4-torso.
- **What is wrong:**
  - The reference abs are soft, rounded pads that blend into each other. They sit under a clear rib/pec shelf, with external obliques framing them and a defined navel.
  - The model's abs are rectangular blocks with uniformly dark, hard horizontal grooves. They look like a displacement stamp rather than flesh.
  - The top row crowds right under the pecs.
  - The lower abdomen below the navel is featureless.
  - There is no oblique swell on the flanks.
- **Fix:**
  - Round the pad corners and reduce the horizontal groove depth by about 40%.
  - Make the grooves taper at their ends.
  - Add oblique bulges between the ribs and the iliac crest.
  - Place the navel and the lower-ab mound clearly.

### 8. Pelvis and groin: no inguinal V-lines, no iliac crest, crotch reads as a slit — MODERATE
- **Evidence:** m3-abs-pelvis; 1-front-vs-ref.
- **What is wrong:**
  - The reference shows inguinal grooves running diagonally from the iliac crest to the groin. It also has a soft rounded groin mound (detail is omitted, but the volume reads) and a clear opening thigh gap starting at the crotch.
  - On the model, the lower torso flows into the thighs with no inguinal break. Between the thighs there is only a narrow dark slit, and the groin region is flat.
- **Fix:**
  - Add diagonal inguinal grooves at about 0.004 m depth.
  - Add a gentle groin volume (a smooth non-anatomical mound, about 0.01 m).
  - Open the inner-thigh gap just below the crotch slightly, to match the reference's inverted-V.

### 9. Forearm, wrist and hand: tube forearm, no bottle taper, paddle hand — MODERATE
- **Evidence:** m6-forearm-hand; 9-elbows; 6-hands-feet; 11-face-palm (palm).
- **What is wrong:**
  - The reference forearm is a bottle shape: a strong brachioradialis/extensor bulge just past the elbow, tapering to a slim, defined wrist. The hand is chunky, with knuckle mass and a big thumb.
  - The model forearm is a near-uniform tube with small bumps. In 9-elbows top view, it pinches at the elbow and then has a second bump, which looks segmented rather than anatomical.
  - The hand is a thin, flat paddle. The palm is long, and the fingers are uniform sausages. The thumb is a small stub, low and flat.
  - In front view (m6), the hand droops slightly and reads as a mitten.
  - Arm length is 0.604 m vs 0.62 m (about 2.6% short).
- **Fix:**
  - Add about 0.01 m forearm bulge in the proximal third.
  - Slim the wrist by about 10%.
  - Thicken the palm (back-of-hand to palm) by about 20%.
  - Make the thumb longer and thicker, starting higher at the wrist with a thenar pad.
  - Vary finger lengths (middle longest) and add knuckle bumps.
  - Remove the elbow pinch; use a smooth transition.
- Note: the reference hand is in a pointing pose, so compare masses, not pose.

### 10. Calves, ankles and feet: ankles thick, little medial calf bulge, toes like beads on a slab — MODERATE
- **Evidence:** m5-calves-feet; 5-legs; 6-hands-feet (feet).
- **What is wrong:**
  - In the reference, the medial gastrocnemius bulge is visible from the front. The leg tapers to slim ankles with malleolus bumps. Feet have a visible arch and instep. Toes are clearly separated, with a big toe noticeably larger, fanned along a curved toe line.
  - The model's lower leg is a straighter tube, and the ankle is wide, flowing straight into the foot with no malleoli.
  - The foot is a slab with a sharp sole edge. The toes are tiny uniform beads stuck onto the front edge, and the big toe barely differs.
- **Fix:**
  - Slim the ankle by about 10–15%.
  - Add inner and outer malleolus bumps.
  - Push the medial calf bulge about 0.008 m inward/forward.
  - Lengthen the toes by about 30%, with a bigger big toe and a gap after it.
  - Curve the toe line and raise the arch.

### 11. Ears: small, flat and set slightly low — MINOR
- **Evidence:** m1-head-neck; 11-face-palm; 7-head.
- **What is wrong:** The reference ears are taller, elongated C-shapes standing a little off the head. The model ears are small nubs.
- **Fix:** Make the ears about 20% taller and stand them off slightly more.

### 12. Grain/fireflies on silhouette edges in the model renders — MINOR, not a model defect
- Render grain was noted only so it is not mistaken for geometry.

## Comparisons made
1. **m1-head-neck (matched framing and lighting):** head outline, chin, neck, SCM and traps. Also zoomed 2x (/tmp upscale) to inspect the chin/neck junction and trap line.
2. **m2-shoulders-chest (matched):** deltoids, pecs, sternum, armpit crease, lat bulge, abs top row.
3. **m3-abs-pelvis (matched):** abs, navel, obliques, inguinal V, crotch/thigh gap.
4. **m4-thighs-knees (matched):** quad sweep, sartorius plane, vastus medialis, patella.
5. **m5-calves-feet (matched):** calf, ankle, malleoli, foot and toes.
6. **m6-forearm-hand (matched):** forearm taper, wrist, hand mass, thumb.
7. **1-front-vs-ref (full body, not lighting-matched):** proportions and silhouette. The overlay was used only for two-sided agreement, not one-sided bands.
8. **2-views-vs-conceptB:** posed Flow/Boxing references vs model side/3/4/back, for chest depth and glutes. Different pose, not matched.
9. **0-SECONDARY side/back (proposed turnaround, not matched lighting):** back taper, spine, glutes, side chest and chin profile.
10. **3-game-lod (8.9k game mesh):** confirmed the same issues persist at game LOD (bulb head, hip-bulge thighs, back lat bumps, bead toes).
11. **4-torso:** reference torso vs model front/3/4/back close-ups. Not lighting-matched.
12. **5-legs and 10-knees:** knee close-up vs the reference knee crop (same side). Not lighting-matched.
13. **6-hands-feet and 11-face-palm:** hand front/top/palm and feet 3/4 vs reference crops; face front vs reference face.
14. **7-head:** model head side vs reference head front and Flow.
15. **8-shoulders and 9-elbows:** shoulder close-ups (front, 3/4) and elbow close-ups (front, top) vs reference same-side crops.

Close-ups of the shoulders, hands, feet, face, elbows and knees were all compared. Several items above are MAJOR.

SIGNIFICANT ISSUES REMAIN
