Files opened: critic/0-PRIMARY-m1-head-neck.png, critic/0-PRIMARY-m2-shoulders-chest.png, critic/0-PRIMARY-m3-abs-pelvis.png, critic/0-PRIMARY-m4-thighs-knees.png, critic/0-PRIMARY-m5-calves-feet.png, critic/0-PRIMARY-m6-forearm-hand.png, critic/0-SECONDARY-turnaround-side-back.png, critic/1-front-vs-ref.png, critic/2-views-vs-conceptB.png, critic/3-game-lod.png, critic/4-torso.png, critic/5-legs.png, critic/6-hands-feet.png, critic/7-head.png, critic/8-shoulders.png, critic/9-elbows.png, critic/10-knees.png, critic/11-face-palm.png, critic/parts.json (all under design/ghosts/evidence/opus-single-agent-002/iter/b101/).

# Critic 28 — iteration b101 vs concept B (adversarial, independent)

Scope: front render (PRIMARY) wins; the proposed turnaround is used only for side and back depth. The cyan seam lines are ignored. Grain is ignored. Nipples and genitals are intentionally omitted and are not counted.

## Ranked mismatches

### 1. Head and neck: the head reads as a bullet with no chin break, on a cone-shaped neck — MAJOR
- **Region:** head, jaw underside, neck.
- **What is wrong:** In the reference, the head is a tall egg. It is widest at the upper cranium and tapers to a narrow, rounded chin. The chin clearly overhangs the neck, with a dark shadow under the jaw. The neck below is narrower, and the sternocleidomastoid muscles form a V down to the collarbone notch. In the model, the cranium is broad. The sides of the face run almost straight down and continue into the neck with no jaw or chin underside, so head and neck merge into one funnel. A dark pinched ring sits at the neck base, where the neck meets the trapezius (traps). parts.json confirms the proportions are off: head width is 0.73 heads against a 0.61 target (about 20% too wide), and height is 0.88 heads against 1.0 (about 12% too short).
- **Fix direction:** Narrow the cranium by about 15–20% at temple level. Lengthen the head by about 10% downward and taper the lower third to a chin about 55% of cranium width. Cut a real under-jaw plane that steps back about 0.02–0.03 m to a narrower neck column. Keep the neck width at about 0.128 m, but make it read as a separate cylinder below the chin. Add a soft sternocleidomastoid V into the collarbone notch, and remove the pinch ring at the neck base.
- **Evidence:** 0-PRIMARY-m1 (left vs right), 11-face-palm (REF face vs MODEL face front), 7-head.

### 2. Pecs: rounded, breast-like mounds instead of broad, flat-bottomed plates — MAJOR
- **Region:** chest.
- **What is wrong:** The reference pecs are wide, squarish plates. Each reaches out to the deltoid and armpit. The lower border is nearly horizontal across the inner half, then rises diagonally to the armpit, and the pec is thick at the outer edge. The model pecs are two narrower mounds bunched toward the sternum. Their lower contour is a round, sagging curve with a strong dark crescent underneath (4-torso MODEL torso front). That curve reads as breasts or gynecomastia, not an athlete's chest. The outer pec also fades before it reaches the armpit, so no anterior armpit fold wraps into the arm. The problem stays visible on the 8.9k game mesh (3-game-lod front).
- **Fix direction:** Widen the pec mass laterally by about 15–20% so it tucks under the deltoid. Flatten the lower border into a straight shelf that rises to the armpit; it should not be a round underside. Reduce the undercut and dark crescent by about half. Move mass from the lower-inner pec to the upper and outer pec. Keep the sternum groove shallow.
- **Evidence:** 0-PRIMARY-m2, 4-torso (REF torso vs MODEL torso front), 3-game-lod front, 8-shoulders 3/4.

### 3. Thighs: balloon-shaped upper-outer quads, a pinched knee and a bow-legged read — MAJOR
- **Region:** thighs and knees.
- **What is wrong:** In the reference, the outer thigh muscle (vastus lateralis) sweeps in a long, even arc from the hip to the knee. The inner thigh muscle above the knee (vastus medialis, VMO) forms a strong low teardrop above the inside of the knee. The thighs nearly meet at the crotch, and the kneecap is a clear, compact form. In the model, a large round outer bulge sits high on the thigh, just below the hip. The thigh then narrows quickly into the knee, giving a club or jodhpur silhouette. The VMO teardrop is weak and sits too high. A wide gap opens at the crotch, and both thighs angle outward, so the stance reads bow-legged (5-legs MODEL legs front; 1-front). The kneecap is only a dark smudge, not a bony form.
- **Fix direction:** Move the outer-thigh volume down by about 0.08–0.10 m. Spread it along the lower two-thirds and reduce its peak by about 25%. Add about 0.015–0.02 m of medial volume at the VMO teardrop, just above and inside the knee. Fill the inner thigh near the crotch so the thigh gap closes to the reference width. Straighten the leg axis. Define a kneecap plane with a tendon dip below it.
- **Evidence:** 0-PRIMARY-m4, 5-legs, 10-knees, 1-front.

### 4. Shoulders and deltoids: a flat, shrugged shoulder line with an undersized deltoid cap — MODERATE (borderline MAJOR)
- **Region:** traps, deltoids, armpit.
- **What is wrong:** In the reference, the traps slope down clearly from the neck to a large, round deltoid cap. The cap rises above the upper-arm line and is separated from the pec by a groove and from the biceps by an insertion notch. In the model, the trap-to-shoulder line is nearly horizontal, with a hard highlight ridge (m1, m2). The deltoid is a small bump that flows into a straight arm tube, and there is no groove between deltoid and pec. The armpit is a hard crease with a separate lat lump below it (8-shoulders MODEL front). parts.json gives a deltoid span of 0.656 m against a 0.595 target, so the shoulders are about 10% too wide while still lacking cap volume.
- **Fix direction:** Lower the trap shelf at the outer end by about 0.02 m for a visible slope. Pull the shoulder span in by about 0.03 m per side. Rebuild the deltoid as a rounded cap about 25–30% fuller, rising above the arm line, with an insertion notch at about a third of the upper-arm length. Add a shallow groove between deltoid and pec. Soften the armpit crease into a pec-to-arm fold and a lat fold.
- **Evidence:** 0-PRIMARY-m2, 0-PRIMARY-m1, 8-shoulders, 1-front.

### 5. Abs and torso flank: smeared abs, missing obliques and V-lines, a tube-like waist — MODERATE
- **Region:** abs, obliques, lower abdomen.
- **What is wrong:** The reference shows three pairs of clearly blocked ab segments above the navel, a crisp centre line (linea alba), a smooth lower abdomen and visible V-lines from the hip bone (iliac crest) to the pubic area. The flanks taper from the ribs to the waist, then flare slightly at the hip. The model abs are blurry horizontal smears placed too high, directly under the pecs. The centre line is weak, and there are no obliques, serratus or V-lines (m3 right, 4-torso). The flank runs almost straight, with a bump near the armpit.
- **Fix direction:** Re-bake or re-sculpt the abs as three pairs of distinct blocks. They should start about 0.03 m below the pec shelf and step in size downward. Add an oblique roll above the hip and V-grooves running toward the crotch. Shape the flank as a taper, then a small hip flare.
- **Evidence:** 0-PRIMARY-m3, 0-PRIMARY-m2, 4-torso.

### 6. Hands: a glove or mitten with equal straight fingers and no palm mass — MODERATE
- **Region:** hands and wrists.
- **What is wrong:** The reference hand has a thick palm, knuckles, varied finger lengths with the middle finger longest, and an opposed thumb with a fleshy base. From the front, the model hand is a thin flat paddle with fused fingers (m6 right). From the top, the four fingers are evenly spaced, parallel sausages of nearly equal length (6-hands-feet MODEL hand top). The thumb sticks straight out with no thumb-base mass (11 palm view). The wrist is a long, thin tube. Hand length is 0.71 heads against a 0.66 target.
- **Fix direction:** Shorten the hand by about 7%. Thicken the palm by about 30% and add thumb-base and outer-palm pads. Stagger fingertip lengths: middle > ring ≥ index > little, with the little finger about 75% of the middle. Taper each finger and add knuckle bumps. Angle the thumb forward and down about 30–40°. A light relaxed curl is acceptable for the T-pose base.
- **Evidence:** 0-PRIMARY-m6, 6-hands-feet, 11-face-palm.

### 7. Lower legs and ankles: weak calves, thick ankles and no taper — MODERATE
- **Region:** calves, shins, ankles.
- **What is wrong:** In the reference, the calf muscle (gastrocnemius) shows clearly on both edges from the front, especially on the inner side. It tapers strongly to a slim ankle with visible ankle bones (malleoli). The model lower leg is a straight tube that stays wide down to a thick ankle (m5 right; 5-legs). The calf bulge is barely visible from the front.
- **Fix direction:** Add about 0.01–0.015 m of calf volume to the inner edge in the upper third of the shin. Narrow the ankle by about 15–20%. Add small ankle-bone bumps, with the inner one higher than the outer one.
- **Evidence:** 0-PRIMARY-m5, 5-legs, 10-knees 3/4.

### 8. Feet: toes read as a row of equal beads, with no big toe and a flat forefoot — MODERATE
- **Region:** feet.
- **What is wrong:** The reference feet have a large, distinct big toe separated by a gap, smaller toes that step down in size, a broad forefoot, a visible instep and an outward turn of about 20°. The model toes are five nearly identical round beads in a straight line (6-hands-feet MODEL feet 3/4; m5 right). The big toe is not dominant, and the forefoot looks short and puffy. The front view does not show an outward turn of about 20°.
- **Fix direction:** Make the big toe about 1.6–1.8 times the width of the second toe, with a cleft between them. Taper the toe sizes, set the toe line on a diagonal, and give the instep more height. Check that the feet are turned out by 20° in the front view.
- **Evidence:** 0-PRIMARY-m5, 6-hands-feet, 5-legs.

### 9. Back: dark vertical streaks along the spine and lat bulges at mid-torso — MODERATE (secondary reference)
- **Region:** back.
- **What is wrong:** In the turnaround back view, the lats form a smooth V and the spine groove is shallow. The model back shows two or three hard, dark vertical stripes from mid-back to waist that look like artifacts. Its lats bulge at armpit height and then cut in, giving a bottle shape (0-SECONDARY MODEL back; 4-torso MODEL torso back; 3-game-lod back). This view matters because the player avatar is often seen from behind.
- **Fix direction:** Replace the stripes with one soft spine groove and paired lower-back (erector) rolls about half the current depth. Smooth the lat line into a continuous V from the armpit to the waist.
- **Evidence:** 0-SECONDARY (back panels), 4-torso, 3-game-lod.

### 10. Side profile: shallow chest and a low, shelf-like glute — MODERATE (secondary reference)
- **Region:** torso depth and pelvis.
- **What is wrong:** In the turnaround side view, the chest projects clearly forward of the abdomen and the glute is a compact rounded mass. The model chest profile is nearly flat front to back. The glute is a large blob set low with a sharp lower-back curve above it, and the abdomen profile is slightly convex (0-SECONDARY MODEL side; 3-game-lod side).
- **Fix direction:** Add about 0.015–0.02 m of forward projection to the upper chest. Raise the glute peak by about 0.04 m and tighten its lower edge. Reduce the lower-back curve slightly and flatten the abdomen front.
- **Evidence:** 0-SECONDARY side panels, 3-game-lod side, 2-views.

### 11. Forearm and elbow: a lumpy, sausage-link elbow instead of a tapered bottle form — MINOR
- **Region:** elbow and forearm.
- **What is wrong:** The reference forearm is widest just below the elbow, where the brachioradialis and extensor mass sits, and tapers smoothly to the wrist. The model has a pinch, a bulge and a second pinch around the elbow (9-elbows MODEL elbow front and top). The forearm is nearly uniform in width.
- **Fix direction:** Remove the pinch above the elbow. Add mass about 0.03–0.05 m below the elbow, then taper evenly to the wrist.
- **Evidence:** 9-elbows, 0-PRIMARY-m6.

### 12. Face planes: a plain cylindrical front with no soft brow or nose-bridge plane — MINOR
- **Region:** face.
- **What is wrong:** The featureless reference face still shows a soft central vertical ridge, a brow plane and cheek turn-under. The model face is a uniform curve.
- **Fix direction:** Add a very subtle brow shelf and a central plane break, both under 0.005 m.
- **Evidence:** 11-face-palm, 0-PRIMARY-m1.

### 13. Ear position in side view: set too far back — MINOR
- **Region:** ears.
- **What is wrong:** In the model side view, the ear sits behind the head's midline (7-head MODEL head side). In the turnaround, it sits near the centre.
- **Fix direction:** Move the ear forward by about 0.01–0.015 m, to just behind the midline.
- **Evidence:** 7-head, 0-SECONDARY side.

### 14. Game LOD silhouette: polygon facets at the shoulders and outer thighs — MINOR
- **What is wrong:** The 8.9k game mesh shows small polygon steps at the shoulder caps and outer thighs (3-game-lod front and tq). It is acceptable for the budget once forms 3 and 4 are rebuilt.
- **Evidence:** 3-game-lod.

## Comparisons made
- **0-PRIMARY m1–m6:** reference render crop vs model at matched framing and approximately matched lighting and material. These six were the main basis for findings 1–8 and 11. Each region was compared side by side (head and neck; shoulders and chest; abs and pelvis; thighs and knees; calves and feet; forearm and hand).
- **1-front-vs-ref:** full front reference vs model, at matched framing but different lighting (model lit lighter and higher-key). I used it for overall proportions and stance only. I did not use the overlay's one-sided red/blue bands as evidence, as instructed.
- **2-views-vs-conceptB:** posed Flow and Boxing references vs model side, 3/4 and back. Poses and lighting are not matched. Used for volume and depth only.
- **0-SECONDARY turnaround:** proposed side and back views vs model side and back, at roughly matched framing but different lighting and background. Used for findings 9, 10 and 13.
- **3-game-lod:** 8.9k game mesh in front, side, 3/4 and back. No reference shown. Used to confirm that findings 2, 3, 4 and 9 survive at game LOD (level of detail).
- **4-torso:** reference torso crop vs model torso front, 3/4 and back. The front pair is at close but not identical framing, with different lighting.
- **5-legs:** reference legs vs model legs front and 3/4, at close framing with different lighting.
- **6-hands-feet (close-up):** reference hand vs model hand front and top; reference feet vs model feet 3/4. Neither framing nor lighting is matched.
- **7-head (close-up):** reference head front and Flow head vs model head side. Views differ, so this was used for ear placement and head depth only.
- **8-shoulders (close-up):** reference shoulder vs model shoulder front and 3/4, same side. Framing is close but not matched, and lighting differs.
- **9-elbows (close-up):** reference elbow and forearm vs model elbow front and top, at roughly matched framing with different lighting.
- **10-knees (close-up):** reference knee vs model knee front and 3/4, at roughly matched framing with different lighting.
- **11-face-palm (close-up):** reference face vs model face front, at close framing with different lighting. The model palm (bottom) view was inspected without a reference.
- **parts.json:** model vs target widths. Mismatches: head width +20%, head height −12%, deltoid span +10%, neck −10%, hand length +7%. Chest, waist and hip widths are within about 2%.

All required close-ups were compared: shoulders (8, m2), hands (6, m6, 11), feet (6, m5), face (11, m1, 7) and joints (9 elbows, 10 knees, m4). Three findings are MAJOR (1, 2 and 3), so the "nothing significant" verdict is not available.

**Verdict: SIGNIFICANT ISSUES REMAIN**
