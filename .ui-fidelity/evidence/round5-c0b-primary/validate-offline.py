"""Validate only this task's generated files and retained inputs; no runtime.
Independent per-pixel count and JSON Pointer checks, not a second matcher.
"""
import hashlib
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageChops

OUT=Path(__file__).resolve().parent
cases=json.loads((OUT/'summary.json').read_text())

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def pointer(doc,path):
    assert path.startswith('/')
    for key in path[1:].split('/'):
        key=key.replace('~1','/').replace('~0','~')
        doc=doc[int(key)] if isinstance(doc,list) else doc[key]
    return doc

originals=0;properties=0
for case in cases:
    d=OUT/case['case']
    ctx=json.loads((d/'pair-context.json').read_text()); metric=json.loads((d/'metric.json').read_text())
    table=json.loads((d/'token-parity.json').read_text())
    for name,info in ctx['originals'].items():
        assert sha(d/name)==sha(Path(info['originalPath']))==info['sha256']
        assert (d/name).stat().st_size==Path(info['originalPath']).stat().st_size==info['bytes']
        originals+=1
    ref=json.loads((d/'reference-observation.json').read_text())
    obs=json.loads((d/'actual-observation.json').read_text())
    assert ref['source']=='810b438a658032a76ecb5c4f4aae176bb31f3aec' and ref['bundle']=='index-CCDNW_zl.js'
    assert sha(d/'actual.png')==obs['pngSha256']
    assert all(obs['binding'][k] for k in ['sameLoad','sameKit','sameMenu','sameRoute','samePartIds'])
    assert obs['before']['timeOrigin']==obs['after']['timeOrigin']
    assert obs['before']['fontSetStatus']==obs['after']['fontSetStatus']=='loaded'
    assert obs['before']['fontReadyAwaited']
    # After sampling records that it did not await again; both samples remain loaded.
    assert obs['after']['fontReadyAwaited'] is False
    for row in table:
        for field in ['referenceSource','actualSource']:
            name,frag=row[field].split('#',1)
            pointer(json.loads((d/name).read_text()),frag)
        properties+=1
    a=Image.open(d/'reference.png').convert('RGB');b=Image.open(d/'actual.png').convert('RGB');diff=ImageChops.difference(a,b)
    assert ImageChops.difference(diff,Image.open(d/'diff-raw.png').convert('RGB')).getbbox() is None
    exact=sum(any(px) for px in diff.getdata()); threshold=sum(max(px)>40 for px in diff.getdata())
    assert exact==metric['exactNonidenticalRGBPixels']==case['rawPixels']
    assert threshold==metric['differingPixelsAtExistingMenuThreshold']==case['threshold40Pixels']
    assert metric['comparedPixels']==a.width*a.height and metric['maskedPixels']==0 and metric['masks']==[]
    assert a.size==b.size==tuple(metric['viewport'])
    assert sum(z['pixels'] for z in metric['regionsAtExistingMenuThreshold'])+metric['tinyRegionAccounting']['pixels']==threshold
    assert Image.open(d/'side-by-side.png').size==(a.width*2,a.height)
    assert Image.open(d/'reference-actual-diff.png').size==(a.width*3+16,a.height)
    assert case['verdict']=='FAIL' and any(row['property']=='account summary structure' and row['status']=='FAIL' for row in table)
    drops=[p.get('drawing',{}).get('dropped',p.get('drawing',{}).get('droppedOperations',0)) for p in obs['before']['parts']]
    assert not any(drops),drops
    print(case['case']+': PASS input binding, raw diff/counts/regions, source pointers, dimensions; artifact result remains structural FAIL')
# Owned new text files only; --check does not stage/modify files.
for path in sorted(OUT.rglob('*')):
    if path.is_file() and path.name not in ['actual-observation.json','reference-observation.json','actual-run-metrics.json','actual-native-run.json'] and (path.suffix in ['.py','.md','.json'] or path.name=='.gitignore'):
        result=subprocess.run(['git','diff','--no-index','--check','/dev/null',str(path)],capture_output=True,text=True)
        # --no-index implies --exit-code:1 means this new file differs from /dev/null.
        assert result.returncode in [0,1] and not result.stdout and not result.stderr,(path,result.returncode,result.stdout,result.stderr)
print(f'VALIDATION PASS: {originals} original/copy SHA256+byte checks; {len(cases)} image pairs; {properties} property rows with resolvable source pointers; owned diff --check. No source/functional tests or runtime run.')
