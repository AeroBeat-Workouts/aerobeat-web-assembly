# Concept B hand references — front only

Original front images were personally opened before choosing these bounds.
All four raw crops are 190 × 190 pixels at original resolution. No resampling,
mirroring, color adjustment, masking, retouching or generated reference is used.
Labels are placed outside the crop pixels. The contact-reference plate also
pastes every crop at 1:1 size; a viewer may choose to scale its preview.

Coordinates are `(left, top, right, bottom)` in the original 1024 × 1024 image:
origin at top-left, right/bottom exclusive (Pillow crop convention).

| Mode | Image side | Figure's physical side | Pixel bounds | Raw crop |
| --- | --- | --- | --- | --- |
| flow | imageLeft | physicalRight | `(195, 365, 385, 555)` | `flow-front-imageLeft-physicalRight.png` |
| flow | imageRight | physicalLeft | `(650, 365, 840, 555)` | `flow-front-imageRight-physicalLeft.png` |
| boxing | imageLeft | physicalRight | `(330, 170, 520, 360)` | `boxing-front-imageLeft-physicalRight.png` |
| boxing | imageRight | physicalLeft | `(510, 165, 700, 355)` | `boxing-front-imageRight-physicalLeft.png` |

## Untouched source files and SHA-256

- flow: evidence-relative `round7-trellis-score-003/flow-low/comparison/reference.png`
  SHA-256 `7fd95a7e9b63d6f52bed8d53e61589ea1d9e7554c934f87c2dc3970d4d4d5790`
- boxing: evidence-relative `round7-trellis-score-003/boxing-low/comparison/reference.png`
  SHA-256 `58d35765efa5dcd5374cf624b4fe7888e8cf450b5693b6aad9f0370cd4d9081f`

## Reading limits

The `physicalLeft` / `physicalRight` strings in existing crop filenames are
historical anatomical labels for the reference figure, NOT actual rig joint
identities. Do not infer the candidate pairing from those strings.

### Corrected actual front projection pairing — December7 17:13 ET

The initial candidate plates used an anatomical-side assumption and therefore
paired the wrong B hand. Those plates have been corrected without changing,
mirroring or resampling any candidate or B pixels. Actual front closeups and
full-body fronts in BOTH Flow and Boxing show `LeftHand` on **imageLeft** (torso
to its right), and `RightHand` on **imageRight** (torso to its left). The diagnostic
front camera is at world -Z; its image-right basis is world -X. Existing rig joint
names remain unchanged. Labels now say **rig LeftHand / imageLeft** and **rig
RightHand / imageRight**, not an unproven physical-side equivalence.

| Actual rig joint | Actual front projection | Correct existing B crop | Compatible alias |
| --- | --- | --- | --- |
| LeftHand | imageLeft | `{mode}-front-imageLeft-physicalRight.png` | `by-rig-joint/{mode}-left.png` |
| RightHand | imageRight | `{mode}-front-imageRight-physicalLeft.png` | `by-rig-joint/{mode}-right.png` |

Here `{mode}` is `flow` or `boxing`. Aliases are exact raw PNG copies, with the
same190×190 original crop pixels. Both baseline and pass contact plates use this
projection-verified lookup. No model, render, bone name or scoring camera changed.
Flow crops include the actual fingers, thumb, wrist, handle and guard context.
Boxing crops show gloves/cuffs: bare finger shape and exact hidden fist contact
cannot be measured from this reference. There is no handle in the Boxing image.
No side/top images are supplied or invented. Any side/top candidate view must
be labeled **inferred side/top; no original target**. These are reference crops,
not candidate renders, scores, critic approval or final art acceptance.

## Reproduce and verify

Run `python3 assemble-reference-plate.py` from this evidence root (requires cached
Pillow). The helper reads only the two original fronts and writes only within
`reference/`. It checks raw crop pixel equality after PNG save and verifies that
source hashes remain unchanged. Each `-labeled.png` contains an untouched crop
on a labeled canvas; `conceptB-front-hands-contact-reference.png` is the 2 × 2 plate.
