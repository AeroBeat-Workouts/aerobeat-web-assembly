#!/usr/bin/env python3
"""Existing literal-board curation, extended to four views for remodeled002 fit."""
import html
import json
from pathlib import Path
import sys
from PIL import Image, ImageDraw

base = Path(sys.argv[1])
source = base / 'production-equipment'
result = json.loads((source / 'result.json').read_text())
views = ('front', 'side', 'top', 'threeQuarter')
assert result['captureComplete'] and not result['baselineOnly']
assert len(result['captures']) == result['expectedCaptures']
assert all(row['captured'] for row in result['captures'])
after = [row for row in result['captures'] if row['variant'] == 'after']
assert result['matchedCameraPairs'] == len(after)
assert all(row['cameraIdenticalToBefore'] for row in after)
out = base / 'human-review'
out.mkdir()  # Never overwrite preserved evidence or its original failure result.
rows = []
for mode in ('flow', 'boxing'):
    for lod in ('high', 'low'):
        for hand in ('left', 'right'):
            case = f'{mode}-{lod}-{hand}'
            for kind, prefix, region in (('equipment', 'b-after-', 'hand'), ('remodel-fit', 'before-after-', 'forearm')):
                files = [f'panels/{prefix}{case}-{view}-{region}.png' for view in views]
                images = []
                for file in files:
                    with Image.open(source / file) as image:
                        images.append(image.convert('RGBA'))
                board = Image.new('RGBA', (max(i.width for i in images), 64 + sum(i.height for i in images)), (24, 26, 30, 255))
                ImageDraw.Draw(board).text((8, 8), f'{kind.upper()} {case}\nFront / side / TOP / three-quarter. B FRONT ONLY; no hidden-contact certification.', fill='white')
                y = 64
                for image in images:
                    board.paste(image, (0, y))
                    assert board.crop((0, y, image.width, y + image.height)).tobytes() == image.tobytes()
                    y += image.height
                name = f'{kind}-{case}.png'
                with (out / name).open('xb') as stream:
                    board.save(stream, format='PNG')
                rows.append({'file': name, 'case': case, 'kind': kind, 'sourcePanels': files, 'size': list(board.size), 'literalNativePixels': True})
notice = ('Eight equipment and eight matched002-before/remodeled-after cases. Four rows: front, side, TOP, three-quarter. '
          'B is FRONT ONLY; other angles establish plausibility, not reference fidelity or hidden contact. '
          'Original002 uses OLD attachments; remodeled AFTER uses corrected attachments. '
          'Native pixels without resizing/mirroring/normalizing. Changes are not scores; art acceptance pending. ')
notice += ('Original capture passed its recorded error check.' if result['captureChecksPassed'] else
           'ORIGINAL CAPTURE FAILED its error check. See unchanged result.json and errors below. Offline boards do not turn that result into a pass.')
with (out / 'boards.json').open('x') as stream:
    json.dump({'boards': rows, 'scoring': False, 'artAcceptance': False,
               'originalCaptureChecksPassed': result['captureChecksPassed'], 'originalErrors': result['errors'],
               'captureRecord': '../production-equipment/result.json',
               'resourceReturnRecord': '../production-control/physical-return.json'}, stream, indent=2)
with (out / 'index.html').open('x') as stream:
    stream.write('<!doctype html><meta charset="utf-8"><title>Ghost remodel and equipment review</title>'
                 '<style>body{background:#181a1e;color:white;font:16px sans-serif}img{max-width:100%;height:auto}section{margin:3em 0}</style>'
                 '<h1>Ghost remodel and equipment review</h1><p>' + html.escape(notice) + '</p>'
                 '<p><a href="../production-equipment/result.json">Unchanged raw result</a> | '
                 '<a href="../production-equipment/index.html">All native pairs, contexts and diffs</a></p>'
                 '<pre>' + html.escape(json.dumps(result['errors'], indent=2)) + '</pre>')
    for row in rows:
        name = row['file']
        stream.write(f'<section><h2>{html.escape(row["kind"] + " " + row["case"])}</h2><a href="{name}">Full-resolution board</a><div><img src="{name}" alt="{name}"></div></section>')
print(f'{len(rows)} boards; all{sum(len(row["sourcePanels"]) for row in rows)} pasted panels verified literal native pixels. Raw/result untouched.')
