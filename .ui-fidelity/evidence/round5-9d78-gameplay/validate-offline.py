"""Reuse3.23 owned-artifact checks, current routes/semantic aliases/reason delta."""
import hashlib
import json
import subprocess
from pathlib import Path
from PIL import Image,ImageChops
OUT=Path(__file__).resolve().parent

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ptr(doc,p):
    assert p.startswith('/')
    for k in p[1:].split('/'):
        k=k.replace('~1','/').replace('~0','~');doc=doc[int(k)] if isinstance(doc,list) else doc[k]
    return doc
bindings=properties=paints=actions=residuals=0
for result in json.loads((OUT/'summary.json').read_text()):
    dest=OUT/result['case'];c=json.loads((dest/'pair-context.json').read_text());metric=json.loads((dest/'metric.json').read_text())
    for name,info in c['originals'].items():
        assert sha(dest/name)==sha(Path(info['originalPath']))==info['sha256']
        assert (dest/name).stat().st_size==Path(info['originalPath']).stat().st_size==info['bytes'];bindings+=1
    docs={name:json.loads((dest/name).read_text()) for name in ['reference-observation.json','actual-observation.json','actual-native-run.json']}
    r,a,n=docs.values();before,after=a['before'],a['after']
    assert r['source']=='810b438a658032a76ecb5c4f4aae176bb31f3aec'
    assert r['bundle']=='index-CCDNW_zl.js' and r['id']==result['referenceId'] and c['designRevision']==1
    assert sha(dest/'actual.png')==a['pngSha256'] and (dest/'actual.png').stat().st_size==a['pngBytes']
    assert before['viewport']==after['viewport']==r['observation']['viewport']=={'width':1280,'height':800,'dpr':1}
    assert before['timeOrigin']==after['timeOrigin'] and before['xrActive'] and after['xrActive'] and not before['signedIn'] and not after['signedIn']
    assert all(a['binding'][k] for k in ['sameLoad','sameKit','sameMenu','sameRoute','samePartIds'])
    assert before['fontReadyAwaited'] and after['fontReadyAwaited'] is False and before['fontSetStatus']==after['fontSetStatus']=='loaded'
    name,path=c['nativeProbeSource'].split('#',1);assert ptr(docs[name],path)==c['nativeProbe'] and c['nativeProbe']['session']=='paused_manual'
    expected='paused' if result['case']=='pause-vr' else 'between';count_parts=17 if expected=='paused' else 3
    assert before['route']==after['route']==c['nativeProbe']['route']==expected
    assert len(before['parts'])==len(after['parts'])==len(c['nativeProbe']['parts'])==result['actualPartCount']==count_parts
    m=json.loads((dest/'actual-run-metrics.json').read_text());assert m['build']['@aerobeat/web-assembly']=='9d782df1' and m['test']=='c0366f2d' and len(m['steps'])==186 and all(s['pass'] for s in m['steps'])
    for z in json.loads((dest/'token-parity.json').read_text()):
        for field,vkey in [('referenceSource','reference'),('actualSource','actual')]:
            name,path=z[field].split('#',1);value=ptr(docs[name],path)
            if z['derivation']=='presence':
                present=any(p.get('key')==z['part'] for p in value) if isinstance(value,list) else bool(value)
                assert present==z[vkey],(z['part'],field)
            elif z[vkey]!='UNKNOWN' and z['derivation']!='missing':
                if z['derivation']=='text-position':value=value[1:]
                assert value==z[vkey],(result['case'],z['part'],z['property'],field)
            elif z['derivation']=='missing' and field=='referenceSource' and z[vkey]!='UNKNOWN':assert value==z[vkey]
        properties+=1
    for z in json.loads((dest/'paint-inventory.json').read_text()):
        name,path=z['source'].split('#',1);assert ptr(docs[name],path)==z['value'];paints+=1
    for z in json.loads((dest/'native-geometry.json').read_text()):
        name,path=z['referenceSource'].split('#',1);p=ptr(docs[name],path);assert all(p[k]==v for k,v in z['reference'].items())
        name,path=z['actualSource'].split('#',1);p=ptr(docs[name],path)
        if isinstance(z['actual'],dict):assert all(p[k]==v for k,v in z['actual'].items())
    acts=json.loads((dest/'action-bindings.json').read_text());assert len(acts)==count_parts
    for z in acts:
        name,path=z['disabledSource'].split('#',1);assert ptr(docs[name],path)==z['nativeDisabled']==bool(z['reasonPaint'])
        for reason in z['reasonPaint']:
            name,path=reason['source'].split('#',1);assert ptr(docs[name],path)==reason['text'] and reason['text'];actions+=1
    assert sum(z['nativeDisabled'] for z in acts)==(11 if expected=='paused' else 0)
    x,y=Image.open(dest/'reference.png').convert('RGB'),Image.open(dest/'actual.png').convert('RGB');assert x.size==y.size==(1280,800)
    d=ImageChops.difference(x,y);assert ImageChops.difference(d,Image.open(dest/'diff-raw.png').convert('RGB')).getbbox() is None
    raw=sum(any(px) for px in d.getdata());count=sum(max(px)>40 for px in d.getdata())
    assert raw==result['rawPixels']==metric['exactNonidenticalRGBPixels'] and count==result['threshold40Pixels']==metric['differingPixelsAtExistingMenuThreshold']
    assert sum(z['pixels'] for z in metric['regionsAtExistingMenuThreshold'])+metric['tinyRegionAccounting']['pixels']==count
    assert metric['maskedPixels']==0 and metric['masks']==[] and metric['existingTolerancePercentUnchanged']==5
    assert Image.open(dest/'side-by-side.png').size==(2560,800) and Image.open(dest/'reference-actual-diff.png').size==(3856,800)
    res=json.loads((dest/'residual-deltas.json').read_text());assert all(z['classification'] and z['description'] and z['sources'] for z in res);residuals+=len(res)
    assert all((dest/name).is_file() for name in result['artifacts'])
    print(result['case']+': binding/pointer/geometry/action reasons/rawdiff/counts/regions/composites PASS; disposition='+result['verdict'])
for p in sorted(OUT.rglob('*')):
    if p.is_file() and p.name not in ['reference-observation.json','actual-observation.json','actual-native-run.json','actual-run-metrics.json'] and (p.suffix in ['.py','.md','.json'] or p.name=='.gitignore'):
        r=subprocess.run(['git','diff','--no-index','--check','/dev/null',str(p)],capture_output=True,text=True)
        assert r.returncode in [0,1] and not r.stdout and not r.stderr,(p,r.returncode,r.stdout,r.stderr)
print(f'VALIDATION PASS: {bindings} original/copy SHA256+byte bindings, {properties} property rows, {paints} sourced paint fields, {actions} disabled-control painted reasons;2fullrawdiff/count/region/composite sets;{residuals} explicit residuals; owned whitespace clean. No runtime/source/functional test or full fidelity acceptance.')
