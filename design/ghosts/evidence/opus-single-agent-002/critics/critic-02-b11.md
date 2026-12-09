Files opened: iter/b11/critic/1-front-vs-ref.png, iter/b11/critic/2-views-vs-conceptB.png, iter/b11/critic/3-game-lod.png, iter/b11/critic/4-torso.png, iter/b11/critic/5-legs.png, iter/b11/critic/6-hands-feet.png, iter/b11/critic/7-head.png, iter/b11/critic/parts.json

# Critic 02 — Ghost base body, iteration b11

Scope: model (high mesh in images 1, 2, 4–7; game LOD in image 3) compared with the concept-B T-pose front reference and the posed Flow/Boxing references. Cyan lines, colour and lighting are ignored. The render grain/noise is treated as sampling noise, not a surface defect.

## Overall read

The model is a recognisable male T-pose mannequin with height, arm length and overall stance roughly correct (6.87 heads, 1.801 m against 1.805 m). It does **not** yet read as the concept-B heroic athlete. The reference gets its character from four things: round deltoid caps, square plate pecs, a V-taper from broad lats to a narrow waist and hip, and heavy calves under big quads. The model gets the quads partly right and misses or weakens the other three. The game LOD softens what is left into a generic, slightly soft mannequin.

## Findings, ranked by visual impact

### 1. Torso silhouette: barrel shape, no V-taper — MAJOR
- **What is wrong:** Seen from the front (images 1 and 3), the torso is widest at the lower ribs and runs almost straight down to hips that are as wide as the waist, or wider. Nothing sweeps out from the armpit as a lat flare. The reference shows a clear wedge from armpit to waist, with the hips narrower than the ribcage. Measured hip is 0.351 m against a 0.327 m target (+7%). Measured waist is 0.295 m against 0.287 m (+3%). Together they flatten the V.
- **Fix:** Add lat mass that flares out and back just below the armpit (about +1.5–2 cm per side at z≈1.25–1.30). Pull the waist in about 1 cm per side and the hip/pelvis in 1.2 cm per side so the hip is narrower than the ribcage. The front silhouette should run from armpit to waist in one continuous inward diagonal, with no bulge at the ribs.

### 2. Shoulders: no deltoid caps; high, sloping "coat-hanger" traps; thick neck — MAJOR
- **What is wrong:** The line from neck to arm is one smooth, rising slope (images 1, 4 front, 3 front/back). The reference has a fairly low trap line and then a distinct round deltoid ball that sits above and outside the arm line, with a notch where it inserts on the upper arm. The model has no deltoid ball, no front/side deltoid separation and no insertion notch. The traps start high on the neck and make it look wide at the base. Measured neck width is 0.154 m against 0.128 m (+20%), and the excess is visible. (The deltoid-span figure of 0.797 m against 0.595 m looks like the z=1.40 slice is cutting through the T-pose arms. Do not trust that number. Judge by eye, which says the overall shoulder width is roughly right but the masses are wrong.)
- **Fix:** Lower and flatten the trap slope by about 1–1.5 cm at the base of the neck. Narrow the neck by about 1.3 cm per side. Sculpt a separate rounded deltoid cap that projects about 1–1.5 cm above and in front of the current shoulder surface. Add a clear groove between deltoid and pec, and an insertion notch at about the upper third of the upper arm.

### 3. Arms: thin, featureless tubes — MAJOR
- **What is wrong:** Past the shoulder, the arms taper to thin, smooth tubes (images 1, 2 3/4 view, 3). They have no biceps bulge, no triceps mass, no brachioradialis/forearm bulge near the elbow and no slim wrist. The reference arms are much heavier, especially the upper arm and the forearm just below the elbow. In the 3/4 views the forearms read as noodles.
- **Fix:** Increase upper-arm girth by about 15–20%, with a front bulge for the biceps and a bulge on the back/underside for the triceps. Add a forearm swell just below the elbow, about 15% wider than now, that tapers to a narrower wrist. That creates the "bulge near elbow, slim wrist" taper the manifest specifies but the model does not show.

### 4. Lower legs: weak calves, thick flared ankles, and thighs that peak too low — MAJOR
- **What is wrong:** In the leg front view (image 5), the shins and calves are nearly straight columns and the ankles widen into the foot like an elephant foot or sock. The reference calves flare clearly on both sides (more on the inside) at about one third of the way down the shin, then narrow sharply to a slim ankle with visible ankle bones. The model thighs also bulge most at mid-to-low thigh and narrow abruptly into the knee, giving a jodhpur/drumstick shape. The reference quads sweep out higher and taper evenly. Big thighs over straight calves is the most "off-model" feature from the front.
- **Fix:** Add a gastrocnemius diamond, about +1.5 cm on the inside and +1 cm on the outside at z≈0.36–0.40, extending to the back in side view. Narrow the ankle about 1 cm per side at z≈0.12–0.16 and add small ankle-bone bumps. Move the outer quad (vastus lateralis) peak up about 5–7 cm and soften the drop into the knee.

### 5. Hands: spike thumb, flat paddle fingers, hands too long — MAJOR
- **What is wrong:** In the hand front view (image 6), the four fingers are flat, thin ribbons fused into a paddle. The thumb is a long, thin, tapering spike that leaves the palm near the wrist and curves down and back like a horn or claw. That looks broken, not simplified. In the top view, the fingers are four equal-length parallel sausages, with no longer middle finger or shorter little finger. Measured hand length is 0.203 m (0.77 heads) against 0.66 heads (+17%). In a boxing/fitness game the hands are on screen constantly, so this matters more than its small size suggests.
- **Fix:** Shorten the hand about 2.5–3 cm, mostly in the fingers. Make the fingers rounder cylinders (closer to equal width and thickness) and stagger their lengths (middle longest, little finger about 75% of it). Rebuild the thumb as a thicker, shorter cylinder about the index finger's thickness. It should leave the palm at the heel of the thumb (the side of the palm, about one third of the way from wrist to knuckles), angle forward and down at about 30–45°, and end level with the first knuckle of the index finger. Add a thumb-root pad on the palm.

### 6. Pecs: rounded and droopy with a dark pinched undercut, not square plates — MODERATE
- **What is wrong:** In the torso front and 3/4 views (image 4), the pecs are rounded mounds with a deep, dark undercut along the lower border. At the sternum and the outer lower corner it pinches into a crease, and in the 3/4 view the pec overhangs like a mushroom cap. The reference pecs are broad, flat-faced, square plates with a firm lower border that rises toward the armpit and a clean meeting with the deltoid. The upper chest below the collarbone is flat on the model and full on the reference. There is also a small lump at the sternal notch.
- **Fix:** Flatten the face of each pec and fill the upper chest toward the collarbone. Make the lower border a sharper but shallower edge (reduce the undercut depth by about 50%). Remove the pinch at the sternum and at the outer corner. Angle the lower border up toward the armpit so the pec feeds into the deltoid and arm.

### 7. Game LOD reads as a soft generic mannequin, with a creased shading band across the chest — MODERATE (borderline MAJOR for in-game read)
- **What is wrong:** In image 3, the game mesh keeps height and pose but loses almost every muscle cue. Abs, deltoids, knees and calves all smooth out. The pecs turn into a dark, wavy, crumpled band across the chest in the front and 3/4 views; at subd-1 the displacement shows as a shading crease rather than a form. The side view shows a forward-leaning chest shelf and a head pushed forward. Feet are wedges and hands are paddles. The renders appear to have no baked normal map, so fine detail cannot be judged. The large forms, which must come from geometry, are still too weak. The barrel torso, missing deltoids, thin arms and straight calves (items 1–4) all show clearly. The triangle count is not reported in the evidence, so the 10k budget cannot be confirmed from these files.
- **Fix:** Fix items 1–4 at the cage/large-form level so they survive subd-1. Remove the high-frequency part of the pec displacement from the game mesh (leave it to the normal map) to get rid of the crumpled chest band. Report the actual triangle count, and add a render with the baked normal map applied.

### 8. Back and glutes: featureless — MODERATE
- **What is wrong:** The back (image 2 back, image 4 back, image 3 back) has only a spine groove. It has no shoulder-blade or teres shapes, no lat wings, no erector columns either side of the lower spine, and no rear deltoid. The glutes are flat with a short cleft and do not read as two rounded masses. The Boxing/Flow references imply a thick, sculpted upper back and round, projecting glutes.
- **Fix:** Add a lat sweep (shared with item 1), soft shoulder-blade/teres masses, and erector ridges about 0.5–1 cm high either side of the lower spine. Round the glutes and project each one back about 1.5–2 cm, with a clear crease under each glute.

### 9. Abs and obliques: narrow, faint "ladder", no obliques, no navel — MODERATE
- **What is wrong:** The abs are a narrow column (about one third of torso width) of small horizontal notches that reads like a zipper. The lower abdomen is blank, there is no navel, and there is no oblique mass over the hip crest. The reference has a broad six-pack plane, a clear centre groove and a navel. Its obliques bulge slightly over the hip and then cut in to the groin (the "V-lines").
- **Fix:** Widen the ab plane to about half of torso width, with three pairs of blocks clearly separated by horizontal grooves. Add a navel. Add soft oblique bulges over the hip crest and inguinal grooves running diagonally down to the groin. Fine detail can go to the normal map, but the ab plane and oblique edge should exist as forms in the high mesh.

### 10. Feet: slipper/paddle with no toes, arch or heel — MODERATE
- **What is wrong:** The feet (images 5 and 6) are smooth wedges with a round blob at the front and at most faint tip grooves. They have no separate big toe, no toe group, no inner arch, no heel bulge and no ankle bones. The reference feet show clearly separated toes, a big toe, an arch and a heel. Foot length is 0.236 m (0.9 heads) against 1.0 head (about 10% short). In front view the base also reads wide and blunt.
- **Fix:** Lengthen the foot about 2.5 cm. Model a big toe split from a grouped toe mass (four simple toe bumps are enough), lift the inner arch about 1 cm off the ground plane, and round the heel to stick out slightly behind the ankle line.

### 11. Neck/head side profile: neck leans forward, chin juts forward — MODERATE
- **What is wrong:** In the head side view (image 7) and the side views (images 2 and 3), the head sits forward of the neck. The chin/jaw area points forward and the throat cuts back steeply under it, so the neck looks like it leans forward from the chest ("vulture neck"). The back of the head meets the neck with a sharp concave notch instead of a smooth occipital curve. The reference head/neck reads upright, with the neck as a fairly vertical cylinder under the skull.
- **Fix:** Move the head back about 1.5–2 cm and/or straighten the neck to near-vertical. Soften the throat angle and fill the nape so the back of the skull flows into the neck.

### 12. Armpit: webbed and filled in — MODERATE
- **What is wrong:** The underside of the upper arm joins the torso side in a continuous web (front and 3/4 views). The armpit has no hollow and no front/back armpit folds. The overlay also shows extra model mass at the armpit (red).
- **Fix:** Cut an armpit hollow about 1–1.5 cm deep, with the pec forming the front fold and the lat forming the back fold. This also helps the deformation in the deltoid area once rigged.

### 13. Knees: lumpy — MINOR
- **What is wrong:** The inner-quad teardrop (vastus medialis) and the kneecap read as separate small lumps (image 5), especially an inner-knee bump in front view and a forward knee bump in the 3/4 view. Up close they look slightly lumpy, though they read acceptably at game distance.
- **Fix:** Merge the teardrop into the quad sweep and blend the kneecap into a single knee plane with soft edges.

### 14. Side profile of the torso: chest shelf and flat back — MINOR
- **What is wrong:** The side view (image 2) shows a pec "shelf" that sticks out with an abrupt undercut, a flat upper back, and little lower-back curve before the glutes.
- **Fix:** Covered mostly by items 6 and 8. Add a slight lower-back curve so the glutes sit behind the line of the back.

### 15. Ears: slightly blobby — MINOR
- **What is wrong:** The ears are small rounded nubs that stick out a little more than the reference's flat, tall ovals, which hug the head.
- **Fix:** Make them slightly taller and flatter, and tuck them closer to the skull. Placement (mid-head) is fine.

### 16. Head proportion — MINOR (low confidence)
- **What is wrong:** The overlay shows some missing coverage (blue) at the top/side of the crown, which suggests the model head is slightly smaller or less elongated than the reference egg. The overlay looks horizontally misregistered (red runs down one side of the body and blue down the other), so this is uncertain. The head width in parts.json (0.206 m) probably includes the ears, and the head box is cut at z=1.58, so its height is truncated. Do not act on those numbers.
- **Fix:** Re-check with a centred overlay. If confirmed, raise the crown about 0.5–1 cm and keep the narrow egg shape.

### 17. Groin/pelvis definition — MINOR
- **What is wrong:** Smooth mannequin crotch with no inguinal lines and no slight neutral bulge. The thighs meet slightly low at the crotch (red fill between the upper thighs in the overlay).
- **Fix:** Add inguinal grooves (shared with item 9) and a subtle neutral groin form. Raise the crotch point about 1 cm if the centred overlay confirms it.

## Measurement notes (parts.json)
- Reliable: height (on target), arm length (on target), chest-below-armpit (on target), waist (+3%), hip (+7%, wrong direction for V-taper), neck (+20%, too thick), hand (+17% long), foot (−10% short).
- Unreliable: deltoid span (the slice probably includes the arms), head size (slice-truncated and includes the ears), and part bounding-box widths, which pick up neighbouring masses.
- The comparison overlay in image 1 appears offset horizontally, so its asymmetric red/blue edges are partly alignment, not shape.

## Verdict
SIGNIFICANT ISSUES REMAIN
