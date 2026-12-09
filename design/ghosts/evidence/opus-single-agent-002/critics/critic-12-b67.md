Files opened: iter/b67/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 12 — b67 adversarial review (concept B male ghost base body)

Reviewer: independent adversarial critic (review only, no modelling).
Scale used for overlay estimates: the body is about 640 px tall in image 1, so 1 px ≈ 2.8 mm. The ~1 cm horizontal misregistration (≈ 3–4 px) is discounted: a limb with red on one side and blue on the other is treated as shift, not shape.

Overall: the b67 body reads as a male mannequin in T-pose and is clean, with no holes or floating parts. It does **not yet** read as the concept-B "heroic athlete". The legs are the biggest problem. The ref's quads sweep outward and the knee pinches in an S-curve; the model's legs are smooth tubes. Other weak spots: the shoulder/armpit junction, hands, feet and the forearm taper. Most torso detail exists, but it is muddy compared with the reference.

## Ranked mismatches

### 1. Thighs/knees: no outer-quad sweep; legs read tubular — MAJOR
- **Where:** 1 (front and overlay panels); 5 (REF legs vs MODEL legs front); 2 (MODEL 3/4).
- **What's wrong:** The overlay shows a **blue band along the outer thigh on both legs**, from hip to knee. On the image-left leg it is blue even though the shift runs the other way there (the calf below is red), so it is real. Estimated deficit: **about 1.5–2.5 cm per side at mid-thigh**. In the reference, the vastus lateralis swells out below the hip and then cuts in hard at the knee, giving a strong S-curve on the outer silhouette (5, REF). The model's outer thigh line is almost straight from hip to knee and tapers evenly. Thighs, knee and calf merge into one tapered tube. Hip-to-knee is a major part of the "heroic" read at gameplay distance.
- **Fix:** Push the lateral quad outward by about 2 cm at roughly 55–65 % of thigh height (z ≈ 0.62–0.66). Pinch the knee ring inward by about 1 cm on the lateral side to recreate the S-curve. Make the vastus medialis teardrop larger and lower, sitting just above and medial to the knee (z ≈ 0.50–0.53).

### 2. Knee "knob" artifact and weak knee structure — MODERATE
- **Where:** 10 (MODEL knee front, MODEL knee 3/4); 5 (MODEL legs front, both knees).
- **What's wrong:** A small, separate round lump sits on the inner knee with a dark dimple under it. It looks pasted on, like a doorknob, rather than a vastus-medialis teardrop over a patella. The reference knee (10, REF) has a large diagonal medial teardrop, a broad patella plane and a clear lateral pinch. The model's lump also shows in the 3/4 views as a bead under the thigh mass (10, 3/4).
- **Fix:** Replace the round bump with an elongated teardrop about 2× the current size, angled down and inward. Add a flatter patella plane below it. Remove the dark dimple under the knob.

### 3. Armpit webbing and lat lump — MODERATE
- **Where:** 1 (overlay: red triangle under the image-left arm, red strip along the underside of the image-right upper arm); 4 (MODEL torso back); 8 (MODEL shoulder front).
- **What's wrong:** The model has extra skin where the reference has a deep armpit hollow: the upper-arm underside joins the chest/lat in a smooth web. In the reference (8, REF), the pec tucks under the arm with a sharp, dark crease. From the back (4), the lat bulges out below the arm like a separate side lump, while the armpit stays filled.
- **Fix:** Raise the armpit apex by about 1.5–2 cm and cut a deeper crease between the arm and the pec/lat. Slim the upper-arm underside near the torso. Blend the lat bulge so it sweeps from the armpit down to the waist instead of bulging under the arm.

### 4. Hands: sausage fingers, unopposed thumb, paddle profile — MODERATE
- **Where:** 6 (REF hand vs MODEL hand front and top); 11 (MODEL hand palm).
- **What's wrong:** The fingers are evenly thick, round-tipped tubes with no knuckles and no taper, gapped right down to the palm. They look like a rubber glove. In the top view, finger lengths are too uniform. The thumb comes out near the wrist and splays about 45° like a fifth finger. In the palm view it hooks up like a claw instead of sitting forward and opposed, as in the reference (6, REF). From the front, the hand is a flat slab with a step at the wrist where the back of the hand rises above the forearm. The reference shows a relaxed hand with a thick thenar pad and a thumb that wraps the curl. (A pointing or curled pose is not required for a T-pose base, but this anatomy will show when the hand is posed.)
- **Fix:** Taper each finger about 20 % toward the tip and add knuckle rings. Make the middle finger longest, the ring finger about equal to the index, and the pinky about 75 % of the middle. Move the thumb root up the palm toward the index knuckle, rotate it about 40–60° toward the palm (opposed) and thicken the thenar pad. Smooth the wrist-to-back-of-hand step.

### 5. Feet/toes: bead toes, flat foot, thick ankle — MODERATE
- **Where:** 6 (REF feet vs MODEL feet 3/4); 5 (MODEL legs front); 1 (overlay: red around both feet).
- **What's wrong:** The toes are five tiny, same-size beads in a straight row at the end of a long, flat foot, like a comb. In the reference (6, REF), the big toe is clearly bigger and the toe tips fall in a sloped line, with a thick ball of the foot. The overlay shows the model's feet spreading past the reference footprint (red on both feet), so they read longer and wider. The ankle runs almost straight from shin into foot with no malleolus bump or narrowing (5). The image-right foot in 5 has a dark dent at the inner instep that looks like a crease or displacement artifact.
- **Fix:** Make the big toe about 1.6× the width of the others. Grade toe lengths and slope the tip line back toward the little toe. Shorten the foot by about 5 % and narrow the forefoot by about 1 cm. Narrow the ankle by about 0.8–1 cm and add malleolus bumps (inner higher than outer). Inspect and remove the instep dent.

### 6. Forearm/elbow: lumpy tube with no club-shaped taper — MODERATE
- **Where:** 9 (REF elbow/forearm vs MODEL elbow front and top); 1 (model arms).
- **What's wrong:** In the reference (9, REF), the forearm is club-shaped: the brachioradialis/extensor mass is widest just past the elbow and then tapers firmly to a slim wrist. The model forearm is an almost even cylinder. Its top-view silhouette is wavy, with two small humps that read as lumps rather than anatomy, and the front shading is a dark blotch with no structure. The biceps-to-forearm notch at the elbow is also missing.
- **Fix:** Add about 1 cm of radius to the upper-forearm bulge in the first third past the elbow. Taper the wrist by about 0.8 cm. Merge the two top humps into one smooth bulge. Add a slight inner-elbow pinch.

### 7. Shoulder complex: deltoid not a distinct cap; trap/neck mass light; span reads wide — MODERATE
- **Where:** 8 (REF vs MODEL shoulder front, 3/4); 1 (front); parts.json (`deltoid_span` 0.658 m actual vs 0.595 m target, +10.6 %).
- **What's wrong:** In the reference, the deltoid is a high, round cap, separated from the pec by a groove, with an insertion notch where it meets the biceps. The model has a soft bump on top of a long, sloping shoulder line, with no pec-deltoid groove and no clear insertion step. The overlay shows a thin red rim along the top of both arms, so the model's arms sit slightly high or thick. parts.json puts the deltoid span about 6 cm over target. The model's traps are lower and lighter, so the neck reads longer and thinner (neck 0.122 m vs 0.128 m target; blue at the neck-to-trap junction in the overlay).
- **Fix:** Pull the outer deltoid in by about 2–3 cm per side and round the cap so it is higher. Carve a pec-deltoid groove and a deltoid insertion notch about a third of the way down the upper arm. Raise the traps about 1 cm at mid-slope and widen the neck base slightly.

### 8. Abs: muddy, blotchy blocks; no obliques or V-line — MODERATE
- **Where:** 4 (REF torso vs MODEL torso front and 3/4); 3 (GAME front).
- **What's wrong:** The six-pack is dark, uneven blotches packed into a narrow central strip, with heavy noise and irregular block edges. It looks melted rather than crisp. In the reference, the blocks are broader and cleaner and lie under a smooth skin plane. The reference also shows an oblique edge along the flank and a clear inguinal V into the groin. The model's lower belly is smooth and slightly puffy, with no V-line. On the game LOD (3, front), the normal map keeps the blotches but loses the clean edges.
- **Fix:** Widen the ab blocks by about 15–20 % and make their grooves shallower and more even. Add oblique ridges at the flanks and inguinal V-lines from the iliac crest toward the pubis. Reduce the noise in the ab displacement.

### 9. Back/lats: flat and featureless; weak V from behind — MODERATE (inferred anatomy)
- **Where:** 4 (MODEL torso back); 2 (MODEL back); 3 (GAME back).
- **What's wrong:** There is a spine groove and a faint scapula shape, but no trap diamond, no infraspinatus/teres masses and no lat edge sweeping into the waist. From behind, the torso is a broad slab that narrows only slightly, so it reads as a different, softer character than the hero front. The Flow and Boxing poses imply a dense, muscular back.
- **Fix:** Add a trap diamond (neck down to mid-back) and scapula/teres masses. Add lat edges that sweep from the armpit down to the waist, giving about 2–3 cm more taper from behind.

### 10. Head: lower face too wide, chin blunt; neck lacks SCM — MINOR→MODERATE
- **Where:** 11 (REF face vs MODEL face front); 7 (REF head front and Flow vs MODEL head side).
- **What's wrong:** The reference head is a tall, narrow egg that tapers to a fairly pointed chin, with flat, slightly concave cheek planes. The model's cranium is slightly broader and shorter, the cheeks/jaw are fuller and the chin is rounder and blunter. parts.json gives a head width of 0.70 heads vs 0.61 target. That figure includes the ears, so the true skull excess is smaller, but it shows visually. The ears are small, flat tabs; the reference ears are slightly larger with a visible rim. The neck is a smooth cylinder: in the reference (7), sternocleidomastoid cords form a V to the sternal notch. In side view (7, MODEL head side), the chin overhangs a deep throat notch and the face plane slopes back, giving a mannequin or alien profile.
- **Fix:** Narrow the lower third of the head by about 6–8 % and taper it to a narrower chin. Lengthen the cranium by about 3 %. Fill the under-chin notch slightly. Add soft SCM cords on the neck. Enlarge the ears by about 15 % and add a rim.

### 11. Pecs: upper pec and clavicle flat; outer edge blends into arm — MINOR→MODERATE
- **Where:** 4 (REF vs MODEL torso front); 8 (MODEL shoulder 3/4).
- **What's wrong:** The lower pec border is present and reads well. Above it, the upper pec is flat, and there is a smeared horizontal shadow under the clavicle. In the reference, the pec is a full, squared slab that rises to the clavicle and wraps into the deltoid along a visible edge. On the model, the outer pec melts into the arm (linked to items 3 and 7).
- **Fix:** Fill the upper (clavicular) pec by about 0.5–1 cm and define the clavicle line. Give the pec's outer edge a clear border where it tucks under the deltoid.

### 12. Calves: inner calf curve too weak in front silhouette — MINOR
- **Where:** 5 (REF vs MODEL legs front); 1 (overlay).
- **What's wrong:** The overlay bands on the calves are mostly explained by the shift. In the reference, though, the inner gastrocnemius curve is pronounced and the lower leg is diamond-shaped; the model's lower leg is straighter. The 3/4 views (2, 10) show reasonable calf depth from behind.
- **Fix:** Add about 0.5–0.8 cm to the medial calf bulge at z ≈ 0.36–0.40.

### 13. Game LOD faceting at joints — MINOR
- **Where:** 3 (GAME side and 3/4).
- **What's wrong:** On the 8.9k mesh, the profile of the back of the knee, the calf and the ankle shows visible angular kinks. The elbow underside and the shoulder line are slightly polygonal. This is acceptable for the budget, but noticeable in silhouette.
- **Fix:** Move spare triangles to the knee, ankle and elbow rings, or use extra edge loops only at the silhouette-critical joints.

### 14. Crotch/inner-thigh gap starts slightly low — MINOR
- **Where:** 1 (overlay: red sliver at the top of the thigh gap).
- **What's wrong:** The model fills a few millimetres where the reference's inner-thigh gap opens.
- **Fix:** Raise the start of the gap by about 0.5–1 cm.

### 15. Arm length slightly short — MINOR
- **Where:** parts.json (0.604 m vs 0.62 m target; wrist x 0.645 vs 0.67).
- **What's wrong:** The arm is about 2.5 % short. This cannot be confirmed visually, because the reference hands are cut off at the frame edge in image 1.
- **Fix:** Lengthen the forearm by about 1.5 cm.

### Checked and acceptable
- Overall height (1.809 m vs 1.805 m) and head count (6.9).
- Chest and waist widths (0.378 / 0.283 m vs 0.375 / 0.287 m) and front V-taper.
- Glute volume and gluteal fold from the back.
- Watertightness: no holes, floating parts or torn joints are visible in any view.

## Comparisons made

| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | Concept-B T-pose front | High mesh front, plus red/blue silhouette overlay | Full body |
| 2 | Concept-B Flow and Boxing (posed, for depth) | High side, 3/4, back | Full body |
| 3 | Concept-B T-pose front and Flow (from memory of panels 1/2) | Game LOD front, side, 3/4, back | Full body |
| 4 | Ref torso crop | Model torso front, 3/4, back | Region |
| 5 | Ref legs crop | Model legs front, 3/4 | Region |
| 6 | Ref hand (front) | Model hand front, top | Close-up |
| 7 | Ref feet | Model feet 3/4 | Close-up |
| 8 | Ref head/neck front, Ref head (Flow) | Model head side | Close-up |
| 9 | Ref shoulder (front, same side) | Model shoulder front, 3/4 | Close-up |
| 10 | Ref elbow/forearm | Model elbow front, top | Close-up |
| 11 | Ref knee | Model knee front, 3/4 | Close-up |
| 12 | Ref face front | Model face front | Close-up |
| 13 | Ref hand (front) | Model palm (bottom) | Close-up |
| 14 | parts.json targets | parts.json actuals (widths, span, head, arm length) | Numeric |

## Verdict

SIGNIFICANT ISSUES REMAIN
