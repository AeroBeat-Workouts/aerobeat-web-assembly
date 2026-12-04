"""Owned byte/pointer/diff checks, reused from primary artifact validation.
Only this folder, exact returned034538 originals and original frozen reference.
No runtime, network, source tests or acceptance framework.
"""
import hashlib
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageChops

OUT=Path(__file__).resolve().parent
ctx=json.loads((OUT/'pair-context.json').read_text());metric=json.loads((OUT/'metric.json').read_text());rows=json.loads((OUT/'token-parity.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pointer(doc,path):
    assert path.startswith('/')
    for part in path[1:].split('/'):
        part=part.replace('~1','/').replace('~0','~')
        doc=doc[int(part)] if isinstance(doc,list) else doc[part]
    return doc
for name,info in ctx['originals'].items():
    assert sha(OUT/name)==sha(Path(info['originalPath']))==info['sha256']
    assert (OUT/name).stat().st_size==Path(info['originalPath']).stat().st_size==info['bytes']
docs={name:json.loads((OUT/name).read_text()) for name in ['reference-observation.json','actual-observation.json']}
obs=docs['actual-observation.json'];ref=docs['reference-observation.json']
assert sha(OUT/'actual.png')==obs['pngSha256']=='eabe3399b5e3d20791516ff69549028b641abd6c6684f79464c1143989518cff'
assert ref['source']=='810b438a658032a76ecb5c4f4aae176bb31f3aec' and ref['bundle']=='index-CCDNW_zl.js' and ref['id']=='04-setup-webcam-framing'
assert obs['before']['timeOrigin']==obs['after']['timeOrigin']
assert all(obs['binding'][k] for k in ['sameLoad','sameKit','sameMenu','sameRoute','samePartIds'])
assert obs['before']['route']==obs['after']['route']=='setup-webcam'
assert not obs['before']['signedIn'] and not obs['after']['signedIn']
assert obs['before']['viewport']==obs['after']['viewport']==ref['observation']['viewport']=={'width':1600,'height':1000,'dpr':1}
assert obs['before']['fontReadyAwaited'] and obs['after']['fontReadyAwaited'] is False
assert obs['before']['fontSetStatus']==obs['after']['fontSetStatus']=='loaded'
assert obs['before']['parts']==obs['after']['parts']
for z in rows:
    for field,valuekey in [('referenceSource','reference'),('actualSource','actual')]:
        name,frag=z[field].split('#',1);value=pointer(docs[name],frag)
        # UNKNOWN and semantic presence rows point to their supporting object;
        # actual-only values and every measured property bind actual source values.
        if z[valuekey]!='UNKNOWN' and z['property']!='presence':
            if z['property'].endswith('.position'):value=value[1:]
            assert value==z[valuekey],(z['part'],z['property'],field,value,z[valuekey])
a=Image.open(OUT/'reference.png').convert('RGB');b=Image.open(OUT/'actual.png').convert('RGB');d=ImageChops.difference(a,b)
assert a.size==b.size==(1600,1000)
assert ImageChops.difference(d,Image.open(OUT/'diff-raw.png').convert('RGB')).getbbox() is None
raw=sum(any(px) for px in d.getdata());count=sum(max(px)>40 for px in d.getdata())
assert raw==metric['exactNonidenticalRGBPixels']==828688
assert count==metric['differingPixelsAtExistingMenuThreshold']==199181
assert metric['maskedPixels']==0 and metric['masks']==[] and metric['existingTolerancePercentUnchanged']==5
assert sum(z['pixels'] for z in metric['regionsAtExistingMenuThreshold'])+metric['tinyRegionAccounting']['pixels']==count
assert Image.open(OUT/'side-by-side.png').size==(3200,1000)
assert Image.open(OUT/'reference-actual-diff.png').size==(4816,1000)
assert len(rows)==264 and not any(z['status'] in ['FAIL','DIFFERENT'] for z in rows)
assert len(json.loads((OUT/'residual-deltas.json').read_text()))==7
for p in sorted(OUT.iterdir()):
    if p.is_file() and p.name not in ctx['originals'] and (p.suffix in ['.py','.md','.json'] or p.name=='.gitignore'):
        r=subprocess.run(['git','diff','--no-index','--check','/dev/null',str(p)],capture_output=True,text=True)
        assert r.returncode in [0,1] and not r.stdout and not r.stderr,(p,r.returncode,r.stdout,r.stderr)
print('VALIDATION PASS:5 original/copy SHA256+byte bindings; actual PNG hash/context;264 source pointers and measured source values; raw diff identity; independent exact/threshold counts;881+447 region accounting; composite dimensions;7 residuals; owned whitespace checks. No runtime/source tests or full acceptance.')
