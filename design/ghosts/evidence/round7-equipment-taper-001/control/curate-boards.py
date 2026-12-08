#!/usr/bin/env python3
"""Stack existing literal panels into sixteen case boards; never resample source pixels."""
import html
import json
from pathlib import Path
import sys
from PIL import Image, ImageDraw

base = Path(sys.argv[1])
source = base / 'production-equipment'
result = json.loads((source / 'result.json').read_text())
out = base / 'human-review'
out.mkdir()  # New output only; preserve the frozen raw capture and its inventory.
rows = []
for mode in ('flow', 'boxing'):
    for lod in ('high', 'low'):
        for hand in ('left', 'right'):
            case = f'{mode}-{lod}-{hand}'
            for kind, prefix, region in (('equipment', 'b-after-', 'hand'), ('taper', 'before-after-', 'forearm')):
                files = [f'panels/{prefix}{case}-{view}-{region}.png' for view in ('front', 'side', 'threeQuarter')]
                images = [Image.open(source / f).convert('RGBA') for f in files]
                board = Image.new('RGBA', (max(i.width for i in images), 64 + sum(i.height for i in images)), (24, 26, 30, 255))
                ImageDraw.Draw(board).text((8, 8), f'{kind.upper()} {case}\nFront / side / three-quarter. B is FRONT ONLY. Native pixels; no resizing/mirroring.', fill='white')
                y = 64
                for image in images:
                    board.paste(image, (0, y))
                    assert board.crop((0, y, image.width, y + image.height)).tobytes() == image.tobytes()
                    y += image.height
                name = f'{kind}-{case}.png'
                with (out / name).open('xb') as stream:
                    board.save(stream, format='PNG')
                rows.append({'file': name, 'case': case, 'kind': kind, 'sourcePanels': files, 'size': list(board.size), 'literalNativePixels': True})
with (out / 'boards.json').open('x') as stream:
    json.dump({'boards': rows, 'scoring': False, 'artAcceptance': False, 'originalCaptureChecksPassed': result['captureChecksPassed'], 'captureRecord': '../production-equipment/result.json', 'resourceReturnRecord': '../production-control/physical-return.json'}, stream, indent=2)
notice = 'Eight equipment cases and eight matched forearm before/after cases. Each board stacks front, side and three-quarter panels. B is front-only; hidden contact and other angles are inferred. Click for full native pixels. Intentional taper differences are not scores. Art acceptance pending. '
notice += ('Original capture passed its recorded error check.' if result['captureChecksPassed'] else 'Original capture failed its error check; see unchanged production-equipment/result.json. Offline boards do not turn that result into a pass.')
with (out / 'index.html').open('x') as stream:
    stream.write('<!doctype html><meta charset="utf-8"><title>Ghost equipment and taper review</title><style>body{background:#181a1e;color:white;font:16px sans-serif}img{max-width:100%;height:auto}section{margin:3em 0}</style><h1>Ghost equipment and forearm review</h1><p>' + html.escape(notice) + '</p>')
    for row in rows:
        name = row['file']
        stream.write(f'<section><h2>{html.escape(row["kind"] + " " + row["case"])}</h2><a href="{name}">Full-resolution board</a><div><img src="{name}" alt="{name}"></div></section>')
print('16 boards; all48 pasted panels verified literal native pixels. Raw/result inventory untouched.')
