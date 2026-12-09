Files opened: iter/b70/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 13 — b70 vs concept B (adversarial review)

Scope: independent review of iteration b70 (high-res renders + 8.9k-tri game LOD with baked normal map) against the concept-B T-pose front and the posed Flow/Boxing references. Cyan contour lines, colour, lighting and render grain are ignored. The front overlay's possible ~1 cm horizontal shift is taken into account: opposite-sided red/blue bands of equal thickness (head, legs, outer arms) are treated as registration, not shape error.

## Ranked mismatches (largest visual impact first)

### 1. Armpit / axilla is webbed and the deltoid does not separate from the chest — MAJOR
- **Where:** image 1, overlay panel: a solid **red triangle** under the character's right upper arm (screen left, between arm underside and lat). It is too wide and wedge-shaped to be a 1 cm shift. Image 8, MODEL shoulder front: the arm underside sweeps into the torso as one large fillet. Image 1, MODEL front: the arm–torso join looks filled in on both sides.
- **What's wrong:** the reference has a deep, tight axilla. The arm's underside meets the torso high up, with the lat flaring out below it and a clear pec→delt groove (image 8, REF). On the model the underside of the arm joins the torso 3–5 cm too low and too gradually, so the shoulder reads as a soft mitten. The anterior deltoid also has no groove separating it from the upper pec.
- **Fix:** raise the underarm attachment ring about 3–4 cm. Tighten the axilla so the arm-underside/torso angle is close to 90° in front view. Carve a deltopectoral groove (high-mesh displacement plus one loop on the game mesh). Let the lat contour emerge below the armpit as its own convex line.

### 2. Back is a smooth, featureless tube with a weak V-taper and a pear-shaped silhouette — MAJOR
- **Where:** image 2, MODEL back; image 3, GAME back; image 4, MODEL torso back.
- **What's wrong:** there are no scapulae, teres/infraspinatus mass, lat sweep, trapezius diamond or erector columns; the only form is the spine groove. In image 4 back, the side below the armpit bulges out (a "saddlebag" step at the lat/teres), then the torso drops nearly straight to wide hips. In image 2 back, the hips and glutes look about as wide as the lats, so the heroic V-taper the front shows disappears from behind. The glutes are two separate spheres stuck onto the smooth tube (image 3, GAME back). This back view is inferred anatomy, but it is the view a player sees in any third-person or behind-avatar camera.
- **Fix:** add lat flare (+1.5–2 cm per side at about z 1.25, sweeping into the waist), a scapula and teres block, and a trapezius diamond into the mid-back. Add erector columns either side of the spine. Narrow the hips/upper glutes about 1 cm per side in back view, or make the lat flare larger than the hip line. Blend the glute tops into the lumbar area instead of leaving a crease all round them.

### 3. Thigh/quad mass sits high (saddlebag/jodhpur), knee and VMO read as smudges — MODERATE (near-MAJOR)
- **Where:** image 5, REF vs MODEL legs front; image 10, MODEL knee front vs REF; image 1, MODEL front; image 4, 3/4 panel (outer hip lump at the bottom).
- **What's wrong:** in the reference, the outer thigh bulges at mid-thigh (vastus lateralis), and the vastus-medialis teardrop sits low on the inside, just above the knee, framing a visible patella. On the model, the outer thigh is widest right under the hip and then tapers like a carrot. The inner bulge sits too high (about mid-thigh), and the knee front shows dark, blotchy dents instead of a teardrop plus kneecap (image 10). The knee silhouette is a straight column with no narrowing or bony step, while the reference shows a clear step at the knee in front view.
- **Fix:** move the lateral quad peak down 6–8 cm to about z 0.62 and reduce the hip/upper-outer thigh by about 1 cm. Move the VMO teardrop down to finish about 2 cm above the patella's top, and make it a convex lobe, not a dark cavity. Add a slight patella bump and narrow the knee 0.5–1 cm on each side below the VMO.

### 4. Crotch sits low and the inner thighs nearly touch — MODERATE
- **Where:** image 1, overlay: a red sliver below the reference crotch (model fills the gap); image 1, MODEL front; image 5, MODEL legs front.
- **What's wrong:** the reference shows a clear thigh gap starting just below a fairly high crotch. On the model, the inner thighs nearly touch for the first ~10 cm, and the crotch reads lower and wider, which makes the legs look shorter and heavier.
- **Fix:** raise the crotch point 2–3 cm (target z 0.818) and pull the inner upper thighs apart about 1 cm each, so the gap opens directly below the pelvis.

### 5. Head: too wide and short, with a blunt, broad jaw/chin that merges into the neck — MODERATE
- **Where:** image 11, REF face vs MODEL face front; image 7, REF heads vs MODEL head side; parts.json head width 0.70 heads (target 0.61, +15%) and height 0.89 heads (target 1.0). The image-1 overlay outline is roughly consistent at the crown, so the error is mainly in the lower face.
- **What's wrong:** the reference is a tall egg, widest at the temples and tapering to a narrow, rounded chin, with a clear shadowed break under the chin. The model's sides run almost parallel down to a wide, flat chin, so the jaw is nearly as wide as the cranium. The neck then continues at almost the same width ("no chin" / thick-neck read, image 11). In side view (image 7), the face plane is flat and vertical, and the occiput falls straight into the neck.
- **Fix:** narrow the lower third of the head 10–15% (jaw/chin), lengthen the chin 1–1.5 cm downward, and carve a deeper chin–neck break. Add slight occipital projection behind the neck line.

### 6. Deltoids are not round heroic caps; trapezius slope is long and the shoulders look slumped — MODERATE
- **Where:** image 1, REF vs MODEL front (top silhouette); image 8, REF vs MODEL shoulder front and 3/4; parts.json deltoid span 0.658 vs target 0.595 (+10.6%).
- **What's wrong:** the measured span is too wide, yet visually the delts read smaller and flatter than the reference. The width comes from a long, sloping trapezius-to-arm line rather than from cap mass. In the reference, the delt is a tall rounded ball that rises above the trap line and has a clear insertion notch on the arm. On the model it is a low lump with no insertion (image 8 front).
- **Fix:** shorten the shoulder-girdle span about 3 cm per side, and put that volume into delt cap height and roundness (+1–1.5 cm upward and forward). Lower the trap peak slightly where it meets the delt, and add the deltoid insertion dip about one-third down the upper arm.

### 7. Forearm/elbow profile is lumpy and periodic, lacking the "bottle" taper — MODERATE
- **Where:** image 9, REF elbow/forearm vs MODEL elbow front and top; image 1, MODEL front arms.
- **What's wrong:** the reference forearm swells right below the elbow (brachioradialis/extensor mass) and tapers steadily to a slim wrist. The model's arm in top view is a string of near-equal sausage bulges with a rope-like pinch at the elbow. In front view, the forearm is close to uniform thickness, and the upper arm looks thin relative to the delt (no biceps/triceps mass).
- **Fix:** add +0.8–1 cm to the proximal forearm, taper to the wrist (the wrist should be about 60% of the proximal forearm width), and remove the elbow pinch. Add about 0.5–1 cm biceps (front) and triceps (back) volume to the mid upper arm.

### 8. Pecs are shallow; upper chest and clavicle region are blank — MODERATE
- **Where:** image 4, REF torso vs MODEL torso front; image 8, MODEL shoulder 3/4; image 2, MODEL side.
- **What's wrong:** the reference pecs are thick square slabs with a strong lower border rising to the armpit, a full upper pec under the clavicle, and a sharp sternal groove. The model pecs are present but thin. The upper chest is flat up to the neck, and the lower border fades before it reaches the armpit (tying into issue 1). In side view the chest has little forward projection.
- **Fix:** add +1 cm forward projection at the upper and mid pec, sharpen the lower border, and carry it diagonally up into the armpit fold. Deepen the sternal groove slightly.

### 9. Side profile: thin torso, flat thigh fronts, lumbar kink — MODERATE
- **Where:** image 2, MODEL side vs REF Flow/Boxing (depth); image 3, GAME side.
- **What's wrong:** the ribcage and abdomen look shallow front-to-back compared with the deep chest in the Flow/Boxing poses. The abdomen recedes steeply below the pecs, the lower back has a visible kink above the glutes, and the thigh front is almost a straight line hip-to-knee with no quad bulge. The calves have only a small gastrocnemius bulge in side view, unlike the big calves implied by Boxing.
- **Fix:** add +1–1.5 cm depth to the ribcage (front and back), smooth the lumbar-to-glute transition, add +1 cm forward quad curvature at mid-thigh, and add +0.5–1 cm to the rear calf bulge high on the shin.

### 10. Hands: rake-like, equal-length straight fingers — MODERATE (acceptable direction, poor read)
- **Where:** image 6, REF hand vs MODEL hand front/top; image 11, MODEL hand palm.
- **What's wrong:** the reference hand is relaxed and tapering, with fingers of clearly different lengths, slight curl and knuckle structure. The model has four near-identical cylindrical fingers that are evenly spread with wide gaps (glove/rake look). The pinky is nearly as long as the ring finger, and there are no knuckles. The thumb is separate and reads, but it comes out mid-palm and points straight down/out. Hand length is 0.71 heads against a 0.66 target (+8%).
- **Fix:** close the finger gaps by about 30–50% and stagger the lengths (middle > index ≈ ring > pinky at about 75% of middle). Add a slight downward curl to the distal segments, move the thumb base closer to the wrist, and shorten the hand about 1 cm.

### 11. Toes: uniform round nubs in a straight row, big toe not dominant — MINOR
- **Where:** image 6, REF feet vs MODEL feet 3/4; image 5, MODEL legs front feet.
- **What's wrong:** the reference has a large big toe separated from four smaller toes that descend in size along a curved arc. The model's five toes are near-identical beads lined up straight across a squared, paddle-like forefoot.
- **Fix:** make the big toe about 1.6× wider than the others and add a small gap after it. Shrink toes 2–5 progressively and curve the toe line back toward the little toe.

### 12. Dark dent/blob on the inner foot (arch) — MINOR
- **Where:** image 5, MODEL legs front, character's left foot, inner arch.
- **What's wrong:** the arch displacement reads as a dark hole rather than a soft lift.
- **Fix:** weaken or soften the arch displacement and spread it longer and shallower.

### 13. Game LOD silhouette faceting at the shoulders/upper arms — MINOR
- **Where:** image 3, GAME front and back (top contour of the deltoid/upper arm is jagged/stepped).
- **What's wrong:** subdivision level 1 leaves visible kinks on the most important silhouette edge. The normal map cannot fix an outline.
- **Fix:** spend a few hundred of the ~1.1k spare triangles on an extra loop around the deltoid and the top of the upper arm, or relax those verts before baking.

### 14. Obliques / lower abdomen are blank — MINOR
- **Where:** image 4, REF vs MODEL torso front; image 1.
- **What's wrong:** the reference shows external-oblique flare above the iliac crest and inguinal (Apollo's belt) lines into the groin. The model flanks are straight and the area below the navel is featureless.
- **Fix:** add a subtle oblique bulge above the hip (displacement only) and shallow inguinal grooves.

### 15. Neck lacks sternocleidomastoid/V structure — MINOR
- **Where:** image 11 and image 7, REF neck (clear V into the clavicles) vs MODEL (plain cylinder blending into the traps).
- **Fix:** add shallow SCM ridges converging to a suprasternal notch.

### 16. Ears are plain discs — MINOR
- **Where:** image 7, MODEL head side; image 11.
- **What's wrong:** the reference ears are taller vertical ovals sitting close to the head; the model's are short round C-shapes.
- **Fix:** stretch them vertically by about 20%.

### 17. Small length deviations — MINOR
- **Where:** parts.json.
- **What's wrong:** arm length is 0.604 vs 0.62 (−2.6%). Neck is 0.122 vs 0.128 (−5%). Waist, chest and hip are within about 3%.

## Comparisons made
| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | Concept B T-pose front | Model front + red/blue overlay (image 1) | Full body |
| 2 | Concept B Flow + Boxing (depth) | Model side, 3/4, back (image 2) | Full body |
| 3 | Concept B front/Flow (inferred) | Game LOD front/side/3/4/back (image 3) | Full body |
| 4 | REF torso | Model torso front, 3/4, back (image 4) | Region |
| 5 | REF legs | Model legs front, 3/4 (image 5) | Region |
| 6 | REF hand (front) | Model hand front, hand top (image 6) | Close-up |
| 7 | REF feet | Model feet 3/4 (image 6) | Close-up |
| 8 | REF head/neck front, REF head (Flow) | Model head side (image 7) | Close-up |
| 9 | REF shoulder front | Model shoulder front, 3/4 (image 8) | Close-up |
| 10 | REF elbow/forearm | Model elbow front, top (image 9) | Close-up |
| 11 | REF knee front | Model knee front, 3/4 (image 10) | Close-up |
| 12 | REF face front | Model face front (image 11) | Close-up |
| 13 | REF hand (front, image 6) | Model palm (image 11) | Close-up |
| 14 | Target key widths/proportions | parts.json actual measurements | Numeric |

## Verdict
SIGNIFICANT ISSUES REMAIN
