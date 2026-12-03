"""Bounded offline artifact adapter. No capture, renderer, alignment, mask or verdict.
Reuses PIL/ImageChops operations from Layouts tools/diff-candidates.py;
max-channel strict threshold40 from scripts/e2e-integration.mjs;
4-neighbour region traversal from validate-play-calibration-fidelity-browser.js.
"""
import hashlib, json, shutil
from pathlib import Path
from PIL import Image, ImageChops

OUT = Path(__file__).resolve().parent
REPO = OUT.parents[2]
REF = REPO / '.tmp/013-reference-810-1320'
REAL = REPO / '.tmp/013-native-runs/local-20261203-182025'
NATIVE = REAL / 'round5-settings-version-flat-native.json'
METRICS = REAL / 'metrics.json'
native = json.loads(NATIVE.read_text())
build = json.loads(METRICS.read_text())
summary = []


def file_info(path):
    return {'originalPath': str(path), 'bytes': path.stat().st_size,
            'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


def regions(mask, width, height):
    # Existing project's four-neighbour traversal; full frame, no masks/ROI/cropping.
    marks = bytearray(mask.tobytes())
    result, small_pixels, small_regions = [], 0, 0
    for start in range(len(marks)):
        if not marks[start]:
            continue
        marks[start] = 0
        stack = [start]
        x0 = x1 = start % width
        y0 = y1 = start // width
        count = 0
        while stack:
            at = stack.pop()
            x, y = at % width, at // width
            x0, x1, y0, y1 = min(x0, x), max(x1, x), min(y0, y), max(y1, y)
            count += 1
            neighbours = []
            if x: neighbours.append(at - 1)
            if x + 1 < width: neighbours.append(at + 1)
            if y: neighbours.append(at - width)
            if y + 1 < height: neighbours.append(at + width)
            for other in neighbours:
                if marks[other]:
                    marks[other] = 0
                    stack.append(other)
        if count > 2:
            result.append({'x': x0, 'y': y0, 'w': x1-x0+1, 'h': y1-y0+1, 'pixels': count})
        else:
            small_regions += 1
            small_pixels += count
    return sorted(result, key=lambda r: -r['pixels']), {'regionsAtMost2Pixels': small_regions, 'pixels': small_pixels, 'note': 'Omitted from region list only, NOT from full-frame metric.'}


for state, ref_id, actual_label in [
    ('home-free', '08-home-free', 'home'),
    ('setup-webcam-framing', '04-setup-webcam-framing', 'webcam-framing'),
]:
    dest = OUT / state
    dest.mkdir(exist_ok=True)
    ref_png = REF / f'{ref_id}-flat.png'
    ref_json = REF / f'{ref_id}-flat.json'
    actual_png = REAL / f'round5-settings-version-flat-{actual_label}.png'
    observation = json.loads(ref_json.read_text())
    probe = next(p for p in native['probes'] if p['label'] == actual_label)
    paths = {'reference.png': ref_png, 'actual.png': actual_png,
             'reference-observation.json': ref_json, 'actual-native-run.json': NATIVE,
             'actual-run-metrics.json': METRICS}
    originals = {}
    for name, original in paths.items():
        shutil.copyfile(original, dest / name)
        originals[name] = file_info(original)
    a, b = Image.open(ref_png).convert('RGB'), Image.open(actual_png).convert('RGB')
    if a.size != b.size or a.size != (1600, 1000):
        raise RuntimeError('Input dimensions differ from registered flat1600x1000')
    delta = ImageChops.difference(a, b)
    bands = delta.split()
    maximum = ImageChops.lighter(ImageChops.lighter(bands[0], bands[1]), bands[2])
    histogram = maximum.histogram()
    count, raw_count, compared = sum(histogram[41:]), sum(histogram[1:]), a.width*a.height
    delta.save(dest / 'diff-raw.png')
    visual = delta.point(lambda value: min(255, value * 4))
    visual.save(dest / 'diff-visual-4x.png')
    pair = Image.new('RGB', (a.width*2, a.height))
    pair.paste(a, (0, 0)); pair.paste(b, (a.width, 0)); pair.save(dest / 'side-by-side.png')
    composite = Image.new('RGB', (a.width*3+16, a.height))
    composite.paste(a, (0, 0)); composite.paste(b, (a.width+8, 0)); composite.paste(visual, (a.width*2+16, 0))
    composite.save(dest / 'reference-actual-diff.png')
    region_list, small = regions(maximum.point(lambda value: 255 if value > 40 else 0), *a.size)
    metric = {'state': state, 'scope': 'OFFLINE RAW MEASUREMENT ONLY; PARTIAL/INVALID EVIDENCE; NO FIDELITY VERDICT',
              'viewport': list(a.size), 'masks': [], 'maskedPixels': 0, 'comparedPixels': compared,
              'exactNonidenticalRGBPixels': raw_count, 'exactNonidenticalRGBPercent': 100*raw_count/compared,
              'rawDifferenceBounds': maximum.getbbox(), 'maxChannelDifferenceGreaterThan': 40,
              'differingPixelsAtExistingMenuThreshold': count, 'percentAtExistingMenuThreshold': 100*count/compared,
              'regionsAtExistingMenuThreshold': region_list, 'tinyRegionAccounting': small,
              'existingTolerancePercentUnchangedNotEvaluated': 5,
              'metricSource': 'Existing strict maxRGB-channel comparison, no downscale/crop/registration/masks. Raw exact0 histogram additionally retained; threshold40 is existing MENU_THRESHOLD, not a new acceptance tolerance.',
              'diffRendering': 'diff-raw.png is exact RGB absolute difference; visual4x and composite third panel use original author utility display amplification, NOT metric amplification.'}
    (dest / 'metric.json').write_text(json.dumps(metric, indent=2)+'\n')
    context = {'state': state, 'evidenceStatus': 'PARTIAL/INVALID; NO PASS/FAIL/ACCEPTANCE DISPOSITION',
               'originals': originals, 'referenceSource': observation['source'], 'referenceBundle': observation['bundle'],
               'referenceCaptureHost': observation.get('captureHost'), 'referenceObservation': observation['observation']['viewport'],
               'actualBuild': build['build'], 'actualRunDate': build['date'], 'actualHost': 'dgx-spark-a: parent assignment attestation; not embedded in native probe',
               'actualViewport': '1600x1000 measured PNG dimensions; actual runtime DPR is UNKNOWN',
               'actualProbeLabel': actual_label, 'actualProbe': probe,
               'binding': 'Unique matching native snapshot label and PNG name in same run; existing snapshot(label) calls probe(label) then J.shot in the same page. No per-image timeOrigin/hash/timestamp, viewport/DPR/font/freeze observation was recorded. Geometry below is named native PROBE data, not measured screenshot pixels or atomic image-frame proof.',
               'stateMismatch': ('Registered/reference signed-in free Home versus actual native guest:true Home. Account chip and data differ. INVALID state alignment; not silently relabeled guest reference.' if state == 'home-free' else 'Reference drawn body/Mock framing choices versus actual recorded-camera video/CV and Continue; no real image substitution or mask.'),
               'protocolGaps': ['Actual runtime DPR/font readiness/CSS freeze/fallback/native palette/radii/material not recorded.', 'Native world/video JS animation not frozen; reference CSS freeze does not freeze shader animation.', 'Native probe geometry is same-run label-bound, not atomic screenshot binding.', 'Parent functional33/33 result is independent; these image pairs do not prove functionality.']}
    (dest / 'pair-context.json').write_text(json.dumps(context, indent=2)+'\n')
    ref_parts = {p['key']: p for p in observation['observation']['parts']}
    real_parts = {p['key']: p for p in probe['parts']}
    rows = ['# Native property evidence — '+state, '',
            'PARTIAL/INVALID evidence, not a fidelity verdict. Reference values come only from same-load reference JSON. Actual numeric values come only from the named native probe; binding limitations are in pair-context.json. A delta is not a pass/fail or approved design change.', '',
            '| Semantic part | Property | Reference runtime | Actual native probe | Delta actual−reference | Evidence limitation |',
            '|---|---|---|---|---|---|']
    for key in sorted(ref_parts.keys() | real_parts.keys()):
        rp, ap = ref_parts.get(key), real_parts.get(key)
        for prop in ['x', 'y', 'w', 'h']:
            rv, av = rp.get(prop) if rp else None, ap.get(prop) if ap else None
            difference = av-rv if isinstance(rv, (int,float)) and isinstance(av,(int,float)) else 'unknown'
            rows.append(f'|{key}|{prop}|{rv if rv is not None else "UNKNOWN/absent"}|{av if av is not None else "UNKNOWN/absent"}|{difference}|named snapshot; not screenshot-pixel measurement|')
        operations = (rp.get('drawing') or {}).get('operations', []) if rp else []
        fonts = sorted({o['font'] for o in operations if o['operation'] in ['fillText','strokeText']})
        fills = sorted({o['fill'] for o in operations if o['operation'] in ['fill','fillRect','fillText']})
        strokes = sorted({str((o['stroke'], o['lineWidth'])) for o in operations if o['operation'] in ['stroke','strokeRect','strokeText']})
        radii = [o['args'][4] for o in operations if o['operation'] == 'roundRect' and len(o['args']) > 4]
        for prop, value in [('font shorthand', fonts), ('paint fill colors (not named supplier palette)', fills), ('stroke color/width', strokes), ('content roundRect radii (not mesh radius)', radii)]:
            rows.append(f'|{key}|{prop}|`{json.dumps(value)}`|UNKNOWN|not measurable|actual native token observation absent; never copied from prototype/source|')
        rows.append(f'|{key}|rendered fallback / native material / glass radius|UNKNOWN or unobserved|UNKNOWN|not measurable|no native supplier/fallback proof|')
    (dest / 'properties.md').write_text('\n'.join(rows)+'\n')
    summary.append({'state': state, 'rawPercent': metric['exactNonidenticalRGBPercent'], 'channel40Percent': metric['percentAtExistingMenuThreshold'], 'regions': len(region_list), 'stateMismatch': context['stateMismatch']})
(OUT / 'summary.json').write_text(json.dumps(summary, indent=2)+'\n')
print(json.dumps(summary, indent=2))
