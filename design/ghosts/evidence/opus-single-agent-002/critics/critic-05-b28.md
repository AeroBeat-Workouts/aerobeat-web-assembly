Files opened: iter/b28/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json (all under design/ghosts/evidence/opus-single-agent-002/iter/b28/critic/)

# Critic 05: b28 ghost base body compared with concept B

Reviewer: independent adversarial critic. I only reviewed the images. I did not model, edit or render anything.
Scope: this compares b28 HIGH renders and the GAME LOD (7,512 tris + baked normal map) with the concept-B T-pose front reference and the posed Flow/Boxing images. I ignored cyan contour lines, colour, lighting and render grain.

## Notes on the evidence first

- **The overlay is offset sideways (1-front-vs-ref.png, overlay panel).** On image-left, red (model extra) runs down the whole outer contour of the torso, leg and foot. On image-right, blue (model missing) runs down the matching contour. That is a sideways offset of a few pixels, not real left/right asymmetry, because the mesh is mirrored. So I judged the overlay's widths from the two bands together, not from one side. The vertical (up/down) differences in the overlay can still be trusted.
- **The feet close-up is badly framed (6-hands-feet.png, "MODEL feet 3/4").** It shows only a sliver of one toe tip in the top-right corner. There is no usable model foot close-up, so I judged the feet from 5-legs.png and 3-game-lod.png.
- **Some parts.json numbers conflict with the images.** `deltoid_span_z1.40` = 0.797 m against a target of 0.595 m (+34%). The shoulders do not look 34% too wide in any render. This metric is either measured wrong or measures something other than the deltoid span. It needs fixing before anyone uses it as a pass/fail number.

## Mismatches, ranked by visual impact

### 1. Shoulders and deltoids: no separate deltoid cap; shoulders slope like a coat hanger. MAJOR
- **What is wrong:** In the reference, the deltoid is a large, high, rounded ball. A clear groove separates it from the pec, and it overhangs the upper arm at the insertion. In the model, one smooth sloping tube runs from the trapezius straight into the arm, with no cap, no pec-deltoid groove and no insertion notch. The outer edge of the shoulder sits lower and reads narrower than the reference, even though parts.json claims a larger span. The overlay shows blue (missing) above the trap/shoulder line on image-right and red below the armpit on image-left: the model's shoulder mass sits too low.
- **Broken-looking:** "MODEL shoulder front" has a hard vertical crease/pinch where the front of the armpit meets the chest (centre of that panel). It looks like a smoothing artefact, not anatomy.
- **Fix direction:** Raise the top of the deltoid about 2–3 cm. Make it a separate rounded mass that sits about 1.5–2 cm proud of the arm tube. Cut a pec-deltoid groove and an insertion notch at about x 0.38. Squaring the shoulder line should widen the deltoid silhouette by about 5% per side. Remove the vertical pinch at the front armpit.
- **Seen in:** 1-front-vs-ref (model front + overlay), 8-shoulders (REF vs MODEL shoulder front, MODEL 3/4), 3-game-lod (front).

### 2. Chest and pecs: dark hole under the pecs, wrong lower-border shape, lumpy upper chest. MAJOR
- **What is wrong:** In the reference, the pec's lower border is a clean, nearly horizontal shelf. It curves up into the armpit and casts a narrow shadow, and each pec is a full, rounded plate. In the model, a large dark wedge sits below and between the pecs. It points down toward the sternum, is roughly hand-sized, and bleeds into the top row of abs, so it reads as a hollow in the chest rather than a pec shelf. The upper chest/clavicle band shows several horizontal ripples, like stacked ring artefacts. The pecs themselves look flat from the front, and in side view the chest barely projects (compare the depth in the Flow pose).
- **Fix direction:** Reshape the lower border into a horizontal-to-rising curve. Reduce the undercut depth by about 50% and keep the shadow to a narrow band. Add about 1.5–2 cm of forward projection at mid-pec. Smooth out the ripples across the upper pec/clavicle. Make sure the normal-map bake does not carry the hole into the GAME mesh: it is visible in 3-game-lod front.
- **Seen in:** 4-torso (REF torso vs MODEL torso front), 1-front-vs-ref (model front), 3-game-lod (front), 2-views (MODEL side compared with REF Flow).

### 3. Neck and traps: neck too long and cone-shaped, no shelf under the chin. MAJOR
- **What is wrong:** In the reference, the chin overhangs a distinct neck column, with a shadow under the jaw. Big traps rise high toward the jaw line. In the model, the jaw merges straight into a neck that flares outward like a cone (11 "MODEL face front"). The neck is almost as wide as the head at its base. The traps start low and slope away, so the head looks perched on a stalk. parts.json agrees: the neck is 0.083 m tall (0.32 heads) against a target of 0.20 heads, and the chin sits at z 1.577 against a target of 1.543.
- **Fix direction:** Shorten the visible neck by about 2–3 cm, by lowering the chin and/or raising the trap line. Add an under-jaw plane that steps back about 1–1.5 cm before the neck column starts. Keep the column near-parallel for its top two-thirds. Then raise the traps so they meet the neck about halfway up.
- **Seen in:** 11-face-palm (REF face vs MODEL face front), 7-head (MODEL head side: flat face plane runs straight into the throat, sharp notch at the nape), 1-front-vs-ref (overlay blue above the trap line), parts.json.

### 4. Thighs: "riding-breeches" bulb instead of long quads. MAJOR
- **What is wrong:** In the reference, the thigh is widest high up and tapers smoothly and steadily to the knee. The vastus medialis is a low teardrop just above the inner knee. In the model, a large rounded bulge sits on the outer upper/mid thigh and a second big round mass sits on the inner mid-thigh. Together they make a bulb that then pinches sharply into the knee. In 3/4 view, the outer bulge reads like breeches or a swelling, not a quad sweep.
- **Fix direction:** Pull the outer vastus lateralis bulge in by about 1–1.5 cm and spread it along the full thigh length. Move the inner mass down by about 6–8 cm so it becomes a teardrop just above the inner knee, and reduce its volume by about 30%. Aim for one steady taper from hip to knee.
- **Seen in:** 5-legs (REF legs vs MODEL legs front, MODEL legs 3/4), 1-front-vs-ref (model front), 2-views (MODEL 3/4).

### 5. Feet and toes: toes do not read; paddle-shaped feet with no arch or ankle bones. MAJOR
- **What is wrong:** The reference shows five distinct toes. The big toe is clearly separate, the arch is visible, and the ankle bones (malleoli) stand out at the ankle. The model foot is a flat, wedge-shaped paddle. The toes are only faint nicks at the front edge and vanish at game distance (3-game-lod). There is no big-toe gap, no rise at the instep or arch, and no ankle bones.
- **Fix direction:** Cut a real geometric gap between the big toe and the second toe, at least on the HIGH mesh and as a silhouette notch on GAME. Deepen the grooves between the other toes. Raise the front of the instep by about 1 cm. Add inner and outer ankle bone bumps of about 0.5 cm. Also re-render a properly framed foot close-up, because the current "MODEL feet 3/4" panel is unusable.
- **Seen in:** 6-hands-feet (REF feet vs MODEL feet 3/4, which is mis-framed), 5-legs (MODEL legs front and 3/4), 3-game-lod (front/tq).

### 6. Head shape and ears: light-bulb skull, narrow jaw, ears too low and sticking out. MODERATE
- **What is wrong:** The reference head is a long egg with a full, U-shaped jaw. The model head is wide at the crown and narrows to a small chin, so it reads as a light bulb or pear. In side view, the back of the skull bulges a lot behind the ear. The model ears sit about 60–70% of the way down the head, at cheek/jaw height, and stick out sideways like flat tabs. The reference ears sit at about mid-head, at eye-line, and lie close to the skull. parts.json gives the head height as 0.232 m (0.89 heads), about 11% short of the 1-head target.
- **Fix direction:** Widen the lower third of the face/jaw by about 8–10%. Narrow the upper crown by about 5%. Reduce the bulge at the back of the skull by about 1 cm. Move the ears up about 2–2.5 cm and tuck them in to sit about 30% closer to the head. Restore the 1-head height, mostly by lowering the chin.
- **Seen in:** 11-face-palm (REF face vs MODEL face front), 7-head (REF head/neck front, REF B head Flow, MODEL head side).

### 7. Knees: no kneecap; the area reads as a blurred smudge. MODERATE
- **What is wrong:** The reference knee shows a kneecap, the patellar tendon below it, and the vastus medialis teardrop above the inner knee. The model knee front is a dark, irregular, mushy shadow with no clear kneecap shape. In 3/4 view, a sudden small lump sticks out at the top/inside of the calf on the far leg.
- **Fix direction:** Add a flattened oval kneecap about 5 cm × 6 cm with a slight rim. Add a narrow tendon plane below it. Pair it with the lowered teardrop from item 4. Smooth out the sudden lump into a broader calf head.
- **Seen in:** 10-knees (REF knee vs MODEL knee front, MODEL knee 3/4), 5-legs (MODEL legs 3/4, lump on the inner lower leg).

### 8. Calves: the outer calf flare is missing from the front. MODERATE
- **What is wrong:** In the reference front view, the lower leg forms a diamond: a strong outer calf curve just below the knee and a fuller inner curve lower down. The model shin is a nearly straight tube from the front. The calf mass reads only from the back/side, and its peak is too low and too abrupt.
- **Fix direction:** Add about 0.8–1 cm of outward curve just below the knee on the outer side. Move the calf peak up by about 3 cm and blend it into the knee. Keep the inner calf as a smooth swell, not a bump.
- **Seen in:** 5-legs (REF legs vs MODEL legs front), 1-front-vs-ref, 2-views (MODEL side/back).

### 9. Hands and thumb: stiff mitten or cartoon glove. MODERATE
- **What is wrong:** The four fingers are near-equal, parallel sausages with no knuckle or segment shapes, so the middle finger barely leads. The palm is a hard rectangle. The thumb is a single tube rooted too close to the wrist with no fleshy pad at its base, so it reads as a glove thumb rather than an opposed thumb under the index finger. The whole hand is flat and rigid. The reference hand is relaxed and slightly cupped, with fingers curled. Simplified is acceptable, but this reads as a glove, not a hand.
- **Fix direction:** Move the thumb root about 1.5–2 cm toward the fingers and add a fleshy pad at its base. Stagger the finger lengths: middle longest, index and ring about 5–8% shorter, little finger about 25% shorter. Add a gentle downward curve to the fingers (about 10–15° per joint) and slight knuckle bumps on top. Taper the palm toward the little-finger side.
- **Seen in:** 6-hands-feet (REF hand front vs MODEL hand front and top), 11-face-palm (MODEL hand palm), 1-front-vs-ref.

### 10. Elbows and forearms: wavy "caterpillar" outline, no bottle-shaped taper. MODERATE
- **What is wrong:** The reference forearm has a clear bottle shape: a big bulge near the elbow that tapers smoothly to a slim wrist. The model arm in top view shows three or four bumps of similar size (biceps, elbow, forearm) and stays thick near the wrist. The elbow front has a dark blotch on its underside.
- **Fix direction:** Merge the forearm into one bulge within the first third below the elbow. Narrow the wrist by about 15%. Flatten the elbow bump so the upper-arm-to-forearm line is one continuous curve. Check the bake under the elbow for the blotch.
- **Seen in:** 9-elbows (REF elbow/forearm vs MODEL elbow front and top), 6-hands-feet (MODEL hand top: wrist barely narrower than the forearm).

### 11. Back and lats: weak V-shape from behind; isolated round lump on the shoulder blade. MODERATE
- **What is wrong:** In back view, the torso is close to a straight column from armpit to hip. The lats do not sweep out and then pinch in at the waist, so the heroic V-shape is weak. The traps are flat. In "MODEL torso back", the upper outer shoulder blade has a single bright oval lump that reads like a pimple, not a flat blade or muscle form. It may look one-sided because of lighting.
- **Fix direction:** Add about 1–1.5 cm of outward lat sweep per side just below the armpit, tapering into the waist. Flatten the shoulder-blade lump into a broad, low plane with a defined lower edge. Raise the traps.
- **Seen in:** 4-torso (MODEL torso back), 2-views (MODEL back), 3-game-lod (back). No back reference exists, so this is inferred from the Flow/Boxing images and the front lat flare.

### 12. Underarm: armpit filled in with webbing. MODERATE
- **What is wrong:** The underarm/lat area is filled in, so the arm joins the torso through a thick web. The overlay shows red (model extra) below the armpit on image-left. The reference has a clear armpit hollow, with the front pec fold and the rear lat fold.
- **Fix direction:** Hollow out the armpit by about 1–1.5 cm. Separate the front (pec) and rear (lat) folds. Keep enough loops for deformation.
- **Seen in:** 1-front-vs-ref (overlay), 4-torso (MODEL torso front and 3/4), 8-shoulders (MODEL shoulder 3/4).

### 13. Side profile: torso too thin and flat for a heroic build. MODERATE
- **What is wrong:** From the side, the model's chest-to-back depth is shallow. The chest barely projects and the ribcage looks narrow. The Flow and Boxing images show a deep barrel chest and thick upper back.
- **Fix direction:** Increase chest depth by about 2–3 cm overall: about 1.5–2 cm on the pecs (item 2) and about 1 cm on the upper back/traps.
- **Seen in:** 2-views (REF Flow/Boxing vs MODEL side), 3-game-lod (side).

### 14. Abs, obliques and lower abdomen. MINOR
- **What is wrong:** The six-pack is present but blurry and low-contrast, and the top row starts too low because the pec hole (item 2) eats into it. The flanks are smooth, with no oblique bulge over the hip. The reference also shows a lower-abdomen V and groin bulge; the model is a smooth mannequin crotch, which is acceptable for a neutral base mesh.
- **Fix direction:** Start the top ab row right at the pec border. Add a soft oblique roll over the hip bone and a faint V-line from hip to groin (via the normal map is fine).
- **Seen in:** 4-torso (REF vs MODEL torso front), 1-front-vs-ref.

### 15. Glutes. MINOR
- **What is wrong:** The glutes are two very round bubble shapes with a hard fold underneath. They are slightly too spherical compared with the athletic build in the Boxing image.
- **Fix direction:** Flatten the outer sides a little and soften the fold underneath.
- **Seen in:** 3-game-lod (back), 2-views (MODEL back, MODEL side).

### 16. GAME LOD faceting. MINOR
- **What is wrong:** At the knee/shin and calf outline in side view, and along the trap, there are visible straight polygon kinks from the 10-around leg rings. The normal map holds the abs well.
- **Fix direction:** Add one ring at the knee and one at the calf peak, or shift existing rings to the curvature extremes. There is plenty of budget headroom (7.5k of 10k tris).
- **Seen in:** 3-game-lod (side and front).

### 17. Measured proportions from parts.json. MINOR
- **Arms:** arm length is 0.591 m against a 0.62 m target (−5%).
- **Head:** height is 0.89 heads (see items 3 and 6).
- **Deltoid span:** the metric is inconsistent (see the evidence notes).
- **Matching widths:** chest (0.381/0.375), waist (0.276/0.287), hip (0.330/0.327) and total height (1.81/1.805) are fine.
- **Fix direction:** Lengthen the forearm/hand by about 3 cm, and correct the deltoid-span measurement.

## Comparisons made

| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | T-pose front | HIGH front + outline overlay | full body |
| 2 | Flow (posed) and Boxing (posed) | HIGH side, 3/4, back | full body (depth/volume) |
| 3 | T-pose front / Flow (from memory of panels 1–2) | GAME LOD front, side, 3/4, back | full body |
| 4 | REF torso crop | MODEL torso front, 3/4, back | region |
| 5 | REF legs crop | MODEL legs front, 3/4 | region |
| 6 | REF hand front | MODEL hand front, hand top | close-up |
| 7 | REF feet | MODEL feet 3/4 (mis-framed) + feet in 5-legs | close-up (model side degraded) |
| 8 | REF head/neck front, REF B head (Flow) | MODEL head side | close-up |
| 9 | REF face front | MODEL face front | close-up |
| 10 | REF hand front (from 6) | MODEL palm (bottom) | close-up |
| 11 | REF shoulder front (same side) | MODEL shoulder front, 3/4 | close-up |
| 12 | REF elbow/forearm front | MODEL elbow front, top | close-up |
| 13 | REF knee front | MODEL knee front, 3/4 | close-up |
| 14 | parts.json targets | parts.json actuals | numeric |

**Gaps in the evidence:**
- There is no usable model foot close-up.
- There is no head front at the GAME LOD.
- There is no reference for the back (inferred).
- The overlay is offset sideways.

## Verdict

SIGNIFICANT ISSUES REMAIN
