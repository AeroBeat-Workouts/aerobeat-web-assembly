"""Bounded offline producer for four existing Home/Options images.
Reuse historical ImageChops and four-neighbour region traversal. No capture,
network, alignment, resize, crop, masks, product writes or acceptance framework.
"""
import ast
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image, ImageChops

OUT = Path(__file__).resolve().parent
REPO = OUT.parents[2]
PIN = '810b438a658032a76ecb5c4f4aae176bb31f3aec'
old = REPO / '.ui-fidelity/evidence/round5-a232-first-pairs/prepare-offline.py'
node = next(n for n in ast.parse(old.read_text()).body if isinstance(n, ast.FunctionDef) and n.name == 'regions')
ns = {}
exec(compile(ast.Module(body=[node], type_ignores=[]), str(old), 'exec'), ns)
regions = ns['regions']
CASES = [
    ('home-free-flat', '08-home-free', 'flat', '003658', 'free-flat-signed-free-home'),
    ('options-fixed-level-flat', '71-options-fixed-level', 'flat', '003749', 'paid-flat-paid-options-fixed3'),
    ('home-free-vr', '08-home-free', 'vr', '004008', 'free-vr-signed-free-home'),
    ('options-fixed-level-vr', '71-options-fixed-level', 'vr', '004053', 'paid-vr-paid-options-fixed3'),
]

def dump(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False)+'\n')

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def bracket_deltas(a, b, path=''):
    result = []
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(a.keys() | b.keys()):
            result += bracket_deltas(a.get(k), b.get(k), path+'/'+k)
    elif isinstance(a, list) and isinstance(b, list) and len(a)==len(b):
        for i,(x,y) in enumerate(zip(a,b)):
            result += bracket_deltas(x,y,path+'/'+str(i))
    elif a != b:
        result.append({'path':path, 'before':a, 'after':b})
    return result

def numeric_close(a,b):
    if isinstance(a,(int,float)) and isinstance(b,(int,float)):
        return abs(a-b)<=1
    if isinstance(a,list) and isinstance(b,list) and len(a)==len(b):
        return all(numeric_close(x,y) for x,y in zip(a,b))
    return a==b

summary=[]
for case, ref_id, mode, stamp, actual_label in CASES:
    dest=OUT/case
    dest.mkdir(exist_ok=True)
    ref=REPO/f'.tmp/013-reference-810-1320/{ref_id}-{mode}'
    run=REPO/f'.tmp/integration-e2e/local-20261204-{stamp}'
    actual=run/f'round5-account-{actual_label}'
    paths={'reference.png':ref.with_suffix('.png'), 'reference-observation.json':ref.with_suffix('.json'),
           'actual.png':actual.with_suffix('.png'), 'actual-observation.json':actual.with_suffix('.observation.json'),
           'actual-run-metrics.json':run/'metrics.json',
           'actual-native-run.json':run/f'round5-account-{"free" if case.startswith("home") else "paid"}-{mode}-native.json'}
    originals={}
    for name,path in paths.items():
        shutil.copyfile(path,dest/name)
        originals[name]={'originalPath':str(path),'bytes':path.stat().st_size,'sha256':digest(path)}
    r=json.loads(paths['reference-observation.json'].read_text())
    a=json.loads(paths['actual-observation.json'].read_text())
    m=json.loads(paths['actual-run-metrics.json'].read_text())
    rb,ab,ae=r['observation'],a['before'],a['after']
    assert r['source']==PIN and r['bundle']=='index-CCDNW_zl.js' and r['id']==ref_id and r['mode']==mode
    assert digest(paths['actual.png'])==a['pngSha256'] and paths['actual.png'].stat().st_size==a['pngBytes']
    size=(1600,1000) if mode=='flat' else (1280,800)
    expected_view={'width':size[0],'height':size[1],'dpr':1}
    assert rb['viewport']==ab['viewport']==ae['viewport']==expected_view
    assert rb['route']==ab['route']==ae['route']==('home' if case.startswith('home') else 'options')
    assert ab['signedIn'] and ae['signedIn'] and ab['tier']==ae['tier']==('free' if case.startswith('home') else 'paid')
    assert rb['xrActive']==ab['xrActive']==ae['xrActive']==(mode=='vr')
    if case.startswith('options'): assert ab['difficulty']==ae['difficulty']==3
    assert m['build']['@aerobeat/web-assembly']=='c0b66884' and m['test']=='687d0a58'
    assert all(s['pass'] for s in m['steps'])
    x,y=Image.open(paths['reference.png']).convert('RGB'),Image.open(paths['actual.png']).convert('RGB')
    assert x.size==y.size==size
    d=ImageChops.difference(x,y); bands=d.split()
    maximum=ImageChops.lighter(ImageChops.lighter(bands[0],bands[1]),bands[2])
    h=maximum.histogram(); raw=sum(h[1:]); count=sum(h[41:]); total=size[0]*size[1]
    d.save(dest/'diff-raw.png'); visual=d.point(lambda v:min(255,v*4));visual.save(dest/'diff-visual-4x.png')
    pair=Image.new('RGB',(size[0]*2,size[1]));pair.paste(x,(0,0));pair.paste(y,(size[0],0));pair.save(dest/'side-by-side.png')
    comp=Image.new('RGB',(size[0]*3+16,size[1]));comp.paste(x,(0,0));comp.paste(y,(size[0]+8,0));comp.paste(visual,(size[0]*2+16,0));comp.save(dest/'reference-actual-diff.png')
    rs,tiny=regions(maximum.point(lambda v:255 if v>40 else 0),*size)
    assert sum(z['pixels'] for z in rs)+tiny['pixels']==count
    for z in rs:
        z['percentOfFrame']=100*z['pixels']/total
        z['percentOfBoundingBox']=100*z['pixels']/(z['w']*z['h'])
    metric={'state':ref_id,'mode':mode,'tier':'structural','viewport':list(size),'comparedPixels':total,'masks':[],
            'maskedPixels':0,'exactNonidenticalRGBPixels':raw,'exactNonidenticalRGBPercent':100*raw/total,
            'maxChannelDifferenceGreaterThan':40,'differingPixelsAtExistingMenuThreshold':count,
            'percentAtExistingMenuThreshold':100*count/total,'rawDifferenceBounds':maximum.getbbox(),
            'regionsAtExistingMenuThreshold':rs,'tinyRegionAccounting':tiny,'existingTolerancePercentUnchanged':5,
            'method':'Full-frame exact RGB ImageChops; strict max-channel >40, original dimensions, no masks/crop/alignment/resize. Display amplification 4x only.',
            'disposition':'Pixel drift advisory at structural tier; no pixel pass. VR projection is visibly offset and its cause is unmeasured.' if mode=='vr' else 'Pixel drift advisory at structural tier; no pixel pass.'}
    dump(dest/'metric.json',metric)
    rp={p['key']:(i,p) for i,p in enumerate(rb['parts'])}
    ap={p['key']:(i,p) for i,p in enumerate(ab['parts'])}
    # Existing semantic action has different keys only in VR; no geometry alignment.
    mapping={k:('strip-fullscreen' if k=='strip-exitvr' else k) for k in rp}
    rows=[]
    def row(key,prop,rv,av,tol,ri=None,ai=None,status=None,note=''):
        if status is None:
            if rv is None or av is None:status='UNKNOWN'
            elif tol=='length/radius ±1px':status='PASS' if numeric_close(rv,av) else 'FAIL'
            elif tol=='exact color':status='PASS' if rv==av else 'FAIL'
            else:status='PASS' if rv==av else 'DIFFERENT'
        rows.append({'part':key,'property':prop,'reference':rv if rv is not None else 'UNKNOWN',
                     'actual':av if av is not None else 'UNKNOWN','tolerance':tol,'status':status,'note':note,
                     'referenceSource':'reference-observation.json#'+(ri if ri is not None else '/observation/parts'),
                     'actualSource':'actual-observation.json#'+(ai if ai is not None else '/before/parts')})
    for key,(ri,p) in rp.items():
        actual_key=mapping[key]
        if actual_key not in ap:
            row(key,'presence',True,False,'structure',f'/observation/parts/{ri}',status='FAIL',note='No actual semantic counterpart; never silently dropped.')
            continue
        ai,q=ap[actual_key]; rr=f'/observation/parts/{ri}'; ar=f'/before/parts/{ai}'
        row(key,'semantic mapping',key,actual_key,'semantic action',rr+'/key',ar+'/key',status='PASS',note='Exit VR action mapped by label/function; no pixels shifted.' if key!=actual_key else '')
        for prop in ['x','y','w','h']:
            row(key,prop,p.get(prop),q.get(prop),'length/radius ±1px',rr+'/'+prop,ar+'/'+prop,note='Native layout units, not projected screenshot coordinates.')
        for prop in ['kind','depth','shown','want','canvasSize','plateSize','canvas','fontAvailability']:
            approved_font=prop=='fontAvailability' and key in ['opt-oneHanded','opt-seated']
            row(key,prop,p.get(prop),q.get(prop),'observed equality',rr+'/'+prop,ar+'/'+prop,status='APPROVED-DELTA' if approved_font and p.get(prop)!=q.get(prop) else None,note='C4 Coming soon adds loaded15px font.' if approved_font else 'Null actual depth stays UNKNOWN; no pixel inference.')
        po=p.get('drawing',{}).get('operations',[]);qo=q.get('drawing',{}).get('operations',[])
        # Paint/radius rows use same-operation occurrence, not raw index zip.
        # Text calls are separately compared to avoid mispairing inserted Coming soon.
        for op in ['roundRect','fill','stroke','fillRect','strokeRect','strokeText']:
            pp=[(i,o) for i,o in enumerate(po) if o['operation']==op]
            qq=[(i,o) for i,o in enumerate(qo) if o['operation']==op]
            # Different internal structures (account summary etc.) have no invented mapping after common shell.
            limit=min(len(pp),len(qq))
            if key=='account-chip':limit=min(limit,2 if op=='roundRect' else 1)
            for j in range(limit):
                pi,u=pp[j];qi,v=qq[j]
                fields=['args'] if op=='roundRect' else (['fill'] if op in ['fill','fillRect'] else ['stroke','lineWidth'])
                for field in fields:
                    row(key,f'{op}[{j}].{field}',u.get(field),v.get(field),'length/radius ±1px' if field in ['args','lineWidth'] else 'exact color',
                        rr+f'/drawing/operations/{pi}/{field}',ar+f'/drawing/operations/{qi}/{field}',
                        note='Canvas paint/roundRect only, not mesh radius/material. Color asserts exact.')
            if len(pp)!=len(qq):
                row(key,op+' operation count',len(pp),len(qq),'observed paint structure',rr+'/drawing/operations',ar+'/drawing/operations',status='RESIDUAL',note='Call history only; differences do not independently prove missing rendered geometry.')
        pt=[(i,o) for i,o in enumerate(po) if o['operation']=='fillText']
        qt=[(i,o) for i,o in enumerate(qo) if o['operation']=='fillText']
        if key=='account-chip':
            row(key,'account summary structure',[o['args'][0] for _,o in pt],[o['args'][0] for _,o in qt],'structure; real values dynamic',rr+'/drawing/operations',ar+'/drawing/operations',status='FAIL',note='Reference handle+tier+score+weekday row versus one account button. Literal mock handle/54/week values are NOT required actual values.')
            # Not the same text role/structure; retain font values without asserting false semantic match.
            row(key,'requested text fonts',sorted({o['font'] for _,o in pt}),sorted({o['font'] for _,o in qt}),'role mapping absent',rr+'/drawing/operations',ar+'/drawing/operations',status='RESIDUAL',note='Summary fonts20/14/22/11 versus single account-button25; no copied mock values.')
        else:
            # Dynamic card titles can wrap to different line counts; label-role mapping uses visible labels for stable controls.
            if key.startswith('foryou-'):
                row(key,'text records', [{'text':o['args'][0],'font':o['font'],'fill':o['fill'],'position':o['args'][1:]} for _,o in pt],
                    [{'text':o['args'][0],'font':o['font'],'fill':o['fill'],'position':o['args'][1:]} for _,o in qt],
                    'dynamic content; no literal string assert',rr+'/drawing/operations',ar+'/drawing/operations',status='RESIDUAL',note='Live titles/art differ; reference recommendation/category subtitles are absent/empty actual. No guessed line-to-line semantic mapping.')
                for field in ['font','fill']:
                    row(key,'text '+field+' values',sorted({o[field] for _,o in pt}),sorted({o[field] for _,o in qt}),'font family/size' if field=='font' else 'exact color',rr+'/drawing/operations',ar+'/drawing/operations')
            else:
                for j,(pi,u) in enumerate(pt):
                    candidates=[(qi,v) for qi,v in qt if v['args'][0]==u['args'][0]]
                    # Daily content has stable semantic line roles even when literal strings differ.
                    match=(qt[j] if key=='daily' and j<len(qt) else candidates[0] if candidates else None)
                    if match is None:
                        row(key,f'text[{j}] presence',u['args'][0],None,'structure',rr+f'/drawing/operations/{pi}',ar+'/drawing/operations',status='UNKNOWN',note='Unmatched text role; no inferred actual value.')
                        continue
                    qi,v=match
                    for field in ['font','fill']:
                        row(key,f'text[{j}].{field}',u[field],v[field],'font family/size' if field=='font' else 'exact color',rr+f'/drawing/operations/{pi}/{field}',ar+f'/drawing/operations/{qi}/{field}')
                    approved=key in ['opt-oneHanded','opt-seated']
                    row(key,f'text[{j}].position',u['args'][1:],v['args'][1:],'length/radius ±1px',rr+f'/drawing/operations/{pi}/args',ar+f'/drawing/operations/{qi}/args',status='APPROVED-DELTA' if approved and u['args'][1:]!=v['args'][1:] else None,note='C4 approved disabled Coming soon; label y48→36 accommodates new subtitle.' if approved else '')
                    row(key,f'text[{j}].content',u['args'][0],v['args'][0],'dynamic content; no literal string assert',rr+f'/drawing/operations/{pi}/args/0',ar+f'/drawing/operations/{qi}/args/0',status='RESIDUAL' if u['args'][0]!=v['args'][0] else 'PASS')
                if key in ['opt-oneHanded','opt-seated']:
                    added=[o for _,o in qt if o['args'][0]=='Coming soon']
                    row(key,'Coming soon subtitle',None,added,'C4 approved delta',rr+'/drawing/operations',ar+'/drawing/operations',status='APPROVED-DELTA',note='Dec3 09:01 approval in active plan; bytes/reference unchanged. No fake toggles.')
        row(key,'selected rendered fallback',None,None,'record fallback',rr+'/fontAvailability',ar+'/fontAvailability',status='UNKNOWN',note='Loaded/check true/requested Aqua Sans cannot identify selected fallback.')
        row(key,'native meshRadius / supplierClosure',None,q.get('materials',{}).get('meshRadius'),'unobserved private value',rr,ar+'/materials',status='UNKNOWN',note='No pixel-to-token inference, null is not zero.')
        row(key,'public native materials',None,q.get('materials'),'reference not observed',rr,ar+'/materials',status='UNKNOWN',note='Actual public material rows retained; no corresponding reference measurement.')
    for key,(ai,q) in ap.items():
        if key not in mapping.values():
            row(key,'presence',False,True,'actual-only structure',status='RESIDUAL',ai=f'/before/parts/{ai}',note='Home Friends is existing product feature retained by approved plan, but no counterpart in this frozen anchor; no reference invented.')
            for prop in ['x','y','w','h','drawing','materials']:
                row(key,prop,None,q.get(prop),'reference absent',status='UNKNOWN',ai=f'/before/parts/{ai}/{prop}')
    row('runtimeTokens','supplier tokens',None,ab['runtimeTokens'],'reference supplier unavailable',status='UNKNOWN',ri='/observation/runtimePalette',ai='/before/runtimeTokens',note='Actual suppliers do not prove each was painted. Painted values compared separately.')
    dump(dest/'token-parity.json',rows)
    def fmt(v):return json.dumps(v,ensure_ascii=False).replace('|','\\|').replace('\n',' ')
    text=['# Token parity — '+case,'','Values are recorded scene/Canvas observations, never inferred from screenshot pixels. Sources are real JSON Pointer array indexes. PASS is property-only, not acceptance. UNKNOWN never passes. Length/radius bands ±1px; asserted colors exact; selected fallback recorded UNKNOWN.','',
          '|Part|Property|Reference|Actual|Tolerance|Result|Sources / note|','|---|---|---|---|---|---|---|']
    for z in rows:
        # Full drawing/material data retained in JSON; keep Markdown readable.
        values=[z['part'],z['property'],fmt(z['reference']),fmt(z['actual']),z['tolerance'],z['status'],z['referenceSource']+' ; '+z['actualSource']+' ; '+z['note']]
        text.append('|'+ '|'.join(values)+'|')
    (dest/'token-parity.md').write_text('\n'.join(text)+'\n')
    context={'state':ref_id,'registeredState':'home-free' if case.startswith('home') else 'options-fixed-level','mode':mode,'tier':'structural',
             'originals':originals,'referenceSource':r['source'],'referenceBundle':r['bundle'],'referenceCaptureHost':r['captureHost'],
             'actualCaptureHostParentReported':'dgx-spark-a','actualBuildFromMetrics':m['build'],'actualTestRevision':m['test'],
             'actualProductCommitParentReported':'c0b6688480f1d62f0331cbec69c8db8335e73e02','actualBundleParentReported':'integration-X_Yyermn.js',
             'actualBinding':a['binding'],'beforeAfterPartDeltas':bracket_deltas(ab['parts'],ae['parts']),
             'sampleSpanMilliseconds':ae['sampledAt']-ab['sampledAt'],
             'actualBeforeContext':{k:v for k,v in ab.items() if k!='parts'},'actualAfterContext':{k:v for k,v in ae.items() if k!='parts'},
             'referenceContext':{k:v for k,v in rb.items() if k!='parts'},
             'functionalRunContextOnly':{'passes':sum(s['pass'] for s in m['steps']),'total':len(m['steps']),'pageErrors':m['pageErrors']},
             'pairing':'Valid source/state/tier/viewport/DPR/XR/PNG-binding comparison; not an atomic GPU-frame promise. VR head/camera projection correspondence is unmeasured; raw image offset remains explicit.' if mode=='vr' else 'Valid source/state/tier/viewport/DPR/PNG-binding comparison; not an atomic GPU-frame promise.',
             'referenceRecipeEvidence':'Fixed level and Level 3 actually drawn in reference; actual difficulty=3 and matching labels. No obsolete Fixed1 recipe substitution.' if case.startswith('options') else 'Reference SHOTS home-free; actual signedIn=true/tier=free plus genuine-identity assertions in run metrics. Mock literal handle/score not expected actual values.'}
    dump(dest/'pair-context.json',context)
    residuals=[{'class':'structural','description':'Account summary replaced by 320x70 one-line account button at y66, versus reference320x130 at y96. Tier, score and weekday summary roles absent; real numeric values are not fabricated. This remains a measured structural mismatch even with valid genuine identity.'},
               {'class':'below-tier','description':'World/water/glass animation remains live; CSS freeze and fonts-ready do not freeze native/shader rendering. No new masks or tolerance.'},
               {'class':'capture-issue','description':'Selected fallback, native mesh/supplier closure and reference material values UNKNOWN. Backing-canvas history is not isolated screenshot-frame paint; stability flags and hash only bracket observations.'},
               {'class':'accepted-scope','description':'Prototype Test badge/footer not applicable under plan; reference pixels retained unmasked.'}]
    if case.startswith('home'):
        residuals += [{'class':'token','description':'Exact observed Home crown-fill Canvas paint differs on foryou-recommended, foryou-popular, foryou-newToYou and search: reference#ffc93c versus actual#ffd978. Both are actual recorded fill values, not pixels or inferred named supplier tokens. Four exact-color assertions FAIL; no new tolerance.'}, {'class':'content','description':'Live playlist titles/art/counts differ from mock content. Daily duration is blank after separator; recommendation subtitles are empty rather than mock category labels. Literal mock strings/counts are not acceptance assertions, but missing metadata remains explicit.'},
                      {'class':'accepted-scope','description':'Actual Friends panel is retained existing product functionality absent in this specific frozen anchor. No matching reference fabricated.'}]
        if mode=='flat':residuals.append({'class':'below-tier','description':'Actual recorded-camera wrist targets overlay Home and partially cover daily metadata/Friends area; reference has none. No mask applied.'})
    else:
        residuals.append({'class':'approved-delta','description':'C4 Dec3 09:01 approved visible disabled One-handed/Seated with Coming soon. Same outer geometry, label baseline48→36; added15px Aqua Sans soft-color subtitle at60. Frozen reference not rewritten; real Obstacles/Fixed remain live.'})
    if mode=='vr':
        residuals.append({'class':'capture-issue','description':'Actual VR menu/world projection is visibly lower than reference despite matching layout-space part coordinates; source observations do not record matched head pose/camera matrices. Cause UNKNOWN, not attributed to product layout or hidden by alignment. Actual DOM Exit VR button and controller ray are additional visible content; no masks.'})
    if context['beforeAfterPartDeltas']:
        residuals.append({'class':'below-tier','description':'VR Options before/after differs only in two public uHover floating-point values; exact deltas retained in pair-context.json, no atomic frame claim or failure gate inferred.'})
    dump(dest/'residual-deltas.json',residuals)
    result={'case':case,'state':context['registeredState'],'referenceId':ref_id,'mode':mode,'tier':'structural',
            'verdict':'FAIL','basis':'Observed account-summary structural mismatch, not advisory pixel percentage or UNKNOWN private values. Parent QA owns final required-row disposition.',
            'artifacts':{k:k for k in ['reference.png','actual.png','diff-raw.png','diff-visual-4x.png','side-by-side.png','reference-actual-diff.png','metric.json','token-parity.md','token-parity.json','pair-context.json','residual-deltas.json']},
            'rawPercent':metric['exactNonidenticalRGBPercent'],'threshold40Percent':metric['percentAtExistingMenuThreshold'],
            'rawPixels':raw,'threshold40Pixels':count,'regions':len(rs),'tinyRegions':tiny,'propertyRows':len(rows),
            'propertyStatusesNotAcceptanceCounts':{s:sum(z['status']==s for z in rows) for s in sorted({z['status'] for z in rows})}}
    dump(dest/'result.json',result)
    summary.append(result)
dump(OUT/'summary.json',summary)
print(json.dumps(summary,indent=2))
