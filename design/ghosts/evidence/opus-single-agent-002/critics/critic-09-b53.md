Files opened: iter/b53/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 09 — iteration b53 vs concept B (adversarial)

Scope: high-res renders + 8.9k-tri game LOD with baked normal map. Reference cyan lines, colour, lighting and grain ignored. The ~1 cm horizontal misregistration in the overlay is accounted for: I only call silhouette errors where both sides agree or where a non-overlay view confirms them.

## Ranked mismatches (most visual impact first)

### 1. Torso silhouette: weak V-taper, lats bulge low ("barrel / love-handle" outline), shoulders droop — **MAJOR**
- **Where:** 1 (model front, overlay), 3 (game front and back), 2 (model back), 4 (model torso front and back).
- **What is wrong:** In the reference the torso is widest at the armpit/upper lats, then runs in a fairly straight line down to a narrow waist. The model's side contour narrows just under the armpit, swells outward again at mid-rib/lower-lat height (about z 1.12–1.20), then pinches at the waist. This is clearest in the game back view (3, panel 4) and the model back view (2): the torso reads as an hourglass or love-handles, not a V. The overlay (1) has a blue band (reference only) along both upper flanks under the armpits, so the upper lat flare is missing on both sides, not just shifted. Low, sloping traps and shoulders (#4) make the V weaker still.
- **Fix:** Move the widest lat point up to just below the armpit (about z 1.25–1.30) and widen it there by about 1–1.5 cm per side. Pull the mid-rib bulge in by about 1 cm per side so the line from armpit to waist is straight or slightly concave. Keep waist ≈0.28 m.

### 2. Feet: wide flat slabs with claw-like spiky toes — **MAJOR** (looks broken in close-up; reads as flippers at gameplay distance)
- **Where:** 6 (model feet 3/4 vs reference feet), 5 (model legs front, 3/4), 1 (overlay feet), 3 (game front/tq).
- **What is wrong:** In 3/4 view (6) the toes are five separated, pointed, downward-curving spikes, like talons. The reference has rounded, plump toes, a larger big toe, and a soft toe line. From the front (5, 1) the forefoot is a wide, flat, featureless plate with tiny beads at its tip. There is no arch, no visible ankle bones and no instep rise. The overlay shows red (model only) around both feet, so the feet are too large and wide. Part of this is the 20° yaw, but the slab look is a separate problem.
- **Fix:** Round off the toe tips (blunt capsules, no points). Make the big toe about 1.5× the others and separate it with a groove. Shorten the lesser toes and arrange them in a descending arc. Narrow the forefoot by about 10–15%. Raise the instep and add a medial arch plus slight inner and outer ankle-bone bumps.

### 3. Pecs: hard, horizontal, deeply undercut lower edge (black shelf) and thin upper/outer pec — **MAJOR**
- **Where:** 4 (model torso front vs reference torso), 3 (game front: visible at full-body scale), 8 (model shoulder 3/4), 1 (model front).
- **What is wrong:** The pec lower border is a near-horizontal cut with a black cave of shadow under the middle of the chest. It reads as a ledge or a dark bar even on the game LOD at full-body scale. In the reference the lower edge is a soft curve that rises diagonally toward the armpit and the shadow is gentle. The upper and outer pec is flat, and the pec does not sweep up and under the deltoid. There is no front armpit fold, so the chest looks stuck on.
- **Fix:** Tilt the lower border so it rises about 3–4 cm from the sternum to the armpit. Reduce undercut depth by about 50% and soften the falloff. Add upper-pec volume (about +0.5–0.8 cm projection near the collarbone) and a tapered pec-to-arm insertion that tucks under the deltoid.

### 4. Shoulders/deltoids: no rounded cap, deltoid sits as a bump on top of the arm, low shoulder line, span about 10% over target — **MODERATE**
- **Where:** 8 (reference shoulder vs model shoulder front/3/4), 1 (overlay: blue above both shoulder/trap lines), 4, 3 (game front: angular shoulder kinks), parts.json (deltoid span 0.658 vs target 0.595 m).
- **What is wrong:** The reference deltoid is a large round ball that wraps the shoulder from front to side to back, with a clear groove against the pec and a V notch into the arm. On the model the deltoid is a low hump along the top of the arm with a step or ridge where it ends (8 front). It does not wrap forward, there is no groove against the pec, and there is no insertion notch. The trap-to-delt line sits about 1–1.5 cm lower than the reference (blue band above the shoulders on both sides in 1), so the figure looks droopy. The span is still too wide, because width has gone sideways instead of up and round.
- **Fix:** Raise the top of the deltoid and trap line by about 1–1.5 cm. Make the deltoid a rounded cap that reaches forward over the shoulder joint. Cut a groove between pec and deltoid and add an insertion notch at about x 0.385. Bring the outer span back toward 0.60–0.62 m.

### 5. Hands: mitten palm, parallel sausage fingers, thumb not opposed and starting too far out — **MODERATE** (hands are prominent in a webcam boxing/flow game)
- **Where:** 6 (reference hand vs model hand front/top), 11 (model palm bottom).
- **What is wrong:** The palm is a rectangular block. The four fingers come out of a straight, squared edge as equal-thickness tubes, nearly equal in length and evenly fanned. They have no knuckle bumps and do not taper. The thumb is just a fifth parallel finger on the side. It starts near the knuckle line instead of at the base of the palm by the wrist, has no thumb pad (thenar mass) and is not angled about 30–45° forward or opposed. In front view (6 panel 2) the hand is a thin paddle.
- **Fix:** Move the thumb root back to the wrist side of the palm and angle it forward and down, with a fleshy pad at its base. Taper the fingers. Make the middle finger longest and the little finger clearly shorter, and arc the knuckles. Add slight knuckle bumps and a soft finger curl.

### 6. Side profile: flat chest, hunched upper back, forward neck, small belly, kink at the lower back — **MODERATE**
- **Where:** 2 (model side vs Flow/Boxing for depth), 3 (game side), 7 (model head side).
- **What is wrong:** In side view the front torso line is nearly straight, with almost no pec projection. The reference Flow/Boxing images show a deep, barrel-fronted chest. The upper back bulges out at shoulder-blade level and the neck leans forward from it, so the figure looks hunched. The lower belly pushes slightly forward. On the game LOD there is a sharp corner at the lower back, at the top of the glutes (3 side, about the z 0.95 level), which looks faceted or broken.
- **Fix:** Add about 1.5–2 cm of front chest depth at pec height. Reduce upper-back projection by about 1 cm. Stand the neck upright (#7). Flatten the lower belly slightly. Smooth the curve from the lumbar area into the glutes and add an edge loop there on the game mesh.

### 7. Head: too wide, boxy cranium, short broad chin, weak jaw undercut; face tilts up in side view — **MODERATE**
- **Where:** 11 (reference face front vs model face front), 7 (reference head/Flow head vs model head side), parts.json (width 0.67 heads vs target 0.61).
- **What is wrong:** The reference is a narrow, tall egg: widest at the temples, then a long smooth taper to a slim, slightly pointed chin. The model's cranium is wider and flatter-topped, the cheeks are fuller and the chin ends broad and blunt. Seen from the front it is closer to a light bulb than an egg. In side view the chin barely projects past the neck and there is little jaw undercut, so the face plane tilts back and the neck slopes forward like a ramp.
- **Fix:** Narrow the head about 8–10% (to ≈0.16 m) and taper the lower face more toward the chin. Raise the crown curvature slightly. Push the chin forward and down about 0.5–1 cm with a clear underside shadow. Rotate the head about 5–8° chin-down so the neck stands vertical.

### 8. Armpit webbing; arms hang slightly low — **MODERATE**
- **Where:** 1 (overlay: red under the image-left armpit and along the underside of the image-right forearm), 4 (model torso front), 8 (model shoulder front).
- **What is wrong:** The reference shows a clean armpit hollow where the arm separates from the lat. On the model the underside of the arm merges into the torso lower and further out, like a web. The arm underside also sits lower than the reference along much of its length, so the arms read as drooping rather than level in the T-pose.
- **Fix:** Pull the armpit socket up about 1 cm and carve a back-of-armpit fold (lat/teres) and a front fold (pec). Make the arm axis level and lift the underside of the forearm by about 0.5–1 cm.

### 9. Upper legs: thigh mass sits low and medial, little outer sweep — **MODERATE**
- **Where:** 5 (reference legs vs model legs front), 1 (model front), 3 (game front).
- **What is wrong:** The reference quads are biggest in the upper and middle thigh, with a strong outer sweep just below the hip and a teardrop above the inner knee. The model's thigh is fairly straight at the top and puts most of its bulk into a low inner bulge just above the knee. The front read is "knock-kneed" rather than "big sweeping quads". The crotch gap is also partly filled (overlay red at the crotch).
- **Fix:** Add about 1 cm per side of outer-thigh sweep at z 0.62–0.70. Shrink the low inner bulge by about 30% and reshape it into a smaller teardrop. Raise or cut in the crotch slightly so the thigh gap matches the reference.

### 10. Knees and calves: pinched knee lump, round knob on the inner calf, lower leg tube-like from the front — **MODERATE**
- **Where:** 10 (reference knee vs model knee front/3/4), 5 (model legs 3/4), 3 (game side: knee corner).
- **What is wrong:** The model kneecap is a horizontal ridge with a dark pinch under it (10 front). It reads as a crease or bump, not the reference's smooth kneecap. The inner calf head is a separate golf-ball knob (5 3/4, 10 3/4). The reference calf is a smooth diamond that bulges on both the inner and outer side. From the front the model's lower leg is a straight tube with a weak outer calf. The game side view also shows a small faceted corner at the front of the knee.
- **Fix:** Soften the kneecap into an oval and remove the shadow pinch. Blend the inner calf knob into a longer, smoother calf belly. Add about 0.5–1 cm of outer calf so the front silhouette shows the calf diamond.

### 11. Forearm and elbow: segmented, lumpy outline; weak biceps — **MODERATE**
- **Where:** 9 (reference elbow/forearm vs model elbow front/top), 3 (game tq).
- **What is wrong:** The reference forearm is one smooth bulge near the elbow tapering to a slim wrist. In top view (9 panel 3) the model has three wavy bulges, like sausage links. The front view has an uneven, lumpy lower edge. The upper arm has no clear biceps peak.
- **Fix:** Merge the bumps into one forearm mass about 1/3 of the way down from the elbow with a steady taper to the wrist. Add a front biceps bulge of about 0.5–0.8 cm.

### 12. Back musculature is almost featureless — **MODERATE** (inferred anatomy, but the back is seen in-game)
- **Where:** 4 (model torso back), 2 (model back), 3 (game back).
- **What is wrong:** There is only a spine groove and a faint shoulder-blade hint. The upper back has no trap diamond, there are no infraspinatus/teres masses, there is no clear lat edge and no lower-back muscle columns. This does not match the heroic definition of the front.
- **Fix:** Add trap diamond, shoulder-blade borders with infraspinatus and teres, a lat edge from armpit to waist (ties in with #1) and two lower-back muscle columns.

### 13. Abs, obliques and pelvis: soft six-pack, no external oblique or Adonis/iliac line — **MINOR**
- **Where:** 4 (reference torso vs model torso front), 1.
- **What is wrong:** The six-pack and centre groove exist but look smeared. The reference has crisper blocks, an oblique mass above the hip and a V line into the groin. The model's flank goes straight into the hip with no oblique or iliac-crest form.
- **Fix:** Sharpen the ab grooves in the high mesh/normal bake. Add an oblique bulge above the iliac crest and a shallow groin V line.

### 14. Ears too big and too prominent — **MINOR**
- **Where:** 11 (face front), 7 (head side).
- **What is wrong:** The ears stick out sideways more than the reference and read as thick rounded blobs in side view. The reference ears are small, flat and close to the head.
- **Fix:** Scale the ears to about 80% and reduce side protrusion by about 30–40%. Add a slight inner hollow.

### 15. Game-LOD faceting — **MINOR**
- **Where:** 3 (game front shoulders; side at lower back and knee).
- **What is wrong:** Polygon corners show along the trap/shoulder top line, the lower back and the front of the knee.
- **Fix:** Spend a few hundred of the remaining ~1.1k triangles on edge loops at the shoulder top, lumbar/glute and knee.

### 16. Arm slightly short — **MINOR**
- **Where:** parts.json (shoulder to fingertip 0.597 vs 0.62 m target).
- **Fix:** Lengthen the forearm and hand by about 2 cm total.

### Reads acceptably
- Overall height (1.81 vs 1.805 m).
- Hip width (0.329 vs 0.327 m).
- Glute roundness and projection from the back and side.
- Navel and the presence of six-pack blocks.
- Five fingers and five toes present.
- Featureless face.

## Comparisons made
| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | T-pose front (1 panel 1) | Model front + red/blue overlay (1 panels 2–3) | Full body |
| 2 | Concept B Flow + Boxing (2 panels 1–2) | Model side, 3/4, back (2 panels 3–5) | Full body (depth/volume) |
| 3 | Image 1 reference front (from memory) | Game LOD front/side/tq/back (3) | Full body |
| 4 | Reference torso (4 panel 1) | Model torso front, 3/4, back (4) | Region |
| 5 | Reference legs (5 panel 1) | Model legs front, 3/4 (5) | Region |
| 6 | Reference hand front (6 panel 1) | Model hand front, top (6) | Close-up |
| 7 | Reference feet (6 panel 4) | Model feet 3/4 (6) | Close-up |
| 8 | Reference head/neck front, Flow head (7 panels 1–2) | Model head side (7) | Close-up |
| 9 | Reference shoulder front (8 panel 1) | Model shoulder front, 3/4 (8) | Close-up (joint) |
| 10 | Reference elbow/forearm (9 panel 1) | Model elbow front, top (9) | Close-up (joint) |
| 11 | Reference knee front (10 panel 1) | Model knee front, 3/4 (10) | Close-up (joint) |
| 12 | Reference face front (11 panel 1) | Model face front; model palm (11) | Close-up |
| 13 | parts.json targets | parts.json actuals (widths, head size, arm length) | Numeric |

Close-up comparisons were made for shoulders, hands, feet, face and the elbow and knee joints.

**Verdict: SIGNIFICANT ISSUES REMAIN**
