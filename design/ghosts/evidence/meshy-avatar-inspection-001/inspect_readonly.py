"""Read-only GLB inspection: stdlib/Pillow, bounded CPU/RAM, no source writes.
Default: male source. Optional argv[1]: another incoming GLB.
Facts go to stdout. Diagnostic sheet is created separately, not by this script.
Packed edge sorting keeps multi-million-triangle inspection below 1.5GiB.
"""
from array import array
from collections import Counter
import gc
import hashlib
import io
import json
import math
from pathlib import Path
import resource
import struct
import sys
from PIL import Image, ImageStat

resource.setrlimit(resource.RLIMIT_CPU, (100, 100))
resource.setrlimit(resource.RLIMIT_AS, (1536*1024**2, 1536*1024**2))
p = Path(sys.argv[1] if len(sys.argv)>1 else '/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209/Avatar-Male-Avatar.glb')
s = p.stat()
b = p.read_bytes()
assert struct.unpack_from('<4sII', b) == (b'glTF', 2, len(b))
off = 12
chunks = []
while off < len(b):
    n, kind = struct.unpack_from('<II', b, off)
    assert n%4 == 0 and off+8+n <= len(b)
    chunks.append({'bytes': n, 'type': kind})
    if kind == 0x4e4f534a:
        g = json.loads(b[off+8:off+8+n])
    elif kind == 0x004e4942:
        binary = memoryview(b)[off+8:off+8+n]
    off += 8+n
assert off == len(b) and g['buffers'][0]['byteLength'] == len(binary)
for v in g['bufferViews']:
    assert v['buffer'] == 0 and v.get('byteOffset',0)+v['byteLength'] <= len(binary)

class Accessor:
    def __init__(self, i):
        a = g['accessors'][i]
        assert 'sparse' not in a
        v = g['bufferViews'][a['bufferView']]
        self.count = a['count']
        self.fmt = '<'+{5126:'f',5125:'I'}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
        self.width = struct.calcsize(self.fmt)
        self.stride = v.get('byteStride',self.width)
        self.start = v.get('byteOffset',0)+a.get('byteOffset',0)
        assert a.get('byteOffset',0)+(self.count-1)*self.stride+self.width <= v['byteLength']
    def __len__(self):
        return self.count
    def __getitem__(self, k):
        if not 0 <= k < self.count:
            raise IndexError(k)
        return struct.unpack_from(self.fmt,binary,self.start+k*self.stride)

pos, uv, normal, ia = [Accessor(i) for i in range(4)]
assert len(pos) == len(uv) == len(normal)
idx = array('I',(ia[k][0] for k in range(len(ia))))
assert len(idx)%3 == 0 and max(idx)<len(pos)
lo, hi = [math.inf]*3, [-math.inf]*3
unique = {}
remap = array('I')
nonfinite = 0
for v in pos:
    nonfinite += not all(math.isfinite(x) for x in v)
    for k in range(3):
        lo[k], hi[k] = min(lo[k],v[k]), max(hi[k],v[k])
    if v not in unique:
        unique[v] = len(unique)
    remap.append(unique[v])
nunique = len(unique)
del unique
gc.collect()
assert lo == g['accessors'][0]['min'] and hi == g['accessors'][0]['max']

def topology(weld):
    nv = nunique if weld else len(pos)
    bits = nv.bit_length()
    mask = (1<<bits)-1
    parent = array('I',range(nv))
    used = bytearray(nv)
    edges = []
    repeated = 0
    def root(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for k in range(0,len(idx),3):
        a,c,d = (remap[idx[k]],remap[idx[k+1]],remap[idx[k+2]]) if weld else (idx[k],idx[k+1],idx[k+2])
        used[a] = used[c] = used[d] = 1
        repeated += a==c or c==d or a==d
        for x,y in ((a,c),(c,d),(d,a)):
            code = (((x<<bits)|y)<<1) if x<y else ((((y<<bits)|x)<<1)|1)
            edges.append(code)
        ra,rc,rd = root(a),root(c),root(d)
        if ra != rc:
            parent[rc] = ra
        if ra != rd:
            parent[rd] = ra
    edges.sort()
    boundary = nonmanifold = winding = ne = 0
    previous = -1
    count = direction = 0
    def add(c,s):
        return (int(c==1), int(c>2), int(c==2 and abs(s)==2))
    for code in edges:
        key = code>>1
        if key != previous:
            if count:
                q = add(count,direction)
                boundary += q[0]; nonmanifold += q[1]; winding += q[2]; ne += 1
            previous, count, direction = key, 0, 0
        count += 1
        direction += -1 if code&1 else 1
    if count:
        q = add(count,direction)
        boundary += q[0]; nonmanifold += q[1]; winding += q[2]; ne += 1
    del edges
    components = Counter(root(remap[idx[k]] if weld else idx[k]) for k in range(0,len(idx),3))
    sizes = sorted(components.values(),reverse=True)
    return {'used_vertices':sum(used),'unused_vertices':nv-sum(used),'edges':ne,'boundary_edges':boundary,'nonmanifold_edges_gt2_faces':nonmanifold,'inconsistent_winding_two_face_edges':winding,'vertex_connected_components':len(sizes),'largest_20_component_triangle_counts_desc':sizes[:20],'component_triangle_count_histogram':dict(Counter(sizes)),'component_triangles_sum':sum(sizes),'repeated_index_triangles':repeated,'euler_V_minus_E_plus_F':sum(used)-ne+len(idx)//3}

indexed = topology(False)
gc.collect()
welded = topology(True)
gc.collect()
amin,amax,zero = math.inf,0,0
# Packed sorted triples detect duplicate faces; exact welding cannot change area.
bits = len(pos).bit_length()
faces = []
for k in range(0,len(idx),3):
    ids = sorted((idx[k],idx[k+1],idx[k+2]))
    faces.append((ids[0]<<(2*bits))|(ids[1]<<bits)|ids[2])
    a,c,d = pos[idx[k]],pos[idx[k+1]],pos[idx[k+2]]
    x,y,z = c[0]-a[0],c[1]-a[1],c[2]-a[2]
    u,v,w = d[0]-a[0],d[1]-a[1],d[2]-a[2]
    area = math.sqrt((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2)/2
    amin,amax = min(amin,area),max(amax,area)
    zero += area == 0
faces.sort()
duplicates = sum(faces[k]==faces[k-1] for k in range(1,len(faces)))
del faces
gc.collect()
images = []
for i,im in enumerate(g['images']):
    v = g['bufferViews'][im['bufferView']]
    image = Image.open(io.BytesIO(binary[v['byteOffset']:v['byteOffset']+v['byteLength']]))
    image.load()
    images.append({'image':i,'role':['baseColor','metallicRoughness','normal'][i],'bytes':v['byteLength'],'mime':im['mimeType'],'format':image.format,'mode':image.mode,'size':image.size,'channel_extrema':image.getextrema(),'channel_mean_0_255':ImageStat.Stat(image).mean})
normal_min,normal_max = math.inf,0
for v in normal:
    size = math.sqrt(sum(x*x for x in v))
    normal_min,normal_max = min(normal_min,size),max(normal_max,size)
assert hashlib.sha256(p.read_bytes()).digest() == hashlib.sha256(b).digest()
assert (s.st_size,s.st_mtime_ns)==(p.stat().st_size,p.stat().st_mtime_ns)
r = {'source':str(p),'file':{'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'chunks':chunks,'stable_stat_and_repeat_sha':True},'asset':g['asset'],'counts':{'triangles':len(idx)//3,'indices':len(idx),'export_vertices':len(pos),'exact_unique_positions':nunique,'meshes':len(g['meshes']),'primitives':sum(len(m['primitives']) for m in g['meshes']),'nodes':len(g['nodes']),'materials':len(g['materials']),'textures':len(g['textures']),'skins':len(g.get('skins',[])),'animations':len(g.get('animations',[])),'morph_targets':sum(len(pr.get('targets',[])) for m in g['meshes'] for pr in m['primitives'])},'nodes':g['nodes'],'primitive_attributes':g['meshes'][0]['primitives'][0]['attributes'],'bounds':{'min':lo,'max':hi,'extent_xyz':[hi[k]-lo[k] for k in range(3)]},'uv_bounds':{'min':[min(v[k] for v in uv) for k in range(2)],'max':[max(v[k] for v in uv) for k in range(2)]},'nonfinite_positions':nonfinite,'normal_length_range':[normal_min,normal_max],'triangle_area':{'exact_zero_count':zero,'min':amin,'max':amax},'indexed_duplicate_triangles_excess':duplicates,'indexed_topology':indexed,'exact_position_welded_topology':welded,'embedded_images':images,'materials_explicit':g['materials'],'samplers_explicit':g['samplers'],'extensions_used':g.get('extensionsUsed',[]),'extensions_required':g.get('extensionsRequired',[]),'validation':'PASS header/chunks/buffers/accessors/index bounds/bounds metadata/image decode/stable source; computed edge incidence/winding/components/degeneracy'}
print(json.dumps(r,indent=2))
