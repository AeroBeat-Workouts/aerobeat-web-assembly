#!/usr/bin/env python3
"""Crop untouched score003 concept-B fronts and assemble a 1:1 reference plate."""
from pathlib import Path
from hashlib import sha256
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
EVIDENCE = ROOT.parent
OUT = ROOT / 'reference'
CASES = [
    ('flow', 'imageLeft', 'physicalRight', (195, 365, 385, 555)),
    ('flow', 'imageRight', 'physicalLeft', (650, 365, 840, 555)),
    ('boxing', 'imageLeft', 'physicalRight', (330, 170, 520, 360)),
    ('boxing', 'imageRight', 'physicalLeft', (510, 165, 700, 355)),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    plate = Image.new('RGB', (840, 620), '#172128')
    draw = ImageDraw.Draw(plate)
    draw.text((20, 12), 'CONCEPT B | FRONT-ONLY TARGET | original pixels, 1:1', fill='white')
    draw.text((20, 32), 'Front figure: imageLeft = physicalRight; imageRight = physicalLeft.', fill='white')
    draw.text((20, 52), 'Flow: visible hand + handle. Boxing: visible glove + cuff; bare fingers are hidden.', fill='white')
    rows = []
    hashes = {}
    for index, (mode, image_side, physical_side, bounds) in enumerate(CASES):
        source = EVIDENCE / 'round7-trellis-score-003' / f'{mode}-low' / 'comparison' / 'reference.png'
        before = sha256(source.read_bytes()).hexdigest()
        with Image.open(source) as original:
            assert original.size == (1024, 1024)
            crop = original.crop(bounds)
            name = f'{mode}-front-{image_side}-{physical_side}'
            raw = OUT / f'{name}.png'
            crop.save(raw)
            # Labels sit outside the original pixels; no resizing, mirroring or retouching.
            labeled = Image.new('RGB', (390, 246), '#172128')
            label = ImageDraw.Draw(labeled)
            label.text((10, 7), f'{mode.upper()} FRONT | {image_side} / {physical_side}', fill='white')
            label.text((10, 24), f'crop {bounds} | 190 x 190 px | 1:1', fill='white')
            labeled.paste(crop, (10, 46))
            labeled.save(OUT / f'{name}-labeled.png')
            x, y = 20 + (index % 2) * 410, 92 + (index // 2) * 246
            plate.paste(labeled, (x, y))
            with Image.open(raw) as saved:
                assert saved.size == crop.size and saved.tobytes() == crop.tobytes()
        assert sha256(source.read_bytes()).hexdigest() == before
        hashes[mode] = (source.relative_to(EVIDENCE), before)
        rows.append(f'| {mode} | {image_side} | {physical_side} | `{bounds}` | `{name}.png` |')
    draw.text((20, 602), 'No side/top reference exists here. Any side/top hand or hidden contact is inferred.', fill='white')
    plate.save(OUT / 'conceptB-front-hands-contact-reference.png')
    notes = '''# Concept B hand references — front only

Original front images were personally opened before choosing these bounds.
All four raw crops are 190 × 190 pixels at original resolution. No resampling,
mirroring, color adjustment, masking, retouching or generated reference is used.
Labels are placed outside the crop pixels. The contact-reference plate also
pastes every crop at 1:1 size; a viewer may choose to scale its preview.

Coordinates are `(left, top, right, bottom)` in the original 1024 × 1024 image:
origin at top-left, right/bottom exclusive (Pillow crop convention).

| Mode | Image side | Figure's physical side | Pixel bounds | Raw crop |
| --- | --- | --- | --- | --- |
''' + '\n'.join(rows) + '\n\n## Untouched source files and SHA-256\n\n'
    for mode, (path, digest) in hashes.items():
        notes += f'- {mode}: evidence-relative `{path}`\n  SHA-256 `{digest}`\n'
    notes += '''
## Reading limits

The front-facing figure's physicalLeft is on imageRight; physicalRight is on
imageLeft. These labels identify the figure, not the viewer's own hand.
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
'''
    (OUT / 'README.md').write_text(notes)
    print('PASS: 4 raw crops, 4 labeled copies, 1 contact plate; crop pixels exact; sources unchanged')
    for row in rows:
        print(row)
    for mode, (_, digest) in hashes.items():
        print(mode, digest)


if __name__ == '__main__':
    main()
