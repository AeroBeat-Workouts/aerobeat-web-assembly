Images opened: iter/b00/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png

# Critic 01 — iteration b00 vs concept B

**Summary:** Iteration b00 is a smooth, featureless mannequin with roughly human proportions. It has almost none of concept B's heroic anatomy. It reads as a generic "gingerbread" blob rather than an athletic male. The main gaps are the lack of any muscle forms, the missing V-taper, mitten hands, club feet and missing ears.

Note: `7-head.png` panel 2 ("REF B head (posed)") is blank. The reference crop failed, so I judged the head against the T-pose front crop and the posed images in `2-views-vs-conceptB.png`.

## Findings, largest visual impact first

### 1. Torso: no muscle definition at all — MAJOR
- **Pecs:** The chest is flat and continuous with the belly. The reference has two large pec masses with a center sternum groove, about 2–3 cm of forward projection, and a hard lower border that slants up and out to the armpit fold.
- **Fix (pecs):** Add pec volume with ~2–3 cm forward projection, a sternum valley, and a sharp lower edge that slants upward into the anterior armpit.
- **Abs and obliques:** There is no rectus abdominis, linea alba, rib-cage edge, oblique bulge, navel or inguinal "Apollo's belt" lines. The side view shows a straight front from chest to groin.
- **Fix (abs and obliques):** Add a 6-pack block grid with ~0.5–1 cm relief, a shallow midline groove, an inverted-V rib-cage margin under the pecs, oblique masses above the hips, a navel, and V-lines down to the groin.

### 2. Overall silhouette: no V-taper, tube torso — MAJOR
- In the model, the chest/shoulder width barely exceeds the hip width, so the torso is a straight cylinder from armpit to hip (front and back views).
- The reference shoulders are about 1.6–1.8× the waist width, with a clear taper to a narrow waist.
- **Fix:** Widen the upper chest and lats by ~4–6 cm per side at armpit height. Pinch the waist by ~2–3 cm per side above the iliac crest.
- The front overlay also shows a consistent red-left / blue-right offset down the whole body. Either the model is shifted about 1–2 cm toward image-left or its stance is narrower. Re-centre it, then recheck the legs. The reference feet sit wider apart, and its legs splay slightly more.

### 3. Shoulders, deltoids and traps — MAJOR
- The shoulders are a soft, sloping hump that blends straight into the arm. There is no deltoid cap.
- The reference deltoids are large, rounded caps that sit outside the chest line, with a visible front/side division and a groove where the deltoid tucks under the pec.
- **Fix (deltoids):** Build distinct deltoid caps that stand ~2–3 cm proud of the arm, with the widest point at the acromion. Add a deltopectoral groove.
- **Traps:** The neck flows into the shoulders with no trapezius shape. The reference has a raised trap slope from the base of the skull/ear to the collarbone, plus visible collarbones and a sternal notch.
- **Fix (traps):** Add a trap ridge and collarbone ridges, and give the throat a recessed notch.

### 4. Hands: paddle with a fin thumb — MAJOR
- The hand is a flat, tapering paddle with no fingers.
- The thumb is a thin, hooked spike sticking straight down from the palm (`6-hands-feet.png` top view). It looks broken.
- The reference has five separated fingers with knuckles, a thick thumb with a thenar pad, and a squarish palm.
- **Fix:** At minimum, model four finger cylinders split at the knuckles (or a clearly grooved 4-finger mitt for the LOD) and a proper, thick thumb angled about 30–45° forward from the palm, not hanging down. The hand should be roughly 1.1× the face length.

### 5. Back: lats, scapulae, spine and glutes missing — MAJOR
- The back is a flat, featureless slab (`4-torso.png`, back).
- **Fix:** Add a lat flare from the armpit tapering to the lower back, scapula/teres masses, and a spine groove between the erector columns.
- **Glutes:** The side view shows only a faint bump. Add rounded glute masses with ~3–4 cm of rearward projection and a clear gluteal fold at the top of the hamstring.

### 6. Legs: wrong quad shape, no knees, small calves — MAJOR
- **Quads:** The thigh is narrow at the hip. Its only bulge is a soft inner lump at mid-thigh, which reads as knock-kneed and lumpy (`5-legs.png`).
- **Fix (quads):** Move mass up and out. Make the vastus lateralis sweep widest in the upper-middle thigh, and put the vastus medialis teardrop just above and inside the knee. Add a sartorius groove running diagonally across the thigh.
- **Knees:** The leg is one smooth tube with no kneecap or tendon planes. Add a kneecap block, the bony planes beside it and the tendon below.
- **Calves:** The calves are slim and centered, and the shin is a straight pipe.
- **Fix (calves):** Add gastrocnemius bulges with ~2 cm more width and the inner head sitting lower than the outer. Add a tibia ridge, and taper to a slimmer Achilles/ankle.
- **Ankles:** The ankles are thick. Add ankle-bone bumps on both sides.

### 7. Feet: toeless clubs — MODERATE
- The feet are blunt wedges with no toes, arch or defined heel. In the front view they flare outward like flippers.
- **Fix:** Add a separated big toe plus a grouped or grooved 4-toe block, an inner arch lifted off the ground, a rounded heel, and a narrower ankle-to-foot transition.

### 8. Arms: thin, featureless tubes with heavy underarm webbing — MODERATE
- The upper arm has no biceps/triceps and the elbow is undefined. The forearm does not swell near the elbow and simply tapers to the wrist.
- **Fix (arms):** Add biceps and triceps masses, an elbow point, and a forearm that swells near the elbow (about 1.3× wrist width) and tapers to the wrist.
- **Armpit:** The overlay shows red (extra) mass at the armpit. The arm joins the torso through a thick web.
- **Fix (armpit):** Carve the armpit hollow. The front fold should be the pec edge and the back fold the lat/teres edge.
- The arms droop slightly toward the wrists. Keep them horizontal to match the reference.

### 9. Head, neck and ears — MODERATE
- **Ears:** There are none. The reference has small, simple ears at eye-line height. Add low-detail ear shells about 6 cm tall, set back on the side of the skull.
- **Neck:** The neck is too thick and blends directly into the shoulders. The side view shows a deep, sharp notch under the chin where the jaw meets the throat, which looks pinched.
- **Fix (neck):** Make the neck a distinct column about 0.8× the head width. Soften the chin-to-throat transition into a proper jaw underside, and add the angled neck muscle from behind the ear to the collarbone.
- **Head shape:** The front overlay shows blue (missing) area at the crown and right side, so the model head is slightly smaller and narrower at the top. Enlarge the cranium ~5% and round the crown to match the reference egg, which is widest at the temples and narrows to a softer chin.
- The side profile has a flat, nearly vertical face plane. It needs a gentle brow-to-cheek curvature and a subtle eye-socket and nose bridge implied in the form, as in the reference's smooth but sculpted mask.

### 10. Possible pinch or artifact at the hand in the side views — MINOR (verify)
- In `2-views` (MODEL side) and `3-game-lod` (side), the end-on arm/hand shows a dark creased notch.
- This is probably the fin thumb seen end-on, but it reads as a pinched hole.
- It should disappear once the thumb is rebuilt. Otherwise, check normals there.

### 11. Crotch — MINOR
- The inseam is a soft V crease with a slight pinch in the 3/4 view.
- The reference has a neutral, smooth groin bulge with clear thigh-crease lines (inguinal fold).
- **Fix:** Add a slight pubic mound and an inguinal crease running diagonally to the hip.

### 12. Small dark smudge at the front-left of the neck — MINOR
- In the front views (`1` and `3`), a dark patch appears at the left side of the neck under the chin.
- It is likely the same deep chin/throat notch as item 9, or a shading/normal problem.
- Smooth the topology there and recheck the normals.

## Game mesh (`3-game-lod.png`)

- **Clean geometry:** The silhouette is clean, with no holes, intersections or exploding normals.
- **Faceting:** Mild silhouette faceting is visible on the outer calves/knees in the front view and along the underside of the arms. It is acceptable at this budget.
- **No anatomy to carry:** The game mesh inherits every problem above. Concept B's read depends on the deltoid caps, pec shelf, V-taper, quads/calves, fingers and ears.
- **Budget:** The triangle count was not stated in the evidence. A body this simple looks well under 10k triangles, so there is plenty of headroom for those forms.
- **Normal map:** Abs and fine definition could come from a baked normal map from the high-detail mesh. However, the high-detail mesh currently has no detail to bake.
- **Verdict:** Clean as topology, inadequate as a likeness.
- The speckled noise under the arms and on the shoulders is render sampling noise, not a mesh defect.

## Verdict

SIGNIFICANT ISSUES REMAIN
