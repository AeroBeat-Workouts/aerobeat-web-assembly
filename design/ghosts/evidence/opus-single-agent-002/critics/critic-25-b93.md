Files opened: iter/b93/critic/0-PRIMARY-m1-head-neck.png, 0-PRIMARY-m2-shoulders-chest.png, 0-PRIMARY-m3-abs-pelvis.png, 0-PRIMARY-m4-thighs-knees.png, 0-PRIMARY-m5-calves-feet.png, 0-PRIMARY-m6-forearm-hand.png, 1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 25 — b93 vs concept-B (adversarial, independent)

Scope: review only. Reference = concept-B front T-pose render (primary), Flow/Boxing posed images for depth. Ignored: cyan seam lines, render grain/white rim fireflies on model silhouettes, nipples/genital detail, the hand *pose* difference (reference points a finger; base mesh is open-hand T-pose), and one-sided horizontal bands in the 1-front overlay.

## Ranked mismatches

### 1. Thighs: balloon/"jodhpur" shape with a pinched, cratered knee — MAJOR
- **Seen in:** 0-PRIMARY-m4 (right vs left panel), 5-legs (front + 3/4), 10-knees (front), 3-game-lod (front, tq).
- **What's wrong:** The model thigh swells into a round bulb at mid-thigh, then necks in hard at the knee. That gives a turnip or riding-breeches silhouette. The reference thigh is a long, fairly straight taper from hip to knee. Its outer vastus lateralis sweep is gentle, and the mass sits on the inner side just above the knee as a teardrop (vastus medialis). The reference knee has a readable patella and tendon plane. The model knee is a dark pit: a dent on the inner knee, with no kneecap form (10-knees middle panel shows blotchy concave shading, not a bump).
- **Fix:** Pull the outer mid-thigh bulge in by about 15–20% of local width and move peak quad width up toward the upper third. Build a convex vastus-medialis teardrop just above and inside the knee instead of the current concavity. Add a small convex patella with the tendon flat below it. Ease the knee pinch so the knee ring is only about 10% narrower than the lower thigh, not a waist.
- **Why MAJOR:** This is the strongest silhouette deviation at gameplay distance. In 3-game-lod front the legs read bow-legged and cartoonish rather than athletic.

### 2. Head–neck junction: no chin shelf; bottle/peanut silhouette; neck thin, long and pitched forward — MAJOR
- **Seen in:** 0-PRIMARY-m1, 11-face-palm (REF face vs MODEL face front), 7-head (model side), 3-game-lod side, 2-views (model side).
- **What's wrong:** In the reference, the head is a closed egg. Its rounded chin overhangs the neck with a distinct cast shadow underneath, and the neck below is a wide, muscular column (sternocleidomastoid V into the clavicle notch). On the model, the lower face narrows continuously into the neck, so head and neck read as one bottle or bowling-pin shape with no jaw/chin underside (11-face-palm middle). The neck is narrower than target (0.115 vs 0.128 m in parts.json). It also looks long, because the chin ends high (chin z 1.577 vs target 1.543; head height 0.89 heads instead of 1.0). In side views the neck leans well forward and the head sits ahead of the torso (forward-head/"vulture" posture). Concept-B Flow/Boxing heads sit upright over the chest.
- **Fix:** Lower the chin about 3 cm to restore one full head height. Give the jaw underside a near-horizontal plane, about 1–1.5 cm deep, that overhangs the neck front. Widen the neck about 10% and add SCM ridges converging to a sternal notch. Rotate the neck about 8–12° more upright so the ear sits roughly over the shoulder line in side view.
- **Why MAJOR:** A featureless head relies entirely on silhouette. Right now the head and neck read as one tapered shape at gameplay distance.

### 3. Shoulder girdle and pecs: lumpy shoulder ridge, weak deltoid caps, soft and undersized pec slabs — MAJOR
- **Seen in:** 0-PRIMARY-m2, 8-shoulders (REF vs MODEL front), 4-torso front, 1-front-vs-ref.
- **What's wrong:** In the reference, a big rounded deltoid cap wraps outward and *down* over the arm, with a clear border into biceps and pec. The pecs are broad, squarish slabs with a hard diagonal lower border that rises to the armpit, a strong shadow shelf beneath, and a sternal groove. On the model, the top contour from neck to arm is a row of 2–3 small bumps (trap, acromion, deltoid) sitting *on top* of the line (m2 right, 8-shoulders middle). The underside of the deltoid is flat, so the cap does not drape. The pecs are pillowy, with a bright upper highlight and a mushy lower border that only reads near the sternum; the outer pec-to-armpit border is missing. Deltoid span is 0.656 m against a 0.595 target (+10%), so the shoulders are wide but not massive: width without cap volume.
- **Fix:** Merge the shoulder bumps into one smooth trap slope plus a single round deltoid cap. Push cap volume forward and down by about 1.5 cm and narrow the span about 5–8% toward target. Enlarge the pec plate laterally to the anterior armpit fold. Sharpen the lower pec border into a diagonal shelf about 1 cm deep that fades toward the armpit, and keep the sternal groove.
- **Why MAJOR:** "Heroic athlete" is carried by the deltoid/pec block. At distance the model reads as broad but flat-chested and knobbly.

### 4. Abdomen and pelvis: blotchy stacked abs, empty lower belly, tall arched crotch — MODERATE
- **Seen in:** 0-PRIMARY-m3, 0-PRIMARY-m2 lower half, 4-torso front.
- **What's wrong:** The model abs are blurred horizontal smudges with deep, wide horizontal grooves and no clear linea alba between paired blocks. They are packed high and immediately under the pecs. Below the navel, the abdomen is a flat, featureless plane. The reference has a subtle six-pack whose segments narrow toward the navel. It also has an oblique bulge over the iliac crest and inguinal V-folds running into a low, rounded pubic mound. The model crotch is a tall, narrow inverted-U arch with a gap that opens downward between the thighs. In the reference, the inner thighs nearly meet just below a low, rounded crotch mound.
- **Fix:** Reduce horizontal ab-groove depth about 40% and add a continuous vertical linea alba. Drop the lowest ab pair toward the navel. Add a soft inguinal V crease from the iliac crest to the pubis, and a gentle oblique roll above the hip. Lower the crotch apex about 2–3 cm and fill the upper inner thighs so they nearly touch.

### 5. Lower legs, ankles and feet: tube shins, thick ankles, soap-bar feet with a row of equal toe beads — MODERATE
- **Seen in:** 0-PRIMARY-m5, 5-legs front, 6-hands-feet (REF feet vs MODEL feet 3/4), 3-game-lod.
- **What's wrong:** In the reference, the calves bulge clearly on both sides (larger medially), then taper to a slim ankle with visible malleoli. The feet are long, with a high instep, a dominant big toe and toes that fan and step down in size. The model shins are near-straight tubes with a weak front-view calf curve. The ankle is thick (no taper or malleolus). The foot front is a squared block ending in five almost identical round nubs in a straight horizontal row ("piano keys"), with no big-toe dominance and a flat, low instep.
- **Fix:** Add about 10% calf width at the upper third of the shin (medial more than lateral) and taper the ankle about 15%, with small malleolus bumps (medial higher). Make the big toe about 1.5× the width of the others. Slope the toe line diagonally back toward the little toe, add gaps between toes, and raise the instep.

### 6. Arm segmentation: sausage-link elbow, tube upper arm, forearm without a wedge — MODERATE
- **Seen in:** 9-elbows (REF vs MODEL front/top), 0-PRIMARY-m6, 0-PRIMARY-m2 arms.
- **What's wrong:** The reference upper arm shows biceps and triceps mass. It narrows at the elbow, then the forearm swells into a strong brachioradialis/flexor wedge just below the elbow and tapers smoothly to a slim wrist. The model arm is a chain of similar-sized lumps with two constrictions (sausage links, 9-elbows middle/right). The forearm has no wedge near the elbow and stays nearly uniform to the wrist (m6).
- **Fix:** Make the forearm's widest point about 2–3 cm distal of the elbow and about 15% wider than now, tapering linearly to the wrist. Remove the extra constriction so there is one elbow narrowing only. Give the upper arm a biceps belly on the front and triceps mass behind.

### 7. Hands: short, uniform sausage fingers; reads as a mitten from the front — MODERATE
- **Seen in:** 6-hands-feet (model hand front/top), 11-face-palm (model palm), 0-PRIMARY-m6.
- **What's wrong:** The fingers are short relative to the palm (palm about 55–60% of hand length; it should be about 50%). They are equal in thickness, evenly spaced with wide gaps, round-tipped and without knuckle definition, and the middle finger is not clearly the longest. The thumb sticks straight out sideways in the palm plane rather than being set lower and rotated toward the palm. From the front (m6, 6-hands front), the hand is a flat duck-bill or mitten blob. Hand length 0.71 heads vs 0.66 target, so the palm is too long, not the fingers.
- **Fix:** Shorten the palm about 1 cm and lengthen the fingers about 10–15% with a clear length cascade (middle > ring ≈ index > little). Taper each finger and add slight knuckle bumps. Reduce the gaps between fingers about 30%. Rotate the thumb about 30–40° toward the palm and move its root toward the wrist.

### 8. Armpit and lat connection: webbed underarm — MODERATE
- **Seen in:** 8-shoulders middle, 0-PRIMARY-m2, 1-front-vs-ref (red under both upper arms).
- **What's wrong:** The reference has a deep armpit hollow, with the pec forming the front fold and the lat the back fold. On the model, the underside of the upper arm bridges into the torso side with a shallow fold, so the arm reads as webbed. The overlay also shows extra model mass under the upper arms on both sides.
- **Fix:** Carve the armpit about 1.5–2 cm deeper between distinct front (pec) and back (lat) folds, and slim the lower contour of the upper arm.

### 9. Back (inferred): side lumps and a uniform spinal trench — MINOR→MODERATE
- **Seen in:** 4-torso back, 3-game-lod back, 2-views back.
- **What's wrong:** High on each side of the ribcage there are round, isolated bulges that look like side boobs or love handles rather than a lat sweep into the waist. The spinal groove is a deep, uniform trench from neck to sacrum. Scapula and teres forms are barely present. Boxing/Flow imply a V-shaped back with lats flowing smoothly down into the waist.
- **Fix:** Spread the lat bulge vertically into a smooth taper to the waist. Make the spine groove shallower at mid-back and deeper only between the erectors low down. Add soft scapula plates.

### 10. Head cranium proportion — MINOR
- **Seen in:** 11-face-palm, 0-PRIMARY-m1.
- **What's wrong:** The cranium crown is a little flatter and broader at the top than the reference's tall egg. The head bounding box is 0.73 heads wide, ears included, against a 0.61 target, which is partly the ears. Ears are fine in size.
- **Fix:** Narrow the upper cranium about 5% and raise the crown slightly. (Most of the head problem is item 2.)

### 11. Game LOD silhouette faceting — MINOR
- **Seen in:** 3-game-lod.
- **What's wrong:** Mild polygonal stepping on thigh and calf silhouettes and on the shoulder ridge at 8.9k tris. The normal map carries interior detail acceptably.
- **Fix:** Once forms 1/3/5 are corrected, move some loops from the torso interior to the leg and shoulder silhouettes.

## Comparisons made
| # | Comparison | Zoom/region | Matched framing + lighting? |
|---|---|---|---|
| 1 | 0-PRIMARY-m1 ref vs model | head/neck/upper traps | Yes (matched) |
| 2 | 0-PRIMARY-m2 ref vs model | shoulders, pecs, upper abs, armpits | Yes (matched) |
| 3 | 0-PRIMARY-m3 ref vs model | abs, navel, inguinal, crotch | Yes (matched) |
| 4 | 0-PRIMARY-m4 ref vs model | thighs, knees | Yes (matched) |
| 5 | 0-PRIMARY-m5 ref vs model | calves, ankles, feet front | Yes (matched) |
| 6 | 0-PRIMARY-m6 ref vs model | forearm, wrist, hand (side) | Yes (framing matched; hand pose differs, so pose ignored) |
| 7 | 1-front-vs-ref ref / model / overlay | full body front | Framing approximately matched; lighting not matched (model bright). Overlay used only for vertical/two-sided cues (armpit/under-arm red) |
| 8 | 2-views: Flow/Boxing vs model side/3/4/back | depth: chest, neck posture, glutes, calves | No (different pose and lighting; depth inference only) |
| 9 | 3-game-lod front/side/tq/back | game mesh read, faceting | No reference; game-distance read |
| 10 | 4-torso ref vs model front/3/4/back | torso forms, back | Approximately matched front crop; lighting not matched |
| 11 | 5-legs ref vs model front/3/4 | leg silhouettes | Approximately matched; lighting not matched |
| 12 | 6-hands-feet ref hand/feet vs model hand front/top, feet 3/4 | hand and toe close-up | Not matched (different angles) |
| 13 | 7-head ref front, ref Flow head vs model head side | head/neck depth | Not matched (side vs front) |
| 14 | 8-shoulders ref vs model front/3/4 | deltoid cap, armpit close-up | Front approximately matched, same side |
| 15 | 9-elbows ref vs model front/top | elbow/forearm close-up | Front approximately matched, same side |
| 16 | 10-knees ref vs model front/3/4 | knee close-up | Front approximately matched, same side |
| 17 | 11-face-palm ref face vs model face; model palm | face/chin close-up; palm | Face approximately matched; palm has no reference |
| 18 | parts.json key widths vs targets | deltoid span +10%, neck −10%, chin 3 cm high, hand 0.71 vs 0.66 heads | Numeric |

Close-ups of shoulders, hands, feet, face and joints (elbow, knee) were all compared. Items 1–3 are MAJOR, so the NOTHING SIGNIFICANT condition is not met.

**Verdict: SIGNIFICANT ISSUES REMAIN**
