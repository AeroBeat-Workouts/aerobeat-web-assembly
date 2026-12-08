# Pass 008 review and next correction

## Outcome

Both NEW independent critics reject Flow thumb opposition and accept the Boxing gesture. Each opened all 34 originals plus all eight literal comparison plates, and recorded every front/side/top row pair. Their reports are `critics/critic-a.md` (68f90c9d) and `critics/critic-b.md` (9c6b5948). Neither saw source, history or the other judgment. The parent read both complete reports.

The new paired comparisons exposed a remaining Flow mismatch; this is **not a Flow geometry regression**. The actual008 Flow POSITION deltas and every animation sample are exactly007. The earlier two critics' Flow MATCH judgments remain preserved, not rewritten or treated as permanent approval.

## Exact observed failure and expected behavior

Both critics identify the same reference-visible defect in all four Flow front close-ups: the thumb appears as a small upright projection above/behind the index curl. B instead shows the rounded, opposed thumb pad beside the upper curl on the torso-facing side of the grip. The four-finger stack and broad wrist direction are now readable and should stay unchanged.

The side images confirm a raised thumb hook. B supplies no side or top target, so those views are plausibility evidence only. Native has no handle; no hidden-contact or clearance requirement follows.

## Execution path and most likely cause

`scripts/ghosts-r7-hand-morphs.py` → `_thumb(..., name='grip', ring)` → `target_positions` → dense exported grip POSITION/NORMAL deltas → mode weights Flow10 → the unchanged31-joint skin pose → the actual diagnostic cameras.

The current Flow thumb center offsets are `(0,-.016,-.012)`, `(.014,-.049,-.027)`, `(.030,-.083,-.020)`, `(.035,-.090,-.016)`. Sections and their end face follow this local path. Their resulting placement/orientation does not present the visible opposed pad beside the upper finger. The leading cause is this authored thumb path/pad orientation, not a new wrist rotation or a changed finger stack: actual008 Flow targets and all animations are exact007, and both critics recommend a thumb-only change.

Do not choose replacement local coordinates from these numbers alone. First map the actual thumb sections and upper index through the frozen skin frame and the front camera. Then change the smallest Flow thumb bend/opposition needed by eye.

## Alternatives, previous attempts and unknowns

- Whole-wrist adjustment is not indicated: it would disturb the now-readable finger stack, and neither critic requests it.
- Lighting, crop scale and scan roughness do not explain the repeated thumb-to-index relationship; both critics used the original singles and the literal pairs.
- Earlier proximal shortening/rounding improved the hand, but did not establish that the pad was opposed in front. Pass008 intentionally left Flow untouched, so it could not repair this newly agreed finding.
- Exact hidden handle contact, bare Boxing fingers inside the gloves, and original side/top anatomy remain unknown and are not acceptance gates.
- The modeler and parent also see a dark angular/sliver-like Boxing terminal in side/top on both LODs/hands. This is a disclosed residual, **not a diagnosed hole, normal defect or intersection**. Both fresh critics accept the Boxing gesture within B's front-only gloved limits. Do not call the surface clean; do not silently expand the next Flow-only correction to Boxing.

## Minimal reproduction and verification

Open `contact-plates/{high,low}-flow-{left,right}-contact-plate.png` and each corresponding original `actual/{case}-front.png` beside `../reference/by-rig-joint/flow-{left,right}.png`. The top row alone shows the reference-visible thumb relation; use side/top only for plausibility.

For the next single candidate, map actual skin-space sections first, adjust Flow thumb only, and retain all four Flow fingers, all Boxing POSITION deltas, all animations and the frozen body/base/rig contract. A minimum thumb-root adjustment is permitted only if needed for opposition; do not move palm or cuff vertices. Keep existing API fixtures and source/actual geometry checks; they do not certify art or contact. Render once, inspect actual originals and literal paired plates, and use TWO–THREE NEW independent critics with the same42-file/24-row inventory. Do not add an angle, hidden-contact or new proof gate. Production QA and the one final score still wait for real hand consensus.

## Parent inspection and actual checks

The parent personally opened all24 actual512 hand singles, all four768 front contexts, the four untouched B190 crops and all eight1092×1860 plates. Viewed plates: `high-flow-left`, `high-flow-right`, `low-flow-left`, `low-flow-right`, `high-boxing-left`, `high-boxing-right`, `low-boxing-left`, `low-boxing-right`, each suffixed `-contact-plate.png`; all front/side/top rows were used. Both critic inventories name each exact reference/render pair.

Parent independent binary checks PASS for HIGH and LOW: original003 base POSITION, topology, rest/hierarchy,31-joint skin/IBMs/JOINTS/WEIGHTS and default materials; exact007 animation metadata and every time/output array; neutral00; exact007 Flow POSITION; exactly48 changed fist rows within the pinned320-digit support. Source SHA matches executed source and only the two distal Boxing tuples plus two ADDED comments differ from007. HIGH base NORMAL changes are exactly41080/41146/41170; LOW base NORMAL is exact. Read `validation-vs003.json` for fresh outside-hand normal residuals; do not reuse007 numbers or claim byte-exact normals.

Two parent test setup assumptions were corrected before the passing run: the first source comparison wrongly expected a replaced comment instead of two added comments; the second indexed optional glTF `materials`, absent in both actual files. Neither was a product failure. The corrected actual comparison exited0. No new native, browser or score was invoked.

The sole native call exited0 in88.058s; all80 observed TIDs, both CPU0–7/32GiB/no-swap groups and container physically returned08:19:57. Source/native writers and both critics are now stopped. Finite execution `.13.9` is closed, not art acceptance. Final hands-loop score remains unused.

## Debugging record

Problem: visible Flow thumb opposition still differs from B.
Observed symptom: upright small thumb above/behind index in all four fronts.
Root cause: leading cause is authored local thumb path/pad orientation; replacement course still needs actual-frame mapping.
Evidence: two fresh independent42-image/24-row reviews; parent actual image inspection; exact007 Flow and animation data.
Failed approaches: proximal rounding and preserving Flow in008 did not establish front-visible opposition.
Corrective action: smallest Flow-thumb-only bend/opposition change; freeze the fingers, Boxing and all rotations.
Verification test: one actual native candidate, originals plus literal pairs, new independent critics; production QA then ONE unchanged score only after consensus.
Related files/components: `_thumb`, grip morph, frozen skin frame, Flow front singles and paired plates.
Remaining uncertainty: exact replacement thumb course, hidden contact and non-diagnostic Boxing surface residual.
