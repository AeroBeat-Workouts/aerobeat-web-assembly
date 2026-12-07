# Pass 002 independent hands-only art critique

## Verdict: NOT-YET

Personally opened **34 required original images** with `read_image`: 24 individual candidate hand renders, four full-body candidate fronts, two original conceptB full references and four original 190px hand crops. No contact plates were substituted. I did not read any critic or modeler report, inspect model/code, render, build, browse, score or modify Beads. The active plan's hands-only scope was consulted; this judgment comes from the actual images, not its historical dispositions.

This is **hand-art-only**, not installed, production, rig-integrity or whole-model acceptance. Left means rigLeftHand/imageLeft and right means rigRightHand/imageRight. Nothing was mirrored.

## What the reference actually establishes

Flow B shows a short upper thumb opposing a compact stack of rounded fingers around each outward-rising handle. The hand is a substantial grip, not a thin angular frame. Boxing B establishes a raised, compact closed-fist gesture through gloves. It does not reveal bare finger lengths, internal contacts or hidden anatomy. Neither reference supplies a side or top view.

The candidate's Flow finger stack and overall front-facing grip direction are recognizable. Boxing hands are raised in the intended general guard region. These useful reads do not remove the following visible hand-shape defects.

## Smallest concrete next changes, in priority order

### 1. Resculpt the long angular thumb into short, rounded opposition — both modes, both sides, both LODs

The thumb-side silhouette makes an oversized inverted-U / rectangular rail above the fingers. It has long straight segments, a sharp corner and a dangling end rather than a believable thumb pad meeting the grip. This is unmistakable in **all eight hand-set front and side views**, not a dark-crease interpretation. Flow's top views also show the very angular enclosing contour.

For Flow, bring the thumb's bend and tip down toward the upper/index finger, shorten its apparent reach and round its bend/pad. Keep a plausible rounded channel for the outward-rising handle instead of the current large angular space. Do not collapse the whole grip into a solid blob or open the stacked fingers. This directly addresses visible B front evidence; exact channel depth is anatomical inference.

For Boxing, bring the thumb across the outside of the curled index/middle region, with its tip tucked close to the fist, rather than retaining the elevated rail. This is a bare-hand anatomical correction, not a demand to copy glove padding.

### 2. Close and round the Boxing finger curl — both sides, HIGH and LOW

The front views show a long exposed back-of-hand/finger fan terminating in separate raised tips. The side views show an elongated, angular hooked envelope rather than a compact fist. The top views show a row of bent finger segments with a broad open relationship to the thumb, not a convincingly compressed closed fist.

Curl the distal finger segments farther toward the palm and round the knuckle-to-curl transition. Reduce the exposed finger length through curl first; avoid shortening the entire hand or adding volume to imitate a glove. Keep a modest, credible knuckle arc and thumb outside the fingers. Side/top are plausibility checks, not claims of hidden B matching. The four full-body Boxing fronts confirm that the rail/open-hand gesture remains legible even at context scale.

### 3. Ease the hand-root kink, especially LOW — local distal rotation first

Flow is broadly readable from the front, but the side and top views show a relatively abrupt hand-root/palm turn rather than a relaxed continuation of the forearm. LOW front views add an angular underside shelf at the wrist. Boxing LOW right front has the strongest pointed notch/dark triangular crease at the hand root; LOW left front and both LOW sides also show an abrupt transition. HIGH Boxing front/side retains a gathered, pinched wrist appearance.

Use the smallest Wrist/Hand and, if needed, distal ForeArmTwist adjustment to smooth the incoming forearm-to-hand axis, without moving shoulder/elbow/body. Preserve Flow's existing broad front grip direction and Boxing's raised guard. If a local hand-root morph adjustment is still needed, confine it to the permitted hand shape. Do not chase this through new joints, rest/base changes, weights, topology or non-hand pose fitting. The dark root marks alone do **not** establish holes or intersections.

## Per-set evidence

All filenames below are under `../actual/`; front, side and top were each opened independently.

| Mode / LOD / side | Observable evidence and required delta |
| --- | --- |
| Flow HIGH left | `high-flow-left-{front,side,top}.png`: rounded stacked fingers are readable; thumb is a tall angular rail. Side/top expose abrupt palm turn. Short rounded opposing thumb first, then minimal root alignment. |
| Flow HIGH right | `high-flow-right-{front,side,top}.png`: same elevated rail with hanging end; finger stack reads as grip. Same local correction, preserving outward grip direction. |
| Flow LOW left | `low-flow-left-{front,side,top}.png`: same thumb defect; front underside wrist is a planar shelf and side root sharply changes plane. Thumb plus minimal root easing. |
| Flow LOW right | `low-flow-right-{front,side,top}.png`: same thumb defect; pronounced angular underside/root in front and side. Same bounded changes. |
| Boxing HIGH left | `high-boxing-left-{front,side,top}.png`: long finger fan and rectangular thumb-side hook; side is elongated rather than fist-like. Close curl and tuck thumb; ease root pinch. |
| Boxing HIGH right | `high-boxing-right-{front,side,top}.png`: same exposed finger fan, rail and elongated side envelope. Same changes independently required. |
| Boxing LOW left | `low-boxing-left-{front,side,top}.png`: same open/elongated fist defect plus angular root transition. Close curl/opposition and ease root. |
| Boxing LOW right | `low-boxing-right-{front,side,top}.png`: same fist defect; front/side root notch is especially conspicuous. Close curl/opposition and prioritize local root continuity. |

## Limits and exclusions

Grain and dark occlusion between fingers, inside the thumb contour and at the wrist obscure fine surface/contact detail. I can judge the exposed contour and gesture; I cannot certify exact contacts, absence of self-intersection or internal anatomy from these images. No handle is present in the native candidate, so actual handle contact is **unproven**, not itself a rejection reason. The visible rail, elongated Boxing curl and root kinks are independent of prop absence.

No rejection is based on glove padding/cuffs, materials, glow, body, head, feet or whole-body silhouette. No camera fitting or scoring is requested. The next useful pass is the small thumb/fist morph correction and only necessary distal alignment, not a whole-model rebuild.

## Opened-image inventory (34/34)

- Original full references (2): `design/ghosts/concepts/round3/b-contour-flow.png`, `b-contour-boxing.png`.
- Original crop aliases (4): `reference/by-rig-joint/flow-left.png`, `flow-right.png`, `boxing-left.png`, `boxing-right.png`.
- Candidate hand originals (24): every front/side/top file for the eight explicitly listed table rows.
- Candidate full-body contexts (4): `high-flow-front.png`, `low-flow-front.png`, `high-boxing-front.png`, `low-boxing-front.png`.
