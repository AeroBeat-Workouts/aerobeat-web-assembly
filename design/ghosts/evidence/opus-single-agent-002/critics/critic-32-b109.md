Files opened: critic/0-PRIMARY-m1-head-neck.png, critic/0-PRIMARY-m2-shoulders-chest.png, critic/0-PRIMARY-m3-abs-pelvis.png, critic/0-PRIMARY-m4-thighs-knees.png, critic/0-PRIMARY-m5-calves-feet.png, critic/0-PRIMARY-m6-forearm-hand.png, critic/0-SECONDARY-turnaround-side-back.png, critic/1-front-vs-ref.png, critic/2-views-vs-conceptB.png, critic/3-game-lod.png, critic/4-torso.png, critic/5-legs.png, critic/6-hands-feet.png, critic/7-head.png, critic/8-shoulders.png, critic/9-elbows.png, critic/10-knees.png, critic/11-face-palm.png, critic/parts.json (all under design/ghosts/evidence/opus-single-agent-002/iter/b109/)

# Critic 32 — iteration b109 vs concept-B front render

Reviewer: independent adversarial critic, review only. No earlier reviews were read.

Overall: the measured silhouette numbers are close to target (parts.json: chest 0.379 vs 0.375, waist 0.281 vs 0.287, hip 0.329 vs 0.327). The **surface forms** inside that silhouette still diverge strongly from the render. The upper body especially reads as soft and lumpy rather than as the clean, heroic, plate-like anatomy of concept B.

## Ranked mismatches

### 1. Chest / pectorals — MAJOR
- **Image:** 0-PRIMARY-m2 (right vs left); 4-torso (MODEL torso front); 1-front-vs-ref (MODEL front); 3-game-lod (front).
- **What is wrong:** In the reference, each pec is a broad, flat, squarish slab. Its upper edge runs under the clavicle, its lower edge is nearly horizontal across the sternum and then sweeps *up* into the armpit, and its inner edge meets a shallow sternal groove. On the model, each pec is a rounded cup-shaped mound. The darkest shadow is a crescent *under the inner-lower* pec, so the chest reads as sagging or breast-like, especially in 4-torso and the game-LOD front. The sternum also reads as a **bright raised ridge** (a vertical highlight in m2), not a groove. The pecs don't reach far enough toward the deltoid, so the upper-outer chest falls off too early.
- **Fix:** Flatten the pec mound by about 40–50% at its centre and spread the volume toward the upper-outer quadrant and the armpit tendon. Raise the lower border about 1.5–2 cm at the sternum and make it a crisp, nearly horizontal shelf that rises toward the armpit. Turn the sternal line into a shallow concave groove of about 3–4 mm instead of a ridge.

### 2. Neck / trapezius / clavicle — MAJOR
- **Image:** 0-PRIMARY-m1; 7-head (MODEL head side); 4-torso; 1-front-vs-ref.
- **What is wrong:** The reference has a clear neck column, about 0.25 head high from under the chin to the trapezius line. It shows a sternocleidomastoid V converging on a clavicle/jugular notch, and the traps fall in a smooth diagonal from the neck to the deltoid. On the model the chin almost sits on the shoulder shelf: the visible neck is roughly a third of the reference's. The neck base is a **dark, noisy, blotchy band** that looks like a shading or normal crease, not anatomy. The trapezius is an almost horizontal shelf, with no SCM forms and no clavicle definition.
- **Fix:** Lengthen the visible neck about 2–3 cm by lowering the trap/neck-base ring, not by raising the head. Sculpt two SCM strands converging to a notch above the sternum, plus a subtle clavicle ridge. Give the traps a straight diagonal slope of about 20–25° from neck to acromion. Investigate and remove the dark crease at the neck base; check the normals and the baked-normal seam.

### 3. Head shape — MAJOR
- **Image:** 0-PRIMARY-m1; 11-face-palm (REF face vs MODEL face front); 7-head (MODEL head side).
- **What is wrong:** The reference head is a tall, narrow **inverted egg**, widest high on the cranium and tapering steadily through the cheeks to a small, rounded, slightly projecting chin. The model head is a **boxy capsule**: the sides are almost parallel down to the jaw, the jaw corners are as wide as the cranium, and the chin is broad and flat-bottomed. parts.json confirms the head is 0.73 heads wide against a 0.61 target, about 20% too wide. In side view (7-head) the head looks like a rectangular block pitched forward, with a flat face plane and a hard step where the jaw meets the neck. It lacks the reference's rounded skull back and soft chin projection.
- **Fix:** Narrow the head about 15–20% overall, concentrated in the lower half. The jaw should be about 60–65% of the cranium width at the chin ring. Round the cranium top and back. Pitch the face plane upright (back about 8–10°) and give the chin a small forward-down projection. The ears are acceptable; keep them as elongated vertical ovals at mid-head height.

### 4. Deltoids / shoulder mass / upper arm thickness — MAJOR
- **Image:** 0-PRIMARY-m2; 8-shoulders (REF vs MODEL shoulder front); 1-front-vs-ref overlay (blue band along the top of *both* shoulders and traps, so the evidence is symmetric and not a registration artefact).
- **What is wrong:** In the reference, the deltoids are big, round, separate caps sitting clearly above and outside the trap line. That gives the "heroic athlete" shoulder width and roundness, with an obvious insertion notch where the deltoid meets the biceps. On the model, the line from neck to elbow is one continuous low slope. The deltoid is a gentle bump with no separation from the pec or trap, and the top of the shoulder is about 1.5–2.5 cm low. The upper arm is a slender tube without the reference's thick biceps and triceps mass. In 8-shoulders, the armpit is a pinched crease where the reference has a soft, full armpit hollow.
- **Fix:** Add about 1.5–2 cm of rounded cap volume on top of and in front of each shoulder. Make the deltoid a distinct form, with a visible groove against the pec and a V insertion about halfway down the humerus. Thicken the upper arm about 10–15%, mostly through a biceps front bulge. Open the armpit crease into a rounded hollow.

### 5. Latissimus / torso sides / back — MAJOR
- **Image:** 0-PRIMARY-m2 (model sides under the armpit); 4-torso (MODEL torso front, torso back); 0-SECONDARY (MODEL back); 3-game-lod (back).
- **What is wrong:** The reference torso tapers in a clean V from wide lats at the armpit to the waist, with smooth sides. On the model, each lat is a **separate rounded balloon** stuck to the side of the ribcage. In m2 there is a hard dark edge where the lat meets the chest, and in the back view the two lumps at upper-outer back level read like side-bulging breasts. Below those lumps, the torso drops straight down as a barrel, so the V taper is lost even though the widths in parts.json are near target.
- **Fix:** Merge the lat volume into the ribcage: remove the outline crease and blend it over about 6–8 cm. Make the lats a long wedge that fans from the armpit to the lower back and peaks just under the armpit. Pull the mid-ribcage sides in about 1 cm so the side line tapers continuously to the waist.

### 6. Abdominals — MODERATE
- **Image:** 0-PRIMARY-m2, 0-PRIMARY-m3; 4-torso.
- **What is wrong:** The reference abs are a neat, narrow, subtle six-pack with small rectangular blocks, a soft linea alba, and the navel well below the third row. The model abs are **blurred horizontal stripes** that run too wide, out past the rectus into the obliques. In m3 they read like ribs or stacked bands across the whole belly. The block edges are smeared, which suggests the bake or displacement is low-resolution, and the stripes are too deep relative to the subtle reference. The navel is a vague smudge.
- **Fix:** Confine the rectus blocks to about 60% of the waist width. Use a 3×2 grid with a clear central groove and shallower transverse grooves, at about half the current depth. Fade the oblique region into a smooth flank. Add a small, definite navel pit.

### 7. Pelvis / inguinal / crotch — MODERATE
- **Image:** 0-PRIMARY-m3; 1-front-vs-ref.
- **What is wrong:** The reference has a clear iliac-crest/inguinal "V" running from the flanks down to the pubis, a gentle lower-belly mound, and a modest smooth bulge at the crotch, with the thighs separating from a low crotch. The model pelvis is a featureless tube with no V. The crotch notch starts as a sharp, high, inverted-V slit, so the thighs look like they split straight out of the belly.
- **Fix:** Sculpt the inguinal V, with a groove of about 3–5 mm along the iliac line. Add the subtle lower-abdominal mound and smooth pubic mass. Round the crotch apex into a soft U and confirm the crotch height of about 0.818 m.

### 8. Thighs and knees — MODERATE
- **Image:** 0-PRIMARY-m4; 5-legs; 10-knees.
- **What is wrong:** In the reference, the quads sweep outward with a long vastus lateralis curve, and a teardrop vastus medialis sits just above and inside the knee. The patella is a definite plate, and a slim, clean taper runs into the knee. On the model the upper thigh is a single **round balloon** with a big specular blob, and the knee is a dark pinched hollow. There is no patella, no VMO teardrop, and no rectus or lateralis separation. In the 3/4 views the back of the thigh has an extra hamstring hump.
- **Fix:** Move thigh mass down and outward. Reduce the top-front bulge about 1 cm, add a lateral sweep peaking at mid-thigh, and add an inner VMO teardrop about 4–8 cm above the knee joint. Build a flat patella plate with a small fat pad below it instead of the dark dent. Soften the back hump.

### 9. Ankles, feet and toes — MODERATE
- **Image:** 0-PRIMARY-m5; 6-hands-feet (REF feet vs MODEL feet 3/4); 5-legs.
- **What is wrong:** The reference ankles narrow sharply, with visible malleolus bumps. The feet are long, with a broad, splayed forefoot, a high instep and arch, a distinct large big toe, and individually shaped toes that decrease in size. On the model the shin stays thick down to the foot, so the ankles look thick-set. The toes are a **row of tiny equal pearls** along the front edge, with no distinct big toe and no toe length progression. The forefoot is narrow and the instep is flat.
- **Fix:** Pinch the ankle ring about 15–20% narrower and add the malleoli: inner higher, outer lower. Widen the forefoot about 10% and make the big toe about 1.5× the other toes' width, separated by a deeper gap. Make the toes graded in length and slightly longer overall, and raise the instep.

### 10. Hands — MODERATE
- **Image:** 0-PRIMARY-m6; 6-hands-feet; 11-face-palm (MODEL palm).
- **What is wrong:** The reference hand has a broad, flat back, defined knuckles, and fingers with joint segmentation. The reference is posed pointing, so the pose difference itself is acceptable for a T-pose rig. The model fingers are **uniform, evenly spaced sausage tubes**, like a rake in the top view, with almost equal lengths. The middle finger isn't longest, there are no knuckle bumps or joint creases, and the thumb hangs as a separate tube under the palm instead of sitting on the side and front. From the front (m6) the hand reads as a thin paddle.
- **Fix:** Grade finger lengths: middle longest, ring ≈ index, pinky noticeably shorter. Narrow the gaps and fan the fingers only slightly. Add knuckle bumps and two joint creases per finger. Move the thumb root up to the side of the palm at about 45° forward. Thicken the palm near the thenar pad.

### 11. Forearm / elbow — MODERATE
- **Image:** 0-PRIMARY-m6; 9-elbows (REF vs MODEL elbow front/top).
- **What is wrong:** The reference forearm bulges strongly near the elbow (brachioradialis and flexor mass) and tapers smoothly to a slim wrist. On the model, the elbow region reads as **two sausage bulges with a waist between them**, which gives a segmented look in 9-elbows top. The forearm's peak mass sits too far toward the wrist, and the taper is weak.
- **Fix:** Fill the waist at the elbow ring. Move peak forearm mass to the upper third, about 3–5 cm below the elbow, then taper continuously to the wrist, which should be about 0.6× the peak.

### 12. Calves / lower leg — MODERATE
- **Image:** 0-PRIMARY-m5; 5-legs.
- **What is wrong:** The reference calves show a clear diamond: gastrocnemius bulges both medially and laterally in the upper shin, then narrow quickly to a slim Achilles and ankle. The model lower leg is a mostly straight tube with a mild inner bulge and little lower taper.
- **Fix:** Raise and increase the gastrocnemius bulge, about +0.5–1 cm each side at the upper third. Pull in the lower third toward the narrowed ankle.

### 13. Side posture / head pitch — MODERATE (secondary reference only)
- **Image:** 0-SECONDARY (MODEL side vs proposed side); 3-game-lod (side); 7-head.
- **What is wrong:** In side view the model's head and neck jut forward and the face plane tilts down. The chest has little forward projection, so the profile looks slumped. The proposed turnaround stands upright, with a vertical neck behind the chin and a fuller ribcage.
- **Fix:** Rotate the head and neck back about 8–10° and add about 1–1.5 cm of forward chest projection at pec level.

### 14. Back spine grooves — MINOR
- **Image:** 4-torso (MODEL torso back); 0-SECONDARY (MODEL back).
- **What is wrong:** The spinal erector channel is a long, deep pair of dark parallel lines that read like a seam. The back blocking is otherwise soft and undefined, with no scapula or trapezius diamond.
- **Fix:** Soften and widen the spinal groove. Add a subtle scapula, teres, and trap diamond.

### 15. Game-LOD shading — MINOR
- **Image:** 3-game-lod (front, tq).
- **What is wrong:** Sparkly or stippled highlights appear on the right shoulder and chest, and there are hard dark creases at the armpits and neck base. The ab and pec forms read rougher than on the high mesh.
- **Fix:** Check the tangent-space bake and cage at the armpit and neck. Smooth the normals across the subdivision-level-1 seam areas.

## Comparisons made
- 0-PRIMARY-m1 head-neck: reference vs model at **matched framing and lighting**. Compared head outline, jaw taper, neck length, SCM, traps, and the neck-base crease.
- 0-PRIMARY-m2 shoulders-chest: **matched framing and lighting**. Compared pec planes and borders, sternal line, deltoid caps, lat sides, and upper abs.
- 0-PRIMARY-m3 abs-pelvis: **matched framing and lighting**. Compared ab grid width and depth, navel, inguinal V, and crotch shape.
- 0-PRIMARY-m4 thighs-knees: **matched framing and lighting**. Compared quad sweep, VMO, patella, and knee taper.
- 0-PRIMARY-m5 calves-feet: **matched framing and lighting**. Compared calf diamond, ankle width, malleoli, forefoot, and toes.
- 0-PRIMARY-m6 forearm-hand: **matched framing and lighting**. Compared forearm bulge and taper, hand paddle, and thumb placement.
- 1-front-vs-ref: full front, side by side; lighting and material not matched (model is light grey). In the overlay I used only symmetric bands (shoulder/trap top). I ignored the one-sided red/blue bands on the legs and torso as a probable horizontal misregistration.
- 2-views-vs-conceptB: posed Flow/Boxing reference vs model side, 3/4, and back, not matched. Used only for depth and volume (chest projection, glutes, calves).
- 0-SECONDARY turnaround: proposed side and back vs model side and back, not matched and lower priority. Used for posture, lat shape, and back.
- 3-game-lod: 8.9k-triangle game mesh, front/side/3-4/back, no reference. Checked for bake and shading artefacts and confirmed the LOD carries the same form problems.
- 4-torso: reference torso crop vs model front, 3/4, and back; framing roughly matched, lighting not.
- 5-legs: reference legs vs model front and 3/4; framing roughly matched, lighting not.
- 6-hands-feet: **close-up** of reference hand and feet vs model hand front/top and feet 3/4.
- 7-head: **close-up** of reference head front and posed Flow head vs model head side.
- 8-shoulders: **close-up** of reference shoulder (same side) vs model shoulder front and 3/4.
- 9-elbows: **close-up** of reference elbow/forearm vs model elbow front and top.
- 10-knees: **close-up** of reference knee (same side) vs model knee front and 3/4.
- 11-face-palm: **close-up** of reference face vs model face front, plus the model palm.
- parts.json: cross-checked head width (0.73 vs 0.61 heads), neck, chest, waist, hip, and arm-length numbers against the visual findings.

Close-ups of shoulders, hands, feet, face, and joints (elbow, knee) were all compared. Several MAJOR items remain.

SIGNIFICANT ISSUES REMAIN
