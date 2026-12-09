Files opened: iter/b19/critic/1-front-vs-ref.png, iter/b19/critic/2-views-vs-conceptB.png, iter/b19/critic/3-game-lod.png, iter/b19/critic/4-torso.png, iter/b19/critic/5-legs.png, iter/b19/critic/6-hands-feet.png, iter/b19/critic/7-head.png, iter/b19/critic/parts.json

# Critic 03 — ghost base body, iteration b19

Scope: the concept-B T-pose front reference (silhouette and proportions), the Flow/Boxing poses (depth and volume), the high-mesh renders and the 7.5k-triangle game mesh with its normal map. I ignored the cyan contour texture, colour, lighting and render grain (including the dithered shadow under the arms).

Overlay note: the red/blue overlay in image 1 has a steady horizontal offset. The left edge is red and the right edge is blue along the whole leg and torso. So I treated the one-sided strips as registration error. Only symmetric or local differences count below.

Manifest note: `deltoid_span_z1.40 = 0.796` against a 0.595 target looks alarming, but the z = 1.40 slice cuts through the horizontal arms. It does not measure the shoulders. In the overlay, the outer edge of the model's shoulders roughly matches the reference. Do not "fix" shoulder width from that number.

## Ranked mismatches

### 1. Chest: the pecs read as a shelf, with a trench beneath and bulging flanks — MAJOR
- **Front (high mesh and game mesh):** the lower edge of the pecs is a deep, dark, nearly horizontal trench right across the chest. In image 3's front view it looks like a belt or a cut, not a muscle edge. The reference's lower pec border is a soft diagonal that rises toward the armpit, with a gentle shadow.
- **Sternum:** the gap between the pecs is a deep dark V-notch. Together with the trench, the pecs read as a separate plate stuck onto the torso.
- **Flanks:** directly below the armpits, the sides of the rib cage swell outward into a barrel, then pinch in at the waist. The chest silhouette goes in and out instead of making the reference's clean V-taper from lat to waist. This is visible in images 1, 3 and 4, and from the back in image 2.
- **Side (images 2 and 3, game mesh):** the pecs stick out as a ledge with a concave undercut, which reads as a bosom or shelf. The rest of the torso is thin front-to-back. In the Flow pose the chest has depth that blends smoothly into the ribs and belly.
- **Fix:** soften the lower pec border by about 50–70% in depth and turn it into a diagonal that rises to the armpit. Fill the sternum notch to a shallow groove. Remove the flank bulge so the outer edge tapers straight from the lat to the waist. Add about 1.5–2 cm of front-to-back depth to the rib cage and upper belly so the pecs sit on a full chest rather than overhanging it.

### 2. Shoulders, deltoids and armpits: no distinct deltoid cap, webbed armpit, lumpy upper arm — MAJOR
- The reference's main feature is a large, round deltoid cap, clearly wider than the upper arm, with a notch at the bicep. On the model, the traps slope straight into the arm and the deltoid is only a mild bump. "Broad deltoids" does not come across, especially in the game mesh (image 3, front and back).
- The overlay shows extra red mass at the top of the shoulders. The shoulder/arm root sits slightly high, and the deltoid mass sits on top rather than out to the side.
- The underside of the arm joins the torso low and diagonally, like a bat wing. The armpit should be a clear notch at about the height of the top of the pecs.
- In 3/4 view (images 2 and 4), the top of the upper arm shows a row of three lumps (deltoid, mid upper arm, near the elbow). It looks like a string of sausages, not a deltoid and a biceps.
- **Fix:** build a rounded deltoid cap that pushes about 1.5 cm further sideways and forward/back, with a clear valley where it meets the pec and a notch at its insertion. Lower the top of the trap/deltoid line slightly. Raise and deepen the armpit and cut back the lat webbing under the arm. Merge the mid-arm lump into one biceps bulge on the front of the arm.

### 3. Thighs: jodhpur bulge high on the outer thigh, lumpy inner knee — MAJOR
- The widest point of the thigh sits right below the hip, on the outside, and it is wider than the hips. The legs read as jodhpurs or saddlebags in images 1, 3 (game front) and 5. In the reference, the outer thigh runs on smoothly from the hip and the quad sweep peaks around mid-thigh.
- The inner muscle above the knee (vastus medialis) shows as two separate knobs, plus a separate knee lump. The reference has one teardrop shape flowing into the kneecap.
- **Fix:** move the outer-thigh peak down to about 40–50% of thigh length and reduce the bulge just below the hip by about 1–1.5 cm per side. Merge the inner-knee knobs into one teardrop sitting low and inside, just above the knee.

### 4. Head too small, neck too long ("pinhead") — MODERATE
- The overlay shows blue (missing) on both sides and over the top of the head. The model's head is about 10–15% smaller than the reference's.
- The manifest agrees: head height is 0.228 m against 0.262 m (0.87 head units), and the chin sits higher than the 1.543 m target.
- The neck is 0.084 m long against about 0.052 m (0.2 head units), about 60% too long. Combined with the heavy traps, the head looks undersized on a column of neck.
- **Fix:** scale the head up about 12% about the crown, and lower the chin to about 1.543 m so the neck shortens. Keep the neck width (0.139 m is fine).

### 5. Feet are toeless flippers — MODERATE
- From the front (images 1 and 3), the forefoot widens into flat paddles. From 3/4 (images 5 and 6), the feet are smooth socks with no hint of toes and a blunt tip.
- The brief allows simplified toes, but there needs to be at least a separate big toe, a toe line and a narrower, rounder forefoot. The reference has a clear big toe and toe row, a raised instep and a visible arch.
- **Fix:** narrow the forefoot about 10%. Add a big-toe split and 2–3 toe grooves (normal map or 1–2 edge loops). Raise the instep and add a ridge at the ball of the foot.

### 6. Hands: stubby glove fingers, wrong thumb — MODERATE
- The fingers are short, equal-length parallel cylinders, about a third of hand length. Real fingers are about 45%, and the middle finger is longest.
- The thumb is a long sausage hanging below the palm near the wrist, not opposed. From the front (image 6) the hand is a flat paddle with a thumb dangling underneath.
- It reads as a hand, but a cartoon glove more than the reference's anatomical hand.
- **Fix:** make the fingers about 35% longer, staggered (index and ring slightly shorter than middle, little finger noticeably shorter), with a slight curl. Move the thumb root forward toward the index knuckle and point it forward and inward at about 45°. Thicken the palm slightly.

### 7. Calves lack the reference's outward sweep — MODERATE
- From the front, the reference calves bulge outward clearly below the knee, then taper hard to a slim ankle.
- The model's lower legs are nearly straight, so the "big calves" intent is lost from the front. They do show some bulge behind the knee in side views (images 2, 3 and 5).
- **Fix:** add about 1 cm of outward bulge to the upper third of the calf and slightly more taper to the ankle.

### 8. Abs smeared; normal map barely reads on the game mesh — MODERATE
- On the high mesh (image 4), the six-pack shows as a blurry ladder. One strong horizontal line dominates, the top row disappears into the chest trench, and the vertical centre line continues as a groove below the navel. The reference abs are crisp, evenly spaced blocks, with no centre groove below the navel and a small, clear navel.
- On the game mesh with its baked normal map (image 3, front), the abs, the obliques and the lines down to the groin are almost invisible. In game the fine forms are lost, but the chest trench still reads, so the strongest thing on the body is the defect.
- **Fix:** sharpen the ab grid (3 rows, each about 4–5 cm, evenly spaced). End the centre line at the navel. Add the groin V-lines. Check that the normal map is applied in tangent space with the correct green channel and enough strength; it looks weak or partly ignored.

### 9. Back: no lat flare; spine groove overcut — MODERATE (back anatomy is inferred)
- From the back (images 2 and 4), the torso is a rounded pear with the same flank bulge as the front. The lats do not fan out under the shoulder blades, so there is no V from behind.
- The spine groove is a deep dark line running nearly from the neck to the sacrum.
- There is an odd isolated shoulder-blade bump on one side of the upper back in image 4. It may be lighting.
- **Fix:** widen the lats just under the armpit and taper to the waist. Make the spine groove about half as deep above the shoulder blades. Add gentle shoulder-blade and erector forms.

### 10. Faceting and kinks on the game mesh — MODERATE
- Image 3, side view: there is a sharp corner where the lower back meets the top of the glutes, and the knee/shin outline has angular facets.
- Image 3, 3/4 view: the arms show flat facets along the top, and the hands are flat paddles.
- **Fix:** add or redistribute a supporting edge loop at the lower back and the knee. Smooth the shading normals there. There is room in the budget (2.5k triangles to spare).

### 11. Minor items — MINOR
- **Neck lean:** in the side view (image 7), the neck leans slightly forward and the back of the skull overhangs. Make the neck more vertical, about 10°.
- **Crown:** the top of the head is slightly flat or lightbulb-shaped from the side. The reference is a cleaner egg.
- **Ears:** small round nubs that stick out slightly. The reference ears are taller, flatter ovals lying close to the head.
- **Sternum/clavicle:** a dark blurry patch in the high render (image 4, front).
- **Obliques and groin V-lines:** much fainter than in the reference.
- **Arm length:** 0.591 m against the 0.62 m target, about 5% short. Barely visible.
- **Nipples:** the reference has nipples and the model has none. That is acceptable for a neutral ghost, but the pecs then need their volume to carry the read.

## Does the game mesh read cleanly?
Partly. The overall figure (a male T-pose, the legs, the head) reads at distance, and the triangle budget is fine. But the three big shapes that define concept B read wrong:
- The chest shows as a trench and a shelf.
- The shoulders show no deltoid caps.
- The thighs show the jodhpur bulge.

The normal map adds almost no visible abs or obliques, so the game read is lumpy rather than heroic.

**SIGNIFICANT ISSUES REMAIN**
