Files opened: critic/0-PRIMARY-m1-head-neck.png, critic/0-PRIMARY-m2-shoulders-chest.png, critic/0-PRIMARY-m3-abs-pelvis.png, critic/0-PRIMARY-m4-thighs-knees.png, critic/0-PRIMARY-m5-calves-feet.png, critic/0-PRIMARY-m6-forearm-hand.png, critic/1-front-vs-ref.png, critic/2-views-vs-conceptB.png, critic/3-game-lod.png, critic/4-torso.png, critic/5-legs.png, critic/6-hands-feet.png, critic/7-head.png, critic/8-shoulders.png, critic/9-elbows.png, critic/10-knees.png, critic/11-face-palm.png, critic/parts.json (all under design/ghosts/evidence/opus-single-agent-002/iter/b89/)

# Critic 22: iteration b89 compared with the concept-B front render

Reviewer: independent adversarial critic, review only. I had not seen any earlier reviews.
Bottom line: the silhouette is close in broad strokes. The surface anatomy is still mostly soft and blurred. In particular, the chest, neck, traps, shoulders and V-taper do not read as concept B's heroic athlete.

## Ranked mismatches

### 1. Pectorals are flat and lack a lower border (MAJOR)
- **Image:** m2 shoulders-chest (right panel vs left). Also 4-torso (model torso front) and 1-front.
- **What's wrong:**
  - In the reference, two large convex pec plates are clearly separated by a deep sternal groove. Each has a crisp, heavy lower border (the shelf) that sweeps diagonally up into the armpit. A shadow under that shelf separates the pecs from the ribcage. The pecs fill the chest from clavicle to about nipple height and wrap outward into the deltoid groove.
  - In the model, the pecs are two small highlight bumps sitting high, just under the clavicles. The lower pec border is only a vague, wide, dark smudge with no shelf or undercut. The outer pec does not wrap into the armpit. The chest reads as a nearly flat plate with a soft swelling.
- **Fix:**
  - Add about 1.5–2.5 cm of forward projection at the lower-middle pec mass. Move the mass down so its peak sits at nipple height (the reference's nipple level), not near the clavicle.
  - Cut a defined lower border, about 1 cm deep, that rises diagonally to the anterior armpit fold.
  - Make the sternal groove narrower and sharper.
  - Bake this into the normal map so the shelf still reads at 8.9k tris.

### 2. Neck, traps and head junction: thin, pinched stalk with no sternocleidomastoid (SCM) or trap slope (MAJOR)
- **Image:** m1 head-neck, 7-head (model head side), 11-face-palm (model face front), 4-torso.
- **What's wrong:**
  - In the reference, the neck is a solid column. Two strong SCM cords run from behind the ears to the sternal notch, and the traps rise as a high slope from the mid-neck to the deltoid. The chin sits clearly forward and over the neck, with a jaw undercut.
  - The model neck is narrow (parts.json: 0.109 m vs 0.128 m target, which is 15% too thin). It pinches directly under the chin, and a dark, grimy, blotchy patch appears there (m1).
  - The model has no SCM forms.
  - The traps are almost absent. The shoulder line runs nearly flat from a low neck base, so the model looks long-necked and narrow-shouldered at the top.
  - In side view (7-head), the head-to-neck transition is a straight, sock-like line from chin to chest, with no jaw or chin undercut.
- **Fix:**
  - Widen the neck to the target 0.128 m, or slightly more at the base.
  - Add SCM ridges in a V converging on the sternal notch.
  - Raise the trap mass by about 2–3 cm at mid-shoulder so the neck-to-deltoid line becomes a clear slope.
  - Add a jaw/chin undercut of about 1 cm in profile.
  - Investigate and remove the dark mottled shading under the chin. It looks like a normal-map or AO bake error, or a pinched-vertex shading error.

### 3. Deltoids read as a flat, lumpy shelf rather than round caps; the shoulder span is too wide (MAJOR)
- **Image:** m2, 8-shoulders (model shoulder front vs ref), 1-front, 3-game-lod front.
- **What's wrong:**
  - In the reference, each deltoid is a big round ball that overhangs the arm, clearly separated from the pec by a deltopectoral groove. The top-of-shoulder silhouette rises over the cap and then drops sharply into the upper arm.
  - In the model, the shoulder is a long, gently undulating horizontal ridge. A small bump sits near the acromion, but there is no cap volume and no groove from the pec.
  - The arm continues the shoulder line almost unchanged, so it reads as a coat hanger.
  - parts.json gives a deltoid span of 0.656 m vs 0.595 m target, about 10% too wide. The width is coming from a stretched shelf, not from muscle.
- **Fix:**
  - Pull the shoulder joint inward about 3 cm per side.
  - Rebuild the deltoid as a spherical cap that is 2–3 cm thicker, with a visible insertion notch on the upper arm.
  - Carve a deltopectoral groove.
  - Under the arm, the reference shows a deep armpit hollow framed by the pec and lat folds. The model armpit is a shallow crease.

### 4. Torso V-taper and lat flare are missing; the torso reads as a column (MAJOR)
- **Image:** 1-front (model front), m2, 4-torso (model front and back), 3-game-lod front and back.
- **What's wrong:**
  - The reference torso tapers clearly from the armpits, where the lats and serratus flare wide, down to a narrow waist. The ribcage sides are convex and descend in a V.
  - The model torso sides drop almost straight from the armpit. There is a small bulge at the lower ribs (dark lateral bulge in m2) instead of a flare at the top.
  - The back view (4-torso, 3-game-lod back) shows a broad, smooth slab. The lats are faint, there is no scapula or teres definition, and the traps are barely visible.
  - The waist matches the target number (0.287 m), but without the upper lat flare the heroic V is lost at gameplay distance.
- **Fix:**
  - Add 1.5–2 cm per side of lat/serratus width just below the armpit (z ~1.25–1.30).
  - Remove the low-rib side bulge.
  - On the back, add scapular plates and teres/infraspinatus forms, and a stronger lat edge that converges toward the lumbar spine.

### 5. Abs are a blurry smear with no crisp six-pack, linea alba or oblique edges (MODERATE, bordering on MAJOR)
- **Image:** m2, m3 abs-pelvis, 4-torso.
- **What's wrong:**
  - The reference has crisp rectangular ab blocks in three rows, a clear vertical linea alba, a definite navel cup, and lateral oblique edges where the rectus meets the obliques.
  - The model's abs are out-of-focus horizontal bands. Their edges are soft gradients with no definite plane changes. The linea alba is barely visible below the top row.
  - The top row of blocks sits too high and merges with the soft pec underside.
  - The rectus-to-oblique boundary is not defined, so the waist reads as one soft volume.
- **Fix:**
  - Sharpen the ab displacement falloff to roughly half its current radius so the blocks gain plane edges.
  - Deepen the linea alba and the tendinous inscriptions by 3–5 mm.
  - Add the rectus lateral border.
  - Make sure the normal-map bake resolution preserves these grooves. The current blur suggests a low-frequency bake or field.

### 6. Thighs are bulbous with the wrong mass distribution, and the knee reads as a dark blotch (MODERATE)
- **Image:** m4 thighs-knees, 5-legs, 10-knees, 1-front.
- **What's wrong:**
  - In the reference, the quads have a distinct vastus lateralis sweep on the outer mid-thigh and a teardrop vastus medialis set low on the inner thigh just above the knee. The rectus femoris runs down the front, the patella is a defined bony block, and the narrow tendon area lies below it.
  - The model thigh is widest near the hip, like a balloon or bowling pin, and tapers evenly to the knee. The vastus medialis is a vague shadow bump. The knee is a dark, irregular blotch with no patella plane.
  - In 5-legs front, the outer thigh above the knee also shows a lumpy kink.
- **Fix:**
  - Move about 1.5 cm of outer-thigh volume from the hip region down to mid-thigh.
  - Add a defined teardrop vastus medialis about 1 head-tenth above the knee.
  - Model a patella block with a subtle infrapatellar dip.
  - Smooth the lumpy outer kink.

### 7. Calves are straight tubes with weak gastrocnemius bulges (MODERATE)
- **Image:** m5 calves-feet, 5-legs, 2-views (Flow/Boxing calves).
- **What's wrong:**
  - From the front, the reference shows a clear inner gastrocnemius bulge high on the shin, then a long taper to a slim ankle with visible malleoli.
  - The model shin from the front (m5) is a nearly uniform cylinder with little taper. The ankle is thick and the bulge is minimal.
  - The 3/4 view (5-legs) shows some calf at the back, but the inner-calf bulge does not read from the front.
- **Fix:**
  - Add 1–1.5 cm medial calf bulge at the upper third of the shin.
  - Slim the ankle by about 10–15%.
  - Add malleolus bumps.

### 8. Forearm is a uniform tube, and the hand is a mitten or duck-bill (MODERATE)
- **Image:** m6 forearm-hand, 6-hands-feet, 11-face-palm (palm), 9-elbows.
- **Forearm:** The reference forearm has a heavy brachioradialis/extensor bulge just past the elbow, then tapers strongly to a slim wrist. The model forearm (m6) is close to a constant-diameter tube with only a slight taper. The wrist is not distinctly narrower.
- **Hand:**
  - The reference hand has a broad palm, defined knuckles, long separated fingers and a large, clearly opposed thumb with a visible thenar mass.
  - From the front (m6), the model's four fingers are fused into one slab. The thumb hangs below as a separate parallel slab, so the hand reads as a duck bill or clamp.
  - From the top and palm views (6, 11), the fingers are sausages of nearly equal length and thickness, with no knuckle definition. The thumb is short, low and barely angled out. The palm has no thenar or hypothenar pads.
- **Fix:**
  - Add a forearm bulge of about 1 cm in the proximal third, and a wrist about 15% slimmer.
  - Splay the thumb about 30–40° from the palm plane and lengthen it.
  - Add a thenar mass.
  - Stagger the finger lengths: the middle finger longest, the little finger shortest by about 30%.
  - Add slight knuckle bumps and taper the fingertips.

### 9. Head shape has no chin or jaw, and the cranium is too broad and bulbous (MODERATE)
- **Image:** m1, 7-head, 11-face-palm (ref face vs model face front).
- **What's wrong:**
  - The reference head is a tall, smooth egg with gently tapering cheeks and a soft but definite chin that sits forward of the neck. It has a subtle vertical central plane (brow/nose ridge shading) and slight cheek planes.
  - The model cranium is wider and rounder at the top. The lower face funnels straight into the neck with no chin end.
  - The face is also missing the subtle central ridge and side planes.
  - In side view (7-head), the head is a bean tilted forward, the back of the skull is flatter than an egg, and there is no chin projection.
  - parts.json: head width 0.73 heads vs 0.61 target. The model head is about 20% too wide.
- **Fix:**
  - Narrow the cranium about 10–15% at temple height.
  - Close off the lower face into a chin that projects about 1 cm forward of the throat, with an undercut.
  - Add a very soft vertical facial ridge plane.
  - Round out the occiput.

### 10. Feet are short, and the toes are a row of equal beads (MODERATE)
- **Image:** m5, 6-hands-feet (ref feet vs model feet 3/4), 5-legs.
- **What's wrong:**
  - The reference feet are large and long. The toes are individually separated and spread, with a clearly dominant big toe, and they slope down in length from the big toe outward. The arch and instep are visible.
  - The model foot is short (0.95 vs 1.0 heads) and blocky. The toes are five near-identical small round nubs in a straight row.
  - The big toe is not larger or separated by a gap.
  - From the front, the forefoot is a flat pancake with no instep rise.
- **Fix:**
  - Make the big toe about 1.5× the width of the others, with a gap.
  - Step the toe lengths down outward.
  - Add an instep height of about 1 cm.
  - Lengthen the forefoot slightly.

### 11. Pelvis has no inguinal V, oblique flare over the hip or groin form (MODERATE)
- **Image:** m3 abs-pelvis.
- **What's wrong:**
  - The reference shows external obliques bulging over the iliac crest, a strong inguinal ligament V running from the hips toward the groin, and a rounded groin mass.
  - In the model, the lower abdomen is a smooth, featureless sheet, and the hip sides run straight into the thighs.
  - The groin is a flat, smooth arch. That is acceptable as intentional omission, but there is no inguinal groove framing it.
- **Fix:**
  - Add an inguinal groove 3–5 mm deep along the V line.
  - Add an oblique flank bulge of about 1 cm above the iliac crest.

### 12. Back anatomy is under-modelled (MODERATE; inferred, since the reference is front-only)
- **Image:** 4-torso back, 3-game-lod back, 2-views back.
- **What's wrong:**
  - The spine groove exists, but there are no scapula borders, the trap diamond and rhomboids are missing, and the lats are faint.
  - The glutes are two separate ball shapes set slightly low with a sharp crease, which looks cartoony against a smooth back.
  - The posed Boxing and Flow references imply a strongly muscled back and V.
- **Fix:**
  - Add scapular planes and a trap diamond.
  - Blend the upper glute edge into the lower back with a gluteus medius mass at the hip side.

### 13. Elbows and upper arms are lumpy, with weak biceps and triceps (MINOR to MODERATE)
- **Image:** 9-elbows, m2, 8-shoulders.
- **What's wrong:**
  - The reference upper arm has a clear biceps belly and triceps mass, and a defined inner-elbow crease where the forearm bulge overlaps.
  - The model upper arm is thin relative to the deltoid ridge. The elbow region (top view) has wavy, evenly spaced lumps that read like rings rather than muscle.
- **Fix:**
  - Add a biceps belly (front) and triceps (back), each about 1 cm.
  - Replace the ring-like ripples with one elbow-crease form.

### 14. Ears are small and stubby; their placement is acceptable (MINOR)
- **Image:** m1, 11-face-palm, 7-head.
- **What's wrong:** The reference ears are tall, flat, slightly flared ovals at mid-head height. The model ears are shorter, thicker nubs, set slightly low.
- **Fix:** Make the ears about 20% taller and thinner, and raise them slightly.

### 15. Dark noisy fringe at the armpits, torso sides and under the chin (MINOR, possible artefact)
- **Image:** 1-front (model front: dark speckled fringe under the arms and torso sides), m1 (grimy shading under the chin).
- **What's wrong:** Apart from the general render grain, which I am not counting, there are localized dark blotches under the chin and along the inner arm. This may be a normal-map seam or bake cage issue, or shading from a pinched mesh.
- **Fix:** Check the bake cage and tangent seams in these areas.

## Comparisons made
1. **0-PRIMARY-m1 head-neck:** ref render vs model, matched framing and lighting. Covered neck width, SCM, traps, chin and head width.
2. **0-PRIMARY-m2 shoulders-chest:** matched framing and lighting. Covered pecs, deltoids, armpits, V-taper and upper abs.
3. **0-PRIMARY-m3 abs-pelvis:** matched framing and lighting. Covered abs, linea alba, navel, obliques, inguinal V and groin.
4. **0-PRIMARY-m4 thighs-knees:** matched framing and lighting. Covered quad mass distribution, vastus medialis and patella.
5. **0-PRIMARY-m5 calves-feet:** matched framing and lighting. Covered the front calf bulge, ankle, toes and instep.
6. **0-PRIMARY-m6 forearm-hand:** matched framing and lighting. Covered the forearm taper and hand/thumb read.
7. **1-front-vs-ref:** full-body proportion and silhouette. Lighting was not matched (the model is light grey). I did not use the overlay bands as evidence because of possible misregistration.
8. **2-views-vs-conceptB:** Flow and Boxing posed refs vs model side, 3/4 and back, used for depth, calves, back and glutes. Not matched; depth is inferred.
9. **3-game-lod:** 8.9k-tri game mesh front, side, 3/4 and back, for the gameplay-distance read. Not matched to the ref.
10. **4-torso:** ref torso vs model front, 3/4 and back. Close-up zoom; framing approximate, lighting not matched.
11. **5-legs:** ref legs vs model front and 3/4. Zoom; framing approximate, lighting not matched.
12. **6-hands-feet:** ref hand and feet vs model hand front, top and feet 3/4. Close-up; not matched.
13. **7-head:** ref head front, ref posed head, model head side. Close-up; not matched.
14. **8-shoulders:** ref shoulder (same side) vs model shoulder front and 3/4. Close-up; framing approximate.
15. **9-elbows:** ref elbow/forearm vs model elbow front and top. Close-up; framing approximate.
16. **10-knees:** ref knee vs model knee front and 3/4. Close-up; framing approximate.
17. **11-face-palm:** ref face vs model face front, plus model palm. Close-up; framing approximate.
18. **parts.json:** measured widths vs targets. Deltoid span +10%, neck −15%, head width 0.73 vs 0.61 heads, foot length 0.95 vs 1.0 heads. Chest, waist and hip widths are within tolerance.

Close-ups of the shoulders, hands, feet, face and joints (elbow, knee) were all compared. Several items are MAJOR.

**Verdict: SIGNIFICANT ISSUES REMAIN**
