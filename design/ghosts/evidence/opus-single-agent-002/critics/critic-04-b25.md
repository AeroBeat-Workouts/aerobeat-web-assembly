Files opened: iter/b25/critic/1-front-vs-ref.png, 2-views-vs-conceptB.png, 3-game-lod.png, 4-torso.png, 5-legs.png, 6-hands-feet.png, 7-head.png, 8-shoulders.png, 9-elbows.png, 10-knees.png, 11-face-palm.png, parts.json (all under /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/opus-single-agent-002/iter/b25/critic/)

# Critic 04 — b25 vs concept B (adversarial review)

Scope: silhouette/large forms judged on high and game (7,512 tri + normal map) renders; fine forms judged by shading. Cyan contour lines, colour, lighting and render grain are ignored.

## Measurement caveat first

- **The overlay in 1-front-vs-ref.png (panel 3) appears misregistered horizontally.** The red band (model extra) runs down the image-left side of the torso, legs and foot. The blue band (missing) runs down the image-right side. A symmetric width error would show the same colour on both sides. The overlay therefore mixes a shift with real shape differences. Do not use it to accept widths until the two images are re-aligned on the body centreline and the crown/sole. (MINOR, process; image 1 panel 3)
- In parts.json, `deltoid_span_z1.40` is 0.797 against a 0.595 target. That slice includes the arms, so it says nothing about the deltoids. The other key widths match their targets within 1%. The visual problems below are therefore about **where the volume sits** (shape distribution), not the total width at the measured slices.

## Mismatches ranked by visual impact

### 1. Torso has no V-taper: no lat flare, the side wall is a straight column — MAJOR
- **What:** The reference torso widens sharply from the waist into the armpits, giving a heroic V. The lats sweep out under the arms. The model torso is nearly parallel-sided from the armpit to the hip. In the front panel, the chest just under the armpit is about 1.33× the waist width. In the reference it is about 1.6×. The obliques/serratus wall is flat. The body reads as a tube with muscle shading painted on.
- **Fix:** At the armpit/rib rings (z≈1.17–1.30), push the lateral lat mass out about 10–15% per side. At the waist ring (z≈1.05–1.08), pull it in 5–8%. Add a convex lat curve that peaks just below the armpit and ends in the waist.
- **Seen in:** image 1 panels 1 vs 2. Image 4 panel 1 (ref torso) vs panel 2 (model torso front) and panel 4 (model back: flat lats, no wing). Image 3 panels 1 and 4 (game front/back keep the same column silhouette).

### 2. Deltoids too small, too far out on the arm, and the shoulder line slopes — MAJOR
- **What:** The reference deltoid is a large round cap directly over the shoulder joint. It rises to the top of the shoulder line and is clearly split from the pec (deltopectoral groove) and from the biceps. The model shoulder is a long trapezius slope that runs into a small hump sitting out on the upper arm (image 8 panel 2: the hump crests near the middle of the frame, well lateral of the joint). There is no cap volume at the acromion and no deltopectoral split. The shoulder silhouette reads as narrow and droopy rather than broad and heroic.
- **Fix:** Move the deltoid peak inboard to roughly x 0.24–0.30, centred over the socket. Grow it about 25–35% in radius, front and side. Lower the trapezius ring so the deltoid crest sits above the trap slope. Carve a shallow groove between the front deltoid and the pec.
- **Seen in:** image 8 panel 1 (ref shoulder) vs panels 2 and 3. Image 1 panels 1 vs 2. Image 4 panels 1 vs 2. Image 2 panel 4 (3/4).

### 3. Thighs taper the wrong way: thin at the hip, widest just above the knee — MAJOR
- **What:** Reference quads are massive at the top and sweep outward from the hip (vastus lateralis), then narrow to the knee with a medial teardrop. Model thighs are narrowest under the pelvis. Their widest point is a lateral bulge just above the knee, which makes a "bowling-pin upside-down" leg. The overlay also shows missing volume on the outer upper thigh.
- **Fix:** At z 0.62–0.73, add 10–15% lateral and front volume (outer sweep). At z 0.50–0.55, reduce the lateral bulge by about 30%. Keep the medial teardrop but make it the dominant shape above the knee.
- **Seen in:** image 5 panel 1 (ref legs) vs panel 2 (model legs front). Image 1 panels 1–3. Image 3 panel 1.

### 4. Head and neck: flat-topped, wide, short head; broad jaw merging into a thick cone neck — MAJOR
- **What:** The reference head is a tall egg that narrows to a soft but clear chin. The jaw is cleanly separated from a narrower neck with a sternocleidomastoid V. The model head is shorter and wider (front ratio about 0.76 width/height against about 0.67 for the reference). The crown is flattened, a box-cranium rather than an egg. The lower face does not taper and flows straight into a neck almost as wide as the jaw, like a mannequin hood. In parts.json the head size reads 0.88 heads tall / 0.80 wide against a 1.0 / 0.61 target; the slice is contaminated, but it agrees with the visual.
- **Fix:** Lengthen the head about 8–10% (crown up, chin down). Narrow the lower third about 15% so the chin tapers to a soft point. Round the crown. Add an undercut/shadow line under the jaw. Narrow the upper neck about 10–15% and add a faint sternocleidomastoid V into the clavicle notch.
- **Seen in:** image 11 panel 1 (ref face) vs panel 2 (model face front). Image 7 panels 1–2 vs panel 3 (model head side). Image 1 panels 1 vs 2.

### 5. Feet are flat wedge slabs with barely notched toes — MAJOR
- **What:** The reference feet have five clearly separate toes, a separated big toe, a high instep, a visible arch and ankle bones (malleoli). The model feet are flat, splayed paddles. The toe area is a smooth rounded edge with faint grooves (image 6 last panel shows a small block of toe nubs). The instep is low. In game LOD the toes vanish entirely. The forefoot also reads too wide and flat in front view.
- **Fix:** Give the big toe its own extrusion with a visible gap. Separate toes 2–5 with deeper grooves (geometry in HIGH, at least a notched silhouette in GAME). Raise the instep about 15–20%. Narrow the forefoot about 10%. Add a medial arch lift and a malleolus bump on each side.
- **Seen in:** image 6 panel 4 (ref feet) vs panel 5 (model feet 3/4). Image 5 panels 1 vs 2. Image 3 panels 1–3.

### 6. Hands are flat paddles with rake fingers and a thumb sticking out from the wrist — MAJOR
- **What:** The reference hand has a thick, boxy palm and knuckle row. The fingers vary in length (middle longest) and taper. The thumb is opposed and rooted at the thenar mound. The model palm is a thin flat plate (image 6 panel 2 front view reads as a spatula). The four fingers are near-identical parallel sausages with wide gaps and rounded tips, like a rubber glove or rake. The thumb comes out almost perpendicular from just past the wrist and points straight out, mitten-style, not opposed. There is no thenar mound and no knuckle definition. Hands matter in a hand-tracked fitness game.
- **Fix:** Thicken the palm about 30–40%. Move the thumb root about 0.02 m toward the knuckles and rotate it about 30–40° toward the palm plane (opposed, angled forward). Build a thenar mound. Set finger lengths ring ≈ index < middle, little ≈ 0.75 × middle. Taper the fingertips. Narrow the gaps between fingers. Arch the knuckle row.
- **Seen in:** image 6 panel 1 (ref hand) vs panels 2–3. Image 11 panel 3 (palm). Image 2 panel 3 (model side, hand reads as a flat disc).

### 7. Calves are lumpy, placed high and lateral; ankles are thick (cankles) — MODERATE
- **What:** Reference calves are full, with the larger inner (medial) gastrocnemius head and a smooth taper into a slim ankle. The model has a discrete ball on the outer side just below the knee, like a golf ball. The inner calf contour is weak. The lower shin is a long tube that widens into the foot with no ankle narrowing or malleoli.
- **Fix:** Shift the calf peak about 0.03 m lower and toward the inside. Blend its top edge. Shrink the outer lump about 30%. Narrow the ankle ring (z≈0.14) about 12–15%. Add the malleolus bumps.
- **Seen in:** image 5 panels 1 vs 2–3. Image 10 panel 3 (knee 3/4, calf balls). Image 3 panels 1 and 4.

### 8. Knees: no patella; a swollen outer bulge below the joint — MODERATE
- **What:** The reference knee has a readable kneecap, narrows at the joint, and has the vastus medialis teardrop hanging over its inner side. The model knee front is a soft concave smudge with no patella plane. The outer contour bulges out just below the joint, so the knee looks swollen rather than narrow. Game LOD shows faceting on the knee silhouette.
- **Fix:** Add a flattened patella plane and a tendon groove beneath it. Pull the outer contour in about 8% at z≈0.45. Add 1–2 edge rings at the knee in GAME to remove the faceting.
- **Seen in:** image 10 panel 1 vs panels 2–3. Image 5 panel 2. Image 3 panel 1.

### 9. Pecs: weak shelf; dark cavity at the sternum; lower border not sweeping to the armpit — MODERATE
- **What:** Reference pecs are full, square plates with a crisp, slightly diagonal lower border that rises into the armpit, plus nipples. The model pecs are broad, low-relief planes. A large dark smear sits at the bottom centre between them, reading as a hole or deep cavity rather than a sternum groove. The lower pec border is blurred and nearly horizontal. The pec-to-deltoid transition is absent.
- **Fix:** Increase pec forward projection about 15–20% at the lower-outer pec. Sharpen and tilt the lower border upward toward the armpit. Reduce the sternum groove depth at its bottom about 50%. Optional: small nipple bumps.
- **Seen in:** image 4 panel 1 vs panel 2. Image 1 panels 1 vs 2. Image 8 panel 3.

### 10. Abs: a smeared horizontal ladder; no obliques or inguinal V — MODERATE
- **What:** Reference abs are a 6-pack with a clear linea alba, segments narrowing downward, and an inguinal V framing the lower belly. The model abs are blurry horizontal bars, too wide at the top row, with smeared ends. There are no oblique ridges and no V lines toward the groin. The lower belly below the navel is featureless.
- **Fix:** Narrow the ab block about 15% and taper it downward. Sharpen segment edges (higher-frequency displacement in HIGH before baking). Add oblique ridges and inguinal V lines from the iliac crest to the pubis.
- **Seen in:** image 4 panels 1 vs 2–3. Image 1 panels 1 vs 2.

### 11. Arms droop and are slightly short; elbow/forearm reads as sausage links — MODERATE
- **What:** The reference arms are horizontal. The forearm tapers smoothly from a thick brachioradialis to a slim wrist, with an olecranon point. The model arms sag slightly below horizontal (overlay: red under the arm, blue on top near the shoulder). The top view shows three equal humps with pinches between them (biceps / elbow / forearm). Arm length is 0.591 m against a 0.62 m target (−5%).
- **Fix:** Raise the arms to horizontal (rotate about 3–5° at the shoulder). Lengthen the forearm about 0.02–0.03 m. Smooth out the constriction between the biceps and the elbow. Make the forearm a single tapered cone, widest near the elbow.
- **Seen in:** image 9 panel 1 vs panels 2–3. Image 1 panel 3. Image 3 panel 1.

### 12. Armpit: vertical pinch/crease at the front axilla; no axillary hollow — MODERATE
- **What:** The model shoulder front shows a vertical dark seam-like line where the pec meets the arm, and the underarm is filled in. The reference has a smooth hollow with the pec tendon and lat folding into it.
- **Fix:** Relax/smooth the 12-vertex armpit socket. Add a concave axilla between the pec and lat folds.
- **Seen in:** image 8 panel 2. Image 4 panel 2 (upper corners).

### 13. Head pitched forward of the spine; neck leaning forward in T-pose — MODERATE
- **What:** In side views the head sits well in front of the torso column and the neck angles forward, a forward-head posture. Neutral T-pose should stack the ear roughly over the shoulder. The back of the neck also has an abrupt S-kink.
- **Fix:** Rotate the neck/head rings back about 8–12° and move the head about 0.02–0.03 m back. Smooth the nape curve.
- **Seen in:** image 2 panel 3 (model side). Image 3 panel 2 (game side). Image 7 panel 3.

### 14. Back: an isolated scapula lump; no trap/infraspinatus/lat structure — MODERATE
- **What:** The back reads as a smooth plane with a spine groove plus one isolated round blob on the upper scapula. The blob appears on one side under this light and looks stuck on. There are no trapezius diamond, no scapula borders and no lat wings.
- **Fix:** Replace the blob with a broader, flatter scapula/infraspinatus form blended at the edges. Add a lower-trap diamond and lat edges that connect to fix #1.
- **Seen in:** image 4 panel 4. Image 3 panel 4. Image 2 panel 5.

### 15. Glutes: two separate balls with a sharp lower shelf — MODERATE
- **What:** The glutes read as two spheres stuck on, with a deep dark cleft and an abrupt fold underneath. In side view there is a small bump with a kink rather than a full rounded mass blending into the hamstrings and the lower back.
- **Fix:** Spread the glute mass up and outward (toward the gluteus medius). Soften the bottom fold. Make the side profile one continuous convex curve.
- **Seen in:** image 3 panels 2 and 4. Image 2 panels 3 and 5.

### 16. Ears: flat rectangular tabs, slightly low and too prominent — MINOR
- **What:** Reference ears are thin C-shaped forms tucked to the head at eye/brow height. The model ears are blocky tabs that stick out at about jaw height in front view.
- **Fix:** Raise them about 0.01–0.015 m. Thin and curve the rim. Reduce sideways protrusion about 30%.
- **Seen in:** image 11 panels 1 vs 2. Image 7 panels 1 vs 3.

### 17. Face plane lacks the faint brow and nose ridge — MINOR
- **What:** The reference featureless face still has a subtle central ridge and a cheek-plane change that catch the light. The model face is a uniformly smooth cylinder front.
- **Fix:** Add a very low (about 2–3 mm) vertical nose-bridge ridge and a soft brow plane in HIGH, then bake.
- **Seen in:** image 11 panels 1 vs 2. Image 7 panel 2.

### 18. Game LOD faceting on silhouette (shoulder top, knees, calves); toes lost — MINOR
- **What:** At 7.5k tris the silhouette shows polygon steps on the shoulders, knees and calves. The toe grooves vanish. There is about 2.5k triangles of budget headroom left.
- **Fix:** Spend about 1–2k triangles on extra loops at the shoulder caps, knees, calves, hands and toes.
- **Seen in:** image 3 panels 1–4.

## Comparisons made

| # | Reference | Model | Zoom |
|---|---|---|---|
| 1 | T-pose front (img 1 p1) | model front (img 1 p2) + overlay (p3) | full body |
| 2 | Flow / Boxing posed (img 2 p1–2) | model side / 3/4 / back (img 2 p3–5) | full body (depth, posture, glutes, calves) |
| 3 | T-pose front (img 1 p1) | game LOD front/side/3/4/back (img 3) | full body (game silhouette, faceting) |
| 4 | ref torso (img 4 p1) | model torso front / 3/4 / back (img 4 p2–4) | region |
| 5 | ref legs (img 5 p1) | model legs front / 3/4 (img 5 p2–3) | region |
| 6 | ref hand front (img 6 p1) | model hand front / top (img 6 p2–3), palm (img 11 p3) | close-up |
| 7 | ref feet (img 6 p4) | model feet 3/4 (img 6 p5), legs front feet (img 5 p2) | close-up |
| 8 | ref head/neck front, Flow head (img 7 p1–2) | model head side (img 7 p3) | close-up |
| 9 | ref face front (img 11 p1) | model face front (img 11 p2) | close-up |
| 10 | ref shoulder front (img 8 p1) | model shoulder front / 3/4 (img 8 p2–3) | close-up |
| 11 | ref elbow/forearm (img 9 p1) | model elbow front / top (img 9 p2–3) | close-up |
| 12 | ref knee front (img 10 p1) | model knee front / 3/4 (img 10 p2–3) | close-up |
| 13 | parts.json targets | parts.json actuals | numeric (key widths, arm length, head extents) |

## Verdict

SIGNIFICANT ISSUES REMAIN
