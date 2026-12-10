Files opened (all in iter/b108/critic/): parts.json, 0-PRIMARY-m1-head-neck.png, 0-PRIMARY-m2-shoulders-chest.png, 0-PRIMARY-m3-abs-pelvis.png, 0-PRIMARY-m4-thighs-knees.png, 0-PRIMARY-m5-calves-feet.png, 0-PRIMARY-m6-forearm-hand.png, 0-SECONDARY-turnaround-side-back.png, 1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png

# Critic 31 — b108 vs concept-B front render (adversarial, independent)

Overall: the silhouette widths are close to target (parts.json key widths within ~2%). The SURFACE FORMS are where this model still departs from concept B. The head and neck junction, the pecs and the deltoid caps are the three forms that most change the in-game read. Beyond those, the legs, feet, hands and abs are noticeably softer or lumpier than the reference.

## Ranked mismatches

### 1. Head → jaw → neck junction (MAJOR)
- **What is wrong:** The reference head is an egg: widest at temple/cheek level, then narrowing to a clearly rounded chin. That chin sits *over* a visibly narrower neck, with a shadowed underside shelf and two sternocleidomastoid cords forming a V into the pit of the neck. The model head is a reverse taper: the cranium is narrower and the outline *widens* downward into the neck. There is no chin underside and no jaw shelf, so head and neck read as one column, like a thumb or a light bulb. In side view the whole head is tilted forward with a flat, slanted face plane, the occiput barely projects past the neck, and the neck juts forward.
- **Fix:** Pull the lower face in so the chin is about 15–20% narrower than the cheek width. Add an undercut of about 1.5–2 cm under the chin/jaw so the neck starts clearly inside the head silhouette. Widen the upper cranium by about 5–8% at temple level. Rotate the head back so the face is vertical, and add occipital mass behind the ear line. Add two shallow SCM ridges converging on the sternal notch.
- **Evidence:** 0-PRIMARY-m1 (both panels), 11-face-palm (REF face vs MODEL face front), 7-head (MODEL head side), 2-views (MODEL side).

### 2. Pectorals: shape, plane and lower border (MAJOR)
- **What is wrong:** The reference pecs are broad, flat-faced, roughly square plates. They have a crisp lower border that runs diagonally *upward* into the armpit, a full upper pec right under the clavicle, and a shallow sternal groove. The model pecs are smaller rounded mounds sitting low, with a soft hollow upper chest under the clavicle. They have a deep dark undercut beneath the inner/lower edge, and their lower border droops rather than rising to the armpit. In 4-torso front and 3/4 views the result reads as breasts, not a male chest. The sternal notch is a sharp V cut at the top only.
- **Fix:** Fill the upper pec and clavicular head (+1–1.5 cm forward projection just under the clavicle). Flatten the pec face into a plane. Reduce the inner/lower undercut depth by about 50%. Reshape the lower border into a straight diagonal that rises about 4–5 cm from the sternum to the armpit fold. Extend the pec laterally so it tucks under the deltoid.
- **Evidence:** 0-PRIMARY-m2 (center chest), 4-torso (REF torso vs MODEL torso front and 3/4), 8-shoulders (MODEL 3/4).

### 3. Deltoid caps and trapezius slope (MAJOR)
- **What is wrong:** In the reference, the deltoid is a large separate ball cap. It bulges past the arm line, is separated from the pec by a deltopectoral groove, and is separated from the biceps by a visible insertion. The traps rise steeply from the deltoid up to a high neck base, so the neck sits inside a trapezoid. On the model, the deltoid is a modest hump mostly on top of the arm, with no front or pec separation; the arm leaves the torso like a tube. The trap line runs nearly flat from neck to shoulder with a small kink, giving a coat-hanger shoulder. Together with item 1, this makes the neck look long and the shoulders weak.
- **Fix:** Add deltoid volume of about +1–1.5 cm outward/forward at the cap. Cut a clear deltopectoral groove and a deltoid insertion notch about 1/3 down the upper arm. Raise the trap mass where it meets the neck by about 2 cm so the shoulder line slopes up to the neck.
- **Evidence:** 0-PRIMARY-m2 (shoulders), 0-PRIMARY-m1 (shoulder line), 8-shoulders (REF vs MODEL front), 3-game-lod front.

### 4. Thighs and knees: form distribution (MODERATE, borders on MAJOR)
- **What is wrong:** The reference thigh is a full column. The inner thighs fill toward the crotch, the outer sweep is long, and there is a distinct vastus-medialis teardrop just above and inside a small, narrow knee, plus a sartorius diagonal. The model puts too much mass high and outer on the thigh (balloon/jodhpur bulge with a hot highlight) and too little inner-thigh mass, which leaves an inverted-V gap below the crotch. The knee area is wide and lumpy, and a large dark smudge in the center reads as a hole rather than a patella with a VMO bulge beside it.
- **Fix:** Shift about 1 cm of outer-upper thigh volume down and inward. Fill the inner thigh (adductors) about 1 cm toward the midline in the top third. Narrow the knee by about 8–10%. Replace the central cavity with a small raised patella, plus a distinct VMO teardrop above-inside it.
- **Evidence:** 0-PRIMARY-m4 (both legs), 5-legs (REF vs MODEL front), 10-knees (REF knee vs MODEL knee front).

### 5. Ankles, feet and toes (MODERATE)
- **What is wrong:** In the reference, the shin narrows to a slim ankle with visible malleoli. The foot is long, with a high arch, a prominent big toe and graduated, spread toes. On the model, the ankle is nearly as wide as the foot (elephant/cast look) and the forefoot is a short, boxy slab. The toes are five tiny, near-identical beads in a straight row with no big-toe dominance, and the foot looks short in front view. The model's lower-leg outer contour bulges high and outward, while the reference's main calf bulge is inner/medial.
- **Fix:** Taper the ankle by about 15% and add inner/outer malleolus bumps. Make the big toe about 1.5–2× the width of the other toes, and stagger toe length and size. Add a visible instep/arch rise. Move the calf mass medially.
- **Evidence:** 0-PRIMARY-m5, 6-hands-feet (REF feet vs MODEL feet 3/4), 5-legs.

### 6. Hands: size and finger form (MODERATE)
- **What is wrong:** The reference hand (front view) is big and meaty. The back of the hand is broad and tall and there are clear knuckles (the reference is posed pointing; ignore the pose). The model hand is a thin paddle: palm height is about 0.27 head (0.072 m) against a target palm width of 0.38 head (about 28% too narrow per parts.json). The fingers are uniform, equal-thickness sausages with no taper, no knuckles and evenly fanned tips. The thumb reads as a weak tube, and from the palm there is no thenar pad. At gameplay distance the hands read as small mittens.
- **Fix:** Widen the palm by about 25%. Taper each finger by about 20% toward the tip. Vary finger lengths (middle longest, little finger clearly short). Add a thenar mound and push the thumb root forward/down out of the palm plane.
- **Evidence:** 0-PRIMARY-m6, 6-hands-feet (REF hand vs MODEL hand front/top), 11-face-palm (MODEL palm).

### 7. Forearm and elbow (MODERATE)
- **What is wrong:** The reference forearm is a clean wedge: a strong brachioradialis/extensor bulge just past the elbow, then a smooth taper to a slim wrist. The model forearm is a near-uniform tube with two lumps (a sausage-link double bulge across the elbow region, visible in the top view). It has no dominant bulge near the elbow and a weak taper.
- **Fix:** Merge the two lumps into one bulge about 3–5 cm distal to the elbow, at about +10% radius. Make the taper to the wrist linear and smooth.
- **Evidence:** 9-elbows (REF vs MODEL front/top), 0-PRIMARY-m6.

### 8. Abs, obliques and lower abdomen (MODERATE)
- **What is wrong:** The reference rectus is a smooth, softly separated 3-pair six-pack, with a linea alba groove, a navel, then a smooth lower belly. Oblique flanks lead to inguinal V lines that frame the pelvis. The model abs are blurry horizontal bars clustered high, with a patchy, checkered look. Below them the abdomen and pelvis are a flat, featureless plane: no inguinal V, no oblique roll, and no soft pubic mound. The waist-to-hip transition reads like a straight tube.
- **Fix:** Define 3 rows of rectus blocks with a vertical linea alba. Spread them from under the pec to just above the navel. Soften the tile edges. Add an oblique bulge above the iliac crest and two inguinal grooves converging toward the crotch.
- **Evidence:** 0-PRIMARY-m3, 0-PRIMARY-m2 (lower half), 4-torso.

### 9. Back: lat lobes and spine trench (MODERATE; secondary reference)
- **What is wrong:** In the back view the lats are rounded side lobes protruding at mid-torso, giving a bumpy hourglass instead of a smooth V taper from armpit to waist. The spinal erector trench is a very deep, long dark channel from the shoulder blades to the sacrum. The upper back and scapulae are flat, and the rear deltoids are underdeveloped compared with the proposed turnaround.
- **Fix:** Move the lat mass up and out so it peaks just below the armpit and tapers in a straight line to the waist. Halve the spinal groove depth. Add scapula and teres planes.
- **Evidence:** 0-SECONDARY (PROPOSED BACK vs MODEL back), 4-torso (MODEL torso back), 3-game-lod back.

### 10. Side posture and chest depth (MODERATE; secondary + Flow)
- **What is wrong:** In side view the model torso is a flat plank with little chest projection and the head and neck thrust forward. The proposed side view and the Flow pose show a projecting chest, an upright neck stacked over the shoulders, and the head balanced over the neck. The glute and calf profiles are acceptable.
- **Fix:** Add about 1.5 cm of forward chest projection at the pec line. Bring the neck and head back over the shoulder line (tied to item 1).
- **Evidence:** 0-SECONDARY (side), 2-views (MODEL side vs Flow), 3-game-lod side.

### 11. Neck-base dark crease ring (MINOR → MODERATE if geometric)
- **What is wrong:** There is a dark, noisy band around the bottom of the neck/chin in the front render. It is either a deep crease or an AO pocket from the missing jaw shelf. The reference shows no such ring.
- **Fix:** Check this after item 1. If it is geometric, relax the crease.
- **Evidence:** 0-PRIMARY-m1, 0-PRIMARY-m2 (top center).

### 12. Ears (MINOR)
- **What is wrong:** The reference ears are tall, flat and slim, spanning roughly the mid third of the head height and lying close to the skull. The model ears are shorter rounded nubs that sit slightly low and protrude more.
- **Fix:** Lengthen the ears by about 30% upward and flatten them against the head.
- **Evidence:** 11-face-palm, 0-PRIMARY-m1, 7-head.

### 13. Game-LOD faceting and normal-bake patchiness (MINOR)
- **What is wrong:** The polygonal kinks on the outer thigh and knee silhouettes, plus the patchy abs, are visible on the 8.9k mesh.
- **Fix:** Move some edge loops toward the knees and thighs.
- **Evidence:** 3-game-lod (front, tq).

### 14. Crotch / pubic mound (MINOR, partly intentional)
- **What is wrong:** The reference has a smooth, small, rounded mound. The model is flat there.
- **Note:** This is acceptable given the intentional omission, but a soft mound would help the pelvis read (see item 8).
- **Evidence:** 0-PRIMARY-m3.

## Comparisons made
1. **0-PRIMARY-m1 head-neck:** reference crop vs model, matched framing + lighting. Compared head outline, chin, neck width, SCM and trap slope.
2. **0-PRIMARY-m2 shoulders-chest:** matched framing + lighting. Compared pec planes and lower border, deltoids, sternum, upper abs and lat edges.
3. **0-PRIMARY-m3 abs-pelvis:** matched framing + lighting. Compared rectus, navel, obliques, inguinal V and crotch.
4. **0-PRIMARY-m4 thighs-knees:** matched framing + lighting. Compared quad sweep, VMO, patella, inner thigh and knee width.
5. **0-PRIMARY-m5 calves-feet:** matched framing + lighting. Compared ankle width, foot length, toes and calf bulge.
6. **0-PRIMARY-m6 forearm-hand:** matched framing + lighting. Compared forearm wedge, hand size and finger form (ignoring the reference pointing pose).
7. **1-front-vs-ref:** full-body front side by side. The overlay was used only for two-sided bands, and I drew no conclusions from one-sided bands.
8. **2-views-vs-conceptB:** Flow and Boxing poses vs model side, 3/4 and back. Not matched framing or lighting; used for depth and volume only.
9. **0-SECONDARY turnaround:** proposed side/back vs model side/back. Not matched, and the reference is unapproved; used for back and side only.
10. **3-game-lod:** game mesh, 4 views, with no reference. Checked faceting and normal-map read.
11. **Close-ups (reference crop vs model close-up, approximately matched framing, not identical lighting):**
    - 4-torso: chest
    - 5-legs: legs
    - 6-hands-feet: hand and feet zooms
    - 7-head: front head plus Flow head vs model side
    - 8-shoulders: shoulder close-up
    - 9-elbows: elbow close-up
    - 10-knees: knee close-up
    - 11-face-palm: face plus model palm
12. **parts.json numeric check:**
    - Widths: within about 2%.
    - Arm length: 0.604 vs 0.62 (−2.6%).
    - Hand palm: 0.27 vs 0.38 head (palm under-wide).
    - Head depth: OK.

Close-ups of shoulders, hands, feet, face and joints (elbow, knee) were all compared. Several MAJOR items remain.

**Verdict: SIGNIFICANT ISSUES REMAIN**
