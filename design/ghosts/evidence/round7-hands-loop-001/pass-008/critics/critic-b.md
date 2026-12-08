# Pass-008 — independent visual critic B

## Verdict: NOT-YET

Flow has a meaningful remaining thumb-gesture mismatch on both hands at both levels of detail (LOD). Boxing reads sufficiently as a raised closed-fist guard; I am not requiring glove padding or guessing the bare fingers inside B's gloves.

I personally opened all 42 requested files with `read_image`: 34 originals and eight comparison plates. I used every plate's three side-by-side rows. No other critic judgments, historical candidates, source, scores, validation records or logs were inspected. Scope reading was limited to README lines 1–65 and the active plan lines 1–17. Only this report was written.

## Case verdicts

Rig left means imageLeft; rig right means imageRight. No mirroring was used.

| Mode | LOD | Side | Verdict | Reason |
|---|---|---|---|---|
| Flow | HIGH | left | NOT-YET | Thumb protrudes above the finger stack rather than presenting B's inward-side thumb pad. |
| Flow | HIGH | right | NOT-YET | Same thumb gesture mismatch. |
| Flow | LOW | left | NOT-YET | Same thumb gesture mismatch. |
| Flow | LOW | right | NOT-YET | Same thumb gesture mismatch. |
| Boxing | HIGH | left | MATCH | Raised, curled closed-fist gesture is sufficient within the gloved reference's limits. |
| Boxing | HIGH | right | MATCH | Same. |
| Boxing | LOW | left | MATCH | Same; faceting does not change the gesture verdict. |
| Boxing | LOW | right | MATCH | Same. |

## Concrete substantive mismatch and smallest useful correction

**One mismatch, repeated across the four Flow cases — reference-visible thumb placement/orientation.** Compare `reference/by-rig-joint/flow-left.png` against `pass-008/actual/high-flow-left-front.png` and `pass-008/actual/low-flow-left-front.png`; compare `reference/by-rig-joint/flow-right.png` against `pass-008/actual/high-flow-right-front.png` and `pass-008/actual/low-flow-right-front.png`. These paths are relative to E defined below. The corresponding plates' front rows make the difference clear: B shows an oval thumb pad at the upper inward edge of the grip, beside/over the index curl. The candidate instead shows a small upward-projecting thumb end above and behind the top finger. It gives the silhouette a small thumbs-up cap rather than B's opposed, inward-side thumb closure. This is not a demand for hidden handle contact.

The four Flow side rows reinforce that the thumb remains lifted away from the upper finger as a short hook; that reading is **inferred plausibility**, not a claim that B provides a side target. The front evidence alone motivates the correction.

**Smallest useful correction:** adjust only the Flow thumb's bend/opposition and tip placement so its pad faces more toward the front and sits on the inward side of the upper finger curl, rather than protruding vertically above it. Preserve the overall wrist and four-finger grip gesture. Do not add handles, glove bulk, body changes or new anatomical detail to solve this observation.

Boxing's front silhouettes communicate fists and its side/top shapes are compatible with curled fingers. Their angularity is a residual of the simplified hand, not an independently demonstrated blocker against the front-only gloved B. I do not identify a mesh hole or a normal/topology defect from the dark creases/notches.

## Confidence and limits

Moderate-to-high confidence in the Flow front thumb difference; moderate confidence that Boxing is sufficient. B has only front ground truth, and Boxing hides bare fingers in gloves. Side/top judgments are inferred plausibility only. Native Flow contains no handles, so contact and clearance are unproved and were not acceptance requirements. Hand crops differ in apparent size and include different materials/lighting; those are not penalties. Body context was used only to read the hand gesture, not to critique scan body, forearms, knees, feet, styling or body fit.

## Exact viewed-file inventory

Path keys below are exact prefix expansions, not unviewed glob claims:

- **R** = `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`
- **E** = `R/design/ghosts/evidence/round7-hands-loop-001`
- **P** = `E/pass-008`
- **A** = `P/actual`
- **B** = `E/reference/by-rig-joint`
- **C** = `P/contact-plates`

Every filename listed below was personally opened, including each original separately from its appearance in a plate.

### Original hand512 images — 24

| Case | Front original | Side original | Top original |
|---|---|---|---|
| HIGH Flow left | A/high-flow-left-front.png | A/high-flow-left-side.png | A/high-flow-left-top.png |
| HIGH Flow right | A/high-flow-right-front.png | A/high-flow-right-side.png | A/high-flow-right-top.png |
| LOW Flow left | A/low-flow-left-front.png | A/low-flow-left-side.png | A/low-flow-left-top.png |
| LOW Flow right | A/low-flow-right-front.png | A/low-flow-right-side.png | A/low-flow-right-top.png |
| HIGH Boxing left | A/high-boxing-left-front.png | A/high-boxing-left-side.png | A/high-boxing-left-top.png |
| HIGH Boxing right | A/high-boxing-right-front.png | A/high-boxing-right-side.png | A/high-boxing-right-top.png |
| LOW Boxing left | A/low-boxing-left-front.png | A/low-boxing-left-side.png | A/low-boxing-left-top.png |
| LOW Boxing right | A/low-boxing-right-front.png | A/low-boxing-right-side.png | A/low-boxing-right-top.png |

### Original body768 front contexts — four

- A/high-flow-front.png
- A/low-flow-front.png
- A/high-boxing-front.png
- A/low-boxing-front.png

### Untouched original B190 crops — four

- B/flow-left.png
- B/flow-right.png
- B/boxing-left.png
- B/boxing-right.png

### Untouched full B images — two

- R/design/ghosts/concepts/round3/b-contour-flow.png
- R/design/ghosts/concepts/round3/b-contour-boxing.png

### Personally viewed literal comparison plates — eight, with all 24 row pairs

In each pair below the left file is the original B FRONT crop, even in the side/top rows. Front rows compare reference-visible gesture. Side/top rows constrain inferred plausibility only; they are not B side/top ground truth.

| Plate filename | Front row: reference vs actual | Side row: reference vs actual | Top row: reference vs actual |
|---|---|---|---|
| C/high-flow-left-contact-plate.png | B/flow-left.png vs A/high-flow-left-front.png | B/flow-left.png vs A/high-flow-left-side.png | B/flow-left.png vs A/high-flow-left-top.png |
| C/high-flow-right-contact-plate.png | B/flow-right.png vs A/high-flow-right-front.png | B/flow-right.png vs A/high-flow-right-side.png | B/flow-right.png vs A/high-flow-right-top.png |
| C/low-flow-left-contact-plate.png | B/flow-left.png vs A/low-flow-left-front.png | B/flow-left.png vs A/low-flow-left-side.png | B/flow-left.png vs A/low-flow-left-top.png |
| C/low-flow-right-contact-plate.png | B/flow-right.png vs A/low-flow-right-front.png | B/flow-right.png vs A/low-flow-right-side.png | B/flow-right.png vs A/low-flow-right-top.png |
| C/high-boxing-left-contact-plate.png | B/boxing-left.png vs A/high-boxing-left-front.png | B/boxing-left.png vs A/high-boxing-left-side.png | B/boxing-left.png vs A/high-boxing-left-top.png |
| C/high-boxing-right-contact-plate.png | B/boxing-right.png vs A/high-boxing-right-front.png | B/boxing-right.png vs A/high-boxing-right-side.png | B/boxing-right.png vs A/high-boxing-right-top.png |
| C/low-boxing-left-contact-plate.png | B/boxing-left.png vs A/low-boxing-left-front.png | B/boxing-left.png vs A/low-boxing-left-side.png | B/boxing-left.png vs A/low-boxing-left-top.png |
| C/low-boxing-right-contact-plate.png | B/boxing-right.png vs A/low-boxing-right-front.png | B/boxing-right.png vs A/low-boxing-right-side.png | B/boxing-right.png vs A/low-boxing-right-top.png |
