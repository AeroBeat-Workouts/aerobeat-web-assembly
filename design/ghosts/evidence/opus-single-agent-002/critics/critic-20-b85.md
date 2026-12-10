Files opened: critic/parts.json, critic/0-PRIMARY-m1-head-neck.png, critic/0-PRIMARY-m2-shoulders-chest.png, critic/0-PRIMARY-m3-abs-pelvis.png, critic/0-PRIMARY-m4-thighs-knees.png, critic/0-PRIMARY-m5-calves-feet.png, critic/0-PRIMARY-m6-forearm-hand.png, critic/1-front-vs-ref.png, critic/2-views-vs-conceptB.png, critic/3-game-lod.png, critic/4-torso.png, critic/5-legs.png, critic/6-hands-feet.png, critic/7-head.png, critic/8-shoulders.png, critic/9-elbows.png, critic/10-knees.png, critic/11-face-palm.png (all under design/ghosts/evidence/opus-single-agent-002/iter/b85/critic/)

# Critic 20 — iteration b85 vs concept-B front render

Independent, adversarial review. I judged surface forms in the primary matched panels first, then used the other views for depth and back anatomy. I ignored the cyan seam lines, the white firefly/rim noise along lit silhouettes, and grain.

## Ranked mismatches

1. **Pecs / chest mass — MAJOR** (m2, 4-torso front, 8-shoulders front, 1-front)
   - **Reference:** two large, square, slab-like pecs project clearly from the ribcage. They have a strong, near-horizontal lower border with a deep cast shadow underneath. Their outer edge rolls up into a thick front armpit fold that tucks under the deltoid.
   - **Model:** the pecs are low-relief bumps on a flat plate. The lower-border shadow shows only near the midline and fades toward the sides. The outer third of each pec flattens into a shallow concave plane before the arm, so there is no front armpit fold (8-shoulders: the arm joins a flat chest wall). In 1-front the chest reads as a narrow ribbed panel rather than the reference's broad armour-like slabs.
   - **Fix:** raise pec projection by about 1.5–2× (roughly +10–15 mm at the pec centre in the subd mesh). Square off the lower border and push it about 2–3% of torso height lower at the sides so it runs nearly level, then rises steeply at the outer edge into the armpit. Add a front armpit fold that bridges the pec into the underside of the deltoid.

2. **Abs read as a ribcage or washboard — MAJOR** (m2, m3, 1-front, 3-game-lod front, 4-torso front/3/4)
   - **Reference:** three rows of soft, blocky abs (six-pack), with the top row partly under the pec border. Below the navel the lower belly is smooth and slightly domed. The linea alba groove is moderate.
   - **Model:**
     - There are 4–5 rows of small, sharp horizontal bars that continue below navel height into the lower belly (m3, top half).
     - A very deep, dark vertical groove runs unbroken from the sternum to the pubis.
     - At gameplay distance (1-front, 3-game-lod) this reads as a ribcage or skeleton, not an athletic abdomen.
   - **Fix:** use three rows, each block about 1.5× taller, plus a fourth row only as a faint lower pair. Remove segmentation below the navel line (about z 1.00). Reduce the linea alba depth by about 50%, and fade it out between the pecs and below the navel.

3. **Thigh shape: bulbous "jodhpur" upper thigh, pinched above the knee — MAJOR** (m4, 5-legs front/3/4, 10-knees, 3-game-lod front)
   - **Reference:** the quads sweep in a long, fairly even outer curve. The vastus lateralis is widest around mid-thigh. A clear inner teardrop (vastus medialis) sits just above and inside the knee, and the outer contour narrows smoothly into a compact knee.
   - **Model:**
     - The upper outer thigh balloons out just below the hip (m4 top corners, 5-legs front at y≈120–260).
     - The thigh then necks in hard above the knee, so in 1-front and 3-game-lod the legs read as drumsticks.
     - On the inner side above the knee there is a dark hollow pit instead of the inner teardrop bulge (m4, 10-knees front).
   - **Fix:** move the outer thigh maximum down about 8–10 cm, toward mid-thigh, and cut about 10–15% of the upper-outer bulge. Replace the inner-knee hollow with a convex teardrop of about 8–10 mm relief.

4. **Head shape: wide blunt jaw; bullet/lightbulb rather than egg — MAJOR** (m1, 11-face-palm, 7-head side)
   - **Reference:** an inverted egg. The cranium is clearly the widest part, the cheeks taper steadily, and the chin is narrow and rounded (jaw width at the chin is about 45–50% of maximum head width). A soft central vertical ridge suggests a nose plane.
   - **Model:** the sides run almost parallel from the ears down to a broad, flat-bottomed chin (jaw width about 70% of maximum). The crown looks narrower than the jaw-to-cheek band, which reads as a helmet or lightbulb. Side view (7): the face plane is flat and vertical, the occiput overhangs strongly behind the neck, and there is a sharp notch at the back of the neck where it meets the head. The face also lacks the reference's faint brow-to-nose ridge, so it looks flatter.
   - **Fix:** narrow the lower third of the head by about 20–25%, tapering to a rounded chin. Keep or slightly widen the upper cranium. Pull the occiput in about 8–10 mm and soften the back-of-neck junction. Add a very faint central vertical facial ridge.

5. **Shoulders/deltoids: too wide, a hump on top of the arm, weak cap — MAJOR** (m2, 8-shoulders front/3/4, 1-front overlay, parts.json)
   - **Measurements (parts.json):** deltoid span is 0.658 m against a 0.595 target, about +11% too wide.
   - **Reference:** each deltoid is a big, round, three-quarter cap. It rises in one continuous convex arc from the trap, wraps the front of the shoulder down to a clear insertion, and a groove separates it from the pec.
   - **Model:** the trap line dips, and then the deltoid sits as a separate lump on top of the arm, giving a hunched "shoulder pad" look. The front head does not wrap down toward the pec, and the underside of the shoulder is flat. The overlay shows red (model extra) along the top and bottom of the upper arms next to the torso; these are vertical bands, so horizontal misregistration does not explain them.
   - **Fix:** cut the outer shoulder about 30 mm per side, or move the shoulder joint inward. Merge the trap-to-deltoid line into one convex arc. Enlarge the front deltoid head so it overlaps the upper-outer pec with a defined groove between them.

6. **Armpit pinch / crease artefact — MODERATE** (m2 at both armpits, 8-shoulders front)
   - A sharp dark sliver or crease line appears where the underside of the upper arm meets the torso wall, on both sides. It looks like a pinched or overlapping fold, not anatomy, and it shows at gameplay distance as dark notches beside the chest.
   - **Fix:** relax the armpit socket verts and blend them into the lat and pec folds. This should come for free if the front armpit fold in item 1 is built.

7. **Neck short, traps sit high on the neck, no neck-muscle V — MODERATE** (m1, 7-head)
   - **Reference:** a visible neck column below the chin, with the two front neck muscles (sternocleidomastoids) forming a V to the sternal notch, and traps sloping down from mid-neck.
   - **Model:** the traps begin almost directly under the chin, so the neck looks short and thick. There are no front neck muscles, and a dark shadow band sits under the chin.
   - **Fix:** lower the trap attachment on the neck by about 10–15 mm and add sternocleidomastoid ridges converging to the sternum (about 3–4 mm relief).

8. **Pelvis and flank: no oblique flare, iliac line or Adonis V — MODERATE** (m3, 4-torso front)
   - **Reference:** the obliques flare over the iliac crest at navel-to-hip height. A clear inguinal V runs into the groin, and the pubic area is soft and rounded.
   - **Model:** the torso sides run nearly straight from waist to thigh, with no oblique roll and no inguinal grooves. The groin is a plain smooth arch.
   - **Fix:** add oblique bulges of about 6–8 mm over the hip line, plus shallow inguinal grooves running diagonally from the iliac crest to the groin.

9. **Ankles thick, lower leg tube-like — MODERATE** (m5, 5-legs front, 10-knees 3/4)
   - **Reference:** in front view the calf shows a clear inner gastrocnemius belly and an outer curve, then tapers to a narrow ankle with ankle bones (malleoli) before the foot widens.
   - **Model:** the shin is a smooth tube with little calf contour from the front. The ankle barely narrows and runs straight into the foot like a stump.
   - **Fix:** narrow the ankle by about 15–20%, add small malleoli bumps, and add an inner calf bulge in the upper third of the lower leg.

10. **Forearm taper and lumpy elbow — MODERATE** (m6, 9-elbows front/top)
    - **Reference:** a bowling-pin forearm, with heavy forearm muscle mass just below the elbow and a strong taper to a slim wrist.
    - **Model:** the forearm is nearly a uniform tube, and the wrist stays thick into the hand. The top view outline is wavy, with three soft bumps that read lumpy rather than muscular.
    - **Fix:** add +10–15% girth in the top third of the forearm and take −15% at the wrist. Smooth the elbow into one clean dip.

11. **Hands: paddle fingers, thumb not opposed — MODERATE** (m6, 6-hands-feet front/top, 11 palm)
    - **Reference:** an articulated hand. The pointing pose differs, which is acceptable for a neutral base mesh, but the thumb clearly sits on the palm's side, opposed and angled, and the fingers taper.
    - **Model:**
      - From the front the fingers merge into a mitten paddle.
      - From the top and palm views the four fingers are thick, equal, untapered sausages.
      - The thumb runs parallel to the fingers in the same plane, almost as a fifth finger.
      - The palm is short.
    - **Fix:** taper the fingers toward the tips and stagger their lengths (middle finger longest). Rotate the thumb about 30–45° down and toward the palm, from a fleshier thenar (thumb-base) pad. Lengthen the palm by about 10%.

12. **Feet and toes: a row of beads — MODERATE** (m5, 6-hands-feet feet 3/4, 5-legs)
    - **Reference:** a long foot with a raised instep, a visible arch, and a dominant big toe. The smaller toes are separated, slightly splayed and curled.
    - **Model:** the toes are five near-identical round nubs in a straight line across a squared-off front. The big toe is not larger, the instep is low and flat, and the arch is not readable.
    - **Fix:** make the big toe about 1.5× the width of the others and separate it with a wider gap. Taper the toe lengths along the curve from big toe to little toe. Raise the instep about 8 mm and carve in the inner arch.

13. **Back: smooth tube, lats as side balloons — MODERATE (inferred; no reference back view)** (2-views back, 4-torso back, 3-game-lod back)
    - The upper back has no shoulder blades or teres/rhomboid planes, only a deep spinal groove. The lats appear as separate rounded side bulges rather than a broad sheet sweeping from the armpit to the waist. This is weaker than the depth implied by the Flow/Boxing posed concepts.
    - **Fix:** flatten the lat bulges into a wide fan, add shoulder-blade and teres forms, and reduce the spinal groove depth by about 30%.

14. **Clavicle / upper-chest line missing — MINOR** (m1, m2)
    - The reference shows the upper pec edge sloping up into the shoulder along the collarbone line. The model's upper chest is a featureless flat shelf.

15. **Glutes — MINOR** (2-views back, 3-game-lod back)
    - The glutes read as two separate balls with a hard lower crease. They could merge more into the hip and outer thigh, but they are acceptable for the build.

16. **Ears — MINOR** (m1, 11, 7)
    - Size and placement are close to the reference. The side-view ear is a simple C-shaped nub, which is fine at this budget.

Proportions (overall height, waist and hip) match the parts.json targets closely. The main deviations are deltoid span (+11%) and chest width (0.389 vs 0.375, about +4%).

## Comparisons made

- m1 head-neck: reference vs model at **matched framing and lighting**. Head outline, jaw, neck length, traps.
- m2 shoulders-chest: **matched framing and lighting**. Pecs, deltoids, armpits, abs, upper trap line.
- m3 abs-pelvis: **matched framing and lighting**. Abs rows, navel zone, flank/obliques, groin.
- m4 thighs-knees: **matched framing and lighting**. Quad sweep, inner knee teardrop, knee.
- m5 calves-feet: **matched framing and lighting**. Calf, ankle, toes.
- m6 forearm-hand: **matched framing and lighting**. Forearm taper, wrist, hand/thumb.
- 1-front-vs-ref: full-body reference vs model, front. Lighting is not matched (model rendered bright). Overlay used only for vertical bands (upper arms), not horizontal one-sided bands.
- 2-views-vs-conceptB: Flow/Boxing posed concepts vs model side, 3/4 and back. Used for depth and back inference; not matched.
- 3-game-lod: game mesh (8.9k tris + normal map) front, side, 3/4 and back. Used for gameplay-distance read; not matched to the reference.
- 4-torso: reference torso crop vs model torso front, 3/4 and back zooms. Different lighting.
- 5-legs: reference legs vs model legs front and 3/4 zooms. Different lighting.
- 6-hands-feet: close-ups of reference hand vs model hand front and top, and reference feet vs model feet 3/4. Different lighting.
- 7-head: reference head front and Flow head vs model head side close-up.
- 8-shoulders: close-up of reference shoulder vs model shoulder front and 3/4.
- 9-elbows: close-up of reference elbow/forearm vs model elbow front and top.
- 10-knees: close-up of reference knee vs model knee front and 3/4.
- 11-face-palm: close-up of reference face vs model face front, plus the model palm (underside) view.
- parts.json: measured vs target widths (deltoid span +11%, chest +4%; neck, waist and hip on target; arm length −3%).

Close-ups of shoulders, hands, feet, face and joints were all compared. Several items are MAJOR.

SIGNIFICANT ISSUES REMAIN
