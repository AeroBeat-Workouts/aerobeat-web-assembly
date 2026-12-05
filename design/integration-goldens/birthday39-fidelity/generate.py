"""Bounded offline artifact computation; existing Pillow rule, no capture or matcher."""
import hashlib
import json
from pathlib import Path
from shutil import copyfile
from PIL import Image, ImageChops, ImageStat, __version__

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[2]
INPUT = ROOT / '.tmp/friends-birthday39'
SOURCE = ROOT.parent / 'aerobeat-web-assembly-menu-layouts/design/menu-layouts/src/screens-account.js'
STATES = ['editor-known-leap', 'confirmation-corrected', 'confirmation-today',
          'under13-confirmation', 'under13-guest-message', 'home-happy-birthday']
UNKNOWN = 'UNKNOWN'
VERDICT = 'NO FIDELITY VERDICT / pending valid comparator+nativepaintfacts'

def dump(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')

def file_fact(path, relative=None):
    data = path.read_bytes()
    fact = {'path': relative or str(path.relative_to(ROOT)), 'bytes': len(data),
            'sha256': hashlib.sha256(data).hexdigest()}
    if path.suffix == '.png':
        with Image.open(path) as im:
            im.load()
            fact.update(width=im.width, height=im.height, mode=im.mode)
    return fact

actual = json.loads((INPUT / 'birthday/birthday-result.json').read_text())
reference = json.loads((INPUT / 'reference/reference-result.json').read_text())
observations = {x['state']: x for x in actual['observations']}
refs = {x['name']: x for x in reference['captures']}
assert __version__ == '10.2.0', __version__
assert len(STATES) == len(set(STATES)) == 6
assert all(not p.get('text') and p.get('tokenGap') for ob in actual['observations'] for p in ob['parts'])

residuals = [
    {'class': 'capture-context', 'description': 'Published home-v2 reference includes shared header/footer and shifts age body +150 design units (month screenshot Y324 versus actual Y216). Layouts owner confirms no current published standalone URL; menu-layouts route is obsolete. No alignment, transform, crop or mask applied. Pixels alone do not demonstrate a product defect.'},
    {'class': 'token-gap', 'description': 'All actual native text/font/color paint facts are empty with tokenGap. They remain UNKNOWN, not inferred from product source, screenshots, reference draws or defaults.'},
    {'class': 'below-tier/unassessed', 'description': 'Text chevrons versus native glyphs; existing accepted Cancel versus corner Back; fixed-width heading; larger friendly guest panel. Disclosed residuals, not aesthetic approval.'},
    {'class': 'capture-issue/unassessed', 'description': 'Dynamic background and hands remain in full-frame raw comparisons; no animation freeze is certified by this offline computation.'},
    {'class': 'scope-gap', 'description': 'Setup/unknown-day and invalid-date anchors have no complete new comparator. Home is informational only and its actual observation parts are empty.'},
    {'class': 'approval-gap', 'description': 'New rendered mock images and actual candidates are unapproved. No golden, aesthetic, release, GO or NO-GO disposition.'},
    {'class': 'source-bounded-lock-delta', 'description': 'Confirmation source disables all month/year/day parts, including display panels; live native display panels report disabled=false while all eight interactive arrows report disabled=true. This is a raw property difference, not evidence of an editable control or an independently certified functional defect.'}
]
metrics = {'verdict': VERDICT, 'pillow': __version__,
           'protocol': reference['protocol'],
           'reference_palette': 'dark', 'actual_palette_name': UNKNOWN,
           'actual_build': {'assembly': 'ef50cbad63f6538f748c19bd2446c54bf7968d07',
                            'main_sha256': '9401d0a4cec263b2173eafded9101a2798e9874155a304e2f91785d5c577994f'},
           'reference': {'published': '63be3373', 'age_source': '4958ca73/19a4f1a8', 'url': reference['url'], 'comparator_valid': False},
           'method': {'difference': 'Pillow ImageChops.difference(reference RGB, actual RGB)',
                      'percent': '100 * count(max(abs(Rdiff),abs(Gdiff),abs(Bdiff)) > 40) / (1280*720)',
                      'mae': 'mean absolute channel difference over all RGB channels, range 0..255; ImageStat.Stat(diff).mean averaged',
                      'regions': 'full frame only; no segmentation', 'masks': [], 'resize': False, 'alignment': False,
                      'threshold_rule': 'existing project delta>40 rule; no new acceptance threshold or verdict'},
           'input_results': [file_fact(INPUT/'birthday/birthday-result.json'), file_fact(INPUT/'reference/reference-result.json')],
           'residual_deltas': residuals, 'states': []}
for state in STATES:
    a = INPUT / 'birthday' / (state + '.png')
    r = INPUT / 'reference' / (state + '.png')
    copied = OUT / (state + '-reference.png')
    copyfile(r, copied)
    with Image.open(r) as ri, Image.open(a) as ai:
        assert ri.size == ai.size == (1280, 720)
        ref, real = ri.convert('RGB'), ai.convert('RGB')
        diff = ImageChops.difference(ref, real)
        max_channel = ImageChops.lighter(ImageChops.lighter(*diff.split()[:2]), diff.split()[2])
        hist = max_channel.histogram()
        changed = sum(hist[41:])
        pct = 100 * changed / (1280 * 720)
        mae = sum(ImageStat.Stat(diff).mean) / 3
        diff.save(OUT / (state + '-diff.png'))
        composite = Image.new('RGB', (3840, 720))
        for i, im in enumerate((ref, real, diff)):
            composite.paste(im, (1280*i, 0))
        composite.save(OUT / (state + '-comparison.png'))
    assert copied.read_bytes() == r.read_bytes()
    metrics['states'].append({'state': state, 'required': state != 'home-happy-birthday',
        'reference': copied.name, 'actual': '../candidates/birthday-day-served39-' + state + '.png',
        'actual_input': file_fact(a), 'reference_file': file_fact(copied, copied.name),
        'diff': file_fact(OUT/(state+'-diff.png'), state+'-diff.png'),
        'composite': file_fact(OUT/(state+'-comparison.png'), state+'-comparison.png'),
        'changed_pixels_delta_gt_40': changed, 'total_pixels': 921600,
        'percent_pixels_delta_gt_40': pct, 'mae_rgb_0_255': mae,
        'regions': [{'x': 0, 'y': 0, 'w': 1280, 'h': 720, 'percent': pct}], 'verdict': VERDICT})
dump('metrics.json', metrics)

# Expected coordinates are age() design units, NOT published home-v2 screen pixels.
expected = {}
def exp(key, refkey, x, y, w, h, depth=UNKNOWN, disabled=UNKNOWN):
    expected[key] = {'reference_selector': refkey, 'x': x, 'y': y, 'w': w, 'h': h, 'depth': depth, 'disabled': disabled}
exp('heading', 'heading', 800, 120, 'text-measured, capped1100; not numerically observed', 70, 1.9)
for axis, y in [('month',300),('year',420),('day',540)]:
    exp('age-'+axis+'-value', axis, 800,y,260,90,1.8)
    for direction, x, refdir in [('prev',600,'prev'),('next',1000,'next')]:
        key = 'age-'+axis+'-'+({'prev':'down','next':'up'}[direction] if axis=='year' else direction)
        exp(key, axis+'-'+refdir, x,y,80,80)
exp('age-year-down-10','year-dec',440,420,120,60)
exp('age-year-up-10','year-inc',1160,420,120,60)
exp('age-save','age-save',800,640,300,70)
exp('age-cancel','back',300,830,320,120)
exp('age-confirm-card','age-confirm-card',800,640,620,76,1.7)
exp('age-change','age-change',680,720,220,62)
exp('age-yes','age-yes',920,720,220,62)
exp('age-guest-notice','heading',800,380,'text-measured, capped1100; not numerically observed',104,1.9)
exp('age-guest-continue','age-guest-continue',800,640,380,70)
rows=[]
for ob in actual['observations']:
    state=ob['state']
    for part in ob['parts']:
        key=part['key']; e=expected.get(key, {})
        for prop in ['x','y','w','h','depth','disabled','text','font','color']:
            ev=e.get(prop, UNKNOWN); av=part.get(prop, UNKNOWN)
            note='Source age() geometry; live native observation (design coordinates), not screenshot pixel parity.'
            if prop=='disabled' and key.startswith('age-') and any(s in key for s in ['-value','-prev','-next','-down','-up']):
                ev = state.startswith('confirmation-') or state=='under13-confirmation'
                note='Source disables all picker parts on confirmation; native flags are reported literally.'
                if not ev: ev=UNKNOWN; note='Source omits default disabled flag; no default inferred.'
            if prop in ('text','font','color'):
                av=UNKNOWN; ev=UNKNOWN
                note=part['tokenGap']+'; reference draw facts, where mapped, are separate below.'
            if isinstance(ev,(int,float)) and not isinstance(ev,bool) and isinstance(av,(int,float)) and not isinstance(av,bool):
                comparison='WITHIN_SOURCE_BAND' if abs(ev-av)<= (0 if prop=='depth' else 1) else 'SOURCE_DELTA'
            elif isinstance(ev,bool) and isinstance(av,bool): comparison='SOURCE_EQUAL' if ev==av else 'SOURCE_DELTA'
            else: comparison=UNKNOWN
            rows.append({'state':state,'selector':key,'reference_selector':e.get('reference_selector',UNKNOWN),
                         'property':prop,'expected':ev,'actual':av,
                         'expected_basis':'age() source-bounded; heading dimensions from screens.js' if prop not in ('text','font','color') else 'missing actual native paint facts',
                         'actual_basis':'same-load birthday-result.observations' if prop not in ('text','font','color') else 'UNKNOWN/tokenGap',
                         'tolerance':'length ±1 design unit; depth exact; lock exact' if prop not in ('text','font','color') else 'font family + rendered fallback; color exact; not evaluated',
                         'comparison':comparison,'note':note})
# Only map mock body draws by explicit semantic order/text. Never copy mock identities or chrome draws.
paint=[]
for state in STATES[:-1]:
    draws=refs[state]['observed']['draws']
    if state=='under13-guest-message':
        pairs=[('age-guest-notice',draws[0]),('age-guest-notice',draws[1]),('age-guest-continue',draws[2])]
    else:
        pairs=[('heading',draws[0]),('age-month-value',draws[1]),('age-year-value',draws[2]),('age-day-value',draws[3]),('age-year-down-10',draws[4]),('age-year-up-10',draws[5]),('age-save',draws[6])]
        if state!='editor-known-leap': pairs += [('age-confirm-card',draws[7]),('age-change',draws[8]),('age-yes',draws[9])]
    for key,d in pairs:
        for prop, field in [('text','text'),('font','font'),('color','fillStyle')]:
            paint.append({'state':state,'selector':key,'property':prop,'expected':d[field],
                          'expected_basis':'live reference-result observed.draws; body only, semantic mapping',
                          'actual':UNKNOWN,'actual_basis':'native text=[] / tokenGap', 'comparison':UNKNOWN})
table={'verdict':VERDICT,'scope':'all nine actual observation states; six pixel pairs; five required mock-backed anchors',
       'source':file_fact(SOURCE, str(SOURCE)),
       'notes':['No aggregate parity pass. Source equality is not live reference parity.',
                'Missing depth or disabled flags stay UNKNOWN, not renderer defaults.',
                'Reference parts lack coordinates; expected geometry comes only from age() source, not the context-shifted rendered reference.',
                'Home has no observed parts and therefore no token rows; not a pass.',
                'Reference Save draw in confirmation may be redraw history; actual Save is absent from observed parts. Not a visibility pass.'],
       'rows':rows,'reference_paint_rows':paint}
dump('token-parity.json',table)
lines=['# Birthday39 per-selector/property facts','',VERDICT,'',
       'Source-bounded expected geometry versus same-load live actual design coordinates. UNKNOWN means missing facts, not a pass.',
       'No aggregate verdict. Actual text/font/color are UNKNOWN on every part. Home has zero observed parts.', '',
       '| State | Actual selector → reference | Property | Expected | Actual | Bounded comparison |',
       '|---|---|---|---|---|---|']
for r in rows+paint:
    lines.append('| '+ ' | '.join(str(x).replace('|','/') for x in [r['state'],r['selector']+' → '+r.get('reference_selector','draw'),r['property'],r['expected'],r['actual'],r['comparison']])+' |')
(OUT/'token-parity.md').write_text('\n'.join(lines)+'\n')
print(json.dumps([{'state':s['state'],'percent':s['percent_pixels_delta_gt_40'],'mae':s['mae_rgb_0_255']} for s in metrics['states']],indent=2))
print('token rows',len(rows),'reference paint rows',len(paint))
