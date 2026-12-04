"""Compare actual mock captures to preserved unapproved round3 references; not goldens."""
import argparse
import json
import os
from pathlib import Path
from PIL import Image, ImageChops

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--actual-build', required=True, help='Build that actually produced the current captures; never relabel older images.')
args = parser.parse_args()
# Reuse the screenshot runner's output override so older builds are never relabelled.
shots = Path(os.environ['SHOTS_OUT']) if os.environ.get('SHOTS_OUT') else Path(__file__).resolve().parents[1] / 'shots'
root = shots / 'round4-diffs'
rows = []
for reference in sorted((root / 'reference').glob('*.jpg')):
    actual = shots / reference.name
    before = Image.open(reference).convert('RGB')
    after = Image.open(actual).convert('RGB')
    if before.size != after.size:
        raise RuntimeError(f'Viewport mismatch: {reference.name}')
    delta = ImageChops.difference(before, after)
    bands = delta.split()
    maximum = ImageChops.lighter(ImageChops.lighter(bands[0], bands[1]), bands[2])
    histogram = maximum.histogram()
    changed = 100 * sum(histogram[25:]) / (before.width * before.height)
    output = root / (reference.stem + '-diff.png')
    delta.point(lambda value: min(255, value * 4)).save(output)
    rows.append({'state': reference.stem, 'viewport': list(before.size), 'status': 'candidate',
                 'reference': str(reference.relative_to(shots)), 'referenceBuild': '6f285fe/round3',
                 'actual': actual.name, 'actualBuild': args.actual_build,
                 'diff': output.name, 'changedPixelsPercent': round(changed, 3),
                 'channelThreshold': 24, 'defaultTolerancePercent': 5,
                 'withinDefaultTolerance': changed <= 5})
report = {'purpose': 'Review-only differences against preserved unapproved round3 references, not an approved golden pass.',
          'residuals': ['Approved revisions include round5 white-backed corner pills replacing domes, plus retained round4 contrast, signup/QR/day Birthday, Home/chip, preview, difficulty and pause/Music changes.',
                        'Unmasked water animation and clouds can also contribute to full-frame differences.',
                        'No round4 golden has Derrick approval. Live bbox/overflow and real mouse tests are separate checks.'],
          'states': rows}
(root / 'index.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps([{'state': r['state'], 'changedPixelsPercent': r['changedPixelsPercent']} for r in rows], indent=2))
