"""One existing anchor, offline only. Reuse historical PIL operations/region traversal.
No browser, network, product mutation, alignment, cropping, masking, or new matcher.
"""
import ast
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image, ImageChops

OUT = Path(__file__).resolve().parent
REPO = OUT.parents[2]
REF = REPO / '.tmp/013-reference-810-1320/04-setup-webcam-framing-flat'
REAL = REPO / '.tmp/integration-e2e/local-20261203-212330'
ACT = REAL / 'round5-account-free-flat-webcam-framing'
# Execute ONLY the existing pure regions function, never the historical writer loop.
old = REPO / '.ui-fidelity/evidence/round5-a232-first-pairs/prepare-offline.py'
node = next(n for n in ast.parse(old.read_text()).body if isinstance(n, ast.FunctionDef) and n.name == 'regions')
ns = {}
exec(compile(ast.Module(body=[node], type_ignores=[]), str(old), 'exec'), ns)
regions = ns['regions']
paths = {'reference.png': REF.with_suffix('.png'), 'actual.png': ACT.with_suffix('.png'),
         'reference-observation.json': REF.with_suffix('.json'),
         'actual-observation.json': ACT.with_suffix('.observation.json'),
         'actual-run-metrics.json': REAL / 'metrics.json',
         'actual-native-run.json': REAL / 'round5-account-free-flat-native.json'}
originals = {}
for name, path in paths.items():
    shutil.copyfile(path, OUT / name)
    originals[name] = {'originalPath': str(path), 'bytes': path.stat().st_size,
                       'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
r = json.loads(paths['reference-observation.json'].read_text())
a = json.loads(paths['actual-observation.json'].read_text())
m = json.loads(paths['actual-run-metrics.json'].read_text())
n = json.loads(paths['actual-native-run.json'].read_text())
assert originals['actual.png']['sha256'] == a['pngSha256'] == '0851aa433396bd94e280f48a033f253572668a662c802982eb0640f44e0c9d36'
assert r['source'] == '810b438a658032a76ecb5c4f4aae176bb31f3aec'
assert m['build']['@aerobeat/web-assembly'] == 'c0b66884'
x, y = Image.open(paths['reference.png']).convert('RGB'), Image.open(paths['actual.png']).convert('RGB')
assert x.size == y.size == (1600, 1000)
delta = ImageChops.difference(x, y)
b = delta.split()
maximum = ImageChops.lighter(ImageChops.lighter(b[0], b[1]), b[2])
h = maximum.histogram()
count, raw, total = sum(h[41:]), sum(h[1:]), x.width*x.height
delta.save(OUT / 'diff-raw.png')
visual = delta.point(lambda v: min(255, v*4))
visual.save(OUT / 'diff-visual-4x.png')
pair = Image.new('RGB', (3200, 1000)); pair.paste(x, (0, 0)); pair.paste(y, (1600, 0)); pair.save(OUT / 'side-by-side.png')
composite = Image.new('RGB', (4816, 1000)); composite.paste(x, (0, 0)); composite.paste(y, (1608, 0)); composite.paste(visual, (3216, 0)); composite.save(OUT / 'reference-actual-diff.png')
region_list, small = regions(maximum.point(lambda v: 255 if v > 40 else 0), *x.size)
assert sum(z['pixels'] for z in region_list) + small['pixels'] == count
for z in region_list:
    z['percentOfFrame'] = 100*z['pixels']/total
    z['percentOfBoundingBox'] = 100*z['pixels']/(z['w']*z['h'])
metric = {'state': '04-setup-webcam-framing', 'mode': 'flat', 'tier': 'structural',
          'viewport': [1600, 1000], 'masks': [], 'maskedPixels': 0, 'comparedPixels': total,
          'exactNonidenticalRGBPixels': raw, 'exactNonidenticalRGBPercent': raw/total*100,
          'rawDifferenceBounds': maximum.getbbox(), 'maxChannelDifferenceGreaterThan': 40,
          'differingPixelsAtExistingMenuThreshold': count, 'percentAtExistingMenuThreshold': count/total*100,
          'regionsAtExistingMenuThreshold': region_list, 'tinyRegionAccounting': small,
          'existingTolerancePercentUnchanged': 5,
          'disposition': 'Full-frame pixel metric advisory at declared structural tier; not a pixel PASS. No new tolerance or masks.',
          'method': 'Historical ImageChops absolute RGB difference, max-channel >40, full frame, no alignment/resize/crop/masks; exact >0 additionally retained. 4x display only.'}
(OUT / 'metric.json').write_text(json.dumps(metric, indent=2)+'\n')
rp = {p['key']: p for p in r['observation']['parts']}
ap = {p['key']: p for p in a['before']['parts']}
after = {p['key']: p for p in a['after']['parts']}
rows = []
def row(key, prop, rv, av, tolerance, status=None, note='', rpath=None, apath=None):
    if status is None:
        if rv is None or av is None: status = 'UNKNOWN'
        elif tolerance == 'length ±1px' and isinstance(rv, (int,float)) and isinstance(av, (int,float)):
            status = 'PASS' if abs(rv-av) <= 1 else 'FAIL'
        else: status = 'PASS' if rv == av else 'DIFFERENT'
    rows.append({'part': key, 'property': prop, 'reference': rv if rv is not None else 'UNKNOWN',
                 'actual': av if av is not None else 'UNKNOWN', 'tolerance': tolerance, 'status': status,
                 'referenceSource': 'reference-observation.json#/'+(rpath or 'observation/parts/'+key+'/'+prop),
                 'actualSource': 'actual-observation.json#/'+(apath or 'before/parts/'+key+'/'+prop), 'note': note})
for key in sorted(rp.keys() | ap.keys()):
    p, q = rp.get(key), ap.get(key)
    if not p or not q:
        row(key, 'presence', bool(p), bool(q), 'scope mapping', 'N/A' if not q else 'ACTUAL-ONLY',
            'Prototype Mock controls are explicitly not applicable; Continue is real readiness/navigation, not either Mock option. Pixels retained.')
        observed = p or q
        for prop in ['x','y','w','h','depth','kind','canvasSize','plateSize','canvas']:
            row(key, prop, p.get(prop) if p else None, q.get(prop) if q else None, 'no counterpart', 'N/A', 'No invented semantic counterpart.')
        continue
    for prop in ['x','y','w','h']:
        row(key, prop, p[prop], q[prop], 'length ±1px', note='Native layout units, not projected image bounds.')
    for prop in ['depth','kind','shown','want','canvasSize','plateSize','canvas','fontAvailability']:
        row(key, prop, p.get(prop), q.get(prop), 'observed equality', note='Null depth is UNKNOWN, not zero or an inferred replacement.')
    po, qo = p['drawing']['operations'], q['drawing']['operations']
    # Shared shell has the same operation order in these recorded canvases.
    for i in range(4):
        for field in ['operation','args','fill','stroke','lineWidth']:
            row(key, f'shell.operation[{i}].{field}', po[i].get(field), qo[i].get(field),
                'length ±1px' if field == 'lineWidth' else 'exact observed value',
                note='Canvas shell paint; not native glass mesh radius/material. Colors exact; arrays retained verbatim.',
                rpath=f'observation/parts/{key}/drawing/operations/{i}/{field}', apath=f'before/parts/{key}/drawing/operations/{i}/{field}')
    pt = [o for o in po if o['operation'] == 'fillText']
    qt = [o for o in qo if o['operation'] == 'fillText']
    for i, (u,v) in enumerate(zip(pt,qt)):
        for field in ['font','fill']:
            row(key, f'text[{i}].{field}', u[field], v[field], 'font family/size match' if field=='font' else 'exact color',
                note='Requested/resolved Canvas shorthand, not proof of selected rendered fallback.' if field=='font' else '')
        row(key, f'text[{i}].position', u['args'][1:], v['args'][1:], 'length ±1px')
        row(key, f'text[{i}].content', u['args'][0], v['args'][0], 'state content, not literal-string assert',
            'RESIDUAL' if u['args'][0]!=v['args'][0] else 'PASS', 'Actual camera status is not rewritten to reference Step back.')
    if key == 'camera-preview':
        pr = [o['args'] for o in po if o['operation']=='roundRect'][2:]
        qr = [o['args'] for o in qo if o['operation']=='roundRect'][2:]
        # Actual draw history includes an additional repeated video clipping rectangle.
        row(key, 'video region rectangle/radius', pr[0], qr[0], 'length/radius ±1px')
        row(key, 'framing guide rectangle/radius', pr[1], qr[-2], 'length/radius ±1px')
        row(key, 'status pill rectangle/radius', pr[-1], qr[-1], 'content-derived length/radius ±1px', 'RESIDUAL', 'Actual status is longer: x−64 and width+128; y/height/radius match. No mask or automatic structural failure from content alone.')
    if key == 'camera-preview':
        for label, ri, ai, fields in [('preview background',5,5,['fill']), ('framing guide stroke',9,8,['stroke','lineWidth']), ('status pill fill',11,10,['fill'])]:
            for field in fields:
                row(key, label+'.'+field, po[ri][field], qo[ai][field], 'length ±1px' if field=='lineWidth' else 'exact color', rpath=f'observation/parts/{key}/drawing/operations/{ri}/{field}', apath=f'before/parts/{key}/drawing/operations/{ai}/{field}')
    if key == 'back':
        for field in ['stroke','lineWidth']:
            row(key, 'back icon.'+field, po[4][field], qo[4][field], 'length ±1px' if field=='lineWidth' else 'exact color')
    row(key, 'rendered fallback', None, None, 'record fallback', 'UNKNOWN', 'Both font sets loaded/check true; Canvas cannot identify selected fallback.')
    row(key, 'native meshRadius / supplierClosure', None, None, 'unobserved private values', 'UNKNOWN', 'Actual fields null; reference has no corresponding public measurement. No pixel inference; no new gate.')
    for material in q.get('materials',{}).get('rows',[]):
        entity = material['entity']
        for prop, value in material.items():
            if prop in ['entity','parameters']: continue
            row(key, f'material.{entity}.{prop}', None, value, 'reference unobserved', 'UNKNOWN', 'Actual public observation only, not parity proof.')
        for prop,value in material['parameters'].items():
            row(key, f'material.{entity}.parameters.{prop}', None, value, 'reference unobserved', 'UNKNOWN', 'Null means unavailable/unsupported, never inferred.')
# Record actual-only suppliers separately: not evidence they were painted.
for prop,value in a['before']['runtimeTokens'].items():
    row('runtimeTokens', prop, None, value, 'reference supplier unavailable', 'UNKNOWN', 'Reference has per-part Canvas paint, no exported kit.tokens. Painted colors compared above.', rpath='observation/runtimePalette', apath='before/runtimeTokens/'+prop)
# Preserve actual-only Continue Canvas values without matching it to a Mock button.
for i,o in enumerate(ap['camera-continue']['drawing']['operations']):
    for prop in ['operation','args','font','fill','stroke','lineWidth']:
        row('camera-continue',f'operation[{i}].{prop}',None,o.get(prop),'no reference counterpart','N/A','Actual-only readiness control; values retained, not claimed reference parity.')
(OUT / 'token-parity.json').write_text(json.dumps(rows, indent=2)+'\n')
def fmt(v): return json.dumps(v,ensure_ascii=False).replace('|','\\|')
lines = ['# Per-token parity — one flat structural anchor','',
         'Sources below use semantic part keys in the retained JSON arrays (not DOM selectors). All actual values are before-screenshot observations; after observations are retained unchanged. PASS covers the named observable only. UNKNOWN is not PASS and does not imply private values differ. No screenshot pixels are used as token proof.','',
         '|Part|Property|Reference|Actual|Tolerance / scope|Result|Sources / limitation|','|---|---|---|---|---|---|---|']
for z in rows:
    lines.append('|'+ '|'.join([z['part'],z['property'],fmt(z['reference']),fmt(z['actual']),z['tolerance'],z['status'],z['referenceSource']+'; '+z['actualSource']+'; '+z['note']])+'|')
(OUT / 'token-parity.md').write_text('\n'.join(lines)+'\n')
context = {'state': '04-setup-webcam-framing', 'mode': 'flat', 'tier': 'structural', 'originals': originals,
           'referenceSource': r['source'], 'referenceBundle': r['bundle'], 'referenceCaptureHost': r['captureHost'],
           'actualBuildFromMetrics': m['build'], 'actualProductCommitParentReported': 'c0b6688480f1d62f0331cbec69c8db8335e73e02',
           'actualBundleParentReported': 'integration-X_Yyermn.js',
           'actualFingerprintParentReported': '565117f6c2b5d7ce4e72f961cde2122324bae37288ee0ede2554b951c4b8ded0',
           'actualCaptureHostParentReported': 'dgx-spark-a', 'actualBinding': a['binding'],
           'actualBeforeViewport': a['before']['viewport'], 'actualAfterViewport': a['after']['viewport'],
           'actualSampleSpanMilliseconds': a['after']['sampledAt']-a['before']['sampledAt'],
           'beforeAfterPartsEqual': a['before']['parts']==a['after']['parts'],
           'referenceProtocol': {k:r['observation'][k] for k in ['fontSetStatus','cssFreeze','nativeAnimationFreeze','gaps']},
           'actualProtocol': {k:a['before'][k] for k in ['fontSetStatus','fontReadyAwaited','cssFreeze','nativeAnimationFreeze','gaps']},
           'actualNativeFraming': next(p for p in n['probes'] if p['label']=='webcam-framing'),
           'functionalRun': {'passes':sum(z['pass'] for z in m['steps']), 'failures':sum(not z['pass'] for z in m['steps']), 'pageErrors':m['pageErrors']},
           'pairingValidity': 'VALID for registered flat framing comparison, not free Home. Actual is guest pre-auth framing, not a free-account capture. Exact PNG hash plus same-load route/kit/menu/parts bracket observations; not atomic GPU/video-frame proof.',
           'bindingLimitation': 'Reference observation is same-load author capture; actual Canvas history is since observer installation, not isolated screenshot-frame paint. Span includes live video/world evolution. Host/bundle/fingerprint parent attestations are distinguished from measured fields.'}
(OUT / 'pair-context.json').write_text(json.dumps(context, indent=2)+'\n')
print(json.dumps({'rawPixels':raw,'rawPercent':raw/total*100,'threshold40Pixels':count,'threshold40Percent':count/total*100,'regions':len(region_list),'tiny':small,'topRegions':region_list[:8], 'tokenStatuses':{s:sum(z['status']==s for z in rows) for s in sorted({z['status'] for z in rows})},'beforeAfterPartsEqual':context['beforeAfterPartsEqual']},indent=2))
