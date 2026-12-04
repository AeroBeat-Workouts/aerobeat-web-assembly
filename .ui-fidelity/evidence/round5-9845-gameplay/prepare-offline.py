"""Two returned VR pairs; existing c0b-primary/a232 ImageChops operations.
Owned output only. No runtime, new matcher, masks/crop/align/resize or source edits.
"""
import ast
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image, ImageChops

OUT=Path(__file__).resolve().parent; REPO=OUT.parents[2]
RUN=REPO/'.tmp/integration-e2e/local-20261204-094604';REF=REPO/'.tmp/013-reference-810-1320'
PIN='810b438a658032a76ecb5c4f4aae176bb31f3aec'
old=REPO/'.ui-fidelity/evidence/round5-a232-first-pairs/prepare-offline.py'
node=next(n for n in ast.parse(old.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=='regions');ns={}
exec(compile(ast.Module(body=[node],type_ignores=[]),str(old),'exec'),ns);regions=ns['regions']
def dump(p,v):p.write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def close(x,y):
    if isinstance(x,(int,float)) and isinstance(y,(int,float)):return abs(x-y)<=1
    if isinstance(x,list) and isinstance(y,list) and len(x)==len(y):return all(close(a,b) for a,b in zip(x,y))
    return x==y
def deltas(x,y,path=''):
    if isinstance(x,dict) and isinstance(y,dict):return [z for k in sorted(x.keys()|y.keys()) for z in deltas(x.get(k),y.get(k),path+'/'+k)]
    if isinstance(x,list) and isinstance(y,list) and len(x)==len(y):return [z for i,(a,b) in enumerate(zip(x,y)) for z in deltas(a,b,path+'/'+str(i))]
    return [] if x==y else [{'path':path,'before':x,'after':y}]
summary=[]
for case,refid,label,probe_index in [('between-vr','16-between-stats-a','between-paused',21),('pause-vr','19-pause','paused',22)]:
    dest=OUT/case;dest.mkdir(exist_ok=True)
    paths={'reference.png':REF/(refid+'-vr.png'),'reference-observation.json':REF/(refid+'-vr.json'),
           'actual.png':RUN/('round5-vr-flow-mouse-'+label+'.png'),'actual-observation.json':RUN/('round5-vr-flow-mouse-'+label+'.observation.json'),
           'actual-run-metrics.json':RUN/'metrics.json','actual-native-run.json':RUN/'round5-vr-flow-mouse-native.json'}
    originals={}
    for name,path in paths.items():
        shutil.copyfile(path,dest/name);originals[name]={'originalPath':str(path),'sha256':sha(path),'bytes':path.stat().st_size}
    r=json.loads(paths['reference-observation.json'].read_text());a=json.loads(paths['actual-observation.json'].read_text());m=json.loads(paths['actual-run-metrics.json'].read_text());n=json.loads(paths['actual-native-run.json'].read_text())
    rb,ab,ae=r['observation'],a['before'],a['after'];probe=n['probes'][probe_index]
    assert r['source']==PIN and r['bundle']=='index-CCDNW_zl.js' and r['id']==refid and r['mode']=='vr'
    assert sha(paths['actual.png'])==a['pngSha256'] and originals['actual.png']['bytes']==a['pngBytes']
    assert rb['viewport']==ab['viewport']==ae['viewport']=={'width':1280,'height':800,'dpr':1}
    assert rb['xrActive'] and ab['xrActive'] and ae['xrActive'] and not ab['signedIn'] and not ae['signedIn']
    assert all(a['binding'][k] for k in ['sameLoad','sameKit','sameMenu','sameRoute','samePartIds'])
    assert ab['timeOrigin']==ae['timeOrigin'] and probe['label']==label and probe['session']=='paused_manual' and probe['xr']
    assert ab['route']==ae['route']==probe['route']==('between' if label=='between-paused' else None)
    assert m['build']['@aerobeat/web-assembly']=='9845aab5' and m['test']=='1e24c269'
    x,y=Image.open(paths['reference.png']).convert('RGB'),Image.open(paths['actual.png']).convert('RGB');assert x.size==y.size==(1280,800)
    d=ImageChops.difference(x,y);b=d.split();maximum=ImageChops.lighter(ImageChops.lighter(b[0],b[1]),b[2]);h=maximum.histogram();raw,count,total=sum(h[1:]),sum(h[41:]),1280*800
    d.save(dest/'diff-raw.png');visual=d.point(lambda v:min(255,v*4));visual.save(dest/'diff-visual-4x.png')
    pair=Image.new('RGB',(2560,800));pair.paste(x,(0,0));pair.paste(y,(1280,0));pair.save(dest/'side-by-side.png')
    comp=Image.new('RGB',(3856,800));comp.paste(x,(0,0));comp.paste(y,(1288,0));comp.paste(visual,(2576,0));comp.save(dest/'reference-actual-diff.png')
    rs,tiny=regions(maximum.point(lambda v:255 if v>40 else 0),1280,800)
    assert sum(z['pixels'] for z in rs)+tiny['pixels']==count
    for z in rs:z['percentOfFrame']=100*z['pixels']/total;z['percentOfBoundingBox']=100*z['pixels']/(z['w']*z['h'])
    metric={'state':refid,'mode':'vr','tier':'structural','viewport':[1280,800],'comparedPixels':total,'maskedPixels':0,'masks':[],
            'exactNonidenticalRGBPixels':raw,'exactNonidenticalRGBPercent':100*raw/total,'maxChannelDifferenceGreaterThan':40,
            'differingPixelsAtExistingMenuThreshold':count,'percentAtExistingMenuThreshold':100*count/total,'existingTolerancePercentUnchanged':5,
            'rawDifferenceBounds':maximum.getbbox(),'regionsAtExistingMenuThreshold':rs,'tinyRegionAccounting':tiny,
            'method':'Unchanged c0b-primary full-frame RGB ImageChops, strict max channel>40, historical four-neighbour regions. Tiny regions omitted from list only.4x display only.',
            'disposition':'Advisory pixel drift at structural tier. No masks/crop/align/resize or pixel PASS; projected pose/world phase not matched.'}
    dump(dest/'metric.json',metric)
    rp={p['key'] if p['key'] is not None else 'unkeyed-range@'+str(i):(i,p) for i,p in enumerate(rb['parts'])};ap={p['key']:(i,p) for i,p in enumerate(ab['parts'])}
    rows=[];geometry=[];paint=[]
    def row(key,prop,rv,av,tol,rr,ar,status=None,note='',derive='exact'):
        if status is None:
            if rv is None or av is None:status='UNKNOWN'
            elif tol=='length/radius ±1px':status='PASS' if close(rv,av) else 'FAIL'
            elif tol=='exact color':status='PASS' if rv==av else 'FAIL'
            else:status='PASS' if rv==av else 'DIFFERENT'
        rows.append({'part':key,'property':prop,'reference':rv if rv is not None else 'UNKNOWN','actual':av if av is not None else 'UNKNOWN',
                     'tolerance':tol,'status':status,'referenceSource':'reference-observation.json#'+rr,'actualSource':'actual-observation.json#'+ar,'note':note,'derivation':derive})
    for key,(ri,p) in rp.items():
        rr=f'/observation/parts/{ri}';ai,q=ap.get(key,(None,None));ar=f'/before/parts/{ai}' if q else '/before/parts'
        approved=case=='between-vr' and key=='between-next';mock=key=='mock-stats-option'
        conditional=case=='pause-vr' and (key in ['jump-4','pause-up','pause-down'] or key.startswith('unkeyed-range@'))
        row(key,'presence',True,bool(q),'structure',rr,ar,'PASS' if q else 'APPROVED-DELTA' if approved else 'N/A' if mock or conditional else 'FAIL',
            'C4Dec3 10:50: Start Now hidden, native incoming3-count; not new rest/skip.' if approved else 'Prototype Mock tool N/A.' if mock else 'Reference fifth song/pagination is content-conditional (20 mock songs versus4 real); no fabricated fifth song or pagination requirement. Missing entire playlist panel remains a blocker.' if conditional else 'No mounted approved menu counterpart; native HUD is not silently mapped to glass controls.' if not q else '',derive='presence')
        geom={'part':key,'referenceIndex':ri,'actualIndex':ai,'reference':{k:p.get(k) for k in ['x','y','w','h','depth','canvasSize','plateSize']},
              'actual':{k:q.get(k) for k in ['x','y','w','h','depth','canvasSize','plateSize']} if q else 'ABSENT approved menu part; native HUD geometry UNKNOWN',
              'status':'MAPPED' if q else 'APPROVED-DELTA' if approved else 'N/A' if mock or conditional else 'MISSING-UI','referenceSource':'reference-observation.json#'+rr,'actualSource':'actual-observation.json#'+ar}
        geometry.append(geom)
        for prop in ['x','y','w','h','depth','kind','shown','want','canvasSize','plateSize','canvas','fontAvailability']:
            row(key,prop,p.get(prop),q.get(prop) if q else 'ABSENT approved menu part','length/radius ±1px' if prop in ['x','y','w','h'] else 'observed equality',rr+'/'+prop,ar+'/'+prop if q else ar,
                status=None if q else 'APPROVED-DELTA' if approved else 'N/A' if mock or conditional else 'MISSING-UI',note='Native layout, not projected bounds. Null depth UNKNOWN.' if q else 'Reference value retained; no actual value invented for stock HUD.',derive='exact' if q else 'missing')
        po=p['drawing']['operations'];qo=q['drawing']['operations'] if q else []
        # Preserve every observed paint/font value with exact source; not all occurrence pairs have a semantic counterpart.
        for side,ops,path in [('reference',po,'reference-observation.json#'+rr),('actual',qo,'actual-observation.json#'+ar)]:
            for i,o in enumerate(ops):
                for f in ['fill','stroke','lineWidth','font']:
                    if f in o:paint.append({'part':key,'side':side,'operationIndex':i,'operation':o['operation'],'property':f,'value':o[f],'source':path+f'/drawing/operations/{i}/{f}','parity':'Observed inventory, not automatic semantic token PASS'})
        if q:
            for i in range(min(4,len(po),len(qo))):
                for f in ['operation','args','fill','stroke','lineWidth']:
                    tol='length/radius ±1px' if f in ['args','lineWidth'] else 'exact color' if f in ['fill','stroke'] else 'observed equality'
                    row(key,f'shell.operation[{i}].{f}',po[i].get(f),qo[i].get(f),tol,rr+f'/drawing/operations/{i}/{f}',ar+f'/drawing/operations/{i}/{f}',note='Observed shell Canvas, not native glass/material closure.')
            pt=[(i,o) for i,o in enumerate(po) if o['operation']=='fillText'];qt=[(i,o) for i,o in enumerate(qo) if o['operation']=='fillText']
            assert len(pt)==len(qt)
            for j,((pi,u),(qi,v)) in enumerate(zip(pt,qt)):
                for f in ['font','fill']:
                    row(key,f'text[{j}].{f}',u[f],v[f],'exact color' if f=='fill' else 'requested family/size match',rr+f'/drawing/operations/{pi}/{f}',ar+f'/drawing/operations/{qi}/{f}',note='Selected rendered fallback UNKNOWN; loaded/check is not selected family.' if f=='font' else '')
                row(key,f'text[{j}].position',u['args'][1:],v['args'][1:],'length/radius ±1px',rr+f'/drawing/operations/{pi}/args',ar+f'/drawing/operations/{qi}/args',derive='text-position')
                changed=u['args'][0]!=v['args'][0]
                delta=key=='between-panel' and j in [3,4,10,12,14,15]
                row(key,f'text[{j}].content',u['args'][0],v['args'][0],'dynamic content',rr+f'/drawing/operations/{pi}/args/0',ar+f'/drawing/operations/{qi}/args/0',
                    'APPROVED-DELTA' if changed and delta else 'RESIDUAL' if changed else 'PASS','Native paused countdown=—, Resume restarts genuine3; unknown stats blank/outgoing actual song/footerSong complete. Not fabricated mock values.' if delta else 'Live song/playlist/count metadata need not equal mock strings.')
        else:
            # All missing reference text/paint remains explicit UNKNOWN, not filled with runtime palette suppliers.
            for i,o in enumerate(po):
                if o['operation']=='fillText':
                    for f in ['font','fill','args']:row(key,f'missing.text.operation[{i}].{f}',o[f],None,'unobserved actual native HUD value',rr+f'/drawing/operations/{i}/{f}',ar,'UNKNOWN','Approved role missing; no exact native font/color/position inferred from PNG.',derive='unknown')
        row(key,'native mesh radius / material suppliers',None,q.get('materials') if q else None,'reference private/unobserved','/observation/parts',ar+'/materials' if q else ar,'UNKNOWN','Actual public material rows retained; reference/private suppliers unobserved.',derive='unknown')
        row(key,'rendered fallback',None,None,'record fallback',rr+'/fontAvailability',ar+'/fontAvailability' if q else ar,'UNKNOWN','Loaded fonts do not prove selected rendered fallback.',derive='unknown')
    for prop,value in ab['runtimeTokens'].items():
        row('runtimeTokens',prop,None,value,'reference supplier unavailable','/observation/runtimePalette','/before/runtimeTokens/'+prop,'UNKNOWN','Runtime supplier is NOT proof the native stock HUD used that color/font.',derive='unknown')
    dump(dest/'native-geometry.json',geometry);dump(dest/'paint-inventory.json',paint);dump(dest/'token-parity.json',rows)
    def fmt(v):return json.dumps(v,ensure_ascii=False).replace('|','\\|').replace('\n',' ')
    lines=['# '+refid+' native/token parity','','Missing approved parts are structural failures, not arbitrary token values. UNKNOWN is not PASS. Property counts never acceptance percentages. Geometry is native layout, not projected pixel bounds.','',
           '|Part|Property|Reference|Actual|Tolerance|Result|Sources / limitation|','|---|---|---|---|---|---|---|']
    for z in rows:lines.append('|'+ '|'.join([z['part'],z['property'],fmt(z['reference']),fmt(z['actual']),z['tolerance'],z['status'],z['referenceSource']+' ; '+z['actualSource']+' ; '+z['note']])+'|')
    (dest/'token-parity.md').write_text('\n'.join(lines)+'\n')
    probe_path='/probes/'+str(probe_index)
    context={'originals':originals,'registeredState':'between-stats-a' if case=='between-vr' else 'pause','referenceId':refid,'designRevision':1,'referenceSource':PIN,'referenceBundle':r['bundle'],
             'referenceCaptureHost':r['captureHost'],'actualCaptureHostParentReported':'dgx-spark-a','actualBuildFromMetrics':m['build'],'actualTestRevision':m['test'],
             'actualBinding':a['binding'],'referenceContext':{k:v for k,v in rb.items() if k!='parts'},'actualBeforeContext':{k:v for k,v in ab.items() if k!='parts'},'actualAfterContext':{k:v for k,v in ae.items() if k!='parts'},
             'sampleSpanMilliseconds':ae['sampledAt']-ab['sampledAt'],'beforeAfterPartDeltas':deltas(ab['parts'],ae['parts']),
             'nativeProbe':probe,'nativeProbeSource':'actual-native-run.json#'+probe_path,
             'runContextOnly':{'passed':sum(s['pass'] for s in m['steps']),'total':len(m['steps']),'seconds':m['journeySeconds'],'pageErrors':m['pageErrors']},
             'pairValidity':'VALID genuine XR paused boundary bound to returned PNG/observer; actual route null/empty menu in ordinary Pause is observed missing approved presentation, not blank navigation or assumed reference route.',
             'captureLimits':'No atomic GPU/world-frame promise. Native stock HUD not represented by menu-parts observer; native probe and nonblank screenshot corroborate paused state. Pose/camera matrices, native HUD geometry/font/material values UNKNOWN. CSS/font readiness not native shader freeze.',
             'parentReportedReturn':'C4 ownerrelease53:13.346854/nativeverified53:33/Centercomplete53:44 BEFORE firstread53:47; jobs237/233/236collected. No new runtime action.'}
    dump(dest/'pair-context.json',context)
    status_counts={s:sum(z['status']==s for z in rows) for s in sorted({z['status'] for z in rows})}
    failure=any(z['status'] in ['FAIL','DIFFERENT'] for z in rows)
    result={'case':case,'referenceId':refid,'tier':'structural','pairing':'VALID','verdict':'FAIL' if failure else 'GO WITH FOLLOW-UPS — scoped observable structure, not unqualified fidelity PASS',
            'basis':'Approved ordinary Pause playlist/glass panel, six-button column and audio controls absent; stock native black textual HUD is not their semantic equivalent.' if case=='pause-vr' else 'Shared panel/Resume/Exit observable geometry/fonts/paint match; approved native3-count/hiddenStartNow/blankunknownstats deltas retained. Pose, native materials and full gameplay fidelity remain unproven.',
            'propertyRowsNotAcceptanceCounts':len(rows),'propertyStatusesNotAcceptanceCounts':status_counts,'rawPixels':raw,'rawPercent':100*raw/total,'threshold40Pixels':count,'threshold40Percent':100*count/total,'regions':len(rs),'tinyRegionAccounting':tiny,
            'artifacts':['reference.png','actual.png','diff-raw.png','diff-visual-4x.png','side-by-side.png','reference-actual-diff.png','metric.json','token-parity.md','token-parity.json','native-geometry.json','paint-inventory.json','pair-context.json','residual-deltas.json']}
    dump(dest/'result.json',result);summary.append(result)
dump(OUT/'summary.json',summary)
print(json.dumps(summary,indent=2))
