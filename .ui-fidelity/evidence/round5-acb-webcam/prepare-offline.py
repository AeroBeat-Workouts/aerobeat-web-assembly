"""One completed pre-auth framing pair; same c0b-webcam ImageChops/region method.
No runtime access outside the exact returned034538 inputs and original reference.
No capture, network, crop, alignment, resize, mask, tolerance or product edit.
"""
import ast
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image, ImageChops

OUT=Path(__file__).resolve().parent
REPO=OUT.parents[2]
REF=REPO/'.tmp/013-reference-810-1320/04-setup-webcam-framing-flat'
REAL=REPO/'.tmp/integration-e2e/local-20261204-034538'
ACT=REAL/'round5-startup-flat-flow-mouse-webcam-framing'
# Same existing pure region traversal used by c0b-webcam. Never run old writer.
old=REPO/'.ui-fidelity/evidence/round5-a232-first-pairs/prepare-offline.py'
node=next(n for n in ast.parse(old.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=='regions')
ns={}
exec(compile(ast.Module(body=[node],type_ignores=[]),str(old),'exec'),ns)
regions=ns['regions']

def dump(name,value): (OUT/name).write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

paths={'reference.png':REF.with_suffix('.png'),'reference-observation.json':REF.with_suffix('.json'),
       'actual.png':ACT.with_suffix('.png'),'actual-observation.json':ACT.with_suffix('.observation.json'),
       'actual-run-metrics.json':REAL/'metrics.json'}
originals={}
for name,path in paths.items():
    shutil.copyfile(path,OUT/name)
    originals[name]={'originalPath':str(path),'bytes':path.stat().st_size,'sha256':sha(path)}
r=json.loads(paths['reference-observation.json'].read_text());a=json.loads(paths['actual-observation.json'].read_text());m=json.loads(paths['actual-run-metrics.json'].read_text())
rb,ab,ae=r['observation'],a['before'],a['after']
assert r['source']=='810b438a658032a76ecb5c4f4aae176bb31f3aec' and r['bundle']=='index-CCDNW_zl.js'
assert r['id']=='04-setup-webcam-framing' and r['mode']=='flat' and rb['params']=={'step':'framing'}
assert originals['actual.png']['sha256']==a['pngSha256']=='eabe3399b5e3d20791516ff69549028b641abd6c6684f79464c1143989518cff'
assert originals['actual.png']['bytes']==a['pngBytes']
assert m['build']['@aerobeat/web-assembly']=='acb9a13a' and m['test']=='dac2f22e'
assert rb['viewport']==ab['viewport']==ae['viewport']=={'width':1600,'height':1000,'dpr':1}
assert rb['route']==ab['route']==ae['route']=='setup-webcam'
assert not ab['signedIn'] and not ae['signedIn'] and ab['tier'] is None and ae['tier'] is None
assert rb['xrActive']==ab['xrActive']==ae['xrActive']==False
x,y=Image.open(paths['reference.png']).convert('RGB'),Image.open(paths['actual.png']).convert('RGB')
assert x.size==y.size==(1600,1000)
d=ImageChops.difference(x,y);b=d.split();maximum=ImageChops.lighter(ImageChops.lighter(b[0],b[1]),b[2]);hist=maximum.histogram()
raw,count,total=sum(hist[1:]),sum(hist[41:]),1600000
rs,tiny=regions(maximum.point(lambda v:255 if v>40 else 0),1600,1000)
assert sum(z['pixels'] for z in rs)+tiny['pixels']==count
for z in rs:
    z['percentOfFrame']=100*z['pixels']/total;z['percentOfBoundingBox']=100*z['pixels']/(z['w']*z['h'])
d.save(OUT/'diff-raw.png');visual=d.point(lambda v:min(255,v*4));visual.save(OUT/'diff-visual-4x.png')
pair=Image.new('RGB',(3200,1000));pair.paste(x,(0,0));pair.paste(y,(1600,0));pair.save(OUT/'side-by-side.png')
comp=Image.new('RGB',(4816,1000));comp.paste(x,(0,0));comp.paste(y,(1608,0));comp.paste(visual,(3216,0));comp.save(OUT/'reference-actual-diff.png')
metric={'state':'04-setup-webcam-framing','registeredState':'setup-webcam-framing','mode':'flat','tier':'structural',
        'viewport':[1600,1000],'comparedPixels':total,'maskedPixels':0,'masks':[],
        'exactNonidenticalRGBPixels':raw,'exactNonidenticalRGBPercent':100*raw/total,
        'maxChannelDifferenceGreaterThan':40,'differingPixelsAtExistingMenuThreshold':count,'percentAtExistingMenuThreshold':100*count/total,
        'rawDifferenceBounds':maximum.getbbox(),'regionsAtExistingMenuThreshold':rs,'tinyRegionAccounting':tiny,
        'existingTolerancePercentUnchanged':5,'method':'Original full-frame RGB ImageChops absolute difference, strict max-channel >40, existing four-neighbour traversal; no crop/align/resize/masks.4x display only.',
        'disposition':'Advisory pixel drift under registered structural tier. No pixel PASS or new tolerance.'}
dump('metric.json',metric)
rp={p['key']:(i,p) for i,p in enumerate(rb['parts'])};ap={p['key']:(i,p) for i,p in enumerate(ab['parts'])};rows=[]

def close(u,v):
    if isinstance(u,(int,float)) and isinstance(v,(int,float)):return abs(u-v)<=1
    if isinstance(u,list) and isinstance(v,list) and len(u)==len(v):return all(close(k,l) for k,l in zip(u,v))
    return u==v

def row(key,prop,rv,av,tol,rpath,apath,status=None,note=''):
    if status is None:
        if rv is None or av is None:status='UNKNOWN'
        elif tol=='length/radius ±1px':status='PASS' if close(rv,av) else 'FAIL'
        elif tol=='exact color':status='PASS' if rv==av else 'FAIL'
        else:status='PASS' if rv==av else 'DIFFERENT'
    rows.append({'part':key,'property':prop,'reference':rv if rv is not None else 'UNKNOWN','actual':av if av is not None else 'UNKNOWN',
                 'tolerance':tol,'status':status,'referenceSource':'reference-observation.json#'+rpath,
                 'actualSource':'actual-observation.json#'+apath,'note':note})
for key in sorted(rp.keys()|ap.keys()):
    ri,p=rp.get(key,(None,None));ai,q=ap.get(key,(None,None))
    rr=f'/observation/parts/{ri}' if p else '/observation/parts';ar=f'/before/parts/{ai}' if q else '/before/parts'
    if not p or not q:
        row(key,'presence',bool(p),bool(q),'scope mapping',rr,ar,'N/A' if not q else 'ACTUAL-ONLY',
            'Mock controls explicitly N/A; real Continue is NOT either Mock choice. Full pixels retained.')
        if q:
            for prop in ['x','y','w','h','canvasSize','plateSize','canvas','drawing','materials']:
                row(key,prop,None,q.get(prop),'reference counterpart absent',rr,ar+'/'+prop,'N/A','Actual-only recorded value; no invented counterpart.')
        continue
    for prop in ['x','y','w','h']:
        row(key,prop,p[prop],q[prop],'length/radius ±1px',rr+'/'+prop,ar+'/'+prop,note='Native layout units, not projected image bounds.')
    for prop in ['depth','kind','shown','want','canvasSize','plateSize','canvas','fontAvailability']:
        row(key,prop,p.get(prop),q.get(prop),'observed equality',rr+'/'+prop,ar+'/'+prop,note='Null actual depth UNKNOWN; no inferred replacement.')
    po,qo=p['drawing']['operations'],q['drawing']['operations']
    for i in range(4):
        for field in ['operation','args','fill','stroke','lineWidth']:
            tol='length/radius ±1px' if field in ['args','lineWidth'] else 'exact color' if field in ['fill','stroke'] else 'exact observed value'
            row(key,f'shell.operation[{i}].{field}',po[i].get(field),qo[i].get(field),tol,rr+f'/drawing/operations/{i}/{field}',ar+f'/drawing/operations/{i}/{field}',note='Canvas shell paint/path only; not native glass mesh/material.')
    pt=[(i,o) for i,o in enumerate(po) if o['operation']=='fillText'];qt=[(i,o) for i,o in enumerate(qo) if o['operation']=='fillText']
    for j,((pi,u),(qi,v)) in enumerate(zip(pt,qt)):
        for field in ['font','fill']:
            row(key,f'text[{j}].{field}',u[field],v[field],'font family/size match' if field=='font' else 'exact color',rr+f'/drawing/operations/{pi}/{field}',ar+f'/drawing/operations/{qi}/{field}',note='Requested Canvas font, selected rendered fallback UNKNOWN.' if field=='font' else '')
        row(key,f'text[{j}].position',u['args'][1:],v['args'][1:],'length/radius ±1px',rr+f'/drawing/operations/{pi}/args',ar+f'/drawing/operations/{qi}/args')
        row(key,f'text[{j}].content',u['args'][0],v['args'][0],'dynamic state content',rr+f'/drawing/operations/{pi}/args/0',ar+f'/drawing/operations/{qi}/args/0','PASS' if u['args'][0]==v['args'][0] else 'RESIDUAL','Actual readiness text is not rewritten to reference Step back.')
    if key=='camera-preview':
        pr=[(i,o) for i,o in enumerate(po) if o['operation']=='roundRect'];qr=[(i,o) for i,o in enumerate(qo) if o['operation']=='roundRect']
        for label,(pi,u),(qi,v),status,note in [('video region rectangle/radius',pr[2],qr[2],None,''),('framing guide rectangle/radius',pr[3],qr[-2],None,''),('status pill rectangle/radius',pr[-1],qr[-1],'RESIDUAL','Actual text is longer: x−64/w+128; y/height/radius unchanged; no mask or automatic structural failure from content alone.')]:
            row(key,label,u['args'],v['args'],'length/radius ±1px',rr+f'/drawing/operations/{pi}/args',ar+f'/drawing/operations/{qi}/args',status,note)
        for label,pi,qi,fields in [('preview background',5,5,['fill']),('framing guide stroke',9,8,['stroke','lineWidth']),('status pill fill',11,10,['fill'])]:
            for field in fields:row(key,label+'.'+field,po[pi][field],qo[qi][field],'length/radius ±1px' if field=='lineWidth' else 'exact color',rr+f'/drawing/operations/{pi}/{field}',ar+f'/drawing/operations/{qi}/{field}')
    if key=='back':
        for field in ['stroke','lineWidth']:row(key,'back icon.'+field,po[4][field],qo[4][field],'length/radius ±1px' if field=='lineWidth' else 'exact color',rr+f'/drawing/operations/4/{field}',ar+f'/drawing/operations/4/{field}')
    row(key,'rendered fallback',None,None,'record fallback',rr+'/fontAvailability',ar+'/fontAvailability','UNKNOWN','Loaded/check true does not identify selected rendered fallback family.')
    row(key,'native meshRadius / supplierClosure',None,None,'private unobserved values',rr,ar+'/materials','UNKNOWN','Null/unobserved is not zero; no screenshot inference.')
    for j,mat in enumerate(q.get('materials',{}).get('rows',[])):
        for field,value in mat.items():
            if field in ['entity','parameters']:continue
            row(key,f'material.{mat["entity"]}.{field}',None,value,'reference unobserved',rr,ar+f'/materials/rows/{j}/{field}','UNKNOWN','Actual public observation retained, no reference parity proof.')
        for field,value in mat['parameters'].items():
            row(key,f'material.{mat["entity"]}.parameters.{field}',None,value,'reference unobserved',rr,ar+f'/materials/rows/{j}/parameters/{field}','UNKNOWN','Missing/unsupported remains UNKNOWN, not inferred.')
for prop,value in ab['runtimeTokens'].items():
    row('runtimeTokens',prop,None,value,'reference supplier unavailable','/observation/runtimePalette','/before/runtimeTokens/'+prop,'UNKNOWN','Actual supplier is not evidence every token was painted. Paint compared separately.')
dump('token-parity.json',rows)
def fmt(v):return json.dumps(v,ensure_ascii=False).replace('|','\\|').replace('\n',' ')
lines=['# Per-token parity — acb flat webcam framing','','Real JSON Pointer sources are retained for every property. PASS is property-only, never an acceptance count. UNKNOWN is not PASS. Canvas paint/history is not an isolated GPU frame; no pixels used as token proof.','',
       '|Part|Property|Reference|Actual|Tolerance|Result|Sources / limitation|','|---|---|---|---|---|---|---|']
for z in rows:lines.append('|'+ '|'.join([z['part'],z['property'],fmt(z['reference']),fmt(z['actual']),z['tolerance'],z['status'],z['referenceSource']+' ; '+z['actualSource']+' ; '+z['note']])+'|')
(OUT/'token-parity.md').write_text('\n'.join(lines)+'\n')
def deltas(u,v,path=''):
    if isinstance(u,dict) and isinstance(v,dict):return [z for k in sorted(u.keys()|v.keys()) for z in deltas(u.get(k),v.get(k),path+'/'+k)]
    if isinstance(u,list) and isinstance(v,list) and len(u)==len(v):return [z for i,(j,k) in enumerate(zip(u,v)) for z in deltas(j,k,path+'/'+str(i))]
    return [] if u==v else [{'path':path,'before':u,'after':v}]
context={'registeredState':'setup-webcam-framing','referenceId':r['id'],'mode':'flat','tier':'structural','originals':originals,
         'referenceSource':r['source'],'referenceBundle':r['bundle'],'referenceCaptureHost':r['captureHost'],'referenceContext':{k:v for k,v in rb.items() if k!='parts'},
         'actualBuildFromMetrics':m['build'],'actualTestRevision':m['test'],'actualProductFullCommit':'UNKNOWN: runtime metrics supply only acb9a13a; no expanded commit inferred',
         'actualBundle':'UNKNOWN: not identified by supplied screenshot observation/run metrics','actualCaptureHostParentReported':'dgx-spark-a','actualBinding':a['binding'],
         'actualBeforeContext':{k:v for k,v in ab.items() if k!='parts'},'actualAfterContext':{k:v for k,v in ae.items() if k!='parts'},
         'sampleSpanMilliseconds':ae['sampledAt']-ab['sampledAt'],'beforeAfterPartDeltas':deltas(ab['parts'],ae['parts']),
         'pairingValidity':'VALID bound flat pre-auth framing location; actual video/CV/readiness content differs from mock. Not same camera-content state, free-account, VR or atomic GPU frame proof.',
         'startupRunContextOnly':{'journey':m['journeys'],'passes':sum(z['pass'] for z in m['steps']),'total':len(m['steps']),'seconds':m['journeySeconds'],'pageErrors':m['pageErrors']},
         'parentReportedResourceBoundary':'All completed034538 compute returned22:50:38 before analysis22:50:56. No later/current runtime inputs read.'}
dump('pair-context.json',context)
result={'scope':'ONE pre-auth flat setup-webcam-framing anchor, not complete setup/account row','pairing':'VALID',
        'scopedDisposition':'GO WITH FOLLOW-UPS for measured shared structural layout only; not an unqualified fidelity PASS',
        'fullRequiredRowAcceptance':'NOT CLAIMED / PARTIAL; parent owns remaining states and tracker',
        'basis':'Compare observable shared heading/preview/Back layout and Canvas styles. Record state-content, real Continue/Mock, animation and UNKNOWN material/fallback residuals. No inferred private-token pass.',
        'measuredPropertyStatusesNotAcceptanceCounts':{s:sum(z['status']==s for z in rows) for s in sorted({z['status'] for z in rows})},
        'rawPixels':raw,'rawPercent':100*raw/total,'threshold40Pixels':count,'threshold40Percent':100*count/total,'regions':len(rs),'tinyRegionAccounting':tiny,
        'artifacts':['token-parity.md','token-parity.json','metric.json','pair-context.json','residual-deltas.json','diff-raw.png','diff-visual-4x.png','side-by-side.png','reference-actual-diff.png']}
# A newly measured shared geometry/color failure cannot silently keep the old scoped disposition.
if any(z['status'] in ['FAIL','DIFFERENT'] for z in rows):result['scopedDisposition']='FAIL/needs disposition: measured shared property mismatch; inspect token table, no forced match.'
dump('result.json',result)
print(json.dumps(result,indent=2))
