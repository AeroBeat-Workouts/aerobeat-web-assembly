"""Planning-only inventory, no topology pass or writes. JSON to stdout.
Run from anywhere; stdlib/Pillow only. Deduplicates exact SHA aliases.
Bounds are transformed POSITION accessor metadata, not full vertex scans.
"""
import base64
import hashlib
import io
import json
import math
from pathlib import Path
import resource
import struct
from PIL import Image
resource.setrlimit(resource.RLIMIT_CPU,(100,100))
resource.setrlimit(resource.RLIMIT_AS,(1024**3,1024**3))
root = Path('/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209')
paths = sorted(root.rglob('*.glb'))
identity = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]

def multiply(a,b):
    return [sum(a[k*4+r]*b[c*4+k] for k in range(4)) for c in range(4) for r in range(4)]

def matrix(node):
    if 'matrix' in node:
        return node['matrix']
    x,y,z,w = node.get('rotation',[0,0,0,1])
    sx,sy,sz = node.get('scale',[1,1,1])
    tx,ty,tz = node.get('translation',[0,0,0])
    return [(1-2*(y*y+z*z))*sx,2*(x*y+z*w)*sx,2*(x*z-y*w)*sx,0,2*(x*y-z*w)*sy,(1-2*(x*x+z*z))*sy,2*(y*z+x*w)*sy,0,2*(x*z+y*w)*sz,2*(y*z-x*w)*sz,(1-2*(x*x+y*y))*sz,0,tx,ty,tz,1]

def fingerprint(p):
    h = hashlib.sha256()
    with p.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):
            h.update(chunk)
    return h.hexdigest()

def transform_bounds(lo,hi,m):
    result=[]
    for x in (lo[0],hi[0]):
        for y in (lo[1],hi[1]):
            for z in (lo[2],hi[2]):
                result.append([m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12] for k in range(3)])
    return {'min':[min(p[k] for p in result) for k in range(3)],'max':[max(p[k] for p in result) for k in range(3)]}

def triangle_count(mode,n):
    if mode==4:
        assert n%3==0
        return n//3
    if mode in (5,6):
        return max(0,n-2)
    return 0

rows=[]
seen={}
file_states={}
for p in paths:
    stat=p.stat()
    data=p.read_bytes()
    sha=hashlib.sha256(data).hexdigest()
    file_states[str(p)]=(sha,stat.st_size,stat.st_mtime_ns)
    if sha in seen:
        seen[sha]['aliases'].append(str(p))
        continue
    assert struct.unpack_from('<4sII',data)==(b'glTF',2,len(data))
    off=12
    binary=None
    while off<len(data):
        n,t=struct.unpack_from('<II',data,off)
        assert n%4==0 and off+8+n<=len(data)
        if t==0x4e4f534a:
            g=json.loads(data[off+8:off+8+n])
        elif t==0x004e4942:
            binary=memoryview(data)[off+8:off+8+n]
        off+=8+n
    assert off==len(data)
    primitive_rows=[]
    mesh_bounds=[]
    for mi,mesh in enumerate(g.get('meshes',[])):
        boxes=[]
        for pi,pr in enumerate(mesh['primitives']):
            position=g['accessors'][pr['attributes']['POSITION']]
            n=g['accessors'][pr['indices']]['count'] if 'indices' in pr else position['count']
            mode=pr.get('mode',4)
            primitive_rows.append({'mesh':mi,'primitive':pi,'mode':mode,'indices_or_vertices':n,'triangles':triangle_count(mode,n),'position_accessor_vertices':position['count'],'indexed':'indices' in pr,'attributes':list(pr['attributes']),'morph_targets':len(pr.get('targets',[]))})
            if 'min' in position and 'max' in position:
                boxes.append({'min':position['min'],'max':position['max']})
        mesh_bounds.append({'min':[min(b['min'][k] for b in boxes) for k in range(3)],'max':[max(b['max'][k] for b in boxes) for k in range(3)]} if boxes else None)
    scene_idx=g.get('scene',0) if g.get('scenes') else None
    instances=[]
    boxes=[]
    def visit(ni,parent,ancestors):
        assert ni not in ancestors
        node=g['nodes'][ni]
        world=multiply(parent,matrix(node))
        if 'mesh' in node:
            mi=node['mesh']
            count=sum(pr['triangles'] for pr in primitive_rows if pr['mesh']==mi)
            instances.append({'node':ni,'mesh':mi,'triangles':count})
            if mesh_bounds[mi]:
                boxes.append(transform_bounds(mesh_bounds[mi]['min'],mesh_bounds[mi]['max'],world))
        for child in node.get('children',[]):
            visit(child,world,ancestors|{ni})
    if scene_idx is not None:
        for ni in g['scenes'][scene_idx]['nodes']:
            visit(ni,identity,set())
    scene_bounds={'min':[min(b['min'][k] for b in boxes) for k in range(3)],'max':[max(b['max'][k] for b in boxes) for k in range(3)]} if boxes else None
    if scene_bounds:
        scene_bounds['extent_xyz']=[scene_bounds['max'][k]-scene_bounds['min'][k] for k in range(3)]
    images=[]
    for i,image in enumerate(g.get('images',[])):
        if 'bufferView' in image:
            v=g['bufferViews'][image['bufferView']]
            assert v['buffer']==0 and binary is not None
            start=v.get('byteOffset',0)
            raw=binary[start:start+v['byteLength']]
            assert len(raw)==v['byteLength']
            storage='embedded bufferView'
        elif image.get('uri','').startswith('data:'):
            raw=base64.b64decode(image['uri'].split(',',1)[1])
            storage='embedded data URI'
        else:
            images.append({'image':i,'uri':image.get('uri'),'decode':'not decoded external URI; no network'})
            continue
        im=Image.open(io.BytesIO(raw))
        im.load()
        images.append({'image':i,'declared_mime':image.get('mimeType'),'decoded_format':im.format,'mode':im.mode,'size':list(im.size),'bytes':len(raw),'storage':storage,'decode':'PASS full decode'})
        im.close()
    skin_nodes=sorted({j for skin in g.get('skins',[]) for j in skin['joints']})
    row={'source':str(p),'aliases':[],'sha256':sha,'bytes':len(data),'header':'PASS glTF2 length/chunks','mesh_triangles_sum':sum(pr['triangles'] for pr in primitive_rows),'active_scene':scene_idx,'active_scene_instanced_triangles':sum(v['triangles'] for v in instances),'mesh_instances':instances,'counts':{'meshes':len(g.get('meshes',[])),'primitives':len(primitive_rows),'materials':len(g.get('materials',[])),'nodes':len(g.get('nodes',[])),'images':len(g.get('images',[])),'textures':len(g.get('textures',[])),'skins':len(g.get('skins',[])),'joint_nodes':len(skin_nodes),'animations':len(g.get('animations',[])),'morph_targets':sum(v['morph_targets'] for v in primitive_rows)},'primitive_details':primitive_rows,'all_node_local_transforms_identity':all(matrix(n)==identity for n in g.get('nodes',[])),'scene_bounds_from_accessor_metadata':scene_bounds,'images':images,'skin_weight_attributes':sorted({a for pr in primitive_rows for a in pr['attributes'] if a.startswith(('JOINTS_','WEIGHTS_'))}),'asset':g['asset'],'source_stable':True}
    seen[sha]=row
    rows.append(row)
    assert (stat.st_size,stat.st_mtime_ns)==(p.stat().st_size,p.stat().st_mtime_ns)
    del binary,data
assert paths==sorted(root.rglob('*.glb'))
for name,(sha,size,mtime) in file_states.items():
    p=Path(name)
    assert fingerprint(p)==sha and (p.stat().st_size,p.stat().st_mtime_ns)==(size,mtime)
print(json.dumps({'scope':'Every recursively discovered lowercase *.glb in named incoming directory; exact SHA deduplication, no topology passes','root':str(root),'discovered_files':len(paths),'unique_hash_assets':len(rows),'source_sha_and_stat_repeated_after_all_reads':'PASS for every discovered file','bounds_method':'POSITION min/max metadata transformed through active scene node matrices/TRS; not vertex scans or physical calibration','triangle_method':'Per-mesh primitive sum; mode4 count/3, mode5/6 max(count-2,0), modes0-3 zero; strip/fan degenerate draw triangles not removed. Active-scene node instancing reported separately.','assets':rows},separators=(',',':')))
