Files opened: iter/b72/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 14 — iteration b72 vs concept B (adversarial review)

Scope: art review only. Reference = concept B T-pose front (images 1, 4–11 left panels) plus Flow/Boxing for depth (image 2). Cyan lines, colour, lighting and grain are ignored. One-sided overlay bands are treated as possible ~1 cm misregistration. Only bands present on **both** sides are counted as shape errors.

Scale used for overlay estimates: the body covers about 640 px for 1.81 m in image 1, so roughly 2.8 mm per px.

## Ranked mismatches

### 1. Torso flanks and lats: the V-taper is underbuilt in front, and the lat reads as a lump from the back — MAJOR
- **Images:** 1 (overlay panel), 4 (MODEL torso back), 3 (GAME back), 2 (MODEL back).
- **Problem:** In the overlay, a blue "missing" band runs down **both** flanks from just under the armpit to the hip. Each side is about 4–6 px wide, so about 1–1.5 cm. Because it appears on both sides, this is not misregistration. The model's ribcage and lats sit inside the reference outline, so the reference's heroic V is weaker. From the back, the widest point of the torso is a rounded bulge on the lower ribs (4-back, left side, about y150–300; 3-back, both sides). It reads like a love handle or side-boob, not a lat that sweeps from the posterior armpit fold down to the waist.
- **Fix:** Add about 1–1.5 cm per side to the flank at armpit and upper-rib height, tapering to about 0.5 cm at the waist. Move the lat mass up and back so the maximum width sits just under the armpit and blends into the back of the arm (teres/posterior axillary fold). Flatten the low rib bulge so the outline from the back runs in one clean diagonal from armpit to waist.

### 2. Pectorals: small low mounds instead of broad, flat-topped plates — MAJOR
- **Images:** 4 (REF torso vs MODEL torso front), 3 (GAME front), 8 (MODEL shoulder 3/4).
- **Problem:** The model's pec volume sits low and medial and is rounded, with a hard dark undershadow. The upper chest, from the clavicle to the middle of the pec, is nearly flat. The outer pec does not sweep up and out to tuck under the deltoid. In the reference, the pecs are wide, square plates from sternum to deltoid. Their lower border rises diagonally into the armpit, and the upper (clavicular) pec is full. At game distance (3-front), the chest reads as "two small blobs on a flat board".
- **Fix:** Fill the upper and outer pec by about 0.8–1.2 cm, from the clavicle down to the nipple line. Widen the pec laterally until it meets the deltoid with a visible deltopectoral groove. Reshape the lower border into a straighter diagonal that rises into the armpit. Soften the low, central mound and its undershadow by about 30%.

### 3. Shoulder girdle: shrugged trap line, webbed armpit, deltoid not separated — MODERATE (borders on MAJOR)
- **Images:** 1 (overlay: red band above the trap-to-deltoid slope on **both** sides), 8 (REF shoulder vs MODEL shoulder front/3/4), 2/3 (back views).
- **Problem:** The red band above the shoulder line is about 6–9 px, so about 2 cm, on both sides. The trap and deltoid top sit too high, so the figure looks slightly shrugged. The reference has a deep axillary hollow, with the pec's lower edge crossing to the arm and the deltoid cap clearly separated from the pec and biceps. The model's armpit is a smooth web: the left overlay shows a red triangle at the armpit, meaning the model fills the reference's hollow. The deltoid is a soft hump with no front boundary. From the back (3-back), the traps rise as a hump into the neck. parts.json also gives a deltoid span of 0.658 m against a 0.595 m target (+10%). The overlay's outer deltoid edge is close, so the target is suspect, but the height error is real.
- **Fix:** Lower the upper trap and deltoid line by about 1.5–2 cm, keeping the outer deltoid width. Cut a real armpit hollow and anterior axillary fold. Raise the pec's lower edge into the arm, and add a deltopectoral groove and a deltoid-insertion notch on the front of the upper arm.

### 4. Thighs and knees: no outer quad sweep, and mass collapses into oversized low knee lumps — MODERATE
- **Images:** 1 (overlay: blue on the outer upper thigh on **both** legs), 5 (REF legs vs MODEL legs front), 10 (REF knee vs MODEL knee front/3/4).
- **Problem:** The reference thigh flares out high (TFL / vastus lateralis), then narrows strongly into a slim knee with a clear patella. A distinct vastus medialis teardrop sits just above the knee on the inside. The model thigh is a near-cylinder that is widest low. Its mass gathers in big bulbous lobes right above the knee on both the inner and outer sides, so the knee is about as wide as the lower thigh and reads as swollen. The knee close-up (10, MODEL knee front) shows smudgy dark dents instead of a patella shape, and the outer knee contour has no notch. 5-legs also shows a dark crater on the inner left knee.
- **Fix:** Add about 1 cm to the outer upper third of the thigh. Cut the lower-thigh lobes by about 30–40% and move the medialis teardrop up and inward so it ends at the top of the patella. Narrow the knee by about 1 cm in total width. Sculpt a simple patella with a lateral notch, and remove the dents.

### 5. Crotch too low and inner thighs fused — MODERATE
- **Images:** 1 (overlay: red wedge between the legs at the crotch, about 10–14 px, so about 3–4 cm), 5 (MODEL legs front vs REF legs).
- **Problem:** In the reference, the thigh gap starts right at the crotch. In the model, the inner thighs stay merged for several centimetres below the reference crotch, so the legs look shorter and the pelvis heavier. parts.json targets crotch_z = 0.818. The pelvis/thigh slice bounds (about 0.73) hint at the same problem, but they are only boundary-based.
- **Fix:** Raise the crotch and leg-split point by about 3 cm. Hollow the inner upper thighs so a gap appears immediately below the groin.

### 6. Arms: raised angle, thin undersides, and the forearm lacks the bottle taper; the elbow pinches — MODERATE
- **Images:** 1 (overlay: red on top and blue underneath on **both** arms), 9 (REF elbow/forearm vs MODEL elbow front/top), 3 (GAME front).
- **Problem:** Both arms show model-extra on top and model-missing underneath, so they sit slightly too horizontal (about 2–3°), and/or the triceps and forearm-flexor undersides are thin. The reference forearm is bottle-shaped: a big brachioradialis and extensor mass just past the elbow, then a long taper to a slim wrist. The model forearm is a near-uniform tube. From the top (9-top), there is a biceps lobe, a pinch at the elbow, and a forearm lobe, which reads as sausage links. Game LOD also shows faceted kinks at the elbow.
- **Fix:** Drop the arm angle about 2–3° (or add about 0.8 cm to the underside of the upper arm and forearm). Add about 1 cm of brachioradialis bulk over the first third of the forearm and taper it to the wrist. Smooth the elbow pinch into a continuous transition.

### 7. Hands: uniform thin sausage fingers, starfish splay, and a thumb that reads as a fifth finger — MODERATE
- **Images:** 6 (REF hand front vs MODEL hand front/top), 11 (MODEL hand palm).
- **Problem:** The four fingers are near-equal in length and thickness, thin, and spread with wide even gaps. The middle finger is not clearly the longest, and the tips are blunt and round. The thumb leaves the palm at about 45° in the same plane and curls up like another finger, with no thenar mass and no opposition. The palm is a thin flat paddle. From the front (6, MODEL hand front), the hand reads as a mitten. The reference hand is relaxed and thicker, with a fleshy thumb base, tapered fingers and some natural curl.
- **Fix:** Reduce the splay by about 50%. Grade finger lengths (middle > ring ≈ index > little) and thicken their roots slightly. Add a thenar pad and rotate the thumb about 30–45° toward palm-forward (opposed), and shorten it. Add a slight relaxed curl to the fingers. Thicken the palm by about 15–20%.

### 8. Head, jaw and neck: face too broad and round, no chin undercut, odd side profile — MODERATE
- **Images:** 11 (REF face vs MODEL face front), 7 (REF heads vs MODEL head side), 2/3 (MODEL side).
- **Problem:** The reference is a tall, narrow egg with a tapered chin. A subtle central brow/nose ridge splits the face into two planes, and the jaw clearly overhangs a narrower neck. The model face is broader and rounder at cheek level, the jaw corners are wide, and the jaw flows straight into an equally wide neck, so the chin does not read. parts.json gives a head width of 0.70 heads against a 0.61 target (ears included, but still wide). In profile (7), the cranium is flat-topped with a bulge at the upper back of the head, the face plane is flat and vertical, and the head and neck sit forward of the torso (2 side, 3 side). The result is a mannequin or "bean" read rather than an athletic head.
- **Fix:** Narrow the cheek/jaw ring by about 8–10% and taper toward the chin. Undercut under the jaw so the chin projects about 1 cm over the throat. Add a faint vertical centre ridge to the face. Round off the flat crown and reduce the occipital bulge. Move the head back about 1–1.5 cm so the ear sits over the neck. Narrow the neck slightly just under the jaw and add a hint of SCM (sternocleidomastoid) lines to its base.

### 9. Feet and toes: oversized flat plates and a peg row of identical toes — MODERATE
- **Images:** 6 (REF feet vs MODEL feet 3/4), 5 (MODEL legs front), 1 (overlay: red around both feet).
- **Problem:** The model's five toes are a row of equal-sized, evenly spaced cylinders at the front edge, like pegs. There is no big-toe dominance, no size cascade and no curl. The forefoot is thin and plate-like, and the ankle bones (malleoli) are missing. The overlay shows model-extra around both feet: the feet are too long/wide and turned out more than the reference. The reference toes are chunky and graded, the big toe is clearly the largest, and the foot has a high instep and visible ankle bones.
- **Fix:** Enlarge and separate the big toe and grade the others smaller toward the little toe, with a slight downward curl. Thicken the instep and forefoot by about 20%. Add the inner and outer ankle bumps. Shorten or narrow the foot by about 5% and reduce the toe-out angle by about 5°. Also check the dark dent on the top/inner right foot (5, MODEL legs front).

### 10. Lower abdomen and obliques: no inguinal "V", and soft blotchy abs — MODERATE
- **Images:** 4 (REF torso vs MODEL torso front), 3 (GAME front).
- **Problem:** The reference has a clear oblique swell at the waist sides and an inguinal "Apollo's belt" V running from the hip bone toward the groin. The model's lower abdomen, below the navel, is a blank flat slab, and its waist sides are straight. The six-pack is present but muddy and blotchy. The linea alba (centre groove) continues as a long crease into a slit-like navel.
- **Fix:** Add external oblique bulges (about 0.5 cm) above the iliac crest and an inguinal V groove. Firm up the ab block edges, shorten the linea alba below the navel, and round out the navel.

### 11. Calves in front view: straight tubes without the diamond flare — MINOR–MODERATE
- **Images:** 5 (REF legs vs MODEL legs front), 10 (MODEL knee 3/4).
- **Problem:** From the back and 3/4, the gastrocnemius (calf) bulge exists, but from the front the lower leg is a near-straight tube. The reference calves flare out in the upper third, especially on the inner side, before tapering to a thin ankle. Overlay calf bands are one-sided (red left, blue right), so width is not counted. The issue is the outline shape.
- **Fix:** Push the medial and lateral calf heads out about 0.5–0.8 cm in the upper third of the shin, and slim the lower third toward the ankle.

### 12. Glutes: low shelf-like projection — MINOR
- **Images:** 3 (GAME side, GAME back), 2 (MODEL side/back).
- **Problem:** In profile, the glute's maximum projection sits low and ends abruptly in a sharp fold, like a shelf. From the back, the glutes are two separate balls with a deep crease.
- **Fix:** Move the peak of the glute up about 2 cm and blend the upper glute into the lower back. Soften the gluteal fold.

### 13. Game LOD faceting on silhouettes — MINOR
- **Images:** 3 (GAME front: shoulder tops and elbows).
- **Problem:** Straight polygon segments are visible on the deltoid tops and at the elbows in the 8.9k mesh.
- **Fix:** Spend a few hundred more triangles, or an extra edge loop, on the deltoid cap and elbow silhouette.

### 14. Ears small and flat — MINOR
- **Images:** 11 (REF face vs MODEL face), 7.
- **Problem:** The model ears are thin flat ovals. The reference ears are slightly larger, with a C-shaped rim that stands off the head.
- **Fix:** Scale the ears up about 10% and give them a rim with a little outward flare.

### 15. Back detail: scapulae undefined, erectors read as two lines — MINOR
- **Images:** 4 (MODEL torso back), 3 (GAME back).
- **Problem:** The spine groove is fine, but the shoulder-blade and teres masses are missing, and the spinal erectors are two thin lines instead of rounded columns.
- **Fix:** Add subtle shoulder-blade edges, teres bulges and rounded erector columns, mainly through the normal map.

### 16. Missing clavicles and neck-base landmarks — MINOR
- **Images:** 4 (REF torso vs MODEL torso front), 11.
- **Problem:** The model has no clavicle line or suprasternal notch, so the base of the neck blends into the chest.
- **Fix:** Add a soft clavicle ridge and notch in the high mesh for the bake.

## Comparisons made
| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | T-pose front (1 left) | Model front + red/blue overlay (1 middle/right) | Full body |
| 2 | Flow and Boxing posed (2) | Model side, 3/4, back (2) | Full body (depth/posture) |
| 3 | Flow/Boxing + T-pose front (memory of 1) | Game LOD front/side/3/4/back (3) | Full body (in-game mesh) |
| 4 | REF torso (4) | Model torso front, 3/4, back (4) | Region |
| 5 | REF legs (5) | Model legs front, 3/4 (5) | Region |
| 6 | REF hand front (6) | Model hand front, hand top (6) | Close-up |
| 7 | REF feet (6) | Model feet 3/4 (6) | Close-up |
| 8 | REF head/neck front, REF B head Flow (7) | Model head side (7) | Close-up |
| 9 | REF shoulder front, same side (8) | Model shoulder front, 3/4 (8) | Close-up |
| 10 | REF elbow/forearm front (9) | Model elbow front, top (9) | Close-up |
| 11 | REF knee front (10) | Model knee front, 3/4 (10) | Close-up |
| 12 | REF face front (11) | Model face front (11) | Close-up |
| 13 | REF hand front (6) | Model hand palm (11) | Close-up |
| 14 | parts.json target widths | parts.json actual widths | Numeric (deltoid span +10%, head width +15% vs target; others within ~3%) |

Verdict: SIGNIFICANT ISSUES REMAIN
