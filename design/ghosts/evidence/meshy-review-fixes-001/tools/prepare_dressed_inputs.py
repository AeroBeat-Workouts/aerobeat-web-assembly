"""Gather real garment GLBs, exact coverage and recorded-retarget clips for Blender review.
Authoring preview only: no replacement assets or game/Quest acceptance.
"""
import json,struct,subprocess,sys,shutil
from pathlib import Path
repo=Path(__file__).resolve().parents[5]
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/v46kl-dressed-inputs');out.mkdir(parents=True,exist_ok=True)
root='design/ghosts/evidence/meshy-review-fixes-001'
def load(data):
    n=struct.unpack_from('<I',data,12)[0];return json.loads(data[20:20+n]),data[28+n:]
def acc(doc,blob,index):
    a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']]
    count={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];size=struct.calcsize(fmt)*count
    offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',size)
    values=[struct.unpack_from('<'+fmt*count,blob,offset+i*stride) for i in range(a['count'])]
    return [v[0] for v in values] if count==1 else values
for sex in ('male','female'):
    covers=set()
    for slot in ('shirt','shorts','shoes'):
        name='ghost-'+sex+'-'+slot+'-meshy-001.glb';path='design/ghosts/evidence/meshy-remesh-001/bodies/'+name
        data=subprocess.check_output(['git','show','HEAD:'+path],cwd=repo);(out/name).write_bytes(data)
        doc,_=load(data);covers.update(doc['asset']['extras']['aerobeatGarment']['covers'])
    data=subprocess.check_output(['git','show','HEAD:'+root+'/fitted/ghost-'+sex+'-meshy-001.glb'],cwd=repo)
    doc,blob=load(data);p=doc['meshes'][0]['primitives'][0];positions=acc(doc,blob,p['attributes']['POSITION']);indices=acc(doc,blob,p['indices'])
    groups=doc['meshes'][0]['extras']['aerobeatCoverage'];hidden=set()
    for group in covers:hidden.update(acc(doc,blob,groups[group]))
    triangles=[[[positions[indices[t*3+j]][0],-positions[indices[t*3+j]][2],positions[indices[t*3+j]][1]] for j in range(3)] for t in sorted(hidden)]
    skin=doc['skins'][0]
    result=dict(nodes=doc['nodes'],joints=skin['joints'],inverseBind=acc(doc,blob,skin['inverseBindMatrices']),hiddenRestTriangles=triangles,covers=sorted(covers),hiddenTriangleCount=len(hidden))
    (out/(sex+'-rig.json')).write_text(json.dumps(result,separators=(',',':')))
    for mode in ('flow','boxing'):
        src=repo.parent/'.ghosts-renderer'/'docs/evidence/ghost-equip-ox93x-clips'/(sex+'-'+mode+'.json')
        shutil.copy2(src,out/src.name)
    print(sex,'real garment slots3, hidden triangles',len(hidden),'31-joint clips copied')
