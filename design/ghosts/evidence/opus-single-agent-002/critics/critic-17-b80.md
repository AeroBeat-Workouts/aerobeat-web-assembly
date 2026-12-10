Files opened: iter/b80/critic/0-PRIMARY-m1-head-neck.png, 0-PRIMARY-m2-shoulders-chest.png, 0-PRIMARY-m3-abs-pelvis.png, 0-PRIMARY-m4-thighs-knees.png, 0-PRIMARY-m5-calves-feet.png, 0-PRIMARY-m6-forearm-hand.png, 1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 17: b80 vs concept-B (adversarial, independent)

Reviewer stance: I judged surface forms against the concept-B front render. Silhouette agreement alone did not count as a match. I ignored render grain, edge fireflies and the cyan seam lines themselves.

## Ranked mismatches

### 1. Thighs: the taper is inverted, with a bulbous mass low on the thigh. **MAJOR**
- **Images:** m4 (thighs-knees), 5-legs (front + 3/4), 1-front-vs-ref (model panel), 3-game-lod (front).
- **What is wrong:** In the reference, the thigh is broadest high at the hip. It sweeps out along the vastus lateralis in the upper half and tapers toward the knee, with a compact vastus-medialis teardrop just above the inner knee. On the model, the thigh is narrow at the top and fills out into a round "drumstick/balloon" mass in the lower third, just above the knee. The outer sweep sits about 0.3–0.4 head too low. The inner bulge is a big round ball rather than a teardrop. At gameplay distance, the legs read as knock-kneed and club-like instead of athletic.
- **Fix:** Move the widest outer-quad point up by about 0.3 head, to roughly 40% down the thigh. Reduce the lower-thigh girth by about 10–15%, both lateral and medial. Shrink the medial mass to a teardrop no taller than about 0.35 head that ends at the patella's upper-inner edge. Add a little upper-thigh width at the hip root so the hip-to-thigh line is a continuous outward sweep.

### 2. Knees: a dark crater above and inside the kneecap; no readable patella. **MAJOR**
- **Images:** m4, 10-knees (front + 3/4), 5-legs, 3-game-lod.
- **What is wrong:** The reference knee has a clear patella plane, a vastus-medialis bulge on the inside and a soft groove between them. The model has a deep, blotchy dark depression above and inside the knee on both legs. It reads as a dent or hole, not as anatomy, and is visible in the game-LOD front view. There is no distinct kneecap form below the depression, so the knee becomes an undifferentiated tube.
- **Fix:** Fill the depression to about 30–50% of its current depth and make it a shallow crease that separates the vastus-medialis teardrop from the patella. Add a slightly raised, flattened oval patella plane centered on the knee and a soft infrapatellar dip below it.

### 3. Feet: a crater artefact on the instep, tiny bead toes, no big toe and thick ankles. **MAJOR**
- **Images:** m5 (calves-feet), 6-hands-feet (REF feet vs MODEL feet 3/4), 5-legs, 1-front-vs-ref.
- **What is wrong:**
  - **Crater:** Both feet have a round dark pit on the inner instep, where the arch and instep meet. It looks like a hole or a broken displacement, and it is the most "broken-looking" artefact on the model.
  - **Toes:** The toes are a row of small, equal beads glued to the front edge of a flat paddle. The reference has long toes with a clearly dominant big toe, a gap after the big toe, toes that step down in length, and a visible knuckle rise.
  - **Ankles:** They are cylindrical with no malleoli and no narrowing, so the shin flows into the foot like a cone. The reference ankle is narrow with an Achilles/malleolus read.
- **Fix:**
  - Remove or invert the instep dimple; the arch should be on the *underside/inner side edge*, not a pit on top.
  - Make the toes about 1.5–2× longer. The big toe should be about 1.6× the width of the others and separated by a groove. Taper the length of toes 2–5.
  - Narrow the ankle by about 10–15% just above the foot and add subtle bumps for the inner and outer malleoli.

### 4. Shoulder girdle: too wide, lumpy, and missing the deltoid cap and deltopectoral groove. **MAJOR**
- **Images:** m2 (shoulders-chest), 8-shoulders (front + 3/4), m1, 1-front-vs-ref (overlay), 2 (model back), 3-game-lod (back).
- **What is wrong:**
  - **Span:** The deltoid span is 0.658 m against a 0.595 m target (+10.6%, per parts.json), and it looks too wide in m2.
  - **Top silhouette:** The top line is a series of bumps (neck/trap knob, clavicle knob, deltoid knob) instead of the reference's one smooth trap slope rolling into a big, round deltoid cap.
  - **Front:** There is no deltopectoral groove, so the pec flows into the arm as one soft mass. In the reference the deltoid is a distinct, round, ball-like cap separated from the pec by a strong groove, with a deep armpit hollow below it.
  - **Underarm:** In the overlay the underside of the upper arm near the armpit is red (extra volume), giving a sagging, bat-wing underside. The armpit hollow is shallow.
- **Fix:**
  - Pull the outer deltoid in by about 3 cm per side.
  - Merge the trap and clavicle lumps into one continuous slope.
  - Sculpt a rounded deltoid cap ending in an insertion notch about 0.45 head down the arm.
  - Cut a deltopectoral groove from the clavicle to the armpit.
  - Remove about 1–1.5 cm of volume from the armpit and underarm and deepen the armpit hollow.

### 5. Pecs: soft, rounded, sagging lower border instead of square heroic plates. **MAJOR**
- **Images:** m2, 4-torso (REF torso vs MODEL torso front), 1-front-vs-ref.
- **What is wrong:**
  - **Shape:** The reference pecs are big, flat, squarish plates. The lower border is fairly horizontal near the sternum, then turns crisply up and outward into the armpit. The plate has a full, high upper chest just under the clavicle.
  - **Lower edge:** On the model, the lower pec edge is a soft, round, low shadow. It reads closer to soft rounded breasts than to a squared athlete chest, and the lower border does not sweep up to the armpit.
  - **Upper chest:** The upper pec is flat, and highlights pool on the clavicle bumps instead.
  - **Sternum:** The central groove is only a short notch in the upper chest; in the reference it runs the full height between the pecs.
- **Fix:**
  - Flatten and square the pec face.
  - Raise the inner-lower corner slightly and sharpen the lower border into a crisper edge (normal-map level) that turns up into the anterior armpit fold.
  - Add upper-chest fullness of about 0.5–1 cm.
  - Extend the sternal groove down to the bottom of the pecs.

### 6. Neck and jaw: a muddy dark patch under the chin, a short neck and no sternocleidomastoid V. **MODERATE-to-MAJOR**
- **Images:** m1 (head-neck), 11-face-palm (model face front), 7-head (model side), 3-game-lod (side).
- **What is wrong:**
  - **Under the chin:** A blotchy, mottled dark region spans the whole underside of the jaw and the front of the neck (m1 right panel). It looks like a smudge or bake error rather than an anatomical shadow.
  - **Neck:** The reference neck is clearly longer and slimmer under the chin. Two sternocleidomastoid cords converge in a V to the sternal notch, and the traps start lower. On the model the trap mass climbs almost to the jaw, so the neck looks short and stumpy.
  - **Side posture:** In side view the head and neck jut forward and the chin drops (a "vulture" posture) compared with the upright heroic head carriage in Flow and Boxing.
  - **Chin:** The model's lower face is broad and blunt. In 11, the head barely narrows from cheek to chin; the reference egg tapers clearly to a narrower, rounder chin.
- **Fix:**
  - Clean or rebake the submandibular region to a smooth, even shadow.
  - Lower the trap insertion on the neck by about 1–1.5 cm.
  - Add two shallow sternocleidomastoid ridges converging to the sternal notch.
  - Taper the lower third of the head by about 8–10% in width.
  - Bring the head and neck back about 1–2 cm over the torso and tilt the chin up slightly.

### 7. Abs and pelvis: a blurry grid that runs too low, no navel and no inguinal V or oblique flank. **MODERATE**
- **Images:** m3 (abs-pelvis), m2, 4-torso.
- **What is wrong:**
  - **Abs:** The reference abs are a subtle 6-pack that stops at the navel. Below it is a smooth lower belly framed by a clear inguinal (Adonis) V and an oblique bulge over the hip crest. The model's abs are a blurry stack of rectangles that continue below navel level.
  - **Missing forms:** There is no navel (the reference has an obvious one). There is no V-line and no oblique roll over the iliac crest. The flank between ribs and hip is a straight smooth wall.
- **Fix:**
  - End the rectus blocks at navel height, keeping 3 rows above the navel.
  - Add a navel dimple about 0.15 head below the last row.
  - Add a diagonal inguinal groove from the anterior iliac spine to the pubis on each side.
  - Add a gentle oblique bulge of about 0.5 cm over the hip crest.

### 8. Calves (front): straight tubes with no gastrocnemius flare. **MODERATE**
- **Images:** m5, 5-legs, 10-knees (3/4), 2 (side).
- **What is wrong:** In the reference front view, the lower leg flares just below the knee: the inner gastrocnemius bulges out on the medial side and the outer contour shows a soleus/peroneal swell. It then tapers strongly to a slim ankle. In front view the model's shin is a nearly parallel tube that stays thick down to the ankle. The 3/4 and side views do show a calf bump at the back, but it is invisible in the primary front read.
- **Fix:** Add about 1 cm of medial calf bulge in the upper third of the shin, a small lateral swell, and an about 15% taper from the calf peak to the ankle.

### 9. Hands: flat mittens with equal sausage fingers and a thumb that is not opposed. **MODERATE**
- **Images:** m6 (forearm-hand), 6-hands-feet (model hand front/top), 11-face-palm (palm).
- **What is wrong:**
  - **Pose:** The reference hand is posed pointing, so curl differences are expected and not counted.
  - **Volume and fingers:** Even allowing for pose, the model hand is very thin (0.072 m tall per parts.json) and paddle-like. The fingers are nearly equal in length and thickness and untapered, like sausages.
  - **Thumb:** It looks like a fifth parallel finger from the top, rather than a separate, opposed digit with a thenar pad.
  - **Missing forms:** There are no knuckle rises and no palm-heel thickness. From the front (m6) the hand is a tube with a rounded end.
  - **Reference:** The reference hand is heavier, with a fleshy thenar mass, clear knuckles and fingers that taper and differ in length.
- **Fix:**
  - Thicken the palm by about 25–30%, with more at the heel of the hand.
  - Taper the fingers toward the tips, with the middle finger longest and the pinky about 0.75× its length.
  - Splay the thumb about 30–40° forward and downward from the palm plane, with a thenar bulge.

### 10. Forearm and elbow: no bowling-pin forearm; the elbow pinches. **MODERATE**
- **Images:** 9-elbows (REF vs model front/top), m6, m2.
- **What is wrong:** The reference forearm has a strong brachioradialis/extensor mass just below the elbow and tapers clearly to a slim wrist. The model forearm is a near-uniform tube with a mild bump. At the elbow the model has a pinched waist (visible in the elbow top view) and a dark smudgy dip in front view, so the upper arm and forearm look like two sausages joined by a constriction.
- **Fix:**
  - Fill the elbow pinch so the contour is continuous.
  - Add an upper-forearm mass of about 1 cm on the outer/top side, in the first 35% of the forearm.
  - Taper the forearm by about 25% to the wrist.

### 11. Lats, back and side depth: weak V-taper flare, lumpy upper back and a flat side profile. **MODERATE**
- **Images:** 1-front-vs-ref (overlay), 4-torso (model torso back), 2-views (model side/back vs Flow), 3-game-lod (back/side).
- **What is wrong:**
  - **Lat flare:** The overlay shows blue (missing) along one flank from the armpit down to the waist. The reference lat flare below the armpit is not matched, even though measured chest width is 0.39 m against 0.375 m. The extra width sits high in the delts, not in the lats.
  - **Back view:** The upper back silhouette repeats the trap/delt lumps. There is no scapula or teres read, and the lower back is a long featureless plane with a strong spine groove.
  - **Side view:** The chest projects little in front of the abdomen, so the torso is almost a board. The Flow and Boxing references show a deep, barrel-like heroic chest.
- **Fix:**
  - Move about 1–1.5 cm of width per side from the delts into the lats just below the armpit.
  - Add scapula edges and a teres mass in the normal or high mesh.
  - Push the pec and rib cage forward about 1.5–2 cm in side profile.
  - **Caution:** The overlay may also include a small registration offset, since the leg colours flip side to side. Verify with a centred overlay before acting on the exact amounts.

### 12. Glutes: slightly low, separate balls in back view and a small bump in side view. **MINOR**
- **Images:** 2-views (model back/side), 3-game-lod (back/side).
- **What is wrong:** In the back view the glutes read as two separate rounded balls sitting low. In the side view the glute is a modest bump with a sharp kink into the lower back. The Boxing reference implies a fuller, higher glute that blends into the lower back.
- **Fix:** Raise the top of the glute about 1 cm, soften the lumbar kink, and add a little volume at the upper-outer glute.

### 13. Head shape and ears. **MINOR**
- **Images:** m1, 11-face-palm, 7-head.
- **What is wrong:** Apart from the jaw taper (item 6), the model crown is a bit narrower and taller-domed than the reference's broader egg top. The ears are about right in size and placement; they are a fraction high and slightly thin in front view.
- **Fix:** Widen the upper cranium by about 3–5% and drop the ears about 0.5 cm.

### 14. Arm length and proportion. **MINOR**
- **Source:** parts.json gives arm length 0.604 m against a 0.62 m target (−2.6%). Height (1.812 against 1.805 m), neck, waist and hip all match within about 1%.
- **Fix:** Lengthen the forearm and hand by about 1.5 cm combined.

### Render-only notes (not counted as defects)
- White firefly sparkle on the silhouette top edges (m1, m2, m6, m5 feet) and black fuzzy fringes under the arms in 1-front come from the render. They are not mesh problems.

## Comparisons made
| # | Comparison | Zoom | Matched framing + lighting? |
|---|---|---|---|
| 1 | REF head-neck vs model (m1) | region / close-up | Yes |
| 2 | REF shoulders-chest vs model (m2) | region | Yes |
| 3 | REF abs-pelvis vs model (m3) | region | Yes |
| 4 | REF thighs-knees vs model (m4) | region | Yes |
| 5 | REF calves-feet vs model (m5) | region / close-up | Yes |
| 6 | REF forearm-hand vs model (m6) | close-up | Yes (reference hand pose differs: pointing) |
| 7 | REF T-pose front vs model front vs silhouette overlay (1) | full body | Framing matched; lighting not matched (model rendered bright) |
| 8 | Concept-B Flow/Boxing vs model side/3-4/back (2) | full body, depth judgement | No (different poses and views) |
| 9 | Game mesh (8.9k + normal map) front/side/3-4/back (3) | full body, gameplay read | No reference pairing; LOD read only |
| 10 | REF torso vs model torso front/3-4/back (4) | region | Approximate framing; lighting not matched |
| 11 | REF legs vs model legs front/3-4 (5) | region | Approximate framing; lighting not matched |
| 12 | REF hand/feet vs model hand front/top and feet 3/4 (6) | close-up | Approximate; lighting not matched |
| 13 | REF head front + Flow head vs model head side (7) | close-up | No (different view angle) |
| 14 | REF shoulder vs model shoulder front/3-4 (8) | close-up | Approximate framing; lighting not matched |
| 15 | REF elbow/forearm vs model elbow front/top (9) | close-up | Approximate framing; lighting not matched |
| 16 | REF knee vs model knee front/3-4 (10) | close-up | Approximate framing; lighting not matched |
| 17 | REF face vs model face front; model palm (11) | close-up | Approximate framing; lighting not matched |
| 18 | parts.json measured widths vs targets | numeric | n/a |

Close-ups of the shoulders, hands, feet, face and joints (elbows, knees) were all compared. Several have MAJOR findings.

**Verdict: SIGNIFICANT ISSUES REMAIN**
