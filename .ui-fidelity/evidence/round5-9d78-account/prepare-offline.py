"""Bounded four-state account29 adapter; reuse existing pure PIL/region/parity operations."""
import ast
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image,ImageChops
OUT=Path(__file__).resolve().parent
REPO=OUT.parents[2]
PIN='810b438a658032a76ecb5c4f4aae176bb31f3aec'
ns={'hashlib':hashlib,'json':json}
for name,names in [('round5-c0b-primary',['dump','digest','bracket_deltas','numeric_close']),('round5-a232-first-pairs',['regions'])]:
    path=REPO/'.ui-fidelity/evidence'/name/'prepare-offline.py'
    nodes=[n for n in ast.parse(path.read_text()).body if isinstance(n,ast.FunctionDef) and n.name in names]
    assert len(nodes)==len(names)
    exec(compile(ast.Module(body=nodes,type_ignores=[]),str(path),'exec'),ns)
dump,digest,bracket_deltas,numeric_close,regions=[ns[k] for k in ['dump','digest','bracket_deltas','numeric_close','regions']]
CASES=[
 ('home-free-flat','08-home-free','flat','122745','free-flat-signed-free-home',22,'9303ffe388b9de837e5b7950614fb409cd03ed2173c68a9f327c0e9507f7144d'),
 ('options-fixed-level-flat','71-options-fixed-level','flat','122821','paid-flat-paid-options-fixed3',52,'5920539f7917fd8f1c9daa22ac4405a39dfa9cd6cb350ee2d72b42111e23e512'),
 ('home-free-vr','08-home-free','vr','122902','free-vr-signed-free-home',22,'c71a3f60968bc6345a45ea1f30c8181e5a03bc1ca97059ba23fcf6667b0bc58a'),
 ('options-fixed-level-vr','71-options-fixed-level','vr','122923','paid-vr-paid-options-fixed3',76,'6c556a44cd11132ade85274e48baf090a95f67f53be529c1dd0a87f5a27f4641')]
summary=[]
for case,ref_id,mode,stamp,label,step_count,png_sha in CASES:
    dest=OUT/case;dest.mkdir(exist_ok=True)
    home=case.startswith('home');tier='free' if home else 'paid';route='home' if home else 'options'
    ref=REPO/f'.tmp/013-reference-810-1320/{ref_id}-{mode}';run=REPO/f'.tmp/integration-e2e/local-20261204-{stamp}'
    actual=run/f'round5-account-{label}'
    paths={'reference.png':ref.with_suffix('.png'),'reference-observation.json':ref.with_suffix('.json'),'actual.png':actual.with_suffix('.png'),
           'actual-observation.json':actual.with_suffix('.observation.json'),'actual-run-metrics.json':run/'metrics.json',
           'actual-native-run.json':run/f'round5-account-{tier}-{mode}-native.json'}
    r,a,m,n=[json.loads(paths[k].read_text()) for k in ['reference-observation.json','actual-observation.json','actual-run-metrics.json','actual-native-run.json']]
    rb,ab,ae=r['observation'],a['before'],a['after'];size=(1600,1000) if mode=='flat' else (1280,800)
    # Canonical geometry checked BEFORE any difference/composite; never fix a mismatch by transformation.
    x,y=Image.open(paths['reference.png']).convert('RGB'),Image.open(paths['actual.png']).convert('RGB')
    assert x.size==y.size==size
    assert rb['viewport']==ab['viewport']==ae['viewport']=={'width':size[0],'height':size[1],'dpr':1}
    assert r['source']==PIN and r['bundle']=='index-CCDNW_zl.js' and r['id']==ref_id and r['mode']==mode
    assert digest(paths['actual.png'])==a['pngSha256']==png_sha and paths['actual.png'].stat().st_size==a['pngBytes']
    assert rb['route']==ab['route']==ae['route']==route and ab['signedIn'] and ae['signedIn'] and ab['tier']==ae['tier']==tier
    assert rb['xrActive']==ab['xrActive']==ae['xrActive']==(mode=='vr')
    assert all(a['binding'][k] for k in ['sameLoad','sameKit','sameMenu','sameRoute','samePartIds']) and ab['timeOrigin']==ae['timeOrigin']
    assert ab['fontReadyAwaited'] and ab['fontSetStatus']==ae['fontSetStatus']=='loaded' and ab['cssFreeze']
    assert m['build']['@aerobeat/web-assembly']=='9d782df1' and m['test']=='64ef0f8f' and len(m['steps'])==step_count and all(s['pass'] for s in m['steps'])
    ni,probe=next((i,p) for i,p in enumerate(n['probes']) if p['label']==('signed-free-home' if home else 'paid-options-fixed3'))
    assert probe['route']==route and probe['guest'] is False and probe['xr']==(mode=='vr') and probe['session']=='idle'
    assert len(probe['parts'])==len(ab['parts'])==len(ae['parts'])==10
    if not home:assert ab['difficulty']==ae['difficulty']==probe['difficulty']==3 and n['probes'][-1]['difficulty']=='auto'
    originals={}
    for name,path in paths.items():
        shutil.copyfile(path,dest/name);originals[name]={'originalPath':str(path),'bytes':path.stat().st_size,'sha256':digest(path)}
    d=ImageChops.difference(x,y);bands=d.split();maximum=ImageChops.lighter(ImageChops.lighter(bands[0],bands[1]),bands[2])
    h=maximum.histogram();raw=sum(h[1:]);count=sum(h[41:]);total=size[0]*size[1]
    d.save(dest/'diff-raw.png');visual=d.point(lambda v:min(255,v*4));visual.save(dest/'diff-visual-4x.png')
    pair=Image.new('RGB',(size[0]*2,size[1]));pair.paste(x,(0,0));pair.paste(y,(size[0],0));pair.save(dest/'side-by-side.png')
    comp=Image.new('RGB',(size[0]*3+16,size[1]));comp.paste(x,(0,0));comp.paste(y,(size[0]+8,0));comp.paste(visual,(size[0]*2+16,0));comp.save(dest/'reference-actual-diff.png')
    rs,tiny=regions(maximum.point(lambda v:255 if v>40 else 0),*size)
    assert sum(z['pixels'] for z in rs)+tiny['pixels']==count
    for z in rs:z.update(percentOfFrame=100*z['pixels']/total,percentOfBoundingBox=100*z['pixels']/(z['w']*z['h']))
    metric={'state':ref_id,'mode':mode,'tier':'structural','viewport':list(size),'comparedPixels':total,'masks':[],'maskedPixels':0,
            'exactNonidenticalRGBPixels':raw,'exactNonidenticalRGBPercent':100*raw/total,'maxChannelDifferenceGreaterThan':40,
            'differingPixelsAtExistingMenuThreshold':count,'percentAtExistingMenuThreshold':100*count/total,'rawDifferenceBounds':maximum.getbbox(),
            'regionsAtExistingMenuThreshold':rs,'tinyRegionAccounting':tiny,'existingTolerancePercentUnchanged':5,
            'method':'Existing full RGB ImageChops, strict max-channel>40, four-neighbour regions. Full frame, no masks/crop/align/resize;4x display only.',
            'disposition':'Pixel drift advisory at structural tier, not an acceptance percentage or automatic pass/fail.'}
    dump(dest/'metric.json',metric)
    rp={p['key']:(i,p) for i,p in enumerate(rb['parts'])};ap={p['key']:(i,p) for i,p in enumerate(ab['parts'])}
    mapping={k:('strip-fullscreen' if k=='strip-exitvr' else k) for k in rp};rows=[]
    def row(key,prop,rv,av,tol,ri,ai,status=None,note='',derivation='identity'):
        if status is None:
            if rv is None or av is None:status='UNKNOWN'
            elif tol=='length/radius ±1px':status='PASS' if numeric_close(rv,av) else 'FAIL'
            elif tol=='exact color':status='PASS' if rv==av else 'FAIL'
            else:status='PASS' if rv==av else 'DIFFERENT'
        rows.append({'part':key,'property':prop,'reference':rv if rv is not None else 'UNKNOWN','actual':av if av is not None else 'UNKNOWN',
                     'tolerance':tol,'status':status,'note':note,'derivation':derivation,
                     'referenceSource':'reference-observation.json#'+ri,'actualSource':'actual-observation.json#'+ai})
    for key,(ri,p) in rp.items():
        ak=mapping[key];rr=f'/observation/parts/{ri}'
        if ak not in ap:
            row(key,'presence',True,False,'structure',rr,'/before/parts',status='FAIL',derivation='presence',note='No semantic counterpart; never omitted.');continue
        ai,q=ap[ak];ar=f'/before/parts/{ai}'
        row(key,'semantic mapping',key,ak,'semantic action',rr+'/key',ar+'/key',status='PASS',note='Same Exit VR semantic action under different key; no pixel alignment.' if key!=ak else '')
        for prop in ['x','y','w','h']:row(key,prop,p.get(prop),q.get(prop),'length/radius ±1px',rr+'/'+prop,ar+'/'+prop,note='Native layout units, not projected pixels.')
        for prop in ['kind','depth','shown','want','canvasSize','plateSize','canvas','fontAvailability']:
            soon=key in ['opt-oneHanded','opt-seated'] and prop=='fontAvailability' and p.get(prop)!=q.get(prop)
            row(key,prop,p.get(prop),q.get(prop),'observed equality',rr+'/'+prop if prop in p else rr,ar+'/'+prop if prop in q else ar,
                status='APPROVED-DELTA' if soon else None,note='Existing C4 Coming soon approval adds15px font; unrelated to Pause-only revision2.' if soon else 'Unobserved depth stays UNKNOWN.')
        po,qo=p['drawing']['operations'],q['drawing']['operations']
        for op in ['roundRect','fill','stroke','fillRect','strokeRect','strokeText']:
            pp=[(i,o) for i,o in enumerate(po) if o['operation']==op];qq=[(i,o) for i,o in enumerate(qo) if o['operation']==op]
            limit=min(len(pp),len(qq))
            if key=='account-chip' and op in ['fill','stroke']:limit=min(limit,1) # Common shell; score circle is mapped separately by its text role, not avatar occurrence.
            for j,((pi,u),(qi,v)) in enumerate(zip(pp[:limit],qq[:limit])):
                fields=['args'] if op=='roundRect' else ['fill'] if op in ['fill','fillRect'] else ['stroke','lineWidth']
                for field in fields:row(key,f'{op}[{j}].{field}',u.get(field),v.get(field),'length/radius ±1px' if field in ['args','lineWidth'] else 'exact color',rr+f'/drawing/operations/{pi}/{field}',ar+f'/drawing/operations/{qi}/{field}',note='Same-operation occurrence; account fill/stroke limited to common shell, score circle separately mapped. No mesh/material inference.')
            if len(pp)!=len(qq):row(key,op+' operation count',len(pp),len(qq),'observed paint history',rr+'/drawing/operations',ar+'/drawing/operations',status='RESIDUAL',derivation='op-count:'+op,note='Retained operation history difference, not automatic missing geometry; dynamic avatars/week data separately filed.')
        pt=[(i,o) for i,o in enumerate(po) if o['operation']=='fillText'];qt=[(i,o) for i,o in enumerate(qo) if o['operation']=='fillText']
        if key.startswith('foryou-'):
            def records(items):return [{'text':o['args'][0],'font':o['font'],'fill':o['fill'],'position':o['args'][1:]} for _,o in items]
            row(key,'text records',records(pt),records(qt),'dynamic content and wrapping',rr+'/drawing/operations',ar+'/drawing/operations',status='RESIDUAL',derivation='text-records',note='Live catalog titles/art, empty category subtitle and content-dependent wrap retained; no mock strings or misleading raw-index pairing.')
            for field in ['font','fill']:row(key,'text '+field+' values',sorted({o[field] for _,o in pt}),sorted({o[field] for _,o in qt}),'font family/size' if field=='font' else 'exact color',rr+'/drawing/operations',ar+'/drawing/operations',derivation='text-set:'+field)
        else:
            if key=='account-chip':
                assert len(pt)==len(qt)==10 # handle/tier/score-slot/Mon..Sun, with real unknown data blank.
                pi,qi=pt[2][0],qt[2][0]
                assert po[pi-2]['operation']==qo[qi-2]['operation']=='fill' and po[pi-1]['operation']==qo[qi-1]['operation']=='stroke'
                for offset,field in [(-2,'fill'),(-1,'stroke'),(-1,'lineWidth')]:
                    row(key,'score circle '+field,po[pi+offset][field],qo[qi+offset][field],'length/radius ±1px' if field=='lineWidth' else 'exact color',rr+f'/drawing/operations/{pi+offset}/{field}',ar+f'/drawing/operations/{qi+offset}/{field}',note='Circle around the score text slot, NOT reference-avatar stroke versus actual-score stroke. Placeholder avatar/week paints remain separately recorded, not equal-color asserted.')
            for j,(pi,u) in enumerate(pt):
                match=qt[j] if key in ['daily','account-chip'] and j<len(qt) else next(((qi,v) for qi,v in qt if v['args'][0]==u['args'][0]),None)
                if match is None:
                    row(key,f'text[{j}] presence',u['args'][0],None,'structure',rr+f'/drawing/operations/{pi}/args/0',ar+'/drawing/operations',status='UNKNOWN');continue
                qi,v=match
                for field in ['font','fill']:row(key,f'text[{j}].{field}',u[field],v[field],'font family/size' if field=='font' else 'exact color',rr+f'/drawing/operations/{pi}/{field}',ar+f'/drawing/operations/{qi}/{field}')
                soon=key in ['opt-oneHanded','opt-seated'] and u['args'][1:]!=v['args'][1:]
                row(key,f'text[{j}].position',u['args'][1:],v['args'][1:],'length/radius ±1px',rr+f'/drawing/operations/{pi}/args',ar+f'/drawing/operations/{qi}/args',status='APPROVED-DELTA' if soon else None,derivation='text-position',note='Approved disabled Coming soon label y48→36.' if soon else '')
                row(key,f'text[{j}].content',u['args'][0],v['args'][0],'dynamic content; stable labels exact',rr+f'/drawing/operations/{pi}/args/0',ar+f'/drawing/operations/{qi}/args/0',status='PASS' if u['args'][0]==v['args'][0] else 'RESIDUAL',note='Actual FixtureFree/FixtureDev2 and unknown score remain real, not mocktidal_fox/54.' if key=='account-chip' else 'Live content never replaced by mock values.')
            if key in ['opt-oneHanded','opt-seated']:
                qi,v=next((i,o) for i,o in qt if o['args'][0]=='Coming soon')
                row(key,'Coming soon subtitle',None,v,'existing C4 approved delta',rr+'/drawing/operations',ar+f'/drawing/operations/{qi}',status='APPROVED-DELTA',note='Visible disabled row,15px Aqua Sans subtitle; not Pause availability revision2.')
        for prop,note in [('selected rendered fallback','Loaded/requested fonts cannot identify selected rendered fallback.'),('native meshRadius / supplierClosure','Private supplier/radius and gradient stops unmeasured; no inference from pixels.'),('public native materials','Actual public material rows retained; corresponding reference measurement unavailable.')]:
            row(key,prop,None,q.get('materials') if prop=='public native materials' else None,'UNKNOWN observation',rr,ar+'/materials',status='UNKNOWN',note=note)
    for key,(ai,q) in ap.items():
        if key not in mapping.values():
            row(key,'presence',False,True,'actual-only structure','/observation/parts',f'/before/parts/{ai}',status='RESIDUAL',derivation='presence',note='Existing approved Friends feature; absent from frozen Home anchor, not missing/reordered required controls.')
            for prop in ['x','y','w','h','drawing','materials']:row(key,prop,None,q.get(prop),'reference absent','/observation/parts',f'/before/parts/{ai}/{prop}',status='UNKNOWN')
    row('runtimeTokens','supplier tokens',None,ab['runtimeTokens'],'reference supplier unavailable','/observation/runtimePalette','/before/runtimeTokens',status='UNKNOWN',note='Actual supplier values are not automatically painted-color parity.')
    dump(dest/'token-parity.json',rows)
    fmt=lambda v:json.dumps(v,ensure_ascii=False).replace('|','\\|').replace('\n',' ')
    md=['# Token parity — '+case,'','Property PASS is not acceptance. Native lengths/radii±1px, asserted colors exact. Actual JSON pointers/derivations retained. UNKNOWN never passes. Dynamic server values not forced to mock data.','',
        '|Part|Property|Reference|Actual|Tolerance|Result|Sources / note|','|---|---|---|---|---|---|---|']
    for z in rows:md.append('|'+ '|'.join([z['part'],z['property'],fmt(z['reference']),fmt(z['actual']),z['tolerance'],z['status'],z['referenceSource']+' ; '+z['actualSource']+' ; '+z['note']])+'|')
    (dest/'token-parity.md').write_text('\n'.join(md)+'\n')
    geometry=[];paints=[];actions=[]
    for side,b,prefix,name in [('reference',rb,'/observation','reference-observation.json'),('actual',ab,'/before','actual-observation.json')]:
        for i,p in enumerate(b['parts']):
            for k,v in p.items():
                if k in ['x','y','w','h','depth','canvasSize','plateSize','canvas']:geometry.append({'side':side,'part':p['key'],'property':k,'value':v,'source':name+'#'+prefix+f'/parts/{i}/{k}'})
            for j,o in enumerate(p['drawing']['operations']):
                for k,v in o.items():paints.append({'side':side,'part':p['key'],'operation':o['operation'],'field':k,'value':v,'source':name+'#'+prefix+f'/parts/{i}/drawing/operations/{j}/{k}'})
    for i,p in enumerate(ab['parts']):
        j,q=next((j,q) for j,q in enumerate(probe['parts']) if q['key']==p['key'])
        assert all(p[k]==q[k] for k in ['x','y','w','h'])
        actions.append({'part':p['key'],'observationSource':f'actual-observation.json#/before/parts/{i}/key',
                        'nativeSource':f'actual-native-run.json#/probes/{ni}/parts/{j}','native':q,
                        'note':'Snapshot checkpoint before later free downgrade; locked is distinct from disabled. No exact runtime click claim from presence alone.'})
    dump(dest/'native-geometry.json',geometry);dump(dest/'paint-inventory.json',paints);dump(dest/'action-bindings.json',actions)
    residuals=[
      {'classification':'resolved old structural defect / legitimate live data and accepted placeholder',
       'description':'Account summary is now320x130 at(1390,96), with handle/tier/score-circle/text-slot/Mon–Sun roles and original20/14/22/11px fonts/positions. Actual FixtureFree/Free or FixtureDev2/Premium is not mock tidal_fox. Score text is blank and no weekday completion marks are painted: actual score/week facts are not observed here, not asserted0 or copied54/mock streak. These missing data values do not erase the restored role geometry. Generic person avatar differs from prototype colored placeholder; accepted avatar placeholders are explicit in original contract. Paint count differences11→4fills/7→2strokes are retained. Score-circle paint is matched by role, not mistaken for the reference-avatar stroke. No claim of final avatar art or complete profile-data integration.',
       'sources':['native-geometry.json:account-chip','token-parity.json:account-chip','paint-inventory.json:account-chip','actual.png','reference.png','active plan UI Fidelity rules:accepted placeholder avatars;dynamic content']},
      {'classification':'below tier / non-atomic native world and capture context',
       'description':f'World/water/glass animation and reticle/progress appearance remain live. CSS freeze/fonts-ready do not freeze native shaders or world phase. Before/after bracket is{ae["sampledAt"]-ab["sampledAt"]}ms with{len(bracket_deltas(ab["parts"],ae["parts"]))}exact part-field changes. Stable IDs/hash/bracket are not an atomic GPU-frame guarantee. No mask/crop/alignment/resize/tolerance change; no cause inferred from a single frame.',
       'sources':['pair-context.json:sampleSpanMilliseconds/beforeAfterPartDeltas','actual-observation.json#/binding','actual-observation.json#/before/cssFreeze','actual-observation.json#/before/nativeAnimationFreeze','actual.png','reference.png']},
      {'classification':'unmeasured material / projection supplier / fallback UNKNOWN',
       'description':'Requested loaded Aqua Sans/font checks are observed, but selected rendered fallback remains UNKNOWN. Null action depth, private native mesh radii/gradient stops/material supplier closure and absent reference material measurements stay UNKNOWN. Actual public shader/supplier rows and complete Canvas paints are retained, not treated as exact material parity or filled from source defaults. Internal unobserved arc geometry is not inferred from the score-circle pixels.',
       'sources':['token-parity.json:UNKNOWN rows','native-geometry.json','paint-inventory.json','actual-observation.json#/before/runtimeTokens']},
      {'classification':'prototype-only N/A / pixels retained',
       'description':'Prototype Test mode badge and mockup/fake-data footer are not athlete product requirements under original plan. Original reference pixels remain in full unmasked image/diff. No production debug badge or mock values imported.',
       'sources':['reference.png','metric.json:masks/maskedPixels','active plan lines338-339']}
    ]
    if home:
        residuals += [
          {'classification':'below tier / real catalog and dynamic wrapping',
           'description':'Actual Rock Arena/four songs/cover plus Linkin Park/Mega Man/Game Grumps and real covers replace mock Morning Mix/20songs/63min/Lagoon Drive/Cloud Steps/Night Lights. Duration tail and recommendation/category subtitles are empty actual, not fabricated. Game Grumps wraps to two lines where reference Night Lights is one; Linkin Park one where Lagoon Drive is two. Full text/font/fill/position records retained; available20px/14px fonts and colors match. Stable daily semantic line positions match; no arbitrary line-index font mismatch. Three recommendation cards/no new header remain. No missing core selection flow is demonstrated.',
           'sources':['actual.png','reference.png','token-parity.json:daily and foryou-*','actual-observation.json#/before/parts/0/drawing/operations','actual-native-run.json#'+f'/probes/{ni}']},
          {'classification':'existing additional feature / absent frozen-anchor counterpart',
           'description':'Friends block at(1190,585),520x150 is existing approved product feature, absent from frozen Home screenshot. It remains below the three recommendation cards without replacing them or Library/Search/Settings/account. Actual displayed0weekly friend minutes is retained as observed text, not independently certified server analytics. No new design addition/removal proposed by this QA.',
           'sources':['actual.png','actual-observation.json#/before/parts/6','action-bindings.json:home-friends','active repo README:My Music/Friends existing integration']},
          {'classification':'prior exact-color defect resolved / native entitlement state observed',
           'description':'All four Free Premium crowns now paint exact#ffc93c, matching original. Corresponding four native parts are locked=true but disabled=false: intentional-selection Premium guarding is different from an unsupported disabled action. Daily and Library remain unlocked. This is captured state plus actual parent-run rights checks, not source-only palette inference or a new click test; no forced unlock.',
           'sources':['token-parity.json:foryou-*/search crown fill rows','action-bindings.json','actual-native-run.json#'+f'/probes/{ni}/parts','actual-run-metrics.json#/steps']}
        ]
    else:
        residuals += [
          {'classification':'existing approved Coming soon delta / not Pause revision2',
           'description':'One-handed and Seated are visible and natively disabled with Coming soon, per independent C4/Coordinator09:01 approval already in active plan. Same outer geometry; main label baseline48→36 and added15px soft-color subtitle at60/font-availability difference explicit. Original Options PNG/JSON remain revision1. This pre-existing approved delta does not apply Pause-only availability revision2 to Home/Options. Difficulty/Obstacles remain live, not relabelled as future.',
           'sources':['token-parity.json:opt-oneHanded/opt-seated APPROVED-DELTA rows','action-bindings.json','actual.png','reference.png','active plan line382']},
          {'classification':'correct snapshot-state binding / later downgrade is NOT anchor mismatch',
           'description':'Both bracketing observations are signedIn=true/tier=paid/difficulty3 and native labelled paid-options-fixed3 checkpoint is difficulty3. Original anchor genuinely draws Fixed level/Level3/three filled pips. Later final-or-failure native checkpoint is free-downgrade auto/locked state after actual Fixed1–5 and downgrade checks; it does not retroactively make this image free or Auto. No literal mock identity substituted; full parent functional acceptance remains separate.',
           'sources':['actual-observation.json#/before/tier','actual-observation.json#/before/difficulty','actual-observation.json#/after/difficulty','actual-native-run.json#'+f'/probes/{ni}','pair-context.json:laterFinalProbe','actual-run-metrics.json#/steps']}
        ]
    if mode=='flat':
        residuals.append({'classification':'real camera-owned input overlay / cleared Settings',
          'description':f'Two genuine camera-owned wrist markers remain visible far right (by Search edge/empty space on Home, empty space on Options); Settings is clear in these frames. This labelled native probe has camera session{probe["camera"]["session"]}/readyState{probe["camera"]["readyState"]}/{probe["camera"]["poses"]}poses, not generated pose/readiness or a hidden-control click. C4 approved neutral real-video reframe BEFORE capture; offline PNGs/reference/diff were NOT reframed. No inference that all possible poses or targets are unobscured; no erasure/mask or repeat product run.',
          'sources':['actual.png','actual-native-run.json#'+f'/probes/{ni}/camera','pair-context.json:nativeProbe','actual-run-metrics.json#/steps','parent3.29 assignment:approved real neutral camera input']})
    else:
        residuals += [
          {'classification':'below tier / observed XR projection and world/ray differences',
           'description':'Actual menu projects lower than reference despite equal shared native x/y/w/h. Real IWER cubes/world/ray/reticle remain, with different cube phase/ray position; no foreground blade scenario is invented for these menu frames. Ray is near Home middle gap or Options Difficulty. No required control is absent/reordered; real native journey passed. Matched head pose/camera matrices/world phase unmeasured, cause UNKNOWN, physical/both-eye usability not established. No image alignment, mask or pose-source-only PASS.',
           'sources':['actual.png','reference.png','native-geometry.json','actual-observation.json#/before/xrActive','actual-native-run.json#'+f'/probes/{ni}']},
          {'classification':'separate additional native Exit VR footer / below tier',
           'description':'A separate Exit VR footer appears BELOW the menu Fullscreen-keyed Exit VR/Settings strip. It does not replace or overlap required layout controls and is not a missing Options/Home part. Original has only menu strip; extra actual affordance retained in raw diff. Observer covers menu parts, not footer DOM bounds/font/material, which remain UNKNOWN. No claim this capture run clicked footer or needs its removal; no new UI/API proposed.',
           'sources':['actual.png','reference.png','actual-observation.json#/before/parts','action-bindings.json:strip-fullscreen','pair-context.json:nativeProbe']}
        ]
    dump(dest/'residual-deltas.json',residuals)
    context={'state':ref_id,'registeredState':'home-free' if home else 'options-fixed-level','mode':mode,'tier':'structural','designRevision':1,
             'originals':originals,'referenceSource':r['source'],'referenceBundle':r['bundle'],'referenceCaptureHost':r['captureHost'],'actualCaptureHostParentReported':'dgx-spark-a',
             'actualBuildFromMetrics':m['build'],'actualTestRevision':m['test'],'actualProductCommitParentReported':'9d782df1ad20b132663d221213549d869d248293',
             'actualBundleParentReported':'integration-CMNZcwUp.js','actualBundleShaParentReported':'8134397fc8c41c4fe6215168fbfcd8905db8e446a4d4e769252483a35f71dbc5',
             'actualBinding':a['binding'],'beforeAfterPartDeltas':bracket_deltas(ab['parts'],ae['parts']),'sampleSpanMilliseconds':ae['sampledAt']-ab['sampledAt'],
             'actualBeforeContext':{k:v for k,v in ab.items() if k!='parts'},'actualAfterContext':{k:v for k,v in ae.items() if k!='parts'},'referenceContext':{k:v for k,v in rb.items() if k!='parts'},
             'nativeProbe':probe,'nativeProbeSource':f'actual-native-run.json#/probes/{ni}','laterFinalProbe':n['probes'][-1],
             'functionalRunContextOnly':{'passes':sum(s['pass'] for s in m['steps']),'total':len(m['steps']),'pageErrors':m['pageErrors']},
             'pairing':'VALID canonical source/state/tier/viewport/DPR/XR/PNG identity, same-load bracket; not atomic GPU/shader-frame equivalence. Camera/head matrices and fallback unmeasured.',
             'snapshotBinding':'Paid Fixed3 snapshot is BEFORE genuine free downgrade; final global free/auto state is NOT the captured tier/difficulty.' if not home else 'Signed free Home checkpoint; nativeguestfalse plus genuine identity assertions in current run, not mockhandle copied.',
             'cleanupParentReported':'Exact stop07:30:05/independent absence07:31:29/C4 OWNERrelease07:32:05 BEFORE first productanalysis07:33:31. No live resource/token/claim acquired here.',
             'effectiveDesign':'Home/Options original revision1; Pause-only availability revision2 does NOT apply. Existing independent C4 Coming soon approval retained for One-handed/Seated.'}
    dump(dest/'pair-context.json',context)
    failures=[z for z in rows if z['status']=='FAIL']
    result={'case':case,'referenceId':ref_id,'tier':'structural','designRevision':1,'pairing':'VALID','actualPartCount':len(ab['parts']),
            'verdict':'FAIL' if failures else 'GO WITH FOLLOW-UPS — scoped observable structure; not full fidelity PASS',
            'basis':'Demonstrated token/structural failures listed; not advisory pixel percentage.' if failures else 'Registered layout and restored account-summary roles match; dynamic real data/accepted placeholders, approved Coming soon, capture/context and below-tier residuals retained.',
            'rawPixels':raw,'rawPercent':100*raw/total,'threshold40Pixels':count,'threshold40Percent':100*count/total,'regions':len(rs),'tinyRegionAccounting':tiny,
            'propertyRowsNotAcceptanceCounts':len(rows),'propertyStatusesNotAcceptanceCounts':{s:sum(z['status']==s for z in rows) for s in sorted({z['status'] for z in rows})},
            'artifacts':[k for k in ['reference.png','actual.png','diff-raw.png','diff-visual-4x.png','side-by-side.png','reference-actual-diff.png','metric.json','token-parity.md','token-parity.json','native-geometry.json','paint-inventory.json','action-bindings.json','pair-context.json','residual-deltas.json']]}
    dump(dest/'result.json',result);summary.append(result)
dump(OUT/'summary.json',summary);print(json.dumps(summary,indent=2))
