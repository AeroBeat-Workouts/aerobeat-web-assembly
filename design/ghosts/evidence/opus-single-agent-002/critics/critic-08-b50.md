Files opened: iter/b50/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 08: iteration b50 (adversarial review, independent)

Target: the concept B ghost male in a T-pose. I compared each region with the concept B T-pose front and judged depth from the posed Flow and Boxing images. I ignored the cyan line texture, colour, lighting and render grain. I also ignored the one-sided overlay bands, because the front overlay may be off by about 1 cm horizontally.

## Mismatches, ranked by visual impact

### 1. Deltoids sit like knots on the arm instead of forming shoulder caps (MAJOR)
- **Images:** 8, front and 3/4 panels; 1, model front; 3, game front and back; 2, model back.
- **Wrong:** Each deltoid peaks as a small high hump on top of the upper arm, about a hand's width out from the acromion. The top silhouette goes trap, dip, bump, then arm. The reference has one broad, smooth deltoid mass. It continues the trap slope and rolls down over the shoulder, and its outer-front edge separates clearly from the pec. The model has no anterior deltoid/pec groove; the chest runs flat into the arm. In the 3/4 views the deltoids look like separate balls glued on, with a crease. The game LOD also shows polygon steps on top of these bumps.
- **Data:** In parts.json, the deltoid span is **0.658 m against a 0.595 m target (+10.6%)**. This is the largest width error in the manifest.
- **Fix:** Move the deltoid peak about 2–3 cm inward and down toward the acromion. Lower the top bump about 1–1.5 cm and spread it front, side and back into a rounded cap. Cut the deltoid-pec separation groove. Reduce the outer span by about 3 cm per side, or re-check how the target was measured.

### 2. The pecs droop and read as rounded mounds, not flat male plates (MAJOR)
- **Images:** 4, reference torso vs. model torso front and 3/4; 3, game front; 1, model front.
- **Wrong:** The reference pecs are wide, squarish slabs. They span from the sternum to under the deltoid, with a firm, nearly horizontal lower border that rises to the armpit. The model's pec masses sit low and rounded, with soft dark undershadows and a deep dark slot at the sternum. Shaded this way, they read slightly like breasts. The upper chest near the clavicle is a flat bright plane with no clavicular pec fibres.
- **Fix:** Fill and raise the upper pec about 1 cm. Make the lower border a sharper, flatter shelf that angles up to the armpit. Shallow the sternal groove by about 50%. Carry the pec mass out under the front deltoid.

### 3. Knees have lumpy "growths" on the inner side (MAJOR)
- **Images:** 10, model knee front and 3/4; 5, model legs front; 3, game front.
- **Wrong:** On the inner knee there are two or three small pale blobs with dark pits between them. They look like cysts or bone spurs, not a patella with a vastus medialis teardrop above it. The kneecap itself does not read as a centred form. The reference shows a smooth medial teardrop flowing into a clean, rounded patella, with the outer vastus bulge higher up. The lumps survive into the game LOD normal map, so they are visible at play distance.
- **Fix:** Remove the small medial bumps. Model one teardrop of vastus medialis that ends about 4 cm above the joint line. Add a single centred patella, a soft oval about 5×6 cm, with a gentle infrapatellar dip below it.

### 4. Toes are pointed claws with dark tips (MAJOR in close-up, broken-looking)
- **Images:** 6, model feet 3/4 vs. reference feet; 5, model legs front and 3/4.
- **Wrong:** All five toes are equal, tapered spikes with dark undercut tips, so they read as talons. The reference has rounded, stubby toes. Its big toe is clearly larger and separated, and the smaller toes step down in size. The forefoot is also too uniform and blocky.
- **Fix:** Round the toe tips into a bulb shape and remove the dark undercut and spike taper. Make the big toe about 1.5× the width of the others, separated by a deeper groove. Arc the smaller toes down in length.

### 5. Chin, jaw and neck merge; the head sits forward on a cone (MODERATE)
- **Images:** 11, model face front vs. reference face; 7, model head side vs. both reference heads; 3, game side.
- **Wrong:** The reference egg narrows to a distinct rounded chin. The neck is narrower than the jaw and sits behind it, with a shadowed under-chin plane. The model's lower face widens straight into the neck as a trapezoid, so there is no chin and no jaw-to-neck angle; from the front the head looks like a thumb. From the side, the throat runs in one straight diagonal from the chin to the chest. The neck slopes forward, so the head looks pushed forward, and the occiput overhangs heavily.
- **Fix:** Pull the chin forward and narrow it by about 1 cm per side. Undercut the jaw/neck junction with an under-chin plane about 2 cm deep. Make the neck more vertical, tilting it back about 10°, and reduce the occiput overhang.

### 6. Hands are flat paddles with the thumb on the wrist (MODERATE)
- **Images:** 6, reference hand vs. model hand front and top; 11, model palm; 2 and 3, model 3/4.
- **Wrong:** From the front, the hand is a very thin blade (about 0.26 head thick, mostly fingers). From the top and palm, the four fingers are short, equal-width sausages. The thumb comes off the wrist end of the palm at about 90°, like a mitten tab, with no thenar mass. In the reference, the thumb is thick and roots at the side of the palm near the index knuckle, with a full thenar pad. Its fingers are longer, taper, and have a knuckle row. In the 3/4 views the hands end in a point. The arm is also short: 0.597 m against 0.62 m.
- **Fix:** Move the thumb root about 2–3 cm toward the fingers and build a thenar pad. Angle the thumb about 30–45° forward, not flat sideways. Lengthen the fingers about 15%, vary their lengths (middle finger longest), and thicken the palm. That also recovers the missing arm length.

### 7. Ears stick out as horizontal stubs (MODERATE)
- **Images:** 11, model face front vs. reference; 7, model head side.
- **Wrong:** The reference ears are thin vertical ovals pressed flat to the head, about a quarter of the head height tall. From the front, the model's ears jut straight out as squared tabs, like jug handles. From the side, they are a small round knob set far back.
- **Fix:** Flatten each ear against the head (about 5–8 mm of standout). Make it a vertical oval about 2.5× taller than deep, and move it about 1 cm forward.

### 8. Abs are a narrow, blurry central column (MODERATE)
- **Images:** 4, reference torso vs. model torso front and 3/4; 3, game front.
- **Wrong:** The model's six-pack is narrow, about half the reference width, and shaped like a dark ladder down the midline. The reference has a broad rectus field with clear blocks reaching to the oblique lines, plus serratus and obliques at the flanks. The model's flanks are featureless.
- **Fix:** Widen the rectus blocks about 1.5–2× and soften the central groove. Add oblique mass and serratus fingers below the lats.

### 9. Armpit is webbed and the lats join the arm too low (MODERATE)
- **Images:** 1, overlay (red triangle under the character's left armpit, which does not look like misregistration); 8, model shoulder front; 1, model front.
- **Wrong:** The underside of the upper arm joins the torso with a fill or web, and the side outline has a kink where the lat meets it. The reference shows a clean armpit notch, with the pec and lat folds meeting the arm higher.
- **Fix:** Raise the armpit apex about 2 cm and carve the hollow. Separate the front (pec) and back (lat) folds.

### 10. Lower legs look like straight tubes from the front (MODERATE)
- **Images:** 5, reference legs vs. model legs front; 1, front.
- **Wrong:** The reference lower legs have a strong S-curve: the outer calf flares just below the knee, then tapers to a slim ankle. The model's shins are nearly straight from knee to ankle, with only a mild inner bulge. The overlay is ambiguous here because of the shift, but the S-curve is missing on both legs in the model render.
- **Fix:** Add about 1–1.5 cm of outer calf flare just below the knee and keep the ankle slim.

### 11. Back is under-modelled (MODERATE; inferred anatomy)
- **Images:** 4, model torso back; 2, model back; 3, game back.
- **Wrong:** The back is a smooth slab with a spine groove and a faint lat bulge. There are no scapula, teres or infraspinatus planes, the erectors are faint, and the traps are barely shaped. For an athletic hero, the back looks soft. A flat back will show in fitness poses that twist the torso.
- **Fix:** Add a scapula/teres mass, a stronger lat sweep from the armpit to the waist, a diamond-shaped trap, and erector columns beside the spine.

### 12. Arms bulge like sausage links (MINOR-MODERATE)
- **Images:** 9, reference elbow/forearm vs. model elbow front and top.
- **Wrong:** From the top, the biceps, elbow and forearm bulges are evenly spaced lumps with even pinches between them. The reference forearm has a large bulge near the elbow that tapers steadily to a slim wrist. The model forearm keeps its width too far toward the wrist.
- **Fix:** Merge the elbow pinch into the forearm bulge. Taper the forearm about 25% from the bulge to the wrist.

### 13. Side profile is chest-heavy, with a small glute bump (MINOR)
- **Images:** 2 and 3, model side vs. Flow/Boxing depth.
- **Wrong:** The chest and deltoids project well in front of the torso line. The glute reads as a localised bump with a notch below it, not a rounded mass flowing into the hamstrings.
- **Fix:** Smooth the glute-to-hamstring transition and slightly increase the glute volume.

### 14. Game LOD silhouette is faceted (MINOR)
- **Images:** 3, front and back (deltoid tops and the arm's top line).
- **Wrong:** Polygon steps are visible on the deltoid humps and along the arms. This mostly comes from the hump in item 1.
- **Fix:** Fixing item 1 largely removes it. Otherwise, add a loop across the deltoid.

### 15. Arms angle slightly downward (MINOR)
- **Images:** 1, overlay (red under the character's right forearm, blue above the right shoulder).
- **Wrong:** The arms may tilt a little below the reference line. This could be partly registration, so treat it as low confidence.

Checked and acceptable: overall height (6.91 heads), the front head outline, chest, waist and hip widths (within about 4% of target), the quad mass and front crease, and foot length and yaw.

## Comparisons made
| Comparison | Zoom |
|---|---|
| Reference T-pose front vs. model front vs. silhouette overlay (1) | Full body |
| Concept B Flow/Boxing vs. model side, 3/4 and back (2) | Full body |
| Game LOD front, side, 3/4 and back (3), checked against 1/2 | Full body |
| Reference torso vs. model torso front, 3/4 and back (4) | Region |
| Reference legs vs. model legs front and 3/4 (5) | Region |
| Reference hand vs. model hand front and top (6) | Close-up |
| Reference feet vs. model feet 3/4 (6) | Close-up |
| Reference head/neck front and Flow head vs. model head side (7) | Close-up |
| Reference shoulder vs. model shoulder front and 3/4 (8) | Close-up |
| Reference elbow/forearm vs. model elbow front and top (9) | Close-up |
| Reference knee vs. model knee front and 3/4 (10) | Close-up |
| Reference face vs. model face front; model palm vs. reference hand (11) | Close-up |
| parts.json actual vs. target widths and lengths | Numeric |

**Verdict: SIGNIFICANT ISSUES REMAIN**
