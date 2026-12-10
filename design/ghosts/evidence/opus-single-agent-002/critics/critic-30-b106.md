Files opened: 0-PRIMARY-m1-head-neck.png, 0-PRIMARY-m2-shoulders-chest.png, 0-PRIMARY-m3-abs-pelvis.png, 0-PRIMARY-m4-thighs-knees.png, 0-PRIMARY-m5-calves-feet.png, 0-PRIMARY-m6-forearm-hand.png, 0-SECONDARY-turnaround-side-back.png, 1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json (all in iter/b106/critic/)

# Critic 30 — b106 vs concept B (adversarial, independent)

Scope: surface forms and proportions against the concept-B front render (primary). Turnaround used only for side/back. Cyan seam lines ignored. Render grain ignored. Nipples/genitals deliberately not counted.

Overall read: the overall proportions are close. Height, chest width, waist, hip and shoulder span in parts.json are all within about 2% of target. The problem is that most muscle forms read as soft, smeared or misplaced bulges instead of the crisp, designed planes of the render. At gameplay distance, the body reads closer to an inflated mannequin than to concept B's heroic athlete. The worst areas are the jaw/neck, legs, chest and shoulder caps.

## Ranked mismatches

### 1. Head → jaw → neck transition: no chin taper or jaw underside; the neck is a thick column — MAJOR
- **Where:** 0-PRIMARY-m1 (right), 11-face-palm (centre), 7-head (right side view), 3-game-lod (front and side).
- **What is wrong:**
  - The reference head is an egg with its narrow end at the chin. The cheeks/jaw taper clearly into a rounded chin that sits proud of the neck, with a shadowed jaw underside and the neck set back behind it.
  - On the model, the sides of the face run almost parallel straight down into the neck (11-face-palm centre), so the head reads as a thumb or bullet stuck on a pillar.
  - In side view (7-head right), the front face plane drops vertically into the throat. There is no chin projection and no under-jaw plane.
  - The reference neck shows sternocleidomastoid "V" forms from behind the ears to the clavicle notch, plus a pit at the clavicle notch. The model neck is a smooth cylinder with a dark horizontal crease ring at its base (m1 at about y=265), which looks like a seam or artifact.
- **Fix:**
  - Taper the lower third of the head so jaw width at chin level is about 55–60% of the cranium's maximum width (now about 85–90%).
  - Push the chin forward about 0.02 m, or about 0.08 head, ahead of the throat, and add a jaw-underside plane that angles back to the neck.
  - Narrow the visible neck just under the jaw by about 10%.
  - Sculpt two SCM ridges converging on a clavicle-notch dip.
  - Remove the dark base-of-neck crease.

### 2. Thighs and knees: sausage quads, inverted inner knee (hollow instead of teardrop), knee too wide, weak calf flare, thick ankles — MAJOR
- **Where:** 0-PRIMARY-m4, 0-PRIMARY-m5, 5-legs (front and 3/4), 10-knees, 1-front-vs-ref.
- **What is wrong:**
  - In the reference, the thigh is a tapered wedge. The vastus lateralis sweeps out high, then the thigh narrows hard into a compact knee. A convex vastus-medialis teardrop sits above the inner knee, a patella bump sits at the front, and the calf flares out again below the knee on both sides.
  - On the model, each thigh is a smooth sausage. It is widest around mid-thigh and keeps that width down to the knee.
  - The inner knee carries a large dark **concave** shadow (m4 right at about x=500/690, y=180; 10-knees centre). The form the reference shows as **convex** is therefore carved as a hole.
  - There is no readable patella.
  - Below the knee, the shin/calf is almost a straight tube. The lateral and medial gastrocnemius bulges that the reference shows from the front (5-legs ref at y≈330–420) are faint.
  - The ankles stay thick, so the lower leg flows into the foot like a boot (m5) instead of pinching to slim ankles with ankle-bone bumps.
- **Fix:**
  - Pull in the lower third of the thigh by about 12–15% in width just above the knee.
  - Replace the inner-knee depression with a raised teardrop at that spot.
  - Add a small patella plane with soft hollows on either side.
  - Add about 8–10% calf width at about 25–35% down the shin, peaking higher on the medial side.
  - Taper the ankle by about 15% and add malleolus bumps, with the inner one higher than the outer.

### 3. Chest: pecs are soft, rounded "breast" bulges with a blurry undercut; there is no square plate, clavicle shelf or pec–deltoid groove — MAJOR
- **Where:** 0-PRIMARY-m2, 4-torso (front and 3/4), 8-shoulders (3/4), 3-game-lod (tq).
- **What is wrong:**
  - The reference pecs are broad, flat-fronted, squarish plates. They have a crisp lower border running from sternum to armpit, a clear clavicle shelf above, and a defined groove where they meet the front deltoid.
  - The model pecs are round mounds. Each has a dark smudged shadow underneath (4-torso front, about x=600–700) and a bright knife-like sternum crease (m2 at about x=985).
  - In 3/4 view (4-torso centre, 8-shoulders right), the pec reads as a breast-like dome. It is visibly the weakest silhouette on the model.
  - The upper pec and clavicle region is flat and featureless.
  - Pec and deltoid merge without the deltopectoral groove.
- **Fix:**
  - Flatten the front plane of each pec and make its lower edge a sharp, slightly rising line toward the armpit, not a rounded undercut.
  - Soften the sternum to a shallow valley about half its current depth.
  - Add a clavicle ridge with a slight hollow below it.
  - Cut a shallow deltopectoral groove.

### 4. Shoulder caps and traps: deltoids too small and flat; trap/shoulder top is low and flat; arms read thin — MAJOR
- **Where:** 0-PRIMARY-m1 and m2, 8-shoulders, 1-front-vs-ref overlay, 3-game-lod (tq).
- **What is wrong:**
  - The overlay shows **blue (missing mass) on top of both shoulders symmetrically** (1-front-vs-ref, about x=1120–1150 and 1240–1265, y=130–160). Because it is symmetric, this is real and not misregistration.
  - In the reference, the deltoid is a large round cap that rises clearly above and beyond the upper-arm line. The trap falls in a smooth slope from a high neck root to that cap.
  - On the model, the shoulder top is a nearly horizontal ledge. A modest delt bump just continues the arm tube (8-shoulders centre).
  - The upper arm is also thinner than the reference. In m2, the reference arm at the left edge is about 60 px thick versus about 45–50 px on the model. The biceps underside does not hang down as it does in the reference.
  - In 3/4 views, the arms look like thin noodles against the torso.
- **Fix:**
  - Grow the deltoid cap by about 15–20% in radius, mainly up and out, with a visible insertion notch on the upper arm.
  - Raise the trap at the neck root and slope it down to the delt.
  - Add about 10% to upper-arm thickness, biased to the underside (biceps belly in front, triceps behind).

### 5. Abs and pelvis: abs smeared and extended too low; no iliac/inguinal V or pubic mound; straight waist sides — MODERATE (close to MAJOR)
- **Where:** 0-PRIMARY-m3, 0-PRIMARY-m2, 4-torso front.
- **What is wrong:**
  - The reference has a clear upper 4-pack and linea alba down to a navel at about mid-abdomen. Below the navel the belly is smooth and gently domed. Two inguinal grooves (an Adonis V) run diagonally down from the hip points to a defined pubic/groin mound. The waist narrows, then the iliac crest flares slightly.
  - The model's ab blocks are blurry horizontal smudges. They run nearly all the way down to the crotch (m3 right shows blocks at y≈60, 140, 165 and 235, where the reference is already smooth lower belly).
  - The navel is either absent or misplaced.
  - There is no V line or groin mound, so the crotch is just a smooth split between two tubes.
  - The torso sides run straight down with no oblique/iliac shaping.
- **Fix:**
  - Confine the rectus blocks to rib cage → navel.
  - Put a navel dimple at about 45% of the way from sternum bottom to crotch.
  - Make the lower belly a smooth single plane.
  - Add two diagonal inguinal grooves and a soft pubic mound.
  - Sharpen the block edges (higher contrast, smaller blur radius in the normal bake).
  - Add slight oblique bulges above the iliac crest.

### 6. Feet: no visible length from the front, toes are five equal beads, no big-toe dominance — MODERATE
- **Where:** 0-PRIMARY-m5, 6-hands-feet (ref feet vs model feet 3/4), 5-legs.
- **What is wrong:**
  - The reference feet are long, splayed outward, with a large big toe, distinct toes decreasing in size, a visible arch and instep, and slender ankles.
  - The model feet read as short, broad stumps from the front.
  - The toes are a row of five near-identical round pills at the very tip (6-hands-feet right). The big toe is not larger and there is no gap to the second toe.
  - The instep and arch are faint.
- **Fix:**
  - Scale the big toe to about 1.5× the width of the others, with a small gap.
  - Grade toes 2–5 down in size and curve them along an arc.
  - Lengthen the visible forefoot and strengthen the arch and instep plane.
  - Check the 20° out-yaw reads in the front view.

### 7. Hands: flat rubber-glove paddle, uniform sausage fingers, weak thumb — MODERATE
- **Where:** 0-PRIMARY-m6, 6-hands-feet (hand front and top), 11-face-palm (palm).
- **What is wrong:**
  - Curl/pose differences are acceptable for a T-pose base. Even allowing for that, the model fingers are equal-thickness straight tubes with equal gaps, like a cartoon glove (6-hands top, 11 palm). There are no knuckle bumps, no finger taper and no length grading (middle longest, little finger much shorter).
  - From the front (m6), the thumb barely reads. The reference thumb is a distinct, opposed mass with a strong thenar pad.
  - The back of the hand is a uniform slab and the wrist is thick.
- **Fix:**
  - Taper each finger about 20–25% from base to tip.
  - Grade lengths: middle > ring ≈ index > little at about 75% of middle.
  - Close the finger gaps to about half their current size and add knuckle bumps.
  - Enlarge the thenar pad and angle the thumb about 30–40° forward and down.
  - Slim the wrist about 10%.

### 8. Forearm and elbow: chain-of-sausages segmentation; no strong taper to the wrist — MODERATE
- **Where:** 9-elbows (model front and top), 0-PRIMARY-m6.
- **What is wrong:**
  - In the reference, the forearm has its maximum mass just below the elbow (brachioradialis and extensors), then tapers smoothly and strongly to a slim wrist.
  - The model arm shows repeated pinches and bulges along its length (9-elbows top: bulge, pinch at the elbow, bulge, pinch). It reads like stacked rings, which looks like the ring loops showing through.
  - The forearm stays nearly cylindrical toward the wrist.
- **Fix:**
  - Remove the elbow pinch and replace it with a soft olecranon point at the back.
  - Make the forearm one continuous cone: maximum width at about 20% below the elbow, about 35% narrower at the wrist.

### 9. Back and lats (secondary reference): lateral upper-back bulges read as "side-boobs"; spinal groove is a cluster of scratch lines — MODERATE
- **Where:** 0-SECONDARY (model back), 4-torso (back), 3-game-lod (back), 2-views (back).
- **What is wrong:**
  - The model has two round, isolated bulges at the outer upper back under the armpits (4-torso back at about x=1640/1880). These form a lumpy outline instead of a lat sweep that blends into a V taper.
  - The spinal groove is several parallel dark streaks (4-torso back at about x=1770–1810), not one smooth erector valley.
  - Trap and rear-delt mass are under-scaled compared with the proposed back view.
  - The same lateral bulge shows from the front as a notch or bump at the armpit (m2 dark vertical line at about x=840/1130).
- **Fix:**
  - Merge the lat bulge into a long flat fan from armpit to waist.
  - Replace the streaks with a single soft spine valley flanked by two broad erector ridges.
  - Fix the dark armpit crease.

### 10. Ears — MINOR
- **Where:** 11-face-palm, 0-PRIMARY-m1, 7-head.
- **What is wrong:** the reference ears are tall, narrow, flush ovals at mid-head height, about 0.30 head tall. The model ears are small rounded nubs that sit slightly low and back, and in side view (7-head) they read as a stuck-on disc.
- **Fix:** increase ear height about 25%, flatten the ear against the head, and centre it vertically at eye-line height (about the head's mid-height).

### 11. Overall relief softness and bake contrast — MINOR to MODERATE
- **Where:** all primary panels.
- **What is wrong:** almost every muscle boundary is a wide, soft gradient (abs, knees, pec undercut). The reference uses tighter, crisper transitions. At Quest distance, the soft bake will wash out entirely, leaving only silhouette.
- **Fix:** shrink the displacement falloff widths about 30–40% and add a slight crease at key borders (pec line, ab tendinous lines, deltoid insertion, inguinal).

## Comparisons made
1. 0-PRIMARY-m1 head-neck: reference render vs model, **matched framing and lighting**. Checked the chin taper, jaw underside, neck column, SCM forms, base crease and ears.
2. 0-PRIMARY-m2 shoulders-chest: **matched framing and lighting**. Checked pec plate shape, sternum, clavicle, deltopectoral groove, deltoid cap, trap slope, upper-arm thickness and the armpit crease.
3. 0-PRIMARY-m3 abs-pelvis: **matched framing and lighting**. Checked ab block extent and placement, navel, lower belly, inguinal V, groin mound and waist/iliac shape.
4. 0-PRIMARY-m4 thighs-knees: **matched framing and lighting**. Checked quad sweep, thigh taper to the knee, the vastus-medialis teardrop (convex vs concave), patella and inner-thigh gap.
5. 0-PRIMARY-m5 calves-feet: **matched framing and lighting**. Checked calf flare, ankle width, malleoli, foot length/yaw and toes.
6. 0-PRIMARY-m6 forearm-hand: **matched framing and lighting**. Checked forearm taper, wrist, thumb and finger read.
7. 1-front-vs-ref: full-body front side by side plus overlay. Only the symmetric blue at both shoulder tops was used as evidence; one-sided bands were ignored as possible misregistration. Lighting/material not matched (light model).
8. 2-views-vs-conceptB: posed Flow/Boxing references vs model side, 3/4 and back, for volume/depth (pec projection, delt size, calf mass). Not matched.
9. 0-SECONDARY turnaround: proposed side/back vs model side/back. Checked glute projection, back taper, lats and spine. Not matched; the front render was given priority.
10. 3-game-lod: game mesh (8.9k tris + normal map) in front, side, 3/4 and back, checking that the problems persist at LOD. They do, and the soft bake is weaker still.
11. Close-up zooms, not lighting-matched (light material on black): 4-torso (reference torso vs model front, 3/4 and back), 5-legs (reference legs vs model front and 3/4), 6-hands-feet (reference hand/feet vs model hand front and top, feet 3/4), 7-head (reference front and Flow head vs model side), 8-shoulders (reference shoulder vs model front and 3/4), 9-elbows (reference elbow/forearm vs model front and top), 10-knees (reference knee vs model front and 3/4), 11-face-palm (reference face vs model face front, model palm).
12. parts.json numbers: height 1.811 vs 1.805, chest 0.379 vs 0.375, waist 0.281 vs 0.287, hip 0.329 vs 0.327, shoulder span 0.601 vs 0.601. All are fine, which confirms the problems are surface forms, not gross proportions. Arm length is 0.604 vs 0.62 (−2.6%, minor).

Close-ups of shoulders, hands, feet, face and joints (elbow, knee) were all compared. Several items are MAJOR.

**SIGNIFICANT ISSUES REMAIN**
