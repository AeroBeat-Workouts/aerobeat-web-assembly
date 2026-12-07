# Independent critic B — first wrist-only pass001

## Verdict: NOT-YET

Meaningful hand-only improvements remain in both modes and both detail levels. This is a fresh inspection of the actual images, not a comparison with prior iterations or other critics. No score, source-test inference, installed acceptance, or overall character judgment is supplied.

Pairing: candidate `left` means IMAGE-LEFT in the front camera and is compared with the imageLeft crop; `right` means IMAGE-RIGHT and is compared with imageRight. Physical/anatomical words in reference filenames do not reverse that pairing. No derived contact plates were used.

## Flow

- **Both sides, HIGH and LOW, front:** the reference presents a compact, nearly upright grip around a diagonally rising handle, with short stacked finger bands and a rounded opposed thumb near the top. The candidate presents a broad oblique hand panel extending outward from the wrist, with long tapered finger sections running back toward the forearm. It does not yet communicate the same upright wrapped grip. See `high-flow-left-front.png`, `high-flow-right-front.png` and their LOW counterparts against the corresponding original front crops. This is a shape/orientation difference, not simply missing cyan material.
- **Both sides, top:** a large angular open space and a long straight projecting digit dominate the grip (`high-flow-left-top.png`, `high-flow-right-top.png`, also LOW). The thumb reads as a bar rather than a rounded opposed pad. Side views show an angular bridge around an empty pocket, not a convincing short curl into a compact grip. Some open space is appropriate around an imagined handle; its exact size/contact cannot be judged because no handle is present in these actual views. Do not close all space indiscriminately or claim proven handle clipping.
- **LOW specifically:** pointed triangular protrusions interrupt the outer hand/wrist transition in both front/top views. The LOW left side also shows a dark triangular notch at the upper join; the right side has a sharp seam/notch where the hand meets the forearm. HIGH is less sharply faceted there but does not solve the grip shape. A bright rendering does not make these LOW corners acceptable.
- The sides have broadly mirrored defects. Preserve their different screen-space handle tilts from the reference rather than applying an unexamined identical world rotation to both.

**Smallest next Flow edits:** first rotate Wrist/Hand (and only an allowed forearm rotation if needed) so the finger stack reads upright across the concept's diagonal handle axis rather than as an outward slab. Then alter only the grip morph: shorten the apparent long straight digit runs, curl their ends toward the palm around the intended handle volume, round the outer knuckle turn, and bring the thumb pad across to oppose the curled fingers. Keep a plausible handle channel. Remove the LOW morph's projecting corners/creases at the hand root without changing rest mesh, weights, or the body. Rotation alone cannot turn the current long angular curl into the reference's compact grip.

## Boxing

- **Both sides, HIGH and LOW, front:** the candidate fingers hang down/inward as several separated long prongs below an oblique palm. The concept instead shows two compact closed glove masses continuing upward from the forearms. In `high-boxing-left-front.png` and `high-boxing-right-front.png` (and LOW), the candidate hand turns inward/down across the chest rather than forming that compact raised fist. The four whole-front context views confirm this is not merely a misleading single close-up.
- **Both sides, top:** `high-boxing-left-top.png` and `high-boxing-right-top.png` show a row of squared, separated finger ends and a straight thumb projecting sideways. LOW repeats this very clearly. This is not a believable closed bare fist even allowing for stylization. The small visible returns of the bent fingers do not bring their distal portions sufficiently into the palm; the hand still reads as an open comb/loop assembly.
- **Wrist:** both LOW boxing front/side/top sets show sharp triangular flares/dark wedge creases at the hand-to-forearm junction; the right front/side is particularly conspicuous. HIGH also has an abrupt collar-like ridge, though less stark. Images demonstrate an unconvincing transition, not enough information to certify an actual mesh hole or triangle intersection.
- **Reference limit:** Boxing's visible exterior is padded GLOVES. Their size, soft envelope, seams and concealed thumb/finger contact are not a specification for naked digits. I am not recommending a glove-sized bare fist or inventing hidden finger anatomy from those crops. The directly supportable reference mismatch is compactness and direction; the bare-fist curl/opposition criticism is an independent anatomical plausibility finding from actual top/side views.

**Smallest next Boxing edits:** rotate each Wrist/Hand to restore a raised knuckle mass continuing the forearm rather than downward dangling fingers. Then change only the fist morph: curl the distal finger sections tightly back into the palm, reduce the long separated hanging silhouette, retain a shallow knuckle arc instead of four square posts, and fold the thumb across the outside of the index/middle curled fingers rather than leaving it as a projecting bar. Keep thumb outside, not buried through the palm. Inspect the same top/side views after the morph because a front-only rotation can hide rather than repair the open fist. Resolve the LOW wrist wedges with hand-only deltas, not reweighting or body edits.

## Visibility and confidence

All hands are within the close-up frames; there is no frame-edge clipping that prevents the main verdict. Boxing front fingers overlap the chest, and side views place much of the hand behind the forearm, limiting precise inner-contact assessment. Top views still expose enough of the fingers/thumb to establish the open-comb problem. White highlights and render grain obscure small surface details, particularly HIGH wrist joins, so exact self-contact/interpenetration is unproven. No exact side/top reference match is claimed: conceptB supplies front only. No body, head, foot, shader or prop repair is requested.

## Exact images personally opened with read_image

All paths below are relative to the owning repository `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`.

Original full references:
- `design/ghosts/concepts/round3/b-contour-flow.png`
- `design/ghosts/concepts/round3/b-contour-boxing.png`

Original crops, prefix `design/ghosts/evidence/round7-hands-loop-001/reference/`:
- `flow-front-imageLeft-physicalRight.png`
- `flow-front-imageRight-physicalLeft.png`
- `boxing-front-imageLeft-physicalRight.png`
- `boxing-front-imageRight-physicalLeft.png`

Actual native images, prefix `design/ghosts/evidence/round7-hands-loop-001/pass-001/actual/`:
- `high-flow-front.png`
- `low-flow-front.png`
- `high-boxing-front.png`
- `low-boxing-front.png`
- `high-flow-left-front.png`
- `high-flow-left-side.png`
- `high-flow-left-top.png`
- `high-flow-right-front.png`
- `high-flow-right-side.png`
- `high-flow-right-top.png`
- `low-flow-left-front.png`
- `low-flow-left-side.png`
- `low-flow-left-top.png`
- `low-flow-right-front.png`
- `low-flow-right-side.png`
- `low-flow-right-top.png`
- `high-boxing-left-front.png`
- `high-boxing-left-side.png`
- `high-boxing-left-top.png`
- `high-boxing-right-front.png`
- `high-boxing-right-side.png`
- `high-boxing-right-top.png`
- `low-boxing-left-front.png`
- `low-boxing-left-side.png`
- `low-boxing-left-top.png`
- `low-boxing-right-front.png`
- `low-boxing-right-side.png`
- `low-boxing-right-top.png`

Total: 24 actual hand singles, four actual context fronts, four original crops and two original concept images. No other critic report was opened. Only this report file was written; no source, Bead, plan or score changes and no browser/Blender workload.
