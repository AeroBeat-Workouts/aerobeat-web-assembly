# Original glove: four separate image inputs

**Superseded before integration:** Derrick22:28 took over the glove turntable and Meshy run himself. These crops were already complete and are preserved as historical work only. Do not submit them or treat them as his new turntable. No API call, credits or human/model approval.

Literal crops of Derrick's original full-object render row, not new artwork or a model. The proposed `turntables003.glove` row was never added because this lane was superseded.

## Inputs

Use only these four unlabelled PNGs as separate single-angle inputs:

- `front.png` — original “FRONT VIEW”
- `side.png` — original “SIDE VIEW” (visibly angled, **not an orthographic profile**)
- `back.png` — original “BACK VIEW”
- `three-quarter.png` — original “THREE-QUARTER VIEW”

Names preserve the source's view names, not verified camera directions. The images have no added labels. Original logos/lettering on the glove itself remain untouched. The poster's view captions and entire detail/context row are excluded. No contact sheet is included in the API inputs. The parent plan records the API documentation preference for separated single-angle inputs; this packet follows that preference, but does not test API acceptance or submit a job.

## Source and crop facts

Source: `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261208/aerobeat-render-boxing-glove.png`

- Original size: **1448 × 1086**, RGB PNG, 2,668,868 bytes.
- SHA-256: `0cb0021b2e663195902ae76745c609a9802b13c1d3fc1dfae89f8b425e7c108f`.
- Coordinates below are Pillow boxes `(left, top, right-exclusive, bottom-exclusive)` in original source pixels.

| Original named view | Source crop box | Copied size | Final canvas |
| --- | --- | --- | --- |
| Front | `(5, 8, 365, 588)` | 360 × 580 | 384 × 608 |
| Side | `(365, 8, 725, 588)` | 360 × 580 | 384 × 608 |
| Back | `(735, 8, 1095, 588)` | 360 × 580 | 384 × 608 |
| Three-quarter | `(1088, 8, 1448, 588)` | 360 × 580 | 384 × 608 |

Every copied rectangle is centred at offset `(12, 14)` on its output canvas. Its exact retained-source content bounding box is `(12, 14, 372, 594)` in output pixels. This is the copied rectangle including original background, **not a segmented glove mask**. Each actual glove remains inside that rectangle with its full knuckles, thumb, cuff and lower edge visible. All four originals have approximately the same apparent height (about 550 source pixels); no per-view scale adjustment was needed.

Scale is **1.0** for every view: no upscaling, downscaling, rotation, warping, masking, retouching, colour changes or inferred hidden surfaces. All copied source pixels are unchanged. Padding is solid original neutral-background RGB `(131, 144, 161)`, sampled at source `(365, 8)`. Original background gradients, floor shadows and small reflections inside each crop are retained; a mild rectangular transition to the sampled padding can be visible. No attempt was made to smooth that transition by modifying original pixels.

Output SHA-256:

| File | SHA-256 |
| --- | --- |
| `front.png` | `f6fce25fb45ce211dd26c662a11799c5052c1e8826b0e54a465b5ea959c86ff9` |
| `side.png` | `9712d5a93b5400e382041311f8c81863eebd2b8d9f5398ec2f87d79dc27e4a60` |
| `back.png` | `cf6d5b05c81f4ef0247b8494436d5d8da9c345b3fe993e2653ba5661b07adf1e` |
| `three-quarter.png` | `42ee04f7e181c345c5dc6671f9e42e08d9aa5c071eecae2a18a12752d5ec6e76` |

## Reproduce and check

Using Python 3 and the already-installed Pillow, from this directory:

```sh
python3 crop_glove.py          # recreate the four PNGs
python3 crop_glove.py --check  # read-only validation of current PNGs
```

The local run passed source hash/dimensions/mode, all four complete output byte comparisons, exact retained-pixel comparisons, equal canvas size/mode, and exactly four PNGs. All four actual output images were opened with `read_image`: full gloves/cuffs/knuckles visible, no neighboring objects, no poster captions or detail/context panels. Original artwork lettering is intentionally retained, not erased.

## Limits and next step

These remain rendered perspective views. The source side view overlaps substantially in angle with the three-quarter view; cropping cannot create a true orthographic side or resolve cross-view design inconsistencies. No modeling, generation, API call, secrets access, package installation or heavy compute was used.

Parent's next executable step: open these four PNGs alongside the original poster, add them as four separate inputs to the review board and record the result for `turntables003.glove`. Human approval and any later Meshy call remain parent-controlled; do not send this README or a labelled board as an image input.
