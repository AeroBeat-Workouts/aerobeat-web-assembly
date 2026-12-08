#!/usr/bin/env python3
"""Assemble supplied ORIGINAL 512px hand views beside untouched 190px B crops.

Run only after the owning parent signals that a phase's actual PNGs are ready.
No rendering, resizing, filtering, mirroring, substitute images or polling.
"""
import argparse
from itertools import product
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
CASES = list(product(('high', 'low'), ('flow', 'boxing'), ('left', 'right')))
VIEWS = ('front', 'side', 'top')
# Reference top-left, then actual front, actual side, actual top.
CELLS = ((20, 120), (560, 120), (20, 720), (560, 720))


def rgb_original(path, size):
    with Image.open(path) as image:
        if image.size != size:
            raise ValueError(f'{path}: expected ORIGINAL {size}, got {image.size}; refusing resize')
        if image.mode not in ('RGB', 'RGBA'):
            raise ValueError(f'{path}: expected RGB/RGBA, got {image.mode}; refusing conversion')
        # Native Blender RGBA PNGs may carry opaque alpha. Never flatten transparency.
        if image.mode == 'RGBA' and image.getchannel('A').getextrema() != (255, 255):
            raise ValueError(f'{path}: nonopaque alpha; refusing background substitution')
        return image.convert('RGB')


def assemble_phase(phase):
    if phase not in ('baseline003', 'pass-001', 'pass-002', 'pass-003', 'pass-004', 'pass-005', 'pass-006', 'pass-007', 'pass-008', 'pass-009', 'pass-010', 'pass-011'):
        raise ValueError('Phase must be baseline003, pass-001, pass-002, pass-003, pass-004, pass-005, pass-006, pass-007, pass-008, pass-009, pass-010 or pass-011')
    actual = ROOT / phase / 'actual'
    output = ROOT / phase / 'contact-plates'
    # Check the whole supplied batch before creating any plate.
    inputs = {}
    for lod, mode, side in CASES:
        image_side = 'imageLeft' if side == 'left' else 'imageRight'
        # Historical B filename physical labels are not candidate rig-joint labels.
        physical_side = 'physicalRight' if side == 'left' else 'physicalLeft'
        reference = ROOT / 'reference' / f'{mode}-front-{image_side}-{physical_side}.png'
        images = [rgb_original(reference, (190, 190))]
        images.extend(rgb_original(actual / f'{lod}-{mode}-{side}-{view}.png', (512, 512)) for view in VIEWS)
        inputs[(lod, mode, side)] = images
    output.mkdir(parents=True, exist_ok=True)
    paths = []
    for (lod, mode, side), images in inputs.items():
        if phase in ('pass-008', 'pass-009', 'pass-010', 'pass-011'):
            # Literal reference LEFT / actual RIGHT on EVERY row; old phases stay unchanged.
            canvas = Image.new('RGB', (1092, 1860), '#172128')
            draw = ImageDraw.Draw(canvas)
            image_side = 'imageLeft' if side == 'left' else 'imageRight'
            draw.text((20, 16), f'{phase} | {lod.upper()} {mode.upper()} | rig {side.title()}Hand / {image_side}', fill='white')
            draw.text((20, 36), 'LEFT: original B FRONT ONLY, 190x190. RIGHT: actual native 512x512. No resampling/mirroring.', fill='white')
            placements = []
            for row, view in enumerate(VIEWS):
                y = 120 + row * 600
                draw.text((20, y - 42), 'B ORIGINAL FRONT-ONLY TARGET | 190x190', fill='white')
                draw.text((20, y - 24), 'Flow: hand + handle' if mode == 'flow' else 'Boxing: glove/cuff; bare fingers hidden', fill='white')
                draw.text((560, y - 42), f'ACTUAL {view.upper()} | 512x512', fill='white')
                note = 'Front comparison; hidden contact inferred' if view == 'front' else f'INFERRED {view.upper()}; no original {view} target'
                draw.text((560, y - 24), note, fill='white')
                for x, py, image in ((181, y + 161, images[0]), (560, y, images[row + 1])):
                    canvas.paste(image, (x, py))
                    placements.append((x, py, image))
            path = output / f'{lod}-{mode}-{side}-contact-plate.png'
            canvas.save(path)
            with Image.open(path) as saved:
                for x, y, original in placements:
                    region = saved.crop((x, y, x + original.width, y + original.height))
                    assert region.tobytes() == original.tobytes(), f'Pixel mismatch: {path}'
            paths.append(path)
            continue
        canvas = Image.new('RGB', (1092, 1260), '#172128')
        draw = ImageDraw.Draw(canvas)
        image_side = 'imageLeft' if side == 'left' else 'imageRight'
        draw.text((20, 16), f'{phase} | {lod.upper()} {mode.upper()} | rig {side.title()}Hand / {image_side}', fill='white')
        draw.text((20, 36), 'ORIGINAL pixels: B crop 190x190; actual native views 512x512. No resampling.', fill='white')
        draw.text((20, 56), 'Concept B supplies FRONT ONLY. Side/top anatomy and hidden hand contact are inferred.', fill='white')
        labels = (
            ('B ORIGINAL FRONT-ONLY TARGET | 190x190',
             'Flow: hand + handle' if mode == 'flow' else 'Boxing: glove/cuff; bare fingers hidden'),
            ('ACTUAL FRONT | 512x512', 'Compare with front target; hidden contact remains inferred'),
            ('ACTUAL SIDE | 512x512', 'INFERRED SIDE; no original side target'),
            ('ACTUAL TOP | 512x512', 'INFERRED TOP; no original top target'),
        )
        placements = []
        for index, ((x, y), image, (title, note)) in enumerate(zip(CELLS, images, labels)):
            draw.text((x, y - 42), title, fill='white')
            draw.text((x, y - 24), note, fill='white')
            # Center the SMALL original reference in its cell without enlarging it.
            px, py = (x + 161, y + 161) if index == 0 else (x, y)
            canvas.paste(image, (px, py))
            placements.append((px, py, image))
        path = output / f'{lod}-{mode}-{side}-contact-plate.png'
        canvas.save(path)
        with Image.open(path) as saved:
            for x, y, original in placements:
                region = saved.crop((x, y, x + original.width, y + original.height))
                assert region.tobytes() == original.tobytes(), f'Pixel mismatch: {path}'
        paths.append(path)
    return paths


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--phase', required=True, choices=('baseline003', 'pass-001', 'pass-002', 'pass-003', 'pass-004', 'pass-005', 'pass-006', 'pass-007', 'pass-008', 'pass-009', 'pass-010', 'pass-011'))
    args = parser.parse_args()
    for path in assemble_phase(args.phase):
        print(path)
    print('PASS: 8 plates; all reference and actual image regions pixel-exact')


if __name__ == '__main__':
    main()
