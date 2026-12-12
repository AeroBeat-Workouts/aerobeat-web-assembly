"""Check actual generated GLBs, including the observed1024 budget and cuff-fit regression.
Standard library only. Run from the owning asset worktree.
"""
import ast,json,math,struct,subprocess
from pathlib import Path
P=Path(__file__).resolve().parents[1]
def glb(data):
    n=struct.unpack_from('<I',data,12)[0];return json.loads(data[20:20+n]),data[28+n:]
def array(d,b,i):
    a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];size=struct.calcsize(fmt)*n;offset=v.get('byteOffset',0)+a.get('byteOffset',0)
    return [struct.unpack_from('<'+fmt*n,b,offset+j*v.get('byteStride',size)) for j in range(a['count'])]
def delta(a,b):
    assert len(a)==len(b);return max(abs(x-y) for r,s in zip(a,b) for x,y in zip(r,s))
def image_size(data):
    if data[:8]==b'\x89PNG\r\n\x1a\n':return struct.unpack_from('>II',data,16)
    assert data[:2]==b'\xff\xd8','unsupported image format';i=2
    while i<len(data):
        assert data[i]==255;i+=1
        while data[i]==255:i+=1
        marker=data[i];i+=1
        if marker in (216,217):continue
        length=struct.unpack_from('>H',data,i)[0]
        if marker in (192,193,194,195,197,198,199,201,202,203,205,206,207):
            height,width=struct.unpack_from('>HH',data,i+3);return width,height
        i+=length
    raise AssertionError('JPEG has no frame header')
tree=ast.parse((P/'tools/fit_hand_props.py').read_text());fits=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='CUFF_FIT' for t in n.targets))
files=sorted((P/'fitted').glob('*/*.glb'));assert len(files)==14,len(files)
for path in files:
    d,b=glb(path.read_bytes());assert len(d['meshes'])==len(d['materials'])==1;pr=d['meshes'][0]['primitives'];assert len(pr)==1;pr=pr[0]
    assert not pr.get('targets');assert {'POSITION','NORMAL','TEXCOORD_0'}<=pr['attributes'].keys()
    if path.name.endswith('-pad.glb'):
        assert len(d['skins'])==1 and len(d['skins'][0]['joints'])==31
        assert {'JOINTS_0','WEIGHTS_0'}<=pr['attributes'].keys()
        joints=[d['nodes'][i]['name'] for i in d['skins'][0]['joints']]
        used=set()
        for ids,weights in zip(array(d,b,pr['attributes']['JOINTS_0']),array(d,b,pr['attributes']['WEIGHTS_0'])):
            assert abs(sum(weights)-1)<1e-5
            used.update(joints[i] for i,w in zip(ids,weights) if w>0)
        side='Left' if '-left-' in path.name else 'Right'
        assert used=={side+'UpLeg',side+'Leg'},used
    else:assert not d.get('skins')
    tag=d['asset']['extras']['aerobeatProp'];budget=1200 if tag['joint']=='Head' else 400 if tag['joint'].endswith('Leg') else 2000;tri=len(array(d,b,pr['indices']))//3;assert tri<=budget
    sex='male' if 'ghost-male-' in path.name else 'female';assert tag['body']=='ghost-'+sex+'-meshy-001';assert tag['scale']==('equipment' if 'saber' in path.name else 'body')
    sizes=[]
    for image in d.get('images',[]):
        v=d['bufferViews'][image['bufferView']];start=v.get('byteOffset',0);size=image_size(b[start:start+v['byteLength']]);assert all(512<=x<=1024 for x in size),(path,size);sizes.append(size)
    if path.parent.name=='gloves':
        side='Left' if '-left-' in path.name else 'Right';dy,dz,depth,pivot=fits[(sex,side)];relative=path.relative_to(P.parents[3]);od,ob=glb(subprocess.check_output(['git','show','38b309c6:'+str(relative)]));op=od['meshes'][0]['primitives'][0]
        # The old full affine transform displaced the knuckles. Check only the
        # measured cuff section: its proximal position and depth must survive
        # reserving triangles for a closed fist lining.
        sign=1 if side=='Right' else -1
        expected=[(sign*x,pivot+depth*(y-pivot)+dz,z-dy) for x,y,z in array(od,ob,op['attributes']['POSITION'])]
        actual=[(sign*x,y,z) for x,y,z in array(d,b,pr['attributes']['POSITION'])]
        def section(points):
            edge=min(p[0] for p in points)
            cuff=[p for p in points if p[0]<edge+.04]
            return [tuple(fn(p[k] for p in cuff) for k in range(3)) for fn in (min,max)]
        pd=delta(section(actual),section(expected));assert pd<.006,(path,'cuff shift',pd)
        normals=array(d,b,pr['attributes']['NORMAL'])
        assert all(abs(math.sqrt(sum(c*c for c in normal))-1)<1e-4 for normal in normals),(path,'non-unit normal')
        uv=array(d,b,pr['attributes']['TEXCOORD_0'])
        liner=[i for i,(u,v) in enumerate(uv) if abs(u-.005)<1e-5 and abs(v-.995)<1e-5]
        assert len(liner)>3,(path,'missing fist liner')
        print('MEASURED_FIT',path.name,'cuffDelta',pd,'lining vertices',len(liner))
    print('PASS',path.name,tri,sizes)
print('PASS14 actual props; measured cuffs, fist linings, two-joint pads, actual 512–1024 images')
