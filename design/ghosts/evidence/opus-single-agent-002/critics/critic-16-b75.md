Files opened: critic/1-front-vs-ref.png, critic/2-views-vs-conceptB.png, critic/3-game-lod.png, critic/4-torso.png, critic/5-legs.png, critic/6-hands-feet.png, critic/7-head.png, critic/8-shoulders.png, critic/9-elbows.png, critic/10-knees.png, critic/11-face-palm.png, critic/parts.json (all under design/ghosts/evidence/opus-single-agent-002/iter/b75/critic/)

# Critic 16 — iteration b75 vs concept B (adversarial review)

Scope: the high-res render plus the 8.9k-triangle game mesh with its baked normal map. I ignored the cyan contour lines, colour, lighting, render grain, nipples and genitals. The ~1 cm horizontal misregistration in the front overlay is discounted. Where I relied on the overlay, I counted only red or blue bands that appear on **both** sides, or that the close-ups confirm.

## Ranked mismatches

### 1. Head is squat and wide, with a broad, square jaw (MAJOR)
- **Where:** 11-face-palm (REF face vs MODEL face front), 1-front-vs-ref (overlay: blue around the top-left of the head), 7-head (all panels), parts.json.
- **What's wrong:** The reference head is a tall, narrow egg. It tapers steadily to a small rounded chin that sits clearly above the neck. The model head looks like a lightbulb or rounded rectangle: the cheeks and jaw stay wide, and the chin is flat and broad. parts.json confirms this. The head is 0.232 m tall against a 0.262 m target (0.89 heads), and 0.183 m wide against about 0.160 m (0.70 heads vs a 0.61 target). The chin's lowest point is at z 1.577, but the target is 1.543, so the chin sits about 3.4 cm too high. The result is a short, fat head, and it is the first thing a player reads.
- **Fix:** Lower the chin by about 3 cm to reach a 0.262 m crown-to-chin height. Narrow the lower 40% of the head by about 15–20% so the jaw tapers to a chin about 0.35 heads wide. Keep the cranium width but reduce it by about 1 cm at ear level.

### 2. Thighs are top-heavy, with no mid-thigh quad sweep (MAJOR)
- **Where:** 5-legs (REF legs vs MODEL legs front), 1-front-vs-ref (overlay: blue along the outer thigh on both legs, about y 330–450), 3-game-lod (front).
- **What's wrong:** In the reference, the outer quad (vastus lateralis) sweeps outward at mid and lower thigh. A large inner teardrop (vastus medialis) bulges just above and inside the knee, so the leg reads as a powerful S-curve. The model's thigh is widest right at the hip and upper outer thigh. Below that it tapers almost straight to the knee, which reads as saddlebags or jodhpurs and makes the hips look wider than the waist-to-hip line in the reference. The inner teardrop is nearly absent.
- **Fix:** Move outer-thigh volume down by about 8–10 cm and reduce the top-of-thigh bulge by about 1 cm per side. Add about 1.5 cm of outer sweep at mid-thigh, plus a distinct inner teardrop about 6–8 cm above the knee joint.

### 3. Kneecaps look like stuck-on balls (MAJOR)
- **Where:** 10-knees (REF knee vs MODEL knee front / 3/4), 5-legs (MODEL legs front), 1-front-vs-ref (MODEL front), 3-game-lod (front and 3/4).
- **What's wrong:** Each kneecap (patella) is a small, round, bright knob with a dark pit under and beside it. It reads as a lump on the leg, not a knee, and it is clearly visible in the full-body game-mesh front view. In the reference, the knee is a soft transition: the inner teardrop flows into the patella and the patellar tendon, with no isolated sphere.
- **Fix:** Cut the patella's raised height by more than 50% and widen its falloff into a softer, flatter, shield-shaped kneecap. Remove the hollow below it. Fold the bulk into the inner teardrop instead (see item 2).

### 4. Shoulders: deltoids are flat and low, and the armpit is webbed (MODERATE, borderline MAJOR)
- **Where:** 8-shoulders (REF shoulder vs MODEL shoulder front / 3/4), 1-front-vs-ref (overlay: red under both upper arms near the armpit; blue on top of the right deltoid), 3-game-lod (front: stepped shoulder outline), parts.json.
- **What's wrong:**
  - The reference deltoid is a big, round cap that rises above the arm line. It is separated from the biceps by a clear insertion line, and the armpit below it is a deep, high notch.
  - On the model, the top line runs from the trapezius to the arm as one long, gentle slope. The deltoid is a soft hump with a small lump at its insertion.
  - The underside of the upper arm runs straight into the torso, so the armpit sits low and filled in (the red bands in the overlay).
  - parts.json also gives a deltoid span of 0.658 m against a 0.595 m target (+10.6%). The overlay doesn't show matching extra width at the shoulder tips, so the measurement may be taken differently from the target. Check it rather than trust it.
- **Fix:** Raise and round the deltoid cap by about 1 cm and make the deltoid–biceps groove clear. Raise the armpit by about 1.5–2 cm and carve the notch so the upper arm separates from the lat. Re-measure the span by the same method as the target.

### 5. Hands are flat paddles with sausage fingers and no opposed thumb (MODERATE)
- **Where:** 6-hands-feet (REF hand vs MODEL hand front / top), 11-face-palm (MODEL hand palm).
- **What's wrong:**
  - The model hand is a thin, flat paddle. Four nearly equal-length cylindrical fingers fan out with even gaps, so it reads as a rake or cartoon glove. The middle finger isn't longer and there are no knuckle tapers.
  - The thumb points the same way as the fingers, at almost the same length. It is neither opposed nor set lower on the palm.
  - The wrist is as thick as the palm, with no narrowing. The hand is 0.71 heads long against a 0.66 target.
  - The reference hand is relaxed, with a narrow wrist, a thick palm and fingers that curl and taper.
- **Fix:** Narrow the wrist by about 15%. Shorten the hand by about 1.3 cm. Stagger finger lengths (middle longest, little finger about 75% of the middle) and taper the fingertips. Rotate the thumb about 30–40° toward the palm and set its base lower and more forward. Thicken the heel of the palm.

### 6. Feet: peg-like toes, no big toe, thick ankles (MODERATE)
- **Where:** 6-hands-feet (REF feet vs MODEL feet 3/4), 5-legs (MODEL legs front / 3/4), 1-front-vs-ref.
- **What's wrong:** The model has five same-size round beads in a straight row across a squared-off forefoot. The reference has a big toe clearly larger than the others, smaller toes that step down along a curved toe line, and a visible arch and instep. The model ankle is thick and joins the foot like a stump, with no ankle bones (malleoli) and little shin taper. There is also a dark blotch on the inner side of the right foot in 5-legs (MODEL legs front, about x 890, y 630), which may be a displacement or normal artefact.
- **Fix:** Make the big toe about 1.5× the width of the second toe. Step the lesser toes down along a curved line. Slim the ankle by about 10–15% and add inner and outer ankle bones. Check the blotch on the inner foot.

### 7. Torso flanks: no obliques, pinched waist, narrow abs (MODERATE)
- **Where:** 4-torso (REF torso vs MODEL torso front), 1-front-vs-ref (overlay: blue along both flanks from below the armpit to the hip).
- **What's wrong:** The reference torso drops almost straight from the lats to the hip, with oblique and serratus volume and an outer abdominal border. The model's flanks pinch in below the ribs and then flare out to the hips and thighs, which gives a slight hourglass. The abs form a narrow, blurry column about 60% of the reference ab-plane width. There are no obliques, no serratus and no navel.
- **Fix:** Add about 1 cm per side of oblique volume from the ribs to the iliac crest. Widen the ab plane and the outer ab border by about 20%. Add a shallow navel.

### 8. Back is smooth and featureless (MODERATE, inferred)
- **Where:** 4-torso (MODEL torso back), 2-views (MODEL back), 3-game-lod (back).
- **What's wrong:** A heroic athletic body should show shoulder blades (scapulae), teres and infraspinatus masses, a lat V and twin spinal (erector) columns. The model back is one soft surface with only a spine groove and faint trapezius. The lats barely flare in the back view, and a few soft lumpy patches show near the lats in the game mesh's back view.
- **Fix:** Add scapula, teres and infraspinatus masses about 0.5–1 cm deep. Add erector columns either side of the spine, and a clearer lat edge sweeping into the waist.

### 9. Side profile: chest too shallow and head pushed forward (MODERATE)
- **Where:** 2-views (MODEL side vs REF Flow / Boxing), 3-game-lod (side), 7-head (MODEL head side).
- **What's wrong:** In profile, the chest barely projects past the abdomen, so the torso reads thin front-to-back. The posed Flow and Boxing references show a deep barrel chest. The neck tilts forward. The back of the neck is deeply hollow, and the under-chin is deeply undercut below a jutting chin, which gives a forward-head posture and a beak-like jaw in side view.
- **Fix:** Push the upper pecs forward by about 1.5 cm. Make the neck more upright (rotate it back by about 10°). Fill the back-of-neck hollow and soften the chin overhang.

### 10. Forearms and elbows: tube-like, with lumpy noise (MODERATE)
- **Where:** 9-elbows (REF elbow/forearm vs MODEL elbow front / top).
- **What's wrong:** The reference forearm swells strongly just below the elbow (brachioradialis and the extensor group), then tapers sharply to a slim wrist, so the outline has a clear bottle shape. The model forearm is a nearly even tube with a weak swell. The top view shows wavy bumps at the elbow that look like noise, not anatomy.
- **Fix:** Add about 1 cm of upper-forearm swell and slim the wrist by about 15%. Smooth the elbow bumps into one clean olecranon (the bony point of the elbow).

### 11. Calves are weak from the front (MODERATE)
- **Where:** 5-legs (REF vs MODEL legs front), 1-front-vs-ref.
- **What's wrong:** From the front, the reference calves have a strong diamond shape, with a big inner calf head and outer curve. From the front, the model's lower legs are near-straight tubes. The calf bulge only shows in side and 3/4 views.
- **Fix:** Add about 1 cm of inner calf bulge at upper-shin height and a slight outer curve.

### 12. Pecs are soft and slightly low (MINOR)
- **Where:** 4-torso (REF vs MODEL front), 8-shoulders (MODEL 3/4).
- **What's wrong:** The pec mass is there, but the lower border is soft rather than a crisp shelf. The upper pec is thin under the collarbone, and the lower border sits a little lower than in the reference.
- **Fix:** Fill the upper pecs. Sharpen the lower-border shadow and raise it by about 1 cm.

### 13. Ears are short stubs (MINOR)
- **Where:** 11-face-palm, 7-head (REF vs MODEL).
- **What's wrong:** The reference ears are long, narrow and flat against the head at mid-head height. The model ears are short ovals set slightly low that stick out a little.
- **Fix:** Lengthen the ears by about 40%, tuck them flatter against the head, and raise them slightly.

### 14. Game mesh outline is faceted (MINOR)
- **Where:** 3-game-lod (front and back: the line from the trapezius to the deltoid, and the arm outline).
- **What's wrong:** The outline shows visible corners at the trapezius, shoulder and upper arm.
- **Fix:** Spend a few hundred of the remaining ~1.1k triangles on the shoulder ring and trapezius loops.

### 15. Arm proportion is slightly off (MINOR)
- **Where:** parts.json.
- **What's wrong:** Shoulder-to-fingertip length is 0.604 m against 0.62 m. The hand is long while the arm is short.
- **Fix:** Lengthen the forearm by about 1.5 cm after shortening the hand (item 5).

## Comparisons made

| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | T-pose front | Model front + silhouette overlay | Full body |
| 2 | Concept B Flow and Boxing (posed) | Model side, 3/4 and back | Full body |
| 3 | Concept B front, from memory of image 1 | Game mesh (8.9k) front, side, 3/4 and back | Full body |
| 4 | Torso crop | Torso front, 3/4 and back | Region |
| 5 | Legs crop | Legs front and 3/4 | Region |
| 6 | Hand front crop | Hand front and top | Close-up |
| 7 | Feet crop | Feet 3/4 | Close-up |
| 8 | Head/neck front, Flow head | Head side | Close-up |
| 9 | Shoulder front | Shoulder front and 3/4 | Close-up |
| 10 | Elbow/forearm front | Elbow front and top | Close-up |
| 11 | Knee front | Knee front and 3/4 | Close-up |
| 12 | Face front | Face front, plus palm (no reference palm; judged against the reference hand) | Close-up |
| 13 | Proportion targets in parts.json | Measured actuals in parts.json | Numeric |

Close-ups were covered for the shoulders, hands, feet, face and joints (elbows and knees). Items 1–3 are MAJOR, so a "nothing significant" verdict is not possible.

**Verdict: SIGNIFICANT ISSUES REMAIN**
