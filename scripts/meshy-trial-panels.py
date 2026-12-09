#!/usr/bin/env python3
"""One-off literal reference / Meshy / previous-best HTML board; no image edits."""
import html
import json
import os
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
E = ROOT / 'design/ghosts/evidence'
TRIAL = E / 'meshy-trial-001'
CURRENT = TRIAL / 'runtime-fit-001/production-equipment'
PREVIOUS = E / 'round7-reference-equipment-001/runtime-fit-006/production-equipment'
OUT = TRIAL / 'comparison'


def main():
    current = json.loads((CURRENT / 'result.json').read_text())
    previous = json.loads((PREVIOUS / 'result.json').read_text())
    assert current['captureComplete'] and current['expectedCaptures'] == 80
    assert len(current['captures']) == 80 and all(r['captured'] for r in current['captures'])
    before = {r['key']: r for r in previous['captures']}
    assert set(before) == {r['key'] for r in current['captures']}
    OUT.mkdir()  # New evidence only, never overwrite a previous board.
    references = OUT / 'references'
    references.mkdir()
    incoming = ROOT.parent / '.incoming/derrick-renders-20261208'
    for mode, name in [('flow', 'aerobeat-render-flow-sword.png'), ('boxing', 'aerobeat-render-boxing-glove.png')]:
        shutil.copyfile(incoming / name, references / (mode + '-original-sheet.png'))
    def escape(s):
        return html.escape(str(s), quote=True)
    def image(path, label):
        assert path.is_file(), path
        url = escape(os.path.relpath(path, OUT))
        return f'<figure><figcaption>{escape(label)}</figcaption><a href="{url}"><img loading="lazy" src="{url}"></a></figure>'
    chunks = ['<!doctype html><meta charset="utf-8"><title>Meshy private trial comparison</title>',
              '<style>body{background:#181a1e;color:#fff;font:16px sans-serif}section{margin:32px 0}.row{display:flex;gap:16px;align-items:flex-start}figure{margin:0;flex:1;min-width:0}img{width:100%;height:auto}figcaption{min-height:48px}a{color:#8cf}</style>',
              '<h1>Reference / Meshy / previous best</h1><p>Unmodified image files. Click any image for its native pixels; this HTML scales only the display. Separate actual-build captures, not a certified camera/pixel match. Previous best is Saber008 / Glove005 from C006. This board is not art or fit acceptance.</p>',
              '<p>No literal TOP reference exists. The original glove three-quarter is clipped; an isolated Saber three-quarter overlaps its neighbour. Those rows show the untouched complete product sheet with that limitation, not an invented view. No image has been mirrored or retouched.</p>']
    for row in current['captures']:
        mode, view = row['mode'], row['view']
        asset = 'saber' if mode == 'flow' else 'glove'
        if view in ('front', 'side'):
            file = '01-front.png' if view == 'front' else '02-side.png'
            reference = TRIAL / 'inputs' / asset / file
            label = f'Literal product {view}; not hand-pose/camera matched'
        else:
            reference = references / (mode + '-original-sheet.png')
            label = 'Literal whole product sheet; TOP unavailable' if view == 'top' else 'Literal sheet; three-quarter incomplete/not cleanly isolated'
        old = before[row['key']]
        chunks.append(f'<section><h2>{escape(row["key"])}</h2><div class="row">')
        chunks += [image(reference, label), image(CURRENT / row['file'], 'Meshy — actual private SDK build'),
                   image(PREVIOUS / old['file'], 'Previous best — actual C006 build'), '</div></section>']
    (OUT / 'index.html').write_text('\n'.join(chunks))
    print('BOARD_WRITTEN', OUT / 'index.html', '80 native-image comparisons; no acceptance claim')


if __name__ == '__main__':
    main()
