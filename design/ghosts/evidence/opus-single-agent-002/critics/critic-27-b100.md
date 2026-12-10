Files opened: critic/parts.json, critic/0-PRIMARY-m1-head-neck.png, critic/0-PRIMARY-m2-shoulders-chest.png, critic/0-PRIMARY-m3-abs-pelvis.png, critic/0-PRIMARY-m4-thighs-knees.png, critic/0-PRIMARY-m5-calves-feet.png, critic/0-PRIMARY-m6-forearm-hand.png, critic/0-SECONDARY-turnaround-side-back.png, critic/1-front-vs-ref.png, critic/2-views-vs-conceptB.png, critic/3-game-lod.png, critic/4-torso.png, critic/5-legs.png, critic/6-hands-feet.png, critic/7-head.png, critic/8-shoulders.png, critic/9-elbows.png, critic/10-knees.png, critic/11-face-palm.png (all under design/ghosts/evidence/opus-single-agent-002/iter/b100/critic/)

# Critic 27 — iteration b100 vs concept-B front render

Reviewer: independent adversarial critic, review only. Primary truth: concept-B T-pose front render. Secondary (side/back only): proposed turnaround.

## Ranked mismatches

### 1. Head–chin–neck junction: no chin, the face runs straight into the neck — MAJOR
- **Region:** lower face, jaw underside, neck, neck base.
- **What is wrong:** In the reference the egg head tapers to a rounded chin. A clear shadowed underside sits under the chin, and the neck is a narrower, recessed column behind it, flanked by the sternocleidomastoid V. In the model the lower face hardly narrows. The jaw continues as a tube into the neck, so the head reads as a bullet or condom shape rather than an egg on a neck. A dark, smeared horizontal ledge sits just below the face (m1, 11). A dark grimy band runs round the neck base at the collar (m1, m2, 1-front). In side view (7-head, 2-views side) the chin barely projects past the neck, the back of the skull is a flat vertical wall, and the crown is boxy.
- **Fix direction:** Taper the lower third of the face to a narrower rounded chin, about 15–20% narrower at the chin than now. Push the chin underside forward and up by about 0.02–0.03 m so a real under-chin plane and cast shadow form. Pull the front of the neck back behind the chin. Add SCM diagonals from behind the ears to the sternal notch. Remove the ledge and the dark collar ring, which look like a displacement or normal-bake artifact or pinched loops at z≈1.55. Round the back of the skull. parts.json also gives head width 0.73 heads against a 0.61 target: narrow the cranium about 10–15%, especially the upper half, which is currently flat-topped and wide.
- **Evidence:** 0-PRIMARY-m1 (matched), 11-face-palm (face front), 7-head (side), 1-front-vs-ref.

### 2. Pectorals read as rounded breasts with a sagging outer border — MAJOR
- **Region:** chest.
- **What is wrong:** The reference pecs are broad, flat-faced square plates. Their lower border runs nearly horizontally from the sternum and then rises diagonally into the armpit, with a hard, even shadow under it and a crisp sternal groove between them. The model pecs are domed mounds. Their lower edges droop at the outer-lower corners, with heavy blotchy dark shadows there. The chest therefore reads as female or soft, especially in 4-torso front and 8-shoulders 3/4. The sternal groove is a short, isolated vertical crease instead of a groove running the length of the sternum.
- **Fix direction:** Flatten the pec front plane and widen the upper and inner pec toward the clavicle. Raise the outer-lower border by about 0.02–0.03 m so it sweeps up into the anterior axillary fold. Make the under-pec shadow a continuous, even-width crease from the sternum to the armpit, and remove the outer-corner sag and blotches. Extend the sternal groove from the sternal notch to the xiphoid.
- **Evidence:** 0-PRIMARY-m2 (matched), 4-torso, 8-shoulders 3/4, 3-game-lod front.

### 3. Knees: donut kneecap with dark pits, and a balloon thigh pinching into the knee — MAJOR
- **Region:** distal thigh, knee, proximal shin.
- **What is wrong:** In the reference the quad mass flows into the knee. The vastus medialis teardrop sits above the inner knee, the vastus lateralis sweep sits on the outside, and there is a modest patella with a tendon plane below it. In the model the thigh bulges round at mid-height and then pinches hard above the knee. The patella is an isolated round bump ringed by two deep dark dents above and below. At gameplay distance (1-front, 3-game-lod front) these show as two dark spots on each knee, like holes or damage.
- **Fix direction:** Reduce the dent depth by about 60–70%. Replace the ring dents with an inner teardrop mass of vastus medialis above and medial to the patella, plus a subtle lateral tendon groove. Shift thigh volume lower and medially so the thigh tapers steadily instead of ballooning then necking. Fill the supra-patellar pinch by about 0.01–0.015 m per side.
- **Evidence:** 0-PRIMARY-m4 (matched), 10-knees, 5-legs, 1-front-vs-ref.

### 4. Shoulder line and trapezius: lumpy two-hump top line, weak trap slope, deltoid span too wide — MAJOR
- **Region:** traps, acromion, deltoid caps, top of the shoulder silhouette.
- **What is wrong:** In the reference the trapezius falls in a smooth concave slope from the neck to a big, round, continuous deltoid cap. The deltoid is clearly separated from the pec by a deltopectoral groove and from the arm by an insertion notch. The model's shoulder-top silhouette is lumpy: trap bump, dip, then a separate deltoid knob on top (m2, 8-shoulders front). The traps sit low and nearly horizontal at the neck base. The deltoid sits on top of the arm like a pad instead of wrapping its front, side and back. parts.json gives a deltoid span of 0.656 m against a 0.595 target, about 10% too wide, yet the deltoid still reads smaller and less round than the reference because its volume is spread along the arm, not in a cap.
- **Fix direction:** Pull the outer shoulder in by about 0.03 m per side. Concentrate the deltoid volume into a rounder cap that wraps the front of the shoulder down to the deltopectoral groove. Smooth the trap-to-deltoid line into one continuous concave curve, and raise the trap at the neck by about 0.01–0.015 m so it slopes. Define the anterior armpit fold where the pec tendon enters the arm (8-shoulders front shows a soft blob instead).
- **Evidence:** 0-PRIMARY-m2 (matched), 0-PRIMARY-m1 (matched, shoulder top), 8-shoulders, parts.json key widths.

### 5. Abdomen and pelvis: blurry six-pack, no obliques or inguinal V, featureless lower belly — MODERATE
- **Region:** rectus abdominis, obliques, lower abdomen, groin.
- **What is wrong:** The reference has a crisp six-pack: a continuous linea alba, clear tendinous rows, defined lateral rectus borders, a visible navel, oblique flanks, and a soft lower belly ending in inguinal lines toward the crotch mound. In the model the abs are soft-edged smudges, with blurry rows and an irregular, broken linea alba. In the matched crop the lower abdomen and groin are a flat, featureless plane: no navel is visible (m3), there is no inguinal crease, and there is no crotch mound. The front reads as a plain tube from the navel down.
- **Fix direction:** Sharpen the rectus blocks with narrower, cleaner grooves and a continuous linea alba from the sternum to the navel. Add a visible navel at about z 1.04. Add oblique bulges and a lateral rectus border. Add shallow inguinal grooves angled down to the crotch and a smooth neutral crotch mound.
- **Evidence:** 0-PRIMARY-m3 (matched), 0-PRIMARY-m2 (matched, abs region), 4-torso.

### 6. Torso silhouette: barrel ribcage and lat lumps instead of a clean V-taper — MODERATE
- **Region:** lats, ribcage sides, waist.
- **What is wrong:** In the reference the lats flare just under the armpit and taper smoothly and continuously to the waist. In the model (m2) the ribcage sides carry a dark overhanging ridge, so the torso reads as a barrel that is wide from the pecs down to the floating ribs. In the back view (0-SECONDARY model back, 2-views back) the upper-lat masses bulge sideways as separate lumps at armpit level. In the 3/4 view (4-torso 3/4, 3-game-lod tq) they protrude like side-breasts.
- **Fix direction:** Merge the lat bulges into the torso wall. Taper the side contour linearly from the armpit to the waist, taking off about 0.01 m per side at z≈1.15–1.20. Remove the overhang crease along the side.
- **Evidence:** 0-PRIMARY-m2 (matched), 4-torso, 0-SECONDARY back, 3-game-lod tq.

### 7. Lower legs too thin and tubular, weak calves — MODERATE
- **Region:** shin and calf.
- **What is wrong:** From the front, the reference calves show a strong gastrocnemius bulge on both the medial and lateral sides below the knee, then taper to slim ankles. The model shins are nearly straight, narrow tubes with only a slight lateral swell, so the leg looks spindly under the heavy thighs (1-front, 5-legs front, m5).
- **Fix direction:** Add about 0.01–0.015 m per side of calf width at z≈0.36–0.40, with the medial head slightly lower and fuller. Keep the ankle slim.
- **Evidence:** 0-PRIMARY-m5 (matched), 0-PRIMARY-m4 (matched), 5-legs, 1-front-vs-ref.

### 8. Hands: flat mitten or paddle with even sausage fingers — MODERATE
- **Region:** hand, fingers, thumb.
- **What is wrong:** The reference hand has a meaty palm with a strong thenar mass, knuckle structure, tapered fingers of graded length, and a robust opposed thumb. The model hand is a thin flat paddle. From the front (m6, 6-hands front) the fingers fuse into a slab. From the top and palm (6, 11) the four fingers are near-equal-length, evenly spaced cylinders like a cartoon glove, with no knuckle step, and the thumb is a long curved finger rather than a thick opposed digit with a thenar pad. The hand also looks small and thin relative to the forearm in m6.
- **Fix direction:** Thicken the palm by about 30%. Add a thenar pad and a shorter, thicker thumb rotated about 45° toward the palm. Grade finger lengths (middle longest, little finger clearly shortest), taper the fingertips, and add knuckle bumps or creases. The reference pose (pointing) need not be copied, but the forms should be.
- **Evidence:** 0-PRIMARY-m6 (matched), 6-hands-feet, 11-face-palm.

### 9. Feet: toes are a row of identical beads, no big-toe dominance — MODERATE
- **Region:** forefoot and toes.
- **What is wrong:** Reference toes are separate, splayed and graded, with a large, distinct big toe and a forefoot that widens toward the toes. Model toes are five near-identical round nubs in a straight row like pearls (6-hands-feet feet 3/4, m5). The forefoot is narrow and flat, and the instep is weak.
- **Fix direction:** Enlarge the big toe by about 1.5× in width and separate it with a deeper gap. Grade the lesser toes down in size along a curved toe line. Widen the forefoot by about 10% at the ball, and raise the instep and arch slightly.
- **Evidence:** 0-PRIMARY-m5 (matched), 6-hands-feet, 5-legs.

### 10. Arm forms: sausage-link elbow, no bowling-pin forearm — MODERATE
- **Region:** biceps, elbow, forearm, wrist.
- **What is wrong:** The reference forearm has a strong brachioradialis and extensor bulge just below the elbow, tapering cleanly to a slim wrist. The upper arm shows biceps on the front with a distinct deltoid insertion. The model arm alternates bulge, constriction, bulge (9-elbows top view), which reads as sausage links. The forearm swell is weak and placed mid-forearm, so there is little taper to the wrist (m6). Overall the arm reads as a uniform tube at gameplay distance (1-front).
- **Fix direction:** Move the forearm maximum toward the elbow, at about 25% of forearm length, and enlarge it about 15%. Slim the wrist by about 10%. Soften the elbow constriction into a gentle plane change. Add a frontal biceps bulge.
- **Evidence:** 0-PRIMARY-m6 (matched), 9-elbows, 1-front-vs-ref.

### 11. Back: over-cut spinal grooves (secondary) — MODERATE
- **Region:** erector spinae and scapulae.
- **What is wrong:** The model back has two long, deep, parallel dark channels down the spine, reading as scars or rails (4-torso back, 0-SECONDARY model back, 3-game-lod back). The scapular area is blotchy. The proposed turnaround shows a smooth V back with a soft spinal valley.
- **Fix direction:** Reduce the groove depth by about 50–60% and merge the two channels into one soft central valley flanked by rounded erectors. Smooth the scapular blotches.
- **Evidence:** 0-SECONDARY (secondary reference), 4-torso back, 3-game-lod back.

### 12. Side profile: flat chest and weak torso depth (secondary) — MODERATE
- **Region:** chest projection and ribcage depth in side view.
- **What is wrong:** In the reference, Flow, Boxing and the turnaround side all show the chest projecting clearly in front of the abdomen, with a full rounded upper back. The model side profile is close to a straight slab from neck to belly. The pec projection is minimal, while the glute projects strongly, so the figure looks bottom-heavy in profile.
- **Fix direction:** Add about 0.02 m of forward pec projection at z≈1.30. Round the upper back and traps by about 0.01 m. Keep the glute but trim its peak about 10%.
- **Evidence:** 0-SECONDARY side, 2-views side, 3-game-lod side.

### 13. Thigh mid-bulge and upper-thigh shape — MODERATE (linked to #3)
- **Region:** quads, hip-to-thigh.
- **What is wrong:** The reference thighs sweep outward from the hip with a long, smooth outer arc peaking around the upper third. The model thigh peak is a round bulge with a glossy hot spot at mid-thigh (m4, 5-legs front), giving a drumstick look.
- **Fix direction:** Move the outer peak up about 0.04 m and lengthen the arc. Taper with less curvature into the knee (see #3).
- **Evidence:** 0-PRIMARY-m4 (matched), 5-legs.

### 14. Ears too small and flat — MINOR
- **Region:** ears.
- **What is wrong:** The reference ears are taller, at about 0.3 head height, and stand slightly off the head. The model ears are small, short nubs hugging the skull (m1, 11).
- **Fix direction:** Increase ear height by about 30% and flare the top rim slightly outward.
- **Evidence:** 0-PRIMARY-m1 (matched), 11-face-palm, 7-head.

### 15. Neck slightly thin in width numbers — MINOR (visually dominated by #1)
- parts.json gives a neck width of 0.115 m against a 0.128 target, about 10% under. Widen the base of the neck where it meets the traps, not the jaw junction.

## Comparisons made
1. 0-PRIMARY-m1 head-neck: reference crop vs model at **matched framing + lighting**. Covered head taper, chin, neck, collar, ears and trap top.
2. 0-PRIMARY-m2 shoulders-chest: **matched framing + lighting**. Covered pecs, sternum, deltoids, trap slope, armpits, lat sides and upper abs.
3. 0-PRIMARY-m3 abs-pelvis: **matched framing + lighting**. Covered abs, navel, obliques, inguinal lines, crotch and upper thighs.
4. 0-PRIMARY-m4 thighs-knees: **matched framing + lighting**. Covered quad sweep, vastus medialis, patella and knee dents.
5. 0-PRIMARY-m5 calves-feet: **matched framing + lighting**. Covered calf width, ankles, forefoot and toes.
6. 0-PRIMARY-m6 forearm-hand: **matched framing + lighting**. Covered forearm taper, wrist and hand thickness (reference pose is pointing; forms compared, not pose).
7. 1-front-vs-ref: full-body front at gameplay distance, not lighting-matched (model rendered bright on black). Used for overall read, knee dark spots, spindly shins and arm tube. The red/blue overlay was used only for two-sided agreement, not one-sided bands.
8. 2-views-vs-conceptB: Flow/Boxing posed references vs model side, 3/4 and back. Used for depth and chest projection; not matched.
9. 0-SECONDARY turnaround side/back vs model side/back: secondary reference, not matched lighting. Used only for back grooves, lat lumps and side depth.
10. 3-game-lod: game mesh (8.9k tris + normal map) in front, side, 3/4 and back. Confirmed that the knee dents, pec blotches, spine channels and neck ledge survive into the game LOD.
11. 4-torso: zoom on torso front, 3/4 and back vs reference torso crop; not lighting-matched.
12. 5-legs: zoom on legs, front and 3/4, vs reference legs.
13. 6-hands-feet: close-ups of hand (front, top) and feet (3/4) vs reference hand and feet.
14. 7-head: close-up of head vs reference front, posed Flow head and model side.
15. 8-shoulders: close-up of shoulder vs reference shoulder (same side), front and 3/4.
16. 9-elbows: close-up of elbow vs reference elbow and forearm, front and top.
17. 10-knees: close-up of knee vs reference knee (same side), front and 3/4.
18. 11-face-palm: close-up of face front vs reference face; model palm (bottom).
19. parts.json: measured widths vs targets. Deltoid span is +10% over, head width is about 20% over its target ratio, neck is −10%, and chest, waist and hip are within about 2%.

Close-ups of the shoulders, hands, feet, face and joints (elbows, knees) were all compared. Several items are MAJOR.

**SIGNIFICANT ISSUES REMAIN**
