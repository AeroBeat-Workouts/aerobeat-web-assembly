Files opened: iter/b58/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 10 — iteration b58 vs concept B (adversarial, independent)

The model is not finished. The full-body front silhouette is close to the reference. The overlay in image 1 shows red on one side and blue on the other. That pattern means the image is shifted sideways, so I ignored those one-sided bands. The remaining problems are mostly in **shape quality and anatomy**. The most visible problems are the hands, forearms, head/jaw, ankles, toes and chest. The back is also too plain.

## Ranked mismatches

### 1. Hands: fingers spread like a comb, thumb not opposed, flat paddle — MAJOR
- **Where:** image 6, panels "MODEL hand front" and "MODEL hand top"; image 11, panel "MODEL hand palm (bottom)"; image 3 front (game LOD).
- **What's wrong:** From above, five straight sausage fingers come off the palm in parallel, like a fork or rake. They are evenly spaced, with deep gaps cut almost to the palm. The thumb points the same way as the fingers and sits in the same plane. It has no thenar mass (the thumb muscle at the base) and no opposition. From the front, the hand is a thin, flat blade after a pinched wrist, like a duck bill or flipper. The reference hand is a solid hand with a bulky palm, a thick thumb that hangs lower than the fingers, and knuckle structure. In this rhythm game the hands hold sabers or gloves and are the focus of play. This hand will not read as a grip.
- **Fix direction:** Rotate the thumb root about 35–45° toward the palm and about 30° down from the palm plane. Add a thenar pad about 1.5–2 cm deep. Close the finger gaps to slight separations about 2–3 mm deep that start at the knuckle ring, not the palm. Add a knuckle arch so the middle finger stands highest. Make the palm about 20–30% thicker toward the wrist so the wrist-to-hand step goes away.

### 2. Forearm/elbow: lumpy "balloon animal" shape; forearm too short and hand too long — MODERATE
- **Where:** image 9, panels "MODEL elbow front" and "MODEL elbow top"; parts.json (forearm 0.56 heads vs target 0.64; hand 0.73 vs 0.66).
- **What's wrong:** From the top, the arm swells, pinches, swells and pinches again. The two pinches are at the elbow and mid-forearm, which looks like linked sausages. The reference forearm is shaped like a bowling pin: a big brachioradialis bulge just past the elbow, then one smooth taper to a slim wrist. The model forearm stays thick almost to the wrist and then drops off abruptly. The arm proportions also shift length from the forearm into the hand.
- **Fix:** Remove the mid-forearm pinch. Put the widest point of the forearm about 3–4 cm past the elbow ring and taper it in a straight line to the wrist. Soften the elbow-ring constriction by about 30%. Move the wrist ring about 2 cm outward along X and shorten the hand to match, so the forearm is about 0.64 heads and the hand about 0.66 heads.

### 3. Head/jaw/neck: lower head too wide, face plane flat, chin blends into the neck, ears too low and small — MODERATE
- **Where:** image 11, panel "REF face (front)" vs "MODEL face front"; image 7, panel "MODEL head side"; parts.json (head width 0.176 m = 0.67 heads vs target 0.61).
- **What's wrong:**
  - **Head shape:** The reference is an egg with the narrow end down. It narrows steadily to a rounded chin, with a clear shadow under the chin and a neck about 60% of the head width. The model's lower head is squared and wide, with jaw corners. The chin flows into a neck that looks nearly as wide as the jaw, so the head reads as a rounded rectangle or a thumb.
  - **Side profile:** The face is an almost vertical flat plane. The jaw ends in a hard shelf and a deep undercut, and the occiput (back of the skull) is large. The neck leans forward noticeably.
  - **Ears:** The model's ears sit about 62–79% of the way down the head. In the reference they sit about 42–65% down. They are also shorter and rounder than the reference's tall, narrow tabs.
- **Fix:** Narrow the head by about 1.5 cm at the jaw ring and lower face. Pull the chin into a rounded point and add about 1 cm of undercut where the chin meets the neck, seen from the front. Round the face plane from the side by moving the mid-face ring forward about 0.5–1 cm and the jaw corners back. Move the ears up about 2.5–3 cm and make them about 30% taller and narrower.

### 4. Pecs/chest are too weak compared with the heroic reference — MODERATE
- **Where:** image 4, panel "REF torso" vs "MODEL torso front"; image 1, panels 1 and 2.
- **What's wrong:** The reference pecs are large, square slabs. They have a hard, dark lower edge, a clear sternal split and a deltopectoral groove separating them from the deltoid. The model pecs are soft, lower-contrast mounds whose lower edge fades into the ribcage. The pec/deltoid boundary barely shows, and the top of the chest is flat under the clavicles. At gameplay distance the chest reads as average rather than heroic.
- **Fix:** Increase the pec displacement about 30–50%, mostly in the lower outer third. Sharpen the lower border so it falls off in about 1 cm instead of about 3 cm. Add a shallow deltopectoral groove and give the upper pec more fullness under the clavicle.

### 5. Ankles: a ring-shaped step or bump where shin meets foot — MODERATE
- **Where:** image 5, panel "MODEL legs front" (both ankles, inner side); image 3, panel "GAME mesh front"; image 6, panel "MODEL feet 3/4".
- **What's wrong:** Both ankles have a horizontal ledge, like a sock line, with a small bulge above it. It is visible even on the game LOD from the front. The reference ankle tapers smoothly into the instep and shows only the malleolus bumps (the ankle bones on each side).
- **Fix:** Relax the ankle loop and nearby displacement so the shin-to-instep curve is continuous. Add separate small malleolus bumps: the inner one higher, the outer one lower.

### 6. Toes: pointed, claw-like and all the same — MODERATE
- **Where:** image 6, panel "REF feet" vs "MODEL feet 3/4"; image 5, panel "MODEL legs front".
- **What's wrong:** In close-up, the five toes taper to sharp points, like talons or fangs, with deep, even gaps between them. In the reference the toes are plump and rounded, and the big toe is clearly larger and set apart. From the front the forefoot is a flat, wide slab with a row of small same-sized bumps, and the instep is low.
- **Fix:** Round the toe tips into blunt, ball-ended shapes. Make the big toe about 1.6× the width of the others and give it a slightly wider gap. Make the gaps between the smaller toes shallower. Raise the instep about 1 cm.

### 7. Shoulder/armpit: deltoid not separated, armpit webbed, no biceps — MODERATE
- **Where:** image 8, panel "REF shoulder" vs "MODEL shoulder front"; image 1 overlay (red wedge under the arm on the character's right); image 4, panel "MODEL torso 3/4".
- **What's wrong:** In the reference the deltoid is a distinct cap with an insertion notch. A tight, deep armpit hollow is framed by the pec tendon and the lat. The upper arm shows biceps/triceps mass. In the model the deltoid flows into the arm with only a soft step. The underside of the arm joins the torso in a long, shallow curve, like a web, so the armpit sits low and full. The upper arm is a plain cylinder with no biceps bulge.
- **Fix:** Raise and tighten the armpit socket by about 2 cm. Deepen the armpit hollow and the line between the posterior deltoid and triceps. Add a biceps bulge on the front of mid-upper-arm, about 1–1.5 cm. Sharpen the deltoid insertion notch.

### 8. Abs and obliques: deep central slot, bar-like segments, no V-line — MODERATE
- **Where:** image 4, panel "REF torso" vs "MODEL torso front"; image 1, panel 2.
- **What's wrong:** The model has a deep linea alba groove (the center line of the abs) running down to and past the navel, like a slot. The abs read as narrow, high-contrast bars, almost an 8-pack. The reference abs are a broad, soft 6-pack with a shallow center line that disappears below the navel. The reference also shows obliques that flow into an iliac/inguinal V-line (the "Apollo's belt" toward the groin). The model has almost none of that, and its lower belly is plain.
- **Fix:** Make the groove about 50% shallower below the navel and stop it there. Widen the ab blocks and make the segment grooves softer. Add an oblique bulge over the hip crest and a diagonal V-groove from the hip crest toward the pubis.

### 9. Calves: lumpy knob on the inner calf; weak calf in side view — MODERATE
- **Where:** image 10, panel "MODEL knee 3/4" (left leg, inner calf); image 5, panel "MODEL legs 3/4"; image 2, panel "MODEL side"; Flow and Boxing references for depth.
- **What's wrong:** In 3/4 view the inner calf has an abrupt, rounded knob just below the knee that looks stuck on. Above and below it the lower leg is almost straight. In side view the back of the calf projects only slightly. The concept-B posed images show heavy, diamond-shaped calves with the outer head visible from the front.
- **Fix:** Spread the gastrocnemius displacement over a longer falloff, about 12 cm instead of about 6 cm. Move about 1 cm more volume to the back and about 0.5 cm to the outer head. Keep the inner head slightly lower than the outer head.

### 10. Back is a smooth, featureless slab — MODERATE
- **Where:** image 4, panel "MODEL torso back"; image 2, panel "MODEL back"; image 3, panel "GAME mesh back".
- **What's wrong:** The back shows only a spine groove and faint shoulder-blade shading. It has no lat sweep under the armpits, no teres/infraspinatus masses and no erector columns at the lower back. The V-taper reads weaker from behind than from the front. This is inferred anatomy, but it does not match the "athletic heroic" brief.
- **Fix:** Add lat flare about 1.5 cm wider just below the armpit, fading out toward the waist. Add scapula, teres and infraspinatus bulges and paired erector ridges either side of the lumbar groove. These can mostly go in the normal map.

### 11. Knees: patella reads as a dent; vastus medialis is soft — MINOR/MODERATE
- **Where:** image 10, panel "REF knee" vs "MODEL knee front"; image 5, panel "MODEL legs front".
- **What's wrong:** The model knee is a small bump with a dark hollow under it, like a pit. The vastus medialis teardrop (the inner quad muscle above the knee) is small. The reference has a strong teardrop above and inside the knee, plus a defined patella block with soft hollows on each side.
- **Fix:** Fill the hollow below the patella. Make the patella a raised rounded rectangle about 0.5 cm proud. Enlarge the teardrop about 30% and move it about 2 cm higher and further inward.

### 12. Traps too high; neck looks short — MINOR/MODERATE
- **Where:** image 1, panel 2; image 4, panel "MODEL torso front"; image 11, panel "MODEL face front".
- **What's wrong:** The trap mass climbs high toward the jaw, so less neck shows than in the reference. The reference has a clear neck column with sternocleidomastoid lines in a V. The model neck/trap zone is 0.239 m wide (parts.json).
- **Fix:** Lower the trap peak about 1–1.5 cm near the neck and add a faint sternocleidomastoid V on the front of the neck.

### 13. Quads are tube-like — MINOR
- **Where:** image 5, panel "REF legs" vs "MODEL legs front".
- **What's wrong:** The reference vastus lateralis (outer quad) sweeps outward hard in the upper-middle thigh. The model thigh is more uniform, and a central shading line suggests separations that are not in the reference.
- **Fix:** Add about 0.5–1 cm to the outer quad around z 0.60–0.68 and soften the central groove.

### 14. Game LOD shows facets on the shoulder and arm outline — MINOR
- **Where:** image 3, panel "GAME mesh front" (tops of the deltoids and upper arms) and panel "GAME mesh tq".
- **What's wrong:** There are visible straight segments along the top of the shoulders and arms. The pecs and abs read weaker than on the high mesh.
- **Fix:** Spend some of the remaining ~1k triangles on an extra loop around the deltoid and upper arm.

### 15. Crotch and inner-thigh fill — MINOR
- **Where:** image 1 overlay (small red notch between the thighs at the crotch).
- **What's wrong:** The model fills a little of the reference gap between the thighs, so the crotch looks slightly low or full.
- **Fix:** Raise the crotch pole about 1 cm or slim the top of the inner thighs.

### 16. Glutes are round "bubbles" — MINOR
- **Where:** image 3, panel "GAME mesh back"; image 2, panel "MODEL back".
- **What's wrong:** Each glute is a separate round ball with a deep cleft, sitting slightly low. Athletic glutes are squarer at the top and blend into the hips.
- **Fix:** Flatten the upper glute, move the mass about 1 cm higher, and let it blend into the hip and tensor fasciae latae area at the side.

### 17. The measured shoulder width does not match the target — MINOR (no visible effect)
- **Where:** parts.json: deltoid span 0.658 m vs target 0.595 m, about 10% wider. Arm length is 0.607 m vs 0.62 m.
- **What's wrong:** The image 1 overlay shows no matching widening at the shoulders, so the measurement probably includes trap and deltoid bleed, as the parts note says. Either fix the measurement or confirm the actual span so the manifest stays trustworthy.

## Comparisons made
| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | T-pose front (image 1, panel 1) | Front render plus the overlay (image 1, panels 2–3) | full body |
| 2 | concept-B Flow and Boxing (image 2) | Model side, 3/4 and back (image 2) | full body |
| 3 | T-pose front / concept B (images 1–2) | Game LOD front, side, 3/4 and back (image 3) | full body |
| 4 | REF torso (image 4) | Model torso front, 3/4 and back (image 4) | region |
| 5 | REF legs (image 5) | Model legs front and 3/4 (image 5) | region |
| 6 | REF hand front (image 6) | Model hand front and top (image 6) | close-up |
| 7 | REF hand (image 6) | Model hand palm (image 11) | close-up |
| 8 | REF feet (image 6) | Model feet 3/4 (image 6) | close-up |
| 9 | REF head/neck front and REF head from Flow (image 7) | Model head side (image 7) | close-up |
| 10 | REF face front (image 11) | Model face front (image 11) | close-up |
| 11 | REF shoulder front (image 8) | Model shoulder front and 3/4 (image 8) | close-up |
| 12 | REF elbow/forearm front (image 9) | Model elbow front and top (image 9) | close-up |
| 13 | REF knee front (image 10) | Model knee front and 3/4 (image 10) | close-up |
| 14 | parts.json targets | parts.json actuals (widths, segment lengths) | numeric |

Verdict: SIGNIFICANT ISSUES REMAIN
