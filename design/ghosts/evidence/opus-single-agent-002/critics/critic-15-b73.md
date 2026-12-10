Files opened: iter/b73/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 15 — iteration b73 (adversarial, independent)

Scope: concept-B T-pose front reference (plus the posed Flow and Boxing images for depth) compared with the b73 high mesh and the 8.9k-tri game LOD with its baked normal map. I ignored cyan contour lines, colour, lighting and render grain. I also ignored one-sided overlay bands that fit the ~1 cm horizontal misregistration. That covers the blue band down the character's left hip, thigh and calf, which is paired with red on the opposite legs.

## Ranked mismatches

### 1. Trapezius and shoulder top line: missing trap mass, kinked neck-to-deltoid contour — **MAJOR**
- **Where:** image 1, overlay panel (blue above **both** shoulders, roughly 1120–1150 px and 1225–1270 px, from the neck root to the deltoid). Also image 3, GAME front and back (sharp angular corner where trap meets deltoid), and image 8, MODEL shoulder front (a dip/notch on the top contour just before the deltoid rises).
- **Reference:** a big trapezius rises high onto the neck. One smooth convex slope runs from mid-neck into a broad deltoid cap, with no step.
- **Model:** the neck drops to a low, nearly horizontal shoulder shelf. The deltoid then pops up as a separate round knob, giving a "bolt-on ball" shoulder. The blue appears on both sides, so misregistration does not explain it.
- **Fix:** raise the trap at the neck root by about 2–3 cm (more at the inner third) so the slope meets the neck about halfway up. Fill the saddle between trap and deltoid so the top line is one continuous arc. Add a trap-to-deltoid edge loop in the game LOD so the corner does not facet.

### 2. Pecs are underpowered, and the abs out-read the chest — **MAJOR**
- **Where:** image 4, REF torso vs MODEL torso front and 3/4; image 1, model front; image 3, GAME front.
- **Reference:** the pecs are the dominant torso mass. They are full and rounded, with a strong lower shelf that rises diagonally to the armpit, and they visibly overhang the ribcage. The abs are softer and secondary.
- **Model:** the pecs are flat plates with only a faint soft shadow under them. The lower border does not read as a shelf, and the outer pec does not wrap into the armpit or deltoid. At game distance (image 3 front), the dark ab ladder is the strongest torso feature and the chest barely reads. The hierarchy is inverted.
- **Fix:** add about 1.5–2 cm forward projection at the pec mass centre. Sharpen the lower pec fold so it casts a clear shadow, tilting up toward the armpit. Let the outer pec tuck under the front deltoid. Then reduce ab depth (see #4).

### 3. Side-chest/lat bulge below the armpit gives a barrel torso, not a V — **MODERATE**
- **Where:** image 8, MODEL shoulder front (a convex lump on the side of the ribcage just under the armpit, at about 600–660 px x, 300–380 px y). Image 4, MODEL torso front (the side contour bulges out below the armpit, then pinches in). Image 4, MODEL torso back and image 3, GAME back (widest point at mid-back, then waist, then glutes widen again, giving an hourglass). Image 1, overlay (red lump under the character's right armpit).
- **Reference:** a clean armpit hollow, then a nearly straight, steadily tapering line from armpit to waist (V-taper). The lats are widest right at the armpit.
- **Model:** the widest torso point sits too low, and the mass is too round and too lateral. It reads as a side "breast" bulge from the front and a barrel from the back.
- **Fix:** pull the lower lat/serratus pad in by about 1–1.5 cm per side at z≈1.22–1.30. Move the lat width up to the armpit ring so the side contour runs straight to the waist. Per parts.json, chest-below-armpit is 0.394 m vs a 0.375 m target, which confirms the excess.

### 4. Abs are a deep, narrow centre "zipper", and the navel is a vertical slit/ridge — **MODERATE**
- **Where:** image 4, MODEL torso front and 3/4; image 3, GAME front and tq.
- **Reference:** the six-pack spreads across most of the waist width. It has shallow blocks, a soft linea alba and a small round navel dimple.
- **Model:** the ab blocks bunch toward the midline. The linea alba is a deep dark ravine that continues the sternum groove all the way down. The navel reads as a pinched vertical slit with a raised lip.
- **Fix:** halve the linea alba depth. Widen the ab blocks laterally about 15–20%, with their outer edges meeting the oblique line. Replace the navel with a small round, slightly recessed dimple.

### 5. Knees are blotchy, with no readable patella; the vastus medialis area has dark cavities — **MODERATE**
- **Where:** image 10, REF knee vs MODEL knee front and 3/4; image 5, MODEL legs front.
- **Reference:** a clear, compact kneecap, with the vastus medialis teardrop sitting inside and above it and a clean V-shaped transition into the shin.
- **Model:** mottled light and dark blobs. There are deep dark pockets above and inside the knee (in image 5 they look like dents), and no distinct patella shape. At gameplay distance the knees look lumpy or bruised rather than athletic.
- **Fix:** shape a single rounded patella mass about 6–7 cm wide. Make the VMO teardrop a raised convex form, not a recess. Remove or soften the concave pockets between the VMO, patella and vastus lateralis.

### 6. Forearm has no taper; the elbow is a "sausage link" pinch — **MODERATE**
- **Where:** image 9, REF elbow/forearm vs MODEL elbow front and top.
- **Reference:** a strong taper from a heavy brachioradialis/extensor mass just below the elbow to a slim wrist, about 2:1 in width.
- **Model:** a near-uniform tube with two small bumps. In the top view the contour pinches at the elbow and bulges again, like a link sausage.
- **Fix:** enlarge the upper-forearm mass by about 15% just distal to the elbow, slim the wrist end by about 10%, and remove the pinch at the elbow ring.

### 7. Hands: short, uniform "sausage" fingers, evenly splayed; thumb is a hook rooted too far back — **MODERATE**
- **Where:** image 6, MODEL hand front and top; image 11, MODEL hand palm (bottom).
- **Reference:** a relaxed hand (pointing pose in the reference) with fingers about as long as the palm, tapered, with visible knuckles. The thumb comes from the side of the palm near the index finger.
- **Model:** the four fingers are equal-thickness tubes with blunt tips and no knuckles. They are spread with even gaps, like a rubber glove. In the top view they are short relative to the palm (about 0.4× palm length). In the top and palm views the thumb is a curved hook leaving the palm near the wrist and curling back, so it reads as a claw. In the front view the fingers merge into a mitten.
- **Fix:** lengthen the fingers to about 0.8–0.9× palm length. Make the middle finger longest and the pinky shortest, taper them toward the tips and close the spread to slight gaps. Move the thumb root forward to the thenar side of the index metacarpal, angled about 45° forward rather than hooked backward.

### 8. Head profile: receding forehead, jutting chin, soft chin-to-neck junction — **MODERATE**
- **Where:** image 7, MODEL head side; image 2, MODEL side; image 3, GAME side; image 11, MODEL face front vs REF face.
- **Reference:** a smooth egg. From the front the chin clearly overhangs a narrower neck, with a shadowed underside and a V of neck muscles. The Flow and Boxing poses show a compact, upright skull.
- **Model:** in side view the face plane leans back. The chin projects forward and down with a long flat underside, and the occiput is small and flat, so the head looks tilted chin-up, mannequin or alien-like. In the front close-up the neck widens straight up into the jaw (neck top is about 0.74× head width vs about 0.54× in the reference), so the chin does not separate from the neck.
- **Fix:** rotate the face plane about 8–10° more upright. Add about 1 cm of occipital volume at the back of the head. Cut the chin underside back so the jaw overhangs the neck, and narrow the upper neck just under the jaw.

### 9. Calves: no outward gastrocnemius flare in front view — **MODERATE / MINOR**
- **Where:** image 5, REF legs vs MODEL legs front; image 1, model front.
- **Reference:** the lower legs bulge clearly outward on both sides below the knee (medial and lateral gastrocnemius heads) before tapering to the ankle.
- **Model:** the shin tapers almost linearly from knee to ankle. The calf mass only shows from the back and 3/4 views (image 5, 3/4), not in the front silhouette.
- **Fix:** add about 1 cm of medial and 0.5–0.8 cm of lateral flare at z≈0.36–0.40.

### 10. Toes: equal-size "comb", and the big toe does not dominate — **MINOR**
- **Where:** image 6, REF feet vs MODEL feet 3/4; image 5, MODEL legs front.
- **Reference:** the big toe is clearly larger and longest. The toes recede in a slanted line to a small little toe, and the instep is high with readable ankle bones.
- **Model:** five near-identical small pegs in a straight row; the forefoot reads as square and flat.
- **Fix:** make the big toe about 1.6× the width of the others and longest, and slant the toe line back toward the little toe. Raise the instep slightly.

### 11. Dark dent on the inner foot/arch — **MINOR**
- **Where:** image 5, MODEL legs front (dark spot on the inner side of both feet just below the ankle, clearest on the right foot near 890,635 px).
- **Issue:** it reads as a hole or dimple rather than a soft arch.
- **Fix:** soften the arch displacement so it reads as a broad, shallow concavity.

### 12. Shoulder width and arm length vs the manifest — **MINOR (verify)**
- **Where:** parts.json key widths.
- **Issue:** deltoid span is 0.658 m vs a 0.595 m target (+10.6%). Chest below armpit is 0.394 vs 0.375 (+5%). Arm length is 0.604 vs 0.62 (−2.6%).
- **Note:** the front overlay (image 1) shows no large red band outside the deltoids, so the target may be measured differently. Either correct the target or bring the span in. Do not leave a 10% manifest discrepancy unexplained.

### 13. Arms sit slightly low, with a heavy underside — **MINOR**
- **Where:** image 1, overlay (thin red band under both upper arms near the armpit and under the right forearm and hand).
- **Fix:** raise the arm about 1° or trim about 0.5 cm off the triceps underside near the armpit.

### 14. Game LOD faceting at key silhouette joints — **MINOR**
- **Where:** image 3: front (angular trap-to-deltoid corner, see #1), side (sharp step where the glute meets the back of the thigh), and tq (notch at the inner knee).
- **Fix:** add or relocate edge loops at the trap–deltoid junction, glute fold and knee. The baked normal map cannot fix silhouette corners.

### 15. Side posture: flat lumbar line, glute reads as a separate lump — **MINOR**
- **Where:** image 2, MODEL side; image 3, GAME side.
- **Issue:** the back line runs almost straight from scapula to glute with little lumbar curve, and the glute sticks out as a discrete bump.
- **Fix:** add a slight lumbar inward curve (about 1 cm) and blend the glute top into the lower back.

### 16. Ears slightly thick and protruding — **MINOR**
- **Where:** image 11, REF face vs MODEL face; image 7, head side.
- **Issue:** the reference ears are slim and lie close to the head. The model's are slightly thicker and stand out a little more.

## Region checklist
- Proportions/silhouette: height 6.9 heads ✔. Shoulder top line ✘ (#1), torso V ✘ (#3), shoulder span vs manifest (#12).
- Pecs ✘ (#2). Deltoids: shape OK in 3/4, but the junction with the trap is wrong (#1).
- Abs/obliques ✘ (#4). Lats/back ✘ (#3). Glutes: size and roundness OK; the side blend is minor (#15).
- Quads: mass and outer sweep acceptable. Knees ✘ (#5). Calves (#9).
- Arms/elbows (#6, #13). Hands/thumb ✘ (#7). Feet/toes (#10, #11).
- Head/face/neck/ears (#8, #16). Broken-looking: no holes or floating parts seen. The knee pockets and arch dent read as damage (#5, #11).

## Comparisons made
| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | T-pose front (img 1 left) | model front + overlay (img 1) | full body |
| 2 | Flow / Boxing posed (img 2) | model side, 3/4, back (img 2) | full body (depth / back inferred) |
| 3 | T-pose front (img 1) | GAME LOD front/side/tq/back (img 3) | full body (game read) |
| 4 | REF torso (img 4) | MODEL torso front / 3/4 / back (img 4) | region |
| 5 | REF legs (img 5) | MODEL legs front / 3/4 (img 5) | region |
| 6 | REF hand front (img 6) | MODEL hand front / top (img 6), palm (img 11) | close-up |
| 7 | REF feet (img 6) | MODEL feet 3/4 (img 6), feet in legs front (img 5) | close-up |
| 8 | REF head/neck front, REF Flow head (img 7) | MODEL head side (img 7) | close-up |
| 9 | REF face front (img 11) | MODEL face front (img 11) | close-up |
| 10 | REF shoulder front (img 8) | MODEL shoulder front / 3/4 (img 8) | close-up |
| 11 | REF elbow/forearm (img 9) | MODEL elbow front / top (img 9) | close-up |
| 12 | REF knee (img 10) | MODEL knee front / 3/4 (img 10) | close-up |
| 13 | parts.json targets | parts.json actuals | numeric |

**Verdict: SIGNIFICANT ISSUES REMAIN**
