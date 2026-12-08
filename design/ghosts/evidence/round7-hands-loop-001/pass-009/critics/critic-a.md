# Pass009 — independent hand critic A

Reviewer: `16ee3f98-9c36-4266-bbba-2fb3740bf0fa` (actual child identity).
Bead: `aerobeat-web-assembly-yddvd.13.11`.
Method: personal by-eye inspection using separate `read_image` calls for all 42 files below. No numerical tests, gates, build, rendering, browser, scoring, source inspection, history, previous judgments, or consultation. README read only lines 1–65; approved plan read only lines 1–17. Report creation is the only file change.

## Decision

**NOT-YET for all eight cases.** The broad gestures are recognizable: Flow has curled, vertically stacked fingers; Boxing presents raised fists. There are still useful, bounded hand corrections, rather than a need for anatomical detail or body fitting.

| Mode | LOD | Rig side / image side | Verdict | Concrete remaining issue; smallest useful correction | Confidence |
|---|---|---|---|---|---|
| Flow | HIGH | Left / left | NOT-YET | Thumb stands above index as a long angular roof/hook, rather than B's compact thumb at the inner upper edge of the grip. Lower and fold the thumb toward that edge; retain the curled finger stack. | High, front-reference discrepancy |
| Flow | HIGH | Right / right | NOT-YET | Same raised angular thumb hook, with a visibly open separation over index rather than B's compact thumb-over-grip read. Lower/fold thumb toward the upper inner finger edge. | High, front-reference discrepancy |
| Flow | LOW | Left / left | NOT-YET | Same thumb roof/hook as HIGH; faceting is not the reason for rejection. Lower/fold thumb only. | High, front-reference discrepancy |
| Flow | LOW | Right / right | NOT-YET | Same elevated thumb and separated upper silhouette. Lower/fold thumb only. | High, front-reference discrepancy |
| Boxing | HIGH | Left / left | NOT-YET | Front reads a raised fist, but side shows an angular upper thumb/index loop and a forward-projecting digit ledge. Fold that upper digit arrangement closer against the curled finger mass to read as a compact fist rather than a pinch loop. | Medium, inferred anatomy |
| Boxing | HIGH | Right / right | NOT-YET | Same upper angular loop/ledge in side view; top confirms the fingers are curled, so a wholesale fist rebuild is unnecessary. Bring thumb/upper finger relationship into a compact fist. | Medium, inferred anatomy |
| Boxing | LOW | Left / left | NOT-YET | Same side-view upper loop; LOW simplification does not change the gesture issue. Fold upper digits into the existing fist mass. | Medium, inferred anatomy |
| Boxing | LOW | Right / right | NOT-YET | Same angular upper loop and projecting ledge. Compact only that arrangement, preserving the already curled fingers. | Medium, inferred anatomy |

## Meaningful findings (two)

1. **Flow thumb silhouette is a direct-reference mismatch, both sides and LODs.** B shows a short, rounded thumb facing the viewer near the upper inner corner of the stacked fingers. The actual front views show a much longer angular element arching above the index, ending in a downward hook. The broad curled-finger direction is already correct; the useful correction is thumb fold/placement, not extra joints, finger creases, or a handle. The top/side views support a raised thumb-loop reading but do not establish any B-matching contact requirement. Candidate Flow has no handle, and absence of a handle or an empty grip center is not itself a defect.
2. **Boxing's upper-digit arrangement still reads like an angular pinch loop from the side, both sides and LODs.** Front views do communicate closed raised fists, consistent with the broad guard gesture of B. Side views show a conspicuous triangular upper opening bounded by a rigid-looking sloped digit and a horizontal projection; top views show that the remaining fingers are already curled into a fist. My smallest useful correction is to fold the thumb/upper digit configuration closer to that existing curl. This is an inferred plausibility judgment, not a claim to know the bare thumb or finger position inside B's glove. The opening's shape/outline, not darkness alone, motivates the observation; I do not diagnose a mesh hole, penetration, or topology defect from these images.

## Accepted simplification and limits

- RigLeft means imageLeft; RigRight means imageRight throughout. Nothing was mirrored.
- All panels place the same original B **FRONT-only** crop on the LEFT of all three rows. The RIGHT column contains actual native FRONT, SIDE, TOP in that order. Side/top rows are not matching B viewpoints.
- Different image sizes, material, lighting, bare-versus-gloved appearance, and HIGH/LOW surface detail are not gesture defects. LOW faceting and simplified finger articulation are acceptable residual simplification here.
- B Boxing is gloved. Its rounded glove volume cannot prescribe bare-finger contours or hidden thumb placement. I am not asking for a glove-shaped bare hand.
- B Flow supplies visible front thumb/finger evidence, but the handle conceals portions of the grip. No exact hidden contact, clearance, containment, or equipment fit can be certified.
- Side/top judgments are limited to plausible curl and wrist. No nonexistent B side/top ground truth is asserted. The wrist-to-hand direction is readable; I am not requesting forearm, body, or equipment fitting.
- Four full-front actual images and two full concepts were used solely to read hands in context. No body critique is made.
- Confidence is higher for Flow's directly visible thumb discrepancy and lower for Boxing's inferred upper-digit correction. Still images cannot establish rig behavior, mesh connectivity, or dynamic deformation. No such claims are made.

## Exact evidence inventory and 24 explicit panel row pairs

Path roots (literal expansion defines every filename below):

- `R = /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`
- `E = /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/round7-hands-loop-001`
- `P = /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/round7-hands-loop-001/pass-009`

### Separately opened originals: 24 actual hand files

Each right-hand filename in the following table was opened separately as an original, before inspecting its panel. This table also records all 24 explicit reference/render row pairs. “Front” is direct reference comparison; “side/top” means inferred anatomy only against a repeated FRONT reference, not a view match.

| # | Panel filename under P/contact-plates | Row | Original B LEFT filename | Actual RIGHT filename |
|---|---|---|---|---|
| 1 | high-flow-left-contact-plate.png | Front | E/reference/by-rig-joint/flow-left.png | P/actual/high-flow-left-front.png |
| 2 | high-flow-left-contact-plate.png | Side | E/reference/by-rig-joint/flow-left.png | P/actual/high-flow-left-side.png |
| 3 | high-flow-left-contact-plate.png | Top | E/reference/by-rig-joint/flow-left.png | P/actual/high-flow-left-top.png |
| 4 | high-flow-right-contact-plate.png | Front | E/reference/by-rig-joint/flow-right.png | P/actual/high-flow-right-front.png |
| 5 | high-flow-right-contact-plate.png | Side | E/reference/by-rig-joint/flow-right.png | P/actual/high-flow-right-side.png |
| 6 | high-flow-right-contact-plate.png | Top | E/reference/by-rig-joint/flow-right.png | P/actual/high-flow-right-top.png |
| 7 | low-flow-left-contact-plate.png | Front | E/reference/by-rig-joint/flow-left.png | P/actual/low-flow-left-front.png |
| 8 | low-flow-left-contact-plate.png | Side | E/reference/by-rig-joint/flow-left.png | P/actual/low-flow-left-side.png |
| 9 | low-flow-left-contact-plate.png | Top | E/reference/by-rig-joint/flow-left.png | P/actual/low-flow-left-top.png |
| 10 | low-flow-right-contact-plate.png | Front | E/reference/by-rig-joint/flow-right.png | P/actual/low-flow-right-front.png |
| 11 | low-flow-right-contact-plate.png | Side | E/reference/by-rig-joint/flow-right.png | P/actual/low-flow-right-side.png |
| 12 | low-flow-right-contact-plate.png | Top | E/reference/by-rig-joint/flow-right.png | P/actual/low-flow-right-top.png |
| 13 | high-boxing-left-contact-plate.png | Front | E/reference/by-rig-joint/boxing-left.png | P/actual/high-boxing-left-front.png |
| 14 | high-boxing-left-contact-plate.png | Side | E/reference/by-rig-joint/boxing-left.png | P/actual/high-boxing-left-side.png |
| 15 | high-boxing-left-contact-plate.png | Top | E/reference/by-rig-joint/boxing-left.png | P/actual/high-boxing-left-top.png |
| 16 | high-boxing-right-contact-plate.png | Front | E/reference/by-rig-joint/boxing-right.png | P/actual/high-boxing-right-front.png |
| 17 | high-boxing-right-contact-plate.png | Side | E/reference/by-rig-joint/boxing-right.png | P/actual/high-boxing-right-side.png |
| 18 | high-boxing-right-contact-plate.png | Top | E/reference/by-rig-joint/boxing-right.png | P/actual/high-boxing-right-top.png |
| 19 | low-boxing-left-contact-plate.png | Front | E/reference/by-rig-joint/boxing-left.png | P/actual/low-boxing-left-front.png |
| 20 | low-boxing-left-contact-plate.png | Side | E/reference/by-rig-joint/boxing-left.png | P/actual/low-boxing-left-side.png |
| 21 | low-boxing-left-contact-plate.png | Top | E/reference/by-rig-joint/boxing-left.png | P/actual/low-boxing-left-top.png |
| 22 | low-boxing-right-contact-plate.png | Front | E/reference/by-rig-joint/boxing-right.png | P/actual/low-boxing-right-front.png |
| 23 | low-boxing-right-contact-plate.png | Side | E/reference/by-rig-joint/boxing-right.png | P/actual/low-boxing-right-side.png |
| 24 | low-boxing-right-contact-plate.png | Top | E/reference/by-rig-joint/boxing-right.png | P/actual/low-boxing-right-top.png |

### Separately opened context originals: four

25. `P/actual/high-flow-front.png`
26. `P/actual/low-flow-front.png`
27. `P/actual/high-boxing-front.png`
28. `P/actual/low-boxing-front.png`

### Separately opened original B crops: four

29. `E/reference/by-rig-joint/flow-left.png`
30. `E/reference/by-rig-joint/flow-right.png`
31. `E/reference/by-rig-joint/boxing-left.png`
32. `E/reference/by-rig-joint/boxing-right.png`

### Separately opened full original concepts: two

33. `R/design/ghosts/concepts/round3/b-contour-flow.png`
34. `R/design/ghosts/concepts/round3/b-contour-boxing.png`

### Separately opened panels: all eight

35. `P/contact-plates/high-flow-left-contact-plate.png`
36. `P/contact-plates/high-flow-right-contact-plate.png`
37. `P/contact-plates/low-flow-left-contact-plate.png`
38. `P/contact-plates/low-flow-right-contact-plate.png`
39. `P/contact-plates/high-boxing-left-contact-plate.png`
40. `P/contact-plates/high-boxing-right-contact-plate.png`
41. `P/contact-plates/low-boxing-left-contact-plate.png`
42. `P/contact-plates/low-boxing-right-contact-plate.png`

All 42 distinct images were personally opened with `read_image`. Panels did not substitute for originals. Bead closure records review-executed/art-verdict-recorded, not art acceptance.
