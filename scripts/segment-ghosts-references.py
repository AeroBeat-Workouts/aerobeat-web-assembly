#!/usr/bin/env python3
"""Deterministic, CPU/Pillow-only REFERENCE segmentation. Never generates model geometry.

Each invocation reserves a new numbered attempt directory; previous attempts are immutable.
The locked JSON distinguishes manual semantic silhouette from cyan-threshold diagnostics.
Masks are L-mode PNGs with only 0 and 255, in the original 1024-square coordinates.
"""
import argparse
import hashlib
import json
from pathlib import Path
import sys


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main(argv=None):
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rules', type=Path, default=root / 'design/ghosts/round4-silhouette-segmentation.json')
    parser.add_argument('--out', type=Path, default=root / 'design/ghosts/evidence/round4-reference-segmentation')
    args = parser.parse_args(argv)  # --help does not import Pillow, touch files, or create outputs.
    from PIL import Image, ImageChops, ImageDraw, ImageFilter

    rules = json.loads(args.rules.read_text(encoding='utf-8'))
    size = tuple(rules['size'])
    if size != (1024, 1024):
        raise ValueError('Rules must preserve original 1024x1024 coordinates')
    # Validate all sources before allocating the attempt.
    sources = {}
    for mode, spec in rules['modes'].items():
        source = root / spec['source']
        if digest(source) != spec['sha256']:
            raise ValueError(f'{mode}: original source SHA256 mismatch')
        with Image.open(source) as image:
            if image.size != size or image.format != 'PNG':
                raise ValueError(f'{mode}: expected original 1024x1024 PNG')
            sources[mode] = image.convert('RGB')
    args.out.mkdir(parents=True, exist_ok=True)
    number = 1
    while True:
        attempt = args.out / f'attempt-{number:03d}'
        try:
            attempt.mkdir()
            break
        except FileExistsError:
            number += 1
    (attempt / 'rules.json').write_bytes(args.rules.read_bytes())
    manifest = {
        'schema': 'aerobeat.reference-segmentation-result.v1',
        'approval_status': 'unapproved', 'binding_iou_allowed': False,
        'rules_sha256': digest(args.rules), 'size': list(size),
        'mask_values': [0, 255], 'foreground': 255,
        'method': rules['method'], 'limitations': rules['limitations'], 'modes': {}
    }

    def polygons(items):
        mask = Image.new('L', size, 0)
        draw = ImageDraw.Draw(mask)
        for points in items:
            draw.polygon([tuple(p) for p in points], fill=255)
        return mask

    def save_mask(mask, path):
        mask.save(path)
        with Image.open(path) as saved:
            values = set(saved.getdata())
            assert saved.size == size and saved.mode == 'L'
            assert values <= {0, 255} and values == {0, 255}, (path, values)
        return sum(mask.histogram()[255:])

    for mode, spec in rules['modes'].items():
        folder = attempt / mode
        folder.mkdir()
        image = sources[mode]
        semantic = polygons(spec['foreground_polygons'])
        tools = polygons(spec['exclusion_polygons'])
        equipment = polygons(spec['equipment_polygons'])
        excluded = ImageChops.lighter(tools, equipment)
        body = ImageChops.subtract(semantic, excluded)
        union = ImageChops.lighter(body, equipment)
        threshold = Image.new('L', size, 0)
        t = rules['threshold']
        threshold.putdata([
            255 if max(r, g, b) >= t['minimum_max_channel']
            and g-r >= t['minimum_green_minus_red']
            and b-r >= t['minimum_blue_minus_red'] else 0
            for r, g, b in image.getdata()
        ])
        masks = {'reference-body-mask': body, 'threshold-mask': threshold,
                 'exclusion-mask': excluded, 'semantic-envelope-mask': semantic,
                 'tool-exclusion-mask': tools, 'equipment-mask': equipment,
                 'body-equipment-union-mask': union}
        if 'glove_polygons' in spec:
            gloves = ImageChops.multiply(polygons(spec['glove_polygons']), equipment)
            cuffs = ImageChops.subtract(equipment, gloves)
            masks.update({'glove-only-mask': gloves, 'cuff-only-mask': cuffs,
                          'occlusion-mask': equipment,
                          'evaluation-mask': ImageChops.invert(equipment)})
            assert ImageChops.lighter(gloves, cuffs).tobytes() == equipment.tobytes()
        counts = {}
        for name, mask in masks.items():
            # An intentionally absent Flow equipment mask is valid all-black.
            path = folder / f'{name}.png'
            if mask.getbbox() is None:
                mask.save(path)
                with Image.open(path) as check:
                    assert check.size == size and check.mode == 'L' and set(check.getdata()) == {0}
                counts[name] = 0
            else:
                counts[name] = save_mask(mask, path)
        assert ImageChops.multiply(body, excluded).getbbox() is None
        for x, y in spec['checks']['body_on']:
            assert body.getpixel((x, y)) == 255, (mode, 'body_on', x, y)
        for x, y in spec['checks']['body_off']:
            assert body.getpixel((x, y)) == 0, (mode, 'body_off', x, y)
        overlay = image.copy()
        overlay = Image.composite(Image.blend(image, Image.new('RGB', size, '#29ff80'), .35), overlay, body)
        overlay = Image.composite(Image.blend(image, Image.new('RGB', size, '#ff40ba'), .50), overlay, excluded)
        edge = ImageChops.subtract(body, body.filter(ImageFilter.MinFilter(3)))
        overlay.paste((255, 255, 0), mask=edge)
        overlay.save(folder / 'overlay.png')
        black = Image.new('RGB', size, '#181818')
        black.paste(image, mask=body)
        black.save(folder / 'body-cutout.png')
        boxes = overlay.copy()
        draw = ImageDraw.Draw(boxes)
        for name, box in spec['regions'].items():
            draw.rectangle((box[0], box[1], box[2]-1, box[3]-1), outline='white', width=1)
            draw.text((box[0]+2, box[1]+2), name, fill='white')
        boxes.save(folder / 'regions-overlay.png')
        regions = {
            'schema': 'aerobeat.silhouette-regions.v1', 'mode': mode,
            'size': list(size), 'coordinate_space': 'original pixels; xyxy right/bottom exclusive',
            'regions': spec['regions'], 'notes': spec.get('region_notes', {}),
            'approval_status': 'unapproved'
        }
        (folder / 'regions.json').write_text(json.dumps(regions, indent=2)+'\n')
        # A bare map is also supplied for metric coders accepting name -> xyxy.
        (folder / 'region-boxes.json').write_text(json.dumps(spec['regions'], indent=2)+'\n')
        assert digest(root / spec['source']) == spec['sha256'], 'Source changed during run'
        manifest['modes'][mode] = {
            'source': str(root / spec['source']), 'source_sha256': spec['sha256'],
            'body_mask': str((folder / 'reference-body-mask.png').resolve()),
            'equipment_mask': str((folder / 'equipment-mask.png').resolve()),
            'union_mask': str((folder / 'body-equipment-union-mask.png').resolve()),
            'regions': str((folder / 'region-boxes.json').resolve()),
            'regions_documented': str((folder / 'regions.json').resolve()),
            'additional_masks': {name: str((folder / f'{name}.png').resolve()) for name in masks if name in ('glove-only-mask', 'cuff-only-mask', 'occlusion-mask', 'evaluation-mask')},
            'evaluation_policy': spec.get('evaluation_policy', 'Flow tools excluded; full actual body retained.'),
            'foreground_pixel_counts': counts,
            'mask_sha256': {name: digest(folder / f'{name}.png') for name in masks},
            'checks': 'PASS: dimensions, binary values, body/exclusion disjointness, semantic seed points, source bytes unchanged'
        }
    (attempt / 'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n')
    print(json.dumps({'attempt': str(attempt.resolve()), 'status': 'checks_passed_masks_unapproved', 'manifest': str((attempt/'manifest.json').resolve())}, indent=2))
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (ValueError, AssertionError, OSError) as error:
        print(f'segmentation failed (partial numbered attempt retained): {error}', file=sys.stderr)
        raise SystemExit(1)
