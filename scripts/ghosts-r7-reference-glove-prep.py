#!/usr/bin/env python3
"""Literal product-only crops; no segmentation, repainting or model imports."""
import argparse
from pathlib import Path
from PIL import Image

CROPS = {
    'front': (10, 10, 350, 580),
    'side': (375, 10, 715, 580),
    'back': (755, 10, 1095, 580),
    'three-quarter': (1100, 10, 1448, 580),
    'detail-dorsal-ring': (0, 635, 353, 1086),
    'detail-cuff': (362, 635, 739, 1086),
    'detail-shell-palm': (748, 635, 1037, 1086),
}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with Image.open(args.source) as image:
        if image.size != (1448, 1086):
            raise ValueError('Expected the supplied original 1448x1086 sheet')
        for name, box in CROPS.items():
            destination = args.output / (name + '.png')
            if destination.exists():
                raise FileExistsError(destination)
            image.crop(box).save(destination)
            print(name, box, destination)

if __name__ == '__main__':
    main()
