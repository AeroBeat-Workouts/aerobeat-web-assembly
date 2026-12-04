"""Existing offline binding/pointer/PIL checks adapted to the four current account anchors."""
import hashlib
import json
import subprocess
from pathlib import Path
from PIL import Image,ImageChops
OUT=Path(__file__).resolve().parent
REPO=OUT.parents[2]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ptr(doc,path):
    assert path.startswith('/')
    for k in path[1:].split('/'):
        k=k.replace('~1','/').replace('~0','~');doc=doc[int(k)] if isinstance(doc,list) else doc[k]
    return doc

def derive(value,row):
    d=row['derivation']
    if d=='presence':return any(x.get('key')==row['part'] for x in value) if isinstance(value,list) else bool(value)
    if d=='text-position':return value[1:]
    if d.startswith('op-count:'):return sum(x['operation']==d.split(':',1)[1] for x in value)
    if d.startswith('text-set:'):return sorted({x[d.split(':',1)[1]] for x in value if x['operation']=='fillText'})
    if d=='text-records':return [{'text':o['args'][0],'font':o['font'],'fill':o['fill'],'position':o['args'][1:]} for o in value if o['operation']=='fillText']
    assert d=='identity';return value
bindings=properties=paints=geometry=actions=residuals=crowns=0
results=json.loads((OUT/'summary.json').read_text());assert len(results)==4
for result in results:
    case=result['case'];dest=OUT/case;c=json.loads((dest/'pair-context.json').read_text());metric=json.loads((dest/'metric.json').read_text())
    frozen=json.loads((REPO/'.ui-fidelity/evidence/round5-c0b-primary'/case/'pair-context.json').read_text())['originals']
    for name,info in c['originals'].items():
        assert sha(dest/name)==sha(Path(info['originalPath']))==info['sha256'] and (dest/name).stat().st_size==Path(info['originalPath']).stat().st_size==info['bytes'];bindings+=1
        if name in ['reference.png','reference-observation.json']:assert info['sha256']==frozen[name]['sha256'] and info['bytes']==frozen[name]['bytes']
    docs={name:json.loads((dest/name).read_text()) for name in ['reference-observation.json','actual-observation.json','actual-native-run.json']};r,a,n=docs.values();before,after=a['before'],a['after'];home=case.startswith('home');vr=case.endswith('-vr');size=(1280,800) if vr else (1600,1000)
    assert r['source']=='810b438a658032a76ecb5c4f4aae176bb31f3aec' and r['bundle']=='index-CCDNW_zl.js' and r['id']==result['referenceId'] and c['designRevision']==1
    assert sha(dest/'actual.png')==a['pngSha256'] and (dest/'actual.png').stat().st_size==a['pngBytes']
    assert r['observation']['viewport']==before['viewport']==after['viewport']=={'width':size[0],'height':size[1],'dpr':1}
    assert before['timeOrigin']==after['timeOrigin'] and before['signedIn'] and after['signedIn'] and before['tier']==after['tier']==('free' if home else 'paid')
    assert before['xrActive']==after['xrActive']==vr and before['route']==after['route']==('home' if home else 'options')
    assert all(a['binding'][k] for k in ['sameLoad','sameKit','sameMenu','sameRoute','samePartIds'])
    assert before['fontReadyAwaited'] and before['fontSetStatus']==after['fontSetStatus']=='loaded' and before['cssFreeze']
    name,path=c['nativeProbeSource'].split('#',1);probe=ptr(docs[name],path);assert probe==c['nativeProbe'] and probe['guest'] is False and probe['session']=='idle' and probe['route']==before['route'] and probe['xr']==vr
    assert len(before['parts'])==len(after['parts'])==len(probe['parts'])==10
    if not home:assert before['difficulty']==after['difficulty']==probe['difficulty']==3 and n['probes'][-1]['difficulty']=='auto'
    else:
        if not vr:assert probe['camera']['session'] and probe['camera']['readyState']==4 and probe['camera']['poses']>0
    m=json.loads((dest/'actual-run-metrics.json').read_text());assert m['build']['@aerobeat/web-assembly']=='9d782df1' and m['test']=='64ef0f8f' and len(m['steps'])==({'home-free-flat':22,'home-free-vr':22,'options-fixed-level-flat':52,'options-fixed-level-vr':76}[case]) and all(s['pass'] for s in m['steps']) and not m['pageErrors']
    rows=json.loads((dest/'token-parity.json').read_text())
    for z in rows:
        for field,key in [('referenceSource','reference'),('actualSource','actual')]:
            name,path=z[field].split('#',1);value=ptr(docs[name],path)
            if z[key]!='UNKNOWN':assert derive(value,z)==z[key],(case,z['part'],z['property'],field)
        properties+=1
        if home and z['property'].startswith('fill[') and z['property'].endswith('.fill') and z['reference']=='#ffc93c':assert z['status']==('PASS' if z['actual']=='#ffc93c' else 'FAIL');crowns+=1
    assert bool(sum(z['status']=='FAIL' for z in rows))==(result['verdict']=='FAIL') and sum(z['status']=='APPROVED-DELTA' for z in rows)==(0 if home else 6)
    for name,counter in [('paint-inventory.json','paint'),('native-geometry.json','geometry')]:
        for z in json.loads((dest/name).read_text()):
            source,path=z['source'].split('#',1);assert ptr(docs[source],path)==z['value']
            if counter=='paint':paints+=1
            else:geometry+=1
    acts=json.loads((dest/'action-bindings.json').read_text());assert len(acts)==10
    for z in acts:
        name,path=z['observationSource'].split('#',1);assert ptr(docs[name],path)==z['part']
        name,path=z['nativeSource'].split('#',1);assert ptr(docs[name],path)==z['native'];actions+=1
    assert {z['part'] for z in acts if z['native']['disabled']}==(set() if home else {'opt-oneHanded','opt-seated'})
    assert {z['part'] for z in acts if z['native']['locked']}==({'foryou-recommended','foryou-popular','foryou-newToYou','search'} if home else set())
    x,y=Image.open(dest/'reference.png').convert('RGB'),Image.open(dest/'actual.png').convert('RGB');assert x.size==y.size==size
    diff=ImageChops.difference(x,y);assert ImageChops.difference(diff,Image.open(dest/'diff-raw.png').convert('RGB')).getbbox() is None
    raw=sum(any(px) for px in diff.getdata());count=sum(max(px)>40 for px in diff.getdata())
    assert raw==result['rawPixels']==metric['exactNonidenticalRGBPixels'] and count==result['threshold40Pixels']==metric['differingPixelsAtExistingMenuThreshold']
    assert sum(z['pixels'] for z in metric['regionsAtExistingMenuThreshold'])+metric['tinyRegionAccounting']['pixels']==count
    assert metric['maskedPixels']==0 and metric['masks']==[] and metric['existingTolerancePercentUnchanged']==5
    assert Image.open(dest/'side-by-side.png').size==(size[0]*2,size[1]) and Image.open(dest/'reference-actual-diff.png').size==(size[0]*3+16,size[1])
    res=json.loads((dest/'residual-deltas.json').read_text());assert all(z['classification'] and z['description'] and z['sources'] for z in res);residuals+=len(res)
    assert all((dest/name).is_file() for name in result['artifacts'])
    print(case+': frozen reference/originals/pointers/geometry/action bindings/rawdiff/counts/regions/composites PASS; '+result['verdict'])
assert crowns==8
for p in sorted(OUT.rglob('*')):
    if p.is_file() and p.name not in ['reference-observation.json','actual-observation.json','actual-native-run.json','actual-run-metrics.json'] and (p.suffix in ['.py','.md','.json'] or p.name=='.gitignore'):
        r=subprocess.run(['git','diff','--no-index','--check','/dev/null',str(p)],capture_output=True,text=True);assert r.returncode in [0,1] and not r.stdout and not r.stderr,(p,r.returncode,r.stdout,r.stderr)
print(f'VALIDATION PASS: {bindings} original/copy SHA+byte bindings including8unchanged frozenreference bindings; {properties} propertyrows; {geometry} geometryfields; {paints} observedpaintfields; {actions} nativeactionbindings; {crowns} exact#ffc93c crownfills;4rawdiff/count/region/composite sets;{residuals} sourcedresiduals; ownedwhitespace. NOTfullfidelity/installed/public/Quest/workout acceptance.')
