#!/usr/bin/env python3
"""Literal source crops only; run with Python 3 and existing Pillow."""
import hashlib
import sys
from pathlib import Path
from PIL import Image

SOURCE = Path('/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261208/aerobeat-render-boxing-glove.png')
SHA256 = '0cb0021b2e663195902ae76745c609a9802b13c1d3fc1dfae89f8b425e7c108f'
# Pillow boxes: left, top, right-exclusive, bottom-exclusive.
VIEWS = {
    'front': (5, 8, 365, 588),
    'side': (365, 8, 725, 588),
    'back': (735, 8, 1095, 588),
    'three-quarter': (1088, 8, 1448, 588),
}
CANVAS = (384, 608)
OFFSET = (12, 14)
OUT = Path(__file__).resolve().parent


def main():
    verify_only = '--check' in sys.argv
    assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == SHA256
    with Image.open(SOURCE) as source:
        assert source.size == (1448, 1086)
        assert source.mode == 'RGB', source.mode
        # Original neutral background, between the first two objects at top.
        background = source.getpixel((365, 8))
        print(f'Source SHA256 {SHA256}; mode={source.mode}; size={source.size}; padding RGB={background}')
        for name, box in VIEWS.items():
            crop = source.crop(box)
            expected = Image.new('RGB', CANVAS, background)
            expected.paste(crop, OFFSET)
            path = OUT / f'{name}.png'
            if not verify_only:
                expected.save(path)
            with Image.open(path) as actual:
                assert actual.size == CANVAS and actual.mode == 'RGB'
                assert actual.tobytes() == expected.tobytes(), f'{name}: canvas mismatch'
                retained = actual.crop((12, 14, 372, 594))
                assert retained.tobytes() == crop.tobytes(), f'{name}: source pixels changed'
            print(f'PASS {path.name}: source box={box}; retained={crop.size}; canvas={CANVAS}; offset={OFFSET}; scale=1.0; SHA256={hashlib.sha256(path.read_bytes()).hexdigest()}')
    assert len(list(OUT.glob('*.png'))) == 4
    print('PASS four PNGs only; exact source pixels retained, equal canvas, no resampling')


if __name__ == '__main__':
    main()
