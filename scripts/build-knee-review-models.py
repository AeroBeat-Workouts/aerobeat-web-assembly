#!/usr/bin/env python3
"""Original, deterministic review-only geometry. Python stdlib; no downloads/textures.
Run: python3 scripts/build-knee-review-models.py [--check]
GLB2, metres, +Y up, front +Z; no runtime/chart/scoring integration.

Style source: aerobeat-web-renderer/assets/gameplay/0.0.13/manifests/
any-note/outlined-circle-v1.v1.json (radii .35/.336/.284/.264,
bevel .012, depth .18), and its actual GLB material definitions.
Palette: renderer/src/gameplay-scene-model.js:128 (#2693ff/#39c96b).
Fill emission .32: renderer/src/renderer-facade.js applyAssetAppearance.
Grid: scene-model.js:55, middle columns -.5/+.5, top row 2.
C1 path: review/knee-strike-design/assets/trail-1.svg, source 46884bef.

Node contract: grabber left/right groups at x=-.5/+.5, y=0 (parent places
root at native top row). target left/right groups at x=-.5/+.5 for a
non-overlapping paired preview: select one hand group per instance and reset
its translation to zero when placing an individual target at a native endpoint.
Trail hand groups separable, 21 beads each; each bead has sourceUV (SVG x/600,
y/1000) and curveT, so parent can remap to native endpoints without inventing
calibration. Nominal trail runs from y=0 to -1m, x=+/-.5 to +/-.25.
No model includes final row height, reach, target Y or comfort assumptions.
Optional concentric relief is a separable left/detail or right/detail node:
white border, charcoal visual gap, coloured inner star on BOTH solid faces.
Parent may hide detail after actual distance review; no readability claim.
"""
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'review/knee-strike-models/assets'
TAU = math.tau
COLORS = {'left': [38/255,147/255,1], 'right': [57/255,201/255,107/255]}


def material(name, color, roughness, emission=0):
    return {'name': name, 'alphaMode': 'OPAQUE', 'doubleSided': False,
            'pbrMetallicRoughness': {'baseColorFactor': color+[1],
                                    'metallicFactor': 0, 'roughnessFactor': roughness},
            'emissiveFactor': [c*emission for c in color]}


MATERIALS = [material('mat/charcoal', [.035,.045,.06], .43),
             material('mat/white', [.95,.98,1], .3, .45)] + [
             material('mat/'+hand+'/note_fill', c, .34, .32) for hand,c in COLORS.items()]


class Model:
    def __init__(self, name):
        self.name = name
        self.doc = {'asset': {'version':'2.0','generator':'AeroBeat original knee review stdlib v1'},
                    'scene':0,'scenes':[{'nodes':[0]}],
                    'nodes':[{'name':name,'children':[]}], 'meshes':[],
                    'materials':MATERIALS,'accessors':[],'bufferViews':[],'buffers':[],
                    'extras':{'units':'metres','reviewOnly':True,'front':'+Z','up':'+Y'}}
        self.binary = bytearray()

    def accessor(self, values, kind, component):
        size = {'SCALAR':1,'VEC3':3}[kind]
        flat = [v for row in values for v in row] if size>1 else values
        while len(self.binary)%4: self.binary.append(0)
        offset = len(self.binary)
        data = struct.pack('<'+('f' if component==5126 else 'H')*len(flat), *flat)
        self.binary.extend(data)
        view = len(self.doc['bufferViews'])
        self.doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(data),
                                       'target':34962 if component==5126 else 34963})
        a = {'bufferView':view,'componentType':component,'count':len(values),'type':kind}
        if size==3:
            a['min']=[min(v[i] for v in values) for i in range(3)]
            a['max']=[max(v[i] for v in values) for i in range(3)]
        self.doc['accessors'].append(a)
        return len(self.doc['accessors'])-1

    def mesh(self, name, surfaces):
        primitives=[]
        for mat, triangles in sorted(surfaces.items()):
            positions=[]; normals=[]
            for a,b,c in triangles:
                u=[b[i]-a[i] for i in range(3)]; v=[c[i]-a[i] for i in range(3)]
                n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
                length=math.sqrt(sum(x*x for x in n))
                if length<1e-12: raise ValueError('degenerate triangle')
                positions.extend([a,b,c]); normals.extend([[x/length for x in n]]*3)
            primitives.append({'attributes':{'POSITION':self.accessor(positions,'VEC3',5126),
                                             'NORMAL':self.accessor(normals,'VEC3',5126)},
                               'indices':self.accessor(list(range(len(positions))),'SCALAR',5123),
                               'material':mat,'mode':4})
        self.doc['meshes'].append({'name':name,'primitives':primitives})
        return len(self.doc['meshes'])-1

    def node(self, name, parent=0, **fields):
        index=len(self.doc['nodes'])
        self.doc['nodes'].append({'name':name, **fields})
        self.doc['nodes'][parent].setdefault('children',[]).append(index)
        return index

    def finish(self):
        self.doc['buffers']=[{'byteLength':len(self.binary)}]
        text=json.dumps(self.doc,separators=(',',':'),sort_keys=True).encode()
        text+=b' '*((-len(text))%4)
        binary=bytes(self.binary)+b'\0'*((-len(self.binary))%4)
        return struct.pack('<III',0x46546c67,2,28+len(text)+len(binary))+struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(binary),0x004e4942)+binary


def add(surfaces, mat, a,b,c):
    surfaces.setdefault(mat,[]).append((a,b,c))


def profile_mesh(profile, segments=64, star=False):
    """Closed revolution/polygon loft; profile intervals own material, no cap planes.
    profile traverses exterior from outer equator toward +Z, then inward and back.
    Radius zero closes solid star with center fans; ring never reaches zero.
    """
    surfaces={}
    def point(r,z,i):
        angle=TAU*i/segments
        factor=(1 if i%2==0 else .235/.35) if star else 1
        return (r*factor*math.cos(angle),r*factor*math.sin(angle),z)
    for j,(r,z,mat) in enumerate(profile):
        rr,zz,_=profile[(j+1)%len(profile)]
        for i in range(segments):
            a=point(r,z,i); b=point(r,z,(i+1)%segments)
            c=point(rr,zz,(i+1)%segments); d=point(rr,zz,i)
            if r: add(surfaces,mat,a,b,c)
            if rr: add(surfaces,mat,a,c,d)
    return surfaces


def styled_profile(fill, hollow=False):
    # Front and rear authored bands; .012 bevel across three intervals.
    front=[(.35,.078,0),(.3484,.084,0),(.344,.0884,0),(.338,.09,0),
           (.336,.09,1),(.284,.09,0),(.264,.09,fill)]
    if hollow:
        front += [(.210,.09,0),(.204,.0884,0),(.1996,.084,0),(.198,.078,0)]
        # Inner wall and mirrored back: genuinely open .396m diameter bore.
        back=[(r,-z,mat) for r,z,mat in reversed(front)]
        # Reverse interval materials as well, preserving front/back band order.
        profile=front+back
    else:
        profile=front+[(0,.09,fill),(0,-.09,fill)]+[(r,-z,mat) for r,z,mat in reversed(front)]
    # Each interval adopts the material of its radial band, on either face.
    for i in range(len(profile)):
        r,z,_=profile[i]; rr,zz,_=profile[(i+1)%len(profile)]
        mid=(r+rr)/2
        mat=0 if max(abs(z),abs(zz))<.089 else (0 if mid>=.336 else 1 if mid>=.284 else 0 if mid>=.264 else fill)
        if hollow and mid<.211: mat=0
        profile[i]=(r,z,mat)
    return profile


def sphere(radius=.018, latitude=6, longitude=10):
    surfaces={}
    for j in range(latitude):
        t0=math.pi*j/latitude; t1=math.pi*(j+1)/latitude
        def p(t,i):
            a=TAU*i/longitude
            return (radius*math.sin(t)*math.cos(a),radius*math.cos(t),radius*math.sin(t)*math.sin(a))
        for i in range(longitude):
            a,b,c,d=p(t0,i),p(t1,i),p(t1,i+1),p(t0,i+1)
            if j<latitude-1: add(surfaces,0,a,c,b)
            if j>0: add(surfaces,0,a,d,c)
    return surfaces[0]


def make_models():
    grab=Model('knee-review/grabber')
    target=Model('knee-review/target')
    trail=Model('knee-review/trail')
    for hand,fill in [('left',2),('right',3)]:
        sign=-1 if hand=='left' else 1
        mesh=grab.mesh(hand+'/hollow-ring',profile_mesh(styled_profile(fill,True)))
        group=grab.node(hand,translation=[sign*.5,0,0],extras={'hand':hand,'nativeColumn':1 if sign<0 else 2})
        grab.node(hand+'/ring',group,mesh=mesh)
        mesh=target.mesh(hand+'/solid-12-point-starburst',profile_mesh(styled_profile(fill),24,True))
        group=target.node(hand,translation=[sign*.5,0,0],extras={'hand':hand,'selectOneHandPerInstance':True})
        target.node(hand+'/starburst',group,mesh=mesh,rotation=[0,0,math.sin(math.pi/8),math.cos(math.pi/8)],
                    extras={'points':12,'faceRotationDegrees':45,'outerRadius':.35,'valleyRadius':.235})
        # Closed solid relief, not a cutout: visible white/charcoal/colour rings
        # sit .011m above the existing front/back faces. Internal overlap is hidden.
        detail_profile=[(.205,.096,1),(.202,.101,1),(.190,.101,0),
                        (.174,.101,fill),(0,.101,fill),(0,-.101,fill),
                        (.174,-.101,0),(.190,-.101,1),(.202,-.101,1),(.205,-.096,1)]
        detail=target.mesh(hand+'/concentric-inner-star-detail',profile_mesh(detail_profile,24,True))
        target.node(hand+'/detail',group,mesh=detail,
                    rotation=[0,0,math.sin(math.pi/8),math.cos(math.pi/8)],
                    extras={'optionalDetail':True,'points':12,'faceRotationDegrees':45,
                            'solidRelief':True,'faces':['+Z','-Z'],
                            'bands':['white','charcoal-gap','hand-colour'],
                            'hideIfUnreadableAtActualDistance':True})
        group=trail.node(hand,extras={'hand':hand,'source':'46884bef:trail-1.svg',
                                     'nominalLengthMetres':1,'endpointRemapRequired':True})
        bead=trail.mesh(hand+'/bead', {fill:sphere()})
        # Actual SVG cubic, sampled in parameter space rather than a substitute straight line.
        controls=([(200,0),(180,280),(248,700),(250,1000)] if sign<0 else
                  [(400,0),(420,280),(352,700),(350,1000)])
        for i in range(21):
            t=i/20
            weights=[(1-t)**3,3*(1-t)**2*t,3*(1-t)*t*t,t**3]
            x,y=[sum(weights[k]*controls[k][axis] for k in range(4)) for axis in range(2)]
            trail.node(f'{hand}/bead-{i:02}',group,mesh=bead,translation=[(x-300)/200,-y/1000,0],
                       extras={'sourceUV':[x/600,y/1000],'curveT':t,'hand':hand})
    return [grab,target,trail]


def validate(data, name):
    magic,version,length=struct.unpack_from('<III',data)
    assert (magic,version,length)==(0x46546c67,2,len(data))
    n,kind=struct.unpack_from('<II',data,12); assert kind==0x4e4f534a
    doc=json.loads(data[20:20+n]); size,kind=struct.unpack_from('<II',data,20+n)
    assert kind==0x004e4942 and 28+n+size==len(data)
    binary=data[28+n:]
    for v in doc['bufferViews']:
        assert v['byteOffset']%4==0 and v['byteOffset']+v['byteLength']<=doc['buffers'][0]['byteLength']<=len(binary)
    count=0; coords=[]; volume=0
    for mesh in doc['meshes']:
        edge={}; vertices=set(); faces=0
        for prim in mesh['primitives']:
            a=doc['accessors'][prim['attributes']['POSITION']]; v=doc['bufferViews'][a['bufferView']]
            values=list(struct.iter_unpack('<fff',binary[v['byteOffset']:v['byteOffset']+v['byteLength']]))
            assert all(math.isfinite(c) for p in values for c in p)
            assert len(values)==a['count'] and len(values)%3==0
            ia=doc['accessors'][prim['indices']]; iv=doc['bufferViews'][ia['bufferView']]
            indices=[i[0] for i in struct.iter_unpack('<H',binary[iv['byteOffset']:iv['byteOffset']+iv['byteLength']])]
            assert len(indices)==ia['count'] and indices==list(range(len(values)))
            na=doc['accessors'][prim['attributes']['NORMAL']]; nv=doc['bufferViews'][na['bufferView']]
            normals=list(struct.iter_unpack('<fff',binary[nv['byteOffset']:nv['byteOffset']+nv['byteLength']]))
            assert len(normals)==len(values) and all(abs(sum(c*c for c in normal)-1)<1e-6 for normal in normals)
            assert all(abs(min(p[i] for p in values)-a['min'][i])<1e-6 and abs(max(p[i] for p in values)-a['max'][i])<1e-6 for i in range(3))
            for k in range(0,len(values),3):
                tri=[tuple(round(c,6) for c in p) for p in values[k:k+3]]
                vertices.update(tri); faces+=1
                a0,b0,c0=tri
                volume += sum(a0[i]*(b0[(i+1)%3]*c0[(i+2)%3]-b0[(i+2)%3]*c0[(i+1)%3]) for i in range(3))/6
                for j in range(3):
                    e=tuple(sorted((tri[j],tri[(j+1)%3])))
                    edge[e]=edge.get(e,0)+1
            coords.extend(values)
            count+=a['count']//3
        assert all(v==2 for v in edge.values()), (name,mesh['name'],'nonmanifold')
        euler=len(vertices)-len(edge)+faces
        assert euler==(0 if name=='grabber' else 2), (name,euler)
        if name=='grabber':
            assert min(math.hypot(x,y) for x,y,z in vertices)>.1979
        if name=='target':
            tip_radius=.205 if 'detail' in mesh['name'] else .35
            points={(round(math.atan2(y,x),5)) for x,y,z in vertices if math.hypot(x,y)>tip_radius-.0001}
            assert len(points)==12
    if name=='target':
        for n in doc['nodes']:
            if 'rotation' in n: assert abs(2*math.atan2(n['rotation'][2],n['rotation'][3])-math.pi/4)<1e-12
    assert volume>0, (name,'inward winding',volume)
    # Compute scene bounds including hand translations and the explicit 45-degree rotation.
    world=[]
    def visit(index, translation=(0,0,0), angle=0):
        node=doc['nodes'][index]
        local=node.get('translation',[0,0,0])
        translation=tuple(translation[i]+local[i] for i in range(3))
        if 'rotation' in node: angle+=2*math.atan2(node['rotation'][2],node['rotation'][3])
        if 'mesh' in node:
            for prim in doc['meshes'][node['mesh']]['primitives']:
                accessor=doc['accessors'][prim['attributes']['POSITION']]
                view=doc['bufferViews'][accessor['bufferView']]
                for x,y,z in struct.iter_unpack('<fff',binary[view['byteOffset']:view['byteOffset']+view['byteLength']]):
                    world.append((x*math.cos(angle)-y*math.sin(angle)+translation[0],x*math.sin(angle)+y*math.cos(angle)+translation[1],z+translation[2]))
        for child in node.get('children',[]): visit(child,translation,angle)
    visit(0)
    return {'asset':name,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),
            'sceneBoundsMetres':[[round(min(p[i] for p in world),6) for i in range(3)],
                                 [round(max(p[i] for p in world),6) for i in range(3)]],
            'uniqueMeshTriangles':count,'nodes':len(doc['nodes']),
            'meshLocalBounds':[[round(min(p[i] for p in coords),6) for i in range(3)],
                               [round(max(p[i] for p in coords),6) for i in range(3)]],
            'closedManifold':True,'ringEuler':0 if name=='grabber' else None}


def main():
    check='--check' in sys.argv
    OUT.mkdir(parents=True,exist_ok=True)
    results=[]
    for name,model in zip(['grabber','target','trail'],make_models()):
        data=model.finish(); result=validate(data,name)
        path=OUT/(name+'.glb')
        if check: assert path.read_bytes()==data, str(path)+' is not reproducible'
        elif not path.exists() or path.read_bytes()!=data: path.write_bytes(data)
        results.append(result)
    # Trail uses two shared 100-triangle sphere meshes, instanced 42 times.
    combined=results[0]['uniqueMeshTriangles']+results[1]['uniqueMeshTriangles']+4200
    assert combined<12000
    print(json.dumps({'checkOnly':check,'results':results,'trailInstancedTriangles':4200,
                      'combinedInstancedTriangles':combined},indent=2))


if __name__=='__main__': main()
