#!/usr/bin/env python3
"""Reference saber preparation. No model or Blender loads during `crops`.

Shape generation deliberately delegates to the existing guarded shape-only runner;
never use the pilot's textured run_trellis.py. Built with DINOv3.
"""
import argparse
import json
from pathlib import Path
import subprocess
import sys

SOURCE = Path('/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261208/aerobeat-render-flow-sword.png')
DEFAULT_OUT = Path(__file__).resolve().parents[1] / 'design/ghosts/evidence/round7-reference-equipment-001/flow'
# Literal source pixels; no layout headings, captions, lifestyle panel, or redrawing.
BOXES = {
    'front-blue': (261, 0, 369, 550),
    'side-blue': (534, 0, 640, 550),
    'back-blue': (789, 0, 910, 550),
    'three-quarter-blue-context': (1063, 0, 1228, 555),
    'detail-emitter': (0, 631, 242, 954),
    'detail-grip': (246, 631, 446, 954),
    'detail-strap': (450, 631, 636, 954),
    'detail-shell': (641, 631, 859, 954),
}
# Source-image coordinates, excluding the neighbouring green saber. The dark
# strap at left is retained; surrounding background is discarded, never filled.
THREE_QUARTER = [(1198, 9), (1216, 9), (1225, 23), (1188, 257),
                 (1197, 280), (1193, 311), (1171, 344), (1145, 450),
                 (1142, 495), (1126, 534), (1104, 542), (1074, 534),
                 (1064, 510), (1069, 468), (1090, 415), (1111, 380),
                 (1126, 329), (1119, 303), (1123, 279), (1143, 253),
                 (1186, 44)]


def crops(source, output):
    from PIL import Image, ImageDraw
    literal = output / 'reference-crops'
    prep = output / 'generation-input'
    literal.mkdir(parents=True, exist_ok=True)
    prep.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        if image.size != (1448, 1086):
            raise ValueError('Crop coordinates require the original 1448x1086 sheet')
        for name, box in BOXES.items():
            image.crop(box).save(literal / (name + '.png'))
        mask = Image.new('L', image.size, 0)
        ImageDraw.Draw(mask).polygon(THREE_QUARTER, fill=255)
        product = image.convert('RGBA')
        product.putalpha(mask)
        product = product.crop(BOXES['three-quarter-blue-context'])
        product.save(prep / 'three-quarter-blue-alpha.png')
        preview = Image.new('RGBA', product.size, (240, 244, 248, 255))
        preview.alpha_composite(product)
        preview.convert('RGB').save(prep / 'three-quarter-blue-preview.png')
        # Preserve the full front strap while excluding the layout-logo sliver.
        front = image.crop(BOXES['front-blue']).convert('RGBA')
        front_mask = Image.new('L', front.size, 255)
        ImageDraw.Draw(front_mask).rectangle((0, 0, 25, 190), fill=0)
        front.putalpha(front_mask)
        front.save(prep / 'front-blue-product-only.png')
        front_preview = Image.new('RGBA', front.size, (240, 244, 248, 255))
        front_preview.alpha_composite(front)
        front_preview.convert('RGB').save(prep / 'front-blue-preview.png')
        # An opaque neutral silhouette removes transparent-blade ambiguity for
        # shape inference. This is explicitly separate from literal evidence.
        neutral = Image.new('RGBA', product.size, (180, 180, 180, 255))
        neutral.putalpha(product.getchannel('A'))
        neutral.save(prep / 'three-quarter-shape-neutral.png')
    (output / 'crops.json').write_text(json.dumps({
        'original': str(source), 'literal_boxes_xyxy': BOXES,
        'generation_polygon_source_xy': THREE_QUARTER,
        'canonical_variant': 'blue', 'original_modified': False,
        'note': 'Product markings remain in literal pixels. No layout text/person. Context 3q rectangle contains a neighbouring product edge; only alpha-separated version is a generation input. Neutral silhouette is preprocessing, not reference evidence.'
    }, indent=2) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    crop = sub.add_parser('crops')
    crop.add_argument('--source', type=Path, default=SOURCE)
    crop.add_argument('--output', type=Path, default=DEFAULT_OUT)
    shape = sub.add_parser('shape', help='HEAVY: only after parent serial admission')
    shape.add_argument('image', type=Path)
    shape.add_argument('output', type=Path)
    shape.add_argument('--root', type=Path, default=Path('/w'))
    shape.add_argument('--seed', type=int, default=31)
    args = parser.parse_args()
    if args.command == 'crops':
        crops(args.source, args.output)
    else:
        runner = Path(__file__).with_name('ghosts-r5-trellis-geometry.py')
        subprocess.run([sys.executable, str(runner), str(args.image), str(args.output),
                        '--root', str(args.root), '--seed', str(args.seed),
                        '--pipeline-type', '512', '--max-num-tokens', '16384'], check=True)


if __name__ == '__main__':
    main()
