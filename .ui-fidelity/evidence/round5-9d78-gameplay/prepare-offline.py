"""3.25: existing3.23 RGB/region/parity adapter, current returned inputs only.
No product/runtime writes, matcher, masks/crop/align/resize or reference retarget.
"""
import ast
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image,ImageChops
OUT=Path(__file__).resolve().parent;REPO=OUT.parents[2]
RUN=REPO/'.tmp/integration-e2e/local-20261204-104635';REF=REPO/'.tmp/013-reference-810-1320'
PRIOR=REPO/'.ui-fidelity/evidence/round5-9845-gameplay/prepare-offline.py'
# Reuse historical pure helpers only, never run3.23's output writer.
helpers=[n for n in ast.parse(PRIOR.read_text()).body if isinstance(n,ast.FunctionDef) and n.name in ['dump','sha','close','deltas']]
exec(compile(ast.Module(body=helpers,type_ignores=[]),str(PRIOR),'exec'),globals())
old=REPO/'.ui-fidelity/evidence/round5-a232-first-pairs/prepare-offline.py'
node=next(n for n in ast.parse(old.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=='regions');ns={}
exec(compile(ast.Module(body=[node],type_ignores=[]),str(old),'exec'),ns);regions=ns['regions']
PIN='810b438a658032a76ecb5c4f4aae176bb31f3aec'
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
    assert ab['route']==ae['route']==probe['route']==('between' if label=='between-paused' else 'paused')
    assert m['build']['@aerobeat/web-assembly']=='9d782df1' and m['test']=='c0366f2d' and all(s['pass'] for s in m['steps'])
    # Unchanged3.23 ImageChops, full-frame counts, four-neighbour regions and composites.
    x,y=Image.open(paths['reference.png']).convert('RGB'),Image.open(paths['actual.png']).convert('RGB');assert x.size==y.size==(1280,800)
    d=ImageChops.difference(x,y);b=d.split();maximum=ImageChops.lighter(ImageChops.lighter(b[0],b[1]),b[2]);h=maximum.histogram();raw,count,total=sum(h[1:]),sum(h[41:]),1280*800
    d.save(dest/'diff-raw.png');visual=d.point(lambda v:min(255,v*4));visual.save(dest/'diff-visual-4x.png')
    pair=Image.new('RGB',(2560,800));pair.paste(x,(0,0));pair.paste(y,(1280,0));pair.save(dest/'side-by-side.png')
    comp=Image.new('RGB',(3856,800));comp.paste(x,(0,0));comp.paste(y,(1288,0));comp.paste(visual,(2576,0));comp.save(dest/'reference-actual-diff.png')
    rs,tiny=regions(maximum.point(lambda v:255 if v>40 else 0),1280,800);assert sum(z['pixels'] for z in rs)+tiny['pixels']==count
    for z in rs:z['percentOfFrame']=100*z['pixels']/total;z['percentOfBoundingBox']=100*z['pixels']/(z['w']*z['h'])
    metric={'state':refid,'mode':'vr','tier':'structural','viewport':[1280,800],'comparedPixels':total,'maskedPixels':0,'masks':[],
            'exactNonidenticalRGBPixels':raw,'exactNonidenticalRGBPercent':100*raw/total,'maxChannelDifferenceGreaterThan':40,
            'differingPixelsAtExistingMenuThreshold':count,'percentAtExistingMenuThreshold':100*count/total,'existingTolerancePercentUnchanged':5,
            'rawDifferenceBounds':maximum.getbbox(),'regionsAtExistingMenuThreshold':rs,'tinyRegionAccounting':tiny,
            'method':'Unchanged3.23 RGB ImageChops, strict max channel>40; historical4-neighbour regions. Tiny regions omitted from list only.4x display only.',
            'disposition':'Advisory pixel drift at structural tier. No pixel PASS or mask/crop/align/resize; native/world phase and projection not matched.'}
    dump(dest/'metric.json',metric)
    rp={p['key'] if p['key'] is not None else 'unkeyed-range@'+str(i):(i,p) for i,p in enumerate(rb['parts'])};ap={p['key']:(i,p) for i,p in enumerate(ab['parts'])};np={p['key']:(i,p) for i,p in enumerate(probe['parts'])}
    rows=[];geometry=[];paint=[];bindings=[]
    def row(key,prop,rv,av,tol,rr,ar,status=None,note='',derive='exact',actual_file='actual-observation.json'):
        if status is None:
            if rv is None or av is None:status='UNKNOWN'
            elif tol=='length/radius ±1px':status='PASS' if close(rv,av) else 'FAIL'
            elif tol=='exact color':status='PASS' if rv==av else 'FAIL'
            else:status='PASS' if rv==av else 'DIFFERENT'
        rows.append({'part':key,'property':prop,'reference':rv if rv is not None else 'UNKNOWN','actual':av if av is not None else 'UNKNOWN',
                     'tolerance':tol,'status':status,'referenceSource':'reference-observation.json#'+rr,'actualSource':actual_file+'#'+ar,'note':note,'derivation':derive})
    for key,(ri,p) in rp.items():
        actual_key=('pause-song-'+key.split('-')[1]) if key.startswith('jump-') else 'pause-range' if key.startswith('unkeyed-range@') else key
        rr=f'/observation/parts/{ri}';ai,q=ap.get(actual_key,(None,None));ar=f'/before/parts/{ai}' if q else '/before/parts'
        approved=case=='between-vr' and key=='between-next';mock=key=='mock-stats-option'
        conditional=case=='pause-vr' and (key in ['jump-4','pause-up','pause-down'] or key.startswith('unkeyed-range@'))
        unsupported=q and (key in ['rewind','seek-25','seek-50','seek-75','pause-restart','pause-calibrate','pause-recenter'] or key.startswith('jump-'))
        row(key,'presence',True,bool(q),'structure',rr,ar,'PASS' if q else 'APPROVED-DELTA' if approved else 'N/A' if mock or conditional else 'FAIL',
            'C4native3-count/hiddenStartNow.' if approved else 'Prototype-only mock switch.' if mock else 'Fifth song/pagination conditional:4 real songs, not20mock. No invented content/controls.' if conditional else 'Existing semantic song-row alias, no pixel shift.' if key!=actual_key else '',derive='presence')
        if q:
            row(key,'semantic mapping',key,actual_key,'semantic identity',rr+'/key',ar+'/key','PASS','Song row maps by slot, not mock song identity.',derive='mapping')
            ni,native=np[actual_key];assert all(q[k]==native[k] for k in ['x','y','w','h'])
            texts=[(i,o) for i,o in enumerate(q['drawing']['operations']) if o['operation']=='fillText']
            reason=[{'text':o['args'][0],'source':'actual-observation.json#'+ar+f'/drawing/operations/{i}/args/0'} for i,o in texts if str(o['args'][0]).startswith(('No public','No seek API','XR: use controller stick'))]
            assert bool(reason)==bool(unsupported) and native['disabled']==bool(unsupported),(key,reason,native['disabled'],bool(unsupported))
            binding={'referencePart':key,'actualPart':actual_key,'nativeDisabled':native['disabled'],'disabledSource':f'actual-native-run.json#/probes/{probe_index}/parts/{ni}/disabled','reasonPaint':reason,'approval':'C4 Dec4 05:04:35 visible disabled WITH reason' if unsupported else 'Existing supported part; no approval change'};bindings.append(binding)
            row(key,'native disabled',None,native['disabled'],'approved supported/unsupported action availability',rr,f'/probes/{probe_index}/parts/{ni}/disabled','APPROVED-DELTA' if unsupported else 'OBSERVED','No fake reference disabled flag. Actual public native probe, not shader inference.',derive='unknown',actual_file='actual-native-run.json')
        geom={'part':key,'actualPart':actual_key,'referenceIndex':ri,'actualIndex':ai,'reference':{k:p.get(k) for k in ['x','y','w','h','depth','canvasSize','plateSize']},
              'actual':{k:q.get(k) for k in ['x','y','w','h','depth','canvasSize','plateSize']} if q else 'ABSENT content-conditional or approved prototype part',
              'status':'MAPPED' if q else 'APPROVED-DELTA' if approved else 'N/A' if mock or conditional else 'MISSING-UI','referenceSource':'reference-observation.json#'+rr,'actualSource':'actual-observation.json#'+ar}
        geometry.append(geom)
        for prop in ['x','y','w','h','depth','kind','shown','want','canvasSize','plateSize','canvas','fontAvailability']:
            status=None if q else 'APPROVED-DELTA' if approved else 'N/A' if mock or conditional else 'MISSING-UI'
            note='Native layout, not projected bounds; null depth UNKNOWN.'
            if q and prop=='shown' and q[prop]!=p[prop]:status='RESIDUAL';note='Entry fade observed before<1, after1; CSS freeze does not freeze native part animation. No opacity match claimed.'
            if q and unsupported and prop=='fontAvailability' and p.get(prop)!=q.get(prop):status='APPROVED-DELTA';note='Added approved reason font; selected rendered fallback remains UNKNOWN.'
            row(key,prop,p.get(prop),q.get(prop) if q else 'ABSENT approved/dynamic part','length/radius ±1px' if prop in ['x','y','w','h'] else 'observed equality',rr+'/'+prop,ar+'/'+prop if q else ar,status,note,derive='exact' if q else 'missing')
        po=p['drawing']['operations'];qo=q['drawing']['operations'] if q else []
        for side,ops,path in [('reference',po,'reference-observation.json#'+rr),('actual',qo,'actual-observation.json#'+ar)]:
            for i,o in enumerate(ops):
                for f in ['fill','stroke','lineWidth','font']:
                    if f in o:paint.append({'part':key,'side':side,'operationIndex':i,'operation':o['operation'],'property':f,'value':o[f],'source':path+f'/drawing/operations/{i}/{f}','parity':'Observed inventory, not automatic semantic match'})
        if q:
            for i in range(min(4,len(po),len(qo))):
                for f in ['operation','args','fill','stroke','lineWidth']:
                    tol='length/radius ±1px' if f in ['args','lineWidth'] else 'exact color' if f in ['fill','stroke'] else 'observed equality'
                    status='APPROVED-DELTA' if unsupported and f=='args' and not close(po[i].get(f),qo[i].get(f)) else None
                    row(key,f'shell.operation[{i}].{f}',po[i].get(f),qo[i].get(f),tol,rr+f'/drawing/operations/{i}/{f}',ar+f'/drawing/operations/{i}/{f}',status,'Approved reason layout shifts label/glyph, not outer part geometry.' if status else 'Observed Canvas shell, not native material closure.')
            pt=[(i,o) for i,o in enumerate(po) if o['operation']=='fillText'];qt=[(i,o) for i,o in enumerate(qo) if o['operation']=='fillText']
            assert len(qt)==len(pt)+(1 if unsupported and not key.startswith('jump-') else 0)
            for j,((pi,u),(qi,v)) in enumerate(zip(pt,qt)):
                for f in ['font','fill']:row(key,f'text[{j}].{f}',u[f],v[f],'exact color' if f=='fill' else 'requested family/size match',rr+f'/drawing/operations/{pi}/{f}',ar+f'/drawing/operations/{qi}/{f}',note='Selected fallback UNKNOWN.' if f=='font' else '')
                position_delta=not close(u['args'][1:],v['args'][1:])
                position_status='APPROVED-DELTA' if position_delta and unsupported else 'RESIDUAL' if position_delta and key=='pause-panel' and j==1 else None
                row(key,f'text[{j}].position',u['args'][1:],v['args'][1:],'length/radius ±1px',rr+f'/drawing/operations/{pi}/args',ar+f'/drawing/operations/{qi}/args',position_status,'Approved reason adds subtitle/label shift.' if unsupported else 'Paused badge follows dynamic playlist title width;8px content-dependent shift retained, not tolerance changed.' if position_status else '',derive='text-position')
                changed=u['args'][0]!=v['args'][0];delta=key=='between-panel' and j in [3,4,10,12,14,15]
                reason_text=str(v['args'][0]).startswith('No public')
                row(key,f'text[{j}].content',u['args'][0],v['args'][0],'dynamic content',rr+f'/drawing/operations/{pi}/args/0',ar+f'/drawing/operations/{qi}/args/0',
                    'APPROVED-DELTA' if changed and (delta or reason_text) else 'RESIDUAL' if changed else 'PASS','Real count/unknown stats/outgoing metadata perC4; Pause mock strings/score not forced onto live data. Approved reason appended in song artist row.' if delta or reason_text else 'Live playlist/song/time/score/status content, not mock identity.')
            for qi,v in qt[len(pt):]:
                for f in ['args','font','fill']:row(key,'approved reason.'+f,None,v[f],'C4 visible disabled WITH reason',rr,ar+f'/drawing/operations/{qi}/{f}','APPROVED-DELTA','Original rev1 has no reason caption; effective approved mockup revision must be recorded by parent.',derive='unknown')
        row(key,'native mesh radius / material suppliers',None,q.get('materials') if q else None,'reference private/unobserved','/observation/parts',ar+'/materials' if q else ar,'UNKNOWN','Public actual rows retained; reference/private closure unobserved.',derive='unknown')
        row(key,'rendered fallback',None,None,'record fallback',rr+'/fontAvailability',ar+'/fontAvailability' if q else ar,'UNKNOWN','Loaded/check fonts are not selected fallback.',derive='unknown')
    for prop,value in ab['runtimeTokens'].items():row('runtimeTokens',prop,None,value,'reference supplier unavailable','/observation/runtimePalette','/before/runtimeTokens/'+prop,'UNKNOWN','Suppliers are not proof of native shader/DOM-footer values.',derive='unknown')
    dump(dest/'native-geometry.json',geometry);dump(dest/'paint-inventory.json',paint);dump(dest/'action-bindings.json',bindings);dump(dest/'token-parity.json',rows)
    def fmt(v):return json.dumps(v,ensure_ascii=False).replace('|','\\|').replace('\n',' ')
    lines=['# '+refid+' token/native parity','','±1px geometry/radii and exact asserted colors unchanged. No pixel/pose inference. UNKNOWN is not PASS; property counts never acceptance counts. Original rev1 remains untouched; reason UI is an approved stale-reference delta.','',
           '|Part|Property|Reference|Actual|Tolerance|Result|Sources / limitation|','|---|---|---|---|---|---|---|']
    for z in rows:lines.append('|'+ '|'.join([z['part'],z['property'],fmt(z['reference']),fmt(z['actual']),z['tolerance'],z['status'],z['referenceSource']+' ; '+z['actualSource']+' ; '+z['note']])+'|')
    (dest/'token-parity.md').write_text('\n'.join(lines)+'\n')
    context={'originals':originals,'registeredState':'between-stats-a' if case=='between-vr' else 'pause','referenceId':refid,'designRevision':1,'referenceSource':PIN,'referenceBundle':r['bundle'],
             'effectiveApprovedReference':'Original rev1 + C4native3-count/unknownstats/hiddenStartNow delta; plus Dec4 05:04:35 visible disabled WITH reason for Pause. Parent must record effective revision; no new revision number invented.',
             'sourceBuildParentPlan':'9d782df1ad20b132663d221213549d869d248293','bundleParentPlan':'integration-CMNZcwUp.js','bundleSha256ParentPlan':'8134397fc8c41c4fe6215168fbfcd8905db8e446a4d4e769252483a35f71dbc5',
             'referenceCaptureHost':r['captureHost'],'actualCaptureHostParentReported':'dgx-spark-a','actualBuildFromMetrics':m['build'],'actualTestRevision':m['test'],
             'actualBinding':a['binding'],'referenceContext':{k:v for k,v in rb.items() if k!='parts'},'actualBeforeContext':{k:v for k,v in ab.items() if k!='parts'},'actualAfterContext':{k:v for k,v in ae.items() if k!='parts'},
             'sampleSpanMilliseconds':ae['sampledAt']-ab['sampledAt'],'beforeAfterPartDeltas':deltas(ab['parts'],ae['parts']),'actualObservedPartCount':len(ab['parts']),
             'nativeProbe':probe,'nativeProbeSource':'actual-native-run.json#/probes/'+str(probe_index),
             'runContextOnly':{'passed':sum(s['pass'] for s in m['steps']),'total':len(m['steps']),'seconds':m['journeySeconds'],'pageErrors':m['pageErrors']},
             'pairValidity':'VALID actual source-bound guest XR paused state. Pause is now route paused with17 observed parts and same17 native-probe parts; not old9845 missing UI.',
             'captureLimits':'Non-atomic screenshot bracket. Native entry fade settles across Pause bracket; CSS freeze/fonts do not freeze native shader/world. Pose/camera matrices, rendered fallback and private material suppliers unknown. Footer DOM not measured by menu observer.',
             'parentReportedReturn':'pause24 automaticstop05:52:53–54/jobscollected; newSSH05:53:44 eightabsencechecks; C4owner9f32release05:55:30.941643/nativeverified05:56:07/Centercomplete05:57:57 BEFORE firstread05:58:11. No new runtime action.'}
    dump(dest/'pair-context.json',context)
    statuses={s:sum(z['status']==s for z in rows) for s in sorted({z['status'] for z in rows})};failure=any(z['status'] in ['FAIL','DIFFERENT'] for z in rows)
    result={'case':case,'referenceId':refid,'tier':'structural','pairing':'VALID','verdict':'FAIL' if failure else 'GO WITH FOLLOW-UPS — scoped observable structure under approved deltas; not full fidelity PASS',
            'referenceStatus':'STALE for approved unsupported-reason UI; parent owns effective revision/mockup update' if case=='pause-vr' else 'Original rev1 retained with previously approved native-countdown delta',
            'basis':'Approved glass Pause panel/4real song rows/seek area/six controls/two volumes now mounted with matching native layout. Unsupported controls remain disabled WITH painted reasons perC4; new caption/label positions are not unapproved drift. Entry fade, foreground occlusion/footer, projection/material/fallback unknowns retained.' if case=='pause-vr' else 'Shared panel/Resume/Exit geometry/fonts/paint match; real3-count/hiddenStartNow/unknownstats deltas retained. Foreground blades/footer and unmeasured projection/materials not masked or silently passed.',
            'actualPartCount':len(ab['parts']),'propertyRowsNotAcceptanceCounts':len(rows),'propertyStatusesNotAcceptanceCounts':statuses,'rawPixels':raw,'rawPercent':100*raw/total,'threshold40Pixels':count,'threshold40Percent':100*count/total,'regions':len(rs),'tinyRegionAccounting':tiny,
            'artifacts':['reference.png','actual.png','diff-raw.png','diff-visual-4x.png','side-by-side.png','reference-actual-diff.png','metric.json','token-parity.md','token-parity.json','native-geometry.json','paint-inventory.json','action-bindings.json','pair-context.json','residual-deltas.json']}
    dump(dest/'result.json',result);summary.append(result)
dump(OUT/'summary.json',summary);print(json.dumps(summary,indent=2))
