Files opened: iter/b62/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json

# Critic 11 — iteration b62 vs concept B (adversarial review)

Scope: review only. Reference = concept-B T-pose front (approved), plus Flow/Boxing posed images for depth. Model = the HIGH render and the 8.9k-triangle GAME render with its baked normal map. I ignored the cyan contour lines, colour, lighting and grain. I did not count one-sided overlay bands of about 1 cm as shape errors.

## Ranked mismatches

### 1. Neck too thin and too long; head sits on a stalk — MAJOR
- **What is wrong:** The reference neck is a thick column. Its sides flare straight into steep trapezius, and the jaw almost overlaps the neck base. The model neck is a narrow, long cylinder, so the head looks perched on a stalk. That reads as skinny or alien, not as a heroic athlete. parts.json backs this up: neck 0.097 m against a 0.128 m target (−24%). The traps also start their slope too low and too gently.
- **Fix:** Widen the neck rings at z1.525–1.57 by about 30% (to ≥0.125 m). Raise the trap ring about 1.5 cm and make it steeper, so the neck-to-shoulder line rises from the deltoid towards the ear. Shorten the visible neck about 1–1.5 cm by dropping the jaw ring or bringing the head lower and forward.
- **Where:** 1-front-vs-ref (middle panel vs left), 11-face-palm (REF face vs MODEL face front), 7-head (REF head/neck front vs MODEL head side), 3-game-lod (front and back).

### 2. Head shape reads as an inverted pear or lightbulb, with a narrow pointed chin and a short head — MODERATE (borderline MAJOR)
- **What is wrong:** The reference head is a tall, even egg. The jaw is nearly as wide as the temples, and the chin is broad and round. The model is widest at the temples, then tapers hard to a narrow, pointed chin. This gives an "alien grey" silhouette. Head height is 0.233 m against 0.262 m (0.89 heads), so the head is about 11% short. The extra length went into the neck. In the side view, the back of the skull bulges and the face plane is flat and leans back.
- **Fix:** Widen the jaw and chin rings about 15–20% so the chin is blunt. Make the cheek-to-jaw transition straighter and more vertical. Lengthen the head by about 2.5 cm, mostly in the lower face and chin. Reduce the occipital bulge slightly.
- **Where:** 11-face-palm (REF face vs MODEL face front), 7-head (MODEL head side vs REF B head posed Flow), 1-front-vs-ref overlay (blue around the head outline).

### 3. Toes are sharp claws or talons; feet are narrow and hoof-like — MODERATE (broken-looking in close-up)
- **What is wrong:** The reference toes are round, plump pads that sit on the ground, with a clearly bigger big toe. The forefoot is broad and splayed. In the model's 3/4 close-up, the toes are five pointed spikes curling down like claws. The forefoot is narrow and the arch is tall, so the foot reads as a hoof or high heel. In the front legs view, the toes are a row of small serrated nubs. At gameplay distance this reads as "spiky feet".
- **Fix:** Blunt and round each toe tip (spherical caps, no pointed poles). Flatten the toe undersides onto the sole plane. Make the big toe about 1.5× the others in width. Widen the forefoot about 15% at the ball ring and lower the instep slightly.
- **Where:** 6-hands-feet (REF feet vs MODEL feet 3/4), 5-legs (MODEL legs front, feet), 3-game-lod (front, toes).

### 4. Back is a smooth sack: no scapulae, weak lat flare, plus a horizontal crease — MODERATE
- **What is wrong:** The concept is a heroic V-taper body, and the Flow and Boxing poses show thick lats and a muscular upper back. The model back has a spine groove and nothing else. There are no scapula or infraspinatus planes, no teres, and no lat edge sweeping down to the waist. A soft horizontal crease runs across the upper back at shoulder-blade height, which looks like a displacement seam. From behind, the V-taper reads much weaker than from the front.
- **Fix:** Add scapula plates (a raised medial border and a slight inferior-angle bump) and a lat edge from the armpit to the waist (about 1 cm outward), with a broad shallow groove between the erectors. Remove or soften the horizontal crease.
- **Where:** 4-torso (MODEL torso back), 2-views-vs-conceptB (MODEL back vs REF Flow/Boxing), 3-game-lod (back).

### 5. Hands look like a rubber glove: fingers splayed like a rake, thumb hangs down like a hook — MODERATE
- **What is wrong:** The reference hand is relaxed. The fingers are grouped and gently curved, and the thumb sits close along the index finger. The model fingers are evenly spaced, straight, short sausages fanned out like a rake. The thumb sticks out at about 45° from the palm (palm view), and from the front it drops below the hand as a separate hook. The palm looks short compared with the fingers, and there are no knuckle or thenar forms.
- **Fix:** Close the finger spread about 60% so the gaps are slits. Add a slight natural curl, increasing from index to pinky. Rotate the thumb about 25° towards the index finger and bring it up into the palm plane, with a fuller thenar pad. Taper the finger tips.
- **Where:** 6-hands-feet (REF hand front vs MODEL hand front/top), 11-face-palm (MODEL hand palm bottom).

### 6. Deltoid does not separate from pec and arm; armpit is webbed — MODERATE
- **What is wrong:** The reference deltoid is a distinct round cap. It has a clear deltopectoral groove at the front and an insertion notch where it wedges between biceps and triceps. On the model the deltoid is a bump on the top line only. From the front, chest, shoulder and upper arm blend into one tube with no groove. A red wedge under the model's right armpit in the overlay shows extra webbing from the lat to the arm, so the armpit hollow is shallow and low.
- **Fix:** Cut a deltopectoral groove about 4–6 mm deep from the clavicle to the insertion. Round out the front and side deltoid heads about 5 mm. Deepen the insertion notch at x0.385. Pull the underarm web up and in about 1.5 cm so a real armpit hollow forms.
- **Where:** 8-shoulders (REF shoulder vs MODEL shoulder front/3/4), 1-front-vs-ref overlay (red wedge under the left-side armpit as viewed), 4-torso.

### 7. Legs: quads lack the outer sweep and teardrop, the knee is a dimpled knob, and the calf is a ball lump — MODERATE
- **What is wrong:** The reference thighs flare outward (vastus lateralis) and show a big inward vastus medialis teardrop just above the knee. The knee is a clean patella plane under the quads, and the shins bow outward into big calves. The model thighs are more columnar; the overlay has a long blue band down the outer thigh and calf on the right as viewed. That might be partly misregistration, but the other leg shows no matching outer sweep either. The knee close-up shows a small bump with a dark pit under it, which reads like a dent or dimple, not a kneecap. In 3/4 view the calves are a separate ball stuck to the back of the shin, and they do not flow into the Achilles.
- **Fix:** Push the outer thigh about 1 cm at z0.60–0.70. Enlarge the teardrop about 30% and keep it medial and low. Replace the knee pit with a flat patella plane and soft side hollows. Blend the gastrocnemius top and bottom over a longer falloff so it tapers into the Achilles. Add about 0.5–1 cm of outer calf bow from the front.
- **Where:** 5-legs (REF legs vs MODEL legs front/3/4), 10-knees (REF knee vs MODEL knee front/3/4), 1-front-vs-ref overlay (leg bands).

### 8. Chest and abs definition is soft; pec shelf weak; navel is a slit; no lower-ab or inguinal lines — MODERATE
- **What is wrong:** The reference pecs are large, square plates with a sharp lower shelf rising diagonally to the armpit. They are the main "hero" read. The model pecs are smaller and rounder, and the lower edge fades out. The abs are visible but blurry and sit in a narrow strip. The linea alba ends in a vertical slit instead of a small round navel. The lower belly is long and blank, with none of the iliac or inguinal "V" lines that frame the reference abdomen.
- **Fix:** Sharpen the pec lower border (a narrower falloff and about 5 mm more projection at the shelf) and widen the pecs laterally about 1 cm towards the deltoid. Tighten the ab block edges. Replace the slit with a round navel about 1.2 cm across. Add a soft oblique and inguinal ridge from the iliac crest to the pubis.
- **Where:** 4-torso (REF torso vs MODEL torso front/3/4), 1-front-vs-ref.

### 9. Glutes look like two balls stuck on — MINOR to MODERATE
- **What is wrong:** From the back and side, the glutes are round bulbs with an abrupt top edge and a crisp undercut. The side silhouette shows a sudden bump. The reference (Boxing) implies a fuller glute that blends into the lower back and hamstrings.
- **Fix:** Soften the upper glute falloff into the lumbar area. Reduce the peak projection about 15% and extend the mass down into the hamstrings.
- **Where:** 3-game-lod (back and side), 2-views-vs-conceptB (MODEL side/back), 4-torso (MODEL torso 3/4).

### 10. Forearm and elbow surface is lumpy — MINOR
- **What is wrong:** The reference forearm is one smooth bottle shape: a bulge near the elbow tapering cleanly to the wrist. The model shows wavy undulations along its length in the top view, and blotchy shading on the front view. It reads like a sausage made of segments.
- **Fix:** Smooth the displacement along the forearm to one bulge (brachioradialis) at about 25% from the elbow, then a monotonic taper to the wrist. Add a small olecranon point at the back.
- **Where:** 9-elbows (REF elbow/forearm vs MODEL elbow front/top).

### 11. Side posture: head and neck jut forward; chest is shallow — MINOR
- **What is wrong:** In the side view the long neck angles forward and the head leads the chest. The thoracic box looks shallow compared with the deep chest in Flow and Boxing.
- **Fix:** Bring the neck closer to vertical, and add about 1 cm of upper-chest depth at the front.
- **Where:** 2-views-vs-conceptB (MODEL side), 3-game-lod (side).

### 12. Game LOD silhouette is faceted at shoulders and arms — MINOR
- **What is wrong:** The 8.9k mesh shows angular kinks on the top line of the deltoid and on the upper arm silhouette, in both front and back views.
- **Fix:** Move a few loops from the low-curvature limb shafts to the shoulder cap, or bevel those kinks.
- **Where:** 3-game-lod (front, back).

### 13. Ears are round buttons — MINOR
- **What is wrong:** The reference ears are flat, tall, C-shaped and close to the head. The model ears are small round knobs that stick out, and in the side view they sit slightly high and far back.
- **Fix:** Make the ears about 30% taller and flatter, and move them about 5 mm forward and down to line up with the jaw hinge.
- **Where:** 7-head (MODEL head side), 11-face-palm (MODEL face front).

### 14. Ankle step — MINOR
- **What is wrong:** A small ring-shaped step shows where the shin meets the foot, and the malleoli read as lumps.
- **Fix:** Blend the ankle loop and keep the malleoli as subtle asymmetric bumps (inner higher).
- **Where:** 5-legs (MODEL legs front).

### 15. Proportion numbers: shoulders slightly too wide, arm slightly short — MINOR
- **What is wrong:** Deltoid span is 0.658 m against a 0.595 m target (+10%). The overlay shows only thin red slivers at the shoulder tops, so most of this is likely trap bleed in the measurement. Arm length is 0.604 m against 0.62 m.
- **Fix:** Trim the deltoid outer extent about 1 cm per side and lengthen the forearm about 1.5 cm.
- **Where:** parts.json, 1-front-vs-ref overlay.

## Comparisons made
| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | T-pose front (approved) | HIGH front + red/blue overlay | full body |
| 2 | Concept B Flow and Boxing (posed) | HIGH side, 3/4, back | full body |
| 3 | T-pose front / Flow / Boxing | GAME mesh front, side, 3/4, back (8.9k + normal map) | full body |
| 4 | REF torso | MODEL torso front, 3/4, back | region |
| 5 | REF legs | MODEL legs front, 3/4 | region |
| 6 | REF hand (front) | MODEL hand front, top; hand palm (11) | close-up |
| 7 | REF feet | MODEL feet 3/4; legs front feet | close-up |
| 8 | REF head/neck front, REF B head (Flow) | MODEL head side | close-up |
| 9 | REF face front | MODEL face front | close-up |
| 10 | REF shoulder (front, same side) | MODEL shoulder front, 3/4 | close-up |
| 11 | REF elbow/forearm (front, same side) | MODEL elbow front, top | close-up (joint) |
| 12 | REF knee (front, same side) | MODEL knee front, 3/4 | close-up (joint) |
| 13 | parts.json targets | parts.json actuals (neck, deltoid span, arm, head height) | numeric |

Verdict: SIGNIFICANT ISSUES REMAIN
