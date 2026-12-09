#!/usr/bin/env python3
"""ONE Meshy fit; stdlib GLB coordinates only. No API, Blender or renderer.

Images/materials and all source BIN bytes are retained. Modified attributes and
indices are appended; clipping alone interpolates UVs. Body/SDK are never loaded.
"""
import copy
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'design/ghosts/evidence'
TRIAL = EVIDENCE / 'meshy-trial-001'
OUT = TRIAL / 'fit'
FIXTURE = EVIDENCE / 'round7-reference-equipment-001/boxing/fist-posed-hand-design-envelope.json'
G = .055404309430586905
LENGTH = .2544010857213576
MOUTH = -.230182812


def sha(b):
    return hashlib.sha256(b).hexdigest()


def load(path):
    raw = Path(path).read_bytes()
    magic, version, size = struct.unpack_from('<4sII', raw)
    assert (magic, version, size) == (b'glTF', 2, len(raw))
    n, typ = struct.unpack_from('<II', raw, 12)
    assert typ == 0x4E4F534A
    doc = json.loads(raw[20:20+n])
    bn, bt = struct.unpack_from('<II', raw, 20+n)
    assert bt == 0x004E4942
    return doc, raw[28+n:28+n+bn]


def accessor(doc, buf, index):
    a = doc['accessors'][index]
    assert not a.get('sparse')
    v = doc['bufferViews'][a['bufferView']]
    width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    fmt = '<' + {5126: 'f', 5123: 'H', 5125: 'I'}[a['componentType']] * width
    offset = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = v.get('byteStride', struct.calcsize(fmt))
    return [struct.unpack_from(fmt, buf, offset+i*stride) for i in range(a['count'])]


def geometry(doc, buf):
    p = doc['meshes'][0]['primitives'][0]
    arrays = [accessor(doc, buf, p['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')]
    ids = [x[0] for x in accessor(doc, buf, p['indices'])]
    return list(zip(*arrays)), [ids[i:i+3] for i in range(0, len(ids), 3)]


def bounds(points):
    return [[fn(p[k] for p in points) for k in range(3)] for fn in (min, max)]


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def sub(a, b):
    return tuple(x-y for x, y in zip(a, b))


def unit(a):
    n = math.sqrt(dot(a, a))
    assert n > 1e-12
    return tuple(x/n for x in a)


def normal_at(fn, p, n):
    # Cofactor form of inverse-transpose Jacobian, preserving orientation.
    e = 1e-5
    columns = []
    for k in range(3):
        a, b = list(p), list(p)
        a[k] += e
        b[k] -= e
        columns.append(tuple((x-y)/(2*e) for x, y in zip(fn(a), fn(b))))
    co = [cross(columns[1], columns[2]), cross(columns[2], columns[0]), cross(columns[0], columns[1])]
    determinant = dot(columns[0], co[0])
    assert determinant > 1e-10, ('nonpositive fit Jacobian', p, determinant)
    return unit(tuple(sum(co[k][j]*n[k] for k in range(3)) for j in range(3)))


def emit(source_doc, source_bin, vertices, faces, path):
    doc, buf = copy.deepcopy(source_doc), bytearray(source_bin)
    def append(rows, width, kind, gltype, target):
        while len(buf) % 4:
            buf.append(0)
        start = len(buf)
        for row in rows:
            buf.extend(struct.pack('<'+kind*width, *row))
        vi = len(doc['bufferViews'])
        doc['bufferViews'].append({'buffer': 0, 'byteOffset': start, 'byteLength': len(buf)-start, 'target': target})
        ai = len(doc['accessors'])
        a = {'bufferView': vi, 'componentType': gltype, 'count': len(rows), 'type': {1:'SCALAR',2:'VEC2',3:'VEC3'}[width]}
        if width == 3 and target == 34962:
            a['min'], a['max'] = bounds(rows)
        doc['accessors'].append(a)
        return ai
    p = doc['meshes'][0]['primitives'][0]
    for k, name in enumerate(('POSITION', 'NORMAL', 'TEXCOORD_0')):
        p['attributes'][name] = append([v[k] for v in vertices], 2 if k == 2 else 3, 'f', 5126, 34962)
    p['indices'] = append([(i,) for f in faces for i in f], 1, 'I', 5125, 34963)
    doc['buffers'][0]['byteLength'] = len(buf)
    j = json.dumps(doc, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    buf.extend(b'\0' * (-len(buf) % 4))
    result = struct.pack('<4sII', b'glTF', 2, 28+len(j)+len(buf)) + struct.pack('<II',len(j),0x4E4F534A) + j + struct.pack('<II',len(buf),0x004E4942) + buf
    path.write_bytes(result)
    # Actual file reopen, not an in-memory pre-export count.
    rd, rb = load(path)
    rv, rf = geometry(rd, rb)
    assert len(rf) == len(faces) and len(rv) == len(vertices)
    assert rd['materials'] == source_doc['materials']
    assert rd['images'] == source_doc['images'] and rd['textures'] == source_doc['textures']
    assert rb[:len(source_bin)] == source_bin
    assert [v[2] for v in rv] == [tuple(struct.unpack('<2f',struct.pack('<2f',*v[2]))) for v in vertices]
    assert all(math.isfinite(x) for v in rv for a in v for x in a)
    assert all(abs(dot(v[1],v[1])-1) < 2e-5 for v in rv)
    assert max(i for f in rf for i in f) < len(rv)
    image_hashes = []
    for image in rd['images']:
        view = rd['bufferViews'][image['bufferView']]
        image_hashes.append(sha(rb[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']]))
    return {'file':path.name, 'sha256':sha(result), 'bytes':len(result), 'triangles':len(rf),
            'vertices':len(rv), 'bounds':bounds([v[0] for v in rv]), 'images_sha256':image_hashes,
            'materials':rd['materials'], 'original_bin_prefix_identical':True,
            'finite_arrays':True, 'unit_normals':True, 'uv_roundtrip_exact_float32':True,
            'binary_reopen_pass':True, 'native_import_pending':True}


def clip(vertices, faces, plane):
    result, fs = list(vertices), []
    cache = {}
    def intersection(a, b):
        key = tuple(sorted((a,b)))
        if key not in cache:
            va, vb = vertices[a], vertices[b]
            t = (plane-va[0][1])/(vb[0][1]-va[0][1])
            v = [tuple(x+t*(y-x) for x,y in zip(aa,bb)) for aa,bb in zip(va,vb)]
            v[0] = (v[0][0],plane,v[0][2])
            v[1] = unit(v[1])
            cache[key] = len(result)
            result.append(tuple(v))
        return cache[key]
    for face in faces:
        polygon = []
        for a,b in zip(face,face[1:]+face[:1]):
            ia, ib = vertices[a][0][1] >= plane, vertices[b][0][1] >= plane
            if ia:
                polygon.append(a)
            if ia != ib:
                polygon.append(intersection(a,b))
        fs.extend((polygon[0],polygon[j],polygon[j+1]) for j in range(1,len(polygon)-1))
    # Remove orphan vertices; never weld UV seams.
    used = sorted({i for f in fs for i in f})
    mapping = {old:new for new,old in enumerate(used)}
    return [result[i] for i in used], [[mapping[i] for i in f] for f in fs], len(cache)


def ray_hit(origin, direction, a, b, c):
    e1,e2 = sub(b,a),sub(c,a)
    h = cross(direction,e2)
    det = dot(e1,h)
    if abs(det)<1e-10:
        return None
    s=sub(origin,a);u=dot(s,h)/det
    if u < -1e-8 or u > 1+1e-8:
        return None
    q=cross(s,e1);v=dot(direction,q)/det
    if v < -1e-8 or u+v > 1+1e-8:
        return None
    t=dot(e2,q)/det
    return t if t>1e-7 else None


def sections(vertices, faces, heights):
    points=[v[0] for v in vertices]
    result=[]
    for y in heights:
        segments=[]
        for f in faces:
            t=[points[i] for i in f];cuts=[]
            for a,b in zip(t,t[1:]+t[:1]):
                if min(a[1],b[1])<y<max(a[1],b[1]):
                    w=(y-a[1])/(b[1]-a[1]);cuts.append((a[0]+w*(b[0]-a[0]),a[2]+w*(b[2]-a[2])))
            if len(cuts)==2:segments.append(cuts)
        ps=[p for s in segments for p in s]
        center=tuple((min(p[k]for p in ps)+max(p[k]for p in ps))/2 for k in range(2))
        radii=[]
        for j in range(128):
            dx,dz=math.cos(j*math.tau/128),math.sin(j*math.tau/128);hits=[]
            for a,b in segments:
                ex,ez=b[0]-a[0],b[1]-a[1];ax,az=a[0]-center[0],a[1]-center[1]
                den=dx*ez-dz*ex
                if abs(den)<1e-10:continue
                r=(ax*ez-az*ex)/den;u=(ax*dz-az*dx)/den
                if r>0 and 0<=u<=1:hits.append(r)
            assert hits, ('missing source cuff section',y,j)
            radii.append(max(hits))
        result.append((y,center,radii))
    return result


def interpolate(rows, y):
    if y<=rows[0][0]:return rows[0][1:]
    if y>=rows[-1][0]:return rows[-1][1:]
    for a,b in zip(rows,rows[1:]):
        if a[0]<=y<=b[0]:
            t=(y-a[0])/(b[0]-a[0])
            return tuple([x+t*(z-x)for x,z in zip(aa,bb)]for aa,bb in zip(a[1:],b[1:]))


def angular(rs, theta):
    f=(theta%math.tau)/math.tau*len(rs);i=int(f)%len(rs);t=f-int(f)
    return rs[i]*(1-t)+rs[(i+1)%len(rs)]*t


def cuff_map(base, source_rows, target_rows):
    def fn(p):
        x,y,z=base(p)
        if y>=-.15:return x,y,z
        center,rs=interpolate(source_rows,y)
        tc,tr=interpolate(target_rows,y)
        dx,dz=x-center[0],z-center[1]
        theta=math.atan2(dz,dx)
        scale=angular(tr,theta)/angular(rs,theta)
        return tc[0]+dx*scale,y,tc[1]+dz*scale
    return fn


def containment(vertices, faces, points):
    # Finite witness sampling ONLY; not continuous contact or art acceptance.
    triangles=[[vertices[i][0] for i in f]for f in faces]
    direction=unit((.721,.439,.534))
    outside=[]
    for i,p in enumerate(points):
        p=(p[0],max(p[1],MOUTH+2e-6),p[2])
        hits=sorted(t for a,b,c in triangles if (t:=ray_hit(p,direction,a,b,c)) is not None)
        unique=[]
        for t in hits:
            if not unique or abs(t-unique[-1])>1e-6:unique.append(t)
        if len(unique)%2!=1:outside.append(i)
    return {'tested':len(points),'outside_count':len(outside),'outside_indices':outside,
            'method':'nonaxial ray parity; open mouth, boundary query nudged 2e-6; no synthetic mouth cap',
            'limits':'Finite sampled witnesses; not continuous collision/contact, art or native fit acceptance'}


def main():
    assert not OUT.exists(), 'One fitted set only; do not overwrite an existing candidate'
    raw_hashes={name:sha((TRIAL/'service'/name/'model.glb').read_bytes())for name in ('saber','glove')}
    assert raw_hashes=={'saber':'9feaa85ebe06f1df1689810394d95906787883d9f79360213472565ab2bb35fb','glove':'dc41b16e331392b0c0a8dfe46559036e3ecc55dd199f5889bbf97041203d349b'}
    design=json.loads(FIXTURE.read_text());assert len(design['left_convention_points_before_socket'])==3577
    fixture_hash=sha(FIXTURE.read_bytes())
    # Reuse ONLY existing matched-cuff math, never procedural upper geometry.
    spec=importlib.util.spec_from_file_location('prior_glove',ROOT/'scripts/ghosts-r7-reference-glove.py')
    import sys
    sys.dont_write_bytecode=True  # Keep all outputs inside fit/; no sibling caches.
    prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior)
    OUT.mkdir()
    doc,buf=load(TRIAL/'service/saber/model.glb');vs,fs=geometry(doc,buf)
    bb=bounds([v[0]for v in vs]);sy=LENGTH/(bb[1][1]-bb[0][1])
    raw_grip_y=bb[0][1]+G/sy
    # Raw Y-long -> author Blender +Y -> exported -Z. Dorsal raw Z -> GLTF +Y.
    sx,sz=.075,.12;cx,cz=.070273,-.002413
    saber=lambda p:((p[0]-cx)*sx,(p[2]-cz)*sz,-(p[1]-bb[0][1])*sy)
    fitted=[(saber(p),normal_at(saber,p,n),uv)for p,n,uv in vs]
    report={'source_hashes':raw_hashes,'fixture_sha256':fixture_hash,'outputs':[],
            'source_previews_inspected':['front','right','back','left'],
            'visual_notes':'Saber retains crooked blade, sculpted grip/strap and texture markings. Glove retains organic thumb, palm cut-in, white/cyan panels and texture details. Service previews are not fitted/native renders.',
            'saber':{'raw_to_gltf_affine_rows':[[sx,0,0,-cx*sx],[0,0,sz,-cz*sz],[0,-sy,0,bb[0][1]*sy]],
                     'raw_grip':[cx,raw_grip_y,cz],'g':G,'gltf_grip':[0,0,-G],
                     'authored_length':LENGTH,'stage_scale':2,'frame':'author Blender +Y distal/+Z dorsal => GLTF -Z distal/+Y dorsal; childY-90/socketY+90 cancel',
                     'seats':{'left':[.042,.073],'right':[-.040,.0735]},
                     'hand_z_equation':'2*(g-BlenderY); no per-hand meshes or transforms authored',
                     'cross_section_scale_note':'Shared anisotropic affine narrows actual Meshy grip; no procedural replacement or contact certification'},
            'glove':{'frame':'Canonical LEFT glTF +Y distal/+X thumb/+Z dorsal; factory .75; child+Z.05 cancelled by existing socket anchor; Ry+/-90 only; right child X mirror ONCE',
                     'upper_shared_from_y':-.15,'mouth_y':MOUTH,'native_views_pending':True},
            'limitations':['No Blender/native importer or fitted multiview render run; explicit parent D GO required.',
                           'No actual private app capture, continuous contact, art, installed or Quest certification.',
                           'Meshy normal/baseColor/metallicRoughness textures retained, not flattened into old four untextured materials.',
                           'Open cut cuff is a single textured double-sided surface, not a newly fabricated thick padding cavity.']}
    report['outputs'].append(emit(doc,buf,fitted,fs,OUT/'low.glb'))
    assert report['outputs'][-1]['triangles']<=1500
    doc,buf=load(TRIAL/'service/glove/model.glb');vs,fs=geometry(doc,buf)
    bb=bounds([v[0]for v in vs]);gy=(.281209201-MOUTH)/(bb[1][1]-(-.8));oy=MOUTH+gy*.8
    def base(p):
        x=.40*p[0]+.015;y=gy*p[1]+oy;z=.32*p[2]-.01
        # Common palmar clearance only, smoothly vanishing distally; same upper all cases.
        t=max(0.,min(1.,(.16-y)/.16));t=t*t*(3-2*t)
        if z<0:z*=1+.85*t
        return x,y,z
    basevs=[(base(p),n,uv)for p,n,uv in vs]
    hs=[MOUTH,-.21,-.19,-.17,-.15]
    source_rows=sections(basevs,fs,hs)
    report['glove']['base_affine_rows']=[[.40,0,0,.015],[0,gy,0,oy],[0,0,.32,-.01]]
    report['glove']['common_palmar_warp']='z<0 multiplied by 1+.85*smoothstep(clamp((.16-y)/.16)); upper/thumb shared unchanged across all four variants'
    report['glove']['cut_raw_y']=-.8
    report['glove']['cuff_source_sections']=source_rows
    upper_hashes=[]
    for lod in ('high','low'):
        for hand in ('left','right'):
            case='body-'+lod+'-'+hand
            profile=prior.organic_profiles(design,32,25,9,case_key=case)
            target=[]
            for y in hs[:-1]:
                row=next(r for r in profile['outer']if abs(r[0][2]-y)<1e-7)
                # Existing row is Blender(X,Y,Z); export GLTF(X,Z,-Y).
                polygon=[(p[0],-p[1])for p in row]
                center=tuple(sum(p[k]for p in polygon)/len(polygon)for k in range(2))
                rs=[]
                for j in range(128):
                    dx,dz=math.cos(j*math.tau/128),math.sin(j*math.tau/128);hits=[]
                    for a,b in zip(polygon,polygon[1:]+polygon[:1]):
                        ex,ez=b[0]-a[0],b[1]-a[1];ax,az=a[0]-center[0],a[1]-center[1];den=dx*ez-dz*ex
                        if abs(den)<1e-10:continue
                        r=(ax*ez-az*ex)/den;u=(ax*dz-az*dx)/den
                        if r>0 and 0<=u<=1:hits.append(r)
                    assert hits
                    rs.append(max(hits))
                target.append((y,center,rs))
            target.append(source_rows[-1])
            fn=cuff_map(base,source_rows,target)
            fitted=[(fn(p),normal_at(fn,p,n),uv)for p,n,uv in vs]
            upper=sha(b''.join(struct.pack('<3f',*p)for p,n,uv in fitted if p[1]>=-.15))
            upper_hashes.append(upper)
            cv,cf,cut_count=clip(fitted,fs,MOUTH)
            r=emit(doc,buf,cv,cf,OUT/('game-'+case+'.glb'))
            assert r['triangles']<=2500
            # Test actual on-disk float32 reimport, not design doubles.
            rd,rb=load(OUT/r['file']);rv,rf=geometry(rd,rb)
            ids=prior.cuff_case_indices(design,case)
            r.update({'case':case,'matched_cuff_count':len(ids)-2630,'excluded_foreign_cuff_count':3577-len(ids),
                      'shared_hand_count':2630,'upper_position_hash':upper,'new_cut_edge_vertices':cut_count,
                      'target_cuff_sections':target,'source_uvs_preserved_except_cut_interpolation':True,
                      'witness_sampling':containment(rv,rf,[design['left_convention_points_before_socket'][i]for i in ids])})
            report['outputs'].append(r)
    assert len(set(upper_hashes))==1
    assert sha(FIXTURE.read_bytes())==fixture_hash
    assert raw_hashes=={name:sha((TRIAL/'service'/name/'model.glb').read_bytes())for name in ('saber','glove')}
    report['glove']['all_four_upper_position_hashes_identical']=True
    report['native_ready']='Reopen all five GLBs in installed Blender on assigned D after parent GO; inspect transforms, materials/UVs/counts and render views; then separate private capture. No automatic D load.'
    (OUT/'fit.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:v for k,v in report.items()if k!='outputs'},indent=2))
    print(json.dumps([{k:r[k]for k in ('file','sha256','bytes','triangles') }|({'outside_witnesses':r['witness_sampling']['outside_count']}if 'witness_sampling'in r else {})for r in report['outputs']],indent=2))


def native_check():
    """READY ONLY: installed Blender on assigned D, AFTER explicit parent GO.

    Caller owns existing contained launch/observer/physical-return controls.
    This function never starts a process, Docker, remote connection or API.
    """
    import bpy
    from mathutils import Vector, Matrix
    import sys
    args=sys.argv[sys.argv.index('--')+1:]
    folder=Path(args[args.index('--native-check')+1]).resolve()
    manifest=json.loads((folder/'fit.json').read_text())
    output=folder/'native'
    output.mkdir(exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    scene=bpy.context.scene
    scene.render.engine='CYCLES';scene.cycles.device='CPU'
    scene.cycles.samples=12;scene.cycles.use_denoising=False
    scene.render.threads_mode='FIXED';scene.render.threads=4
    scene.render.resolution_x=scene.render.resolution_y=640
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'
    scene.world=bpy.data.worlds.new('Meshy inspection');scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.18,.21,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.55
    for name,xyz,power in [('key',(1,-2,2),110),('fill',(-2,-1,1),65),('rim',(1,2,2),100)]:
        light=bpy.data.lights.new(name,'AREA');light.energy=power;light.size=1.2
        obj=bpy.data.objects.new(name,light);scene.collection.objects.link(obj);obj.location=xyz
        obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
    camera=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'))
    scene.collection.objects.link(camera);scene.camera=camera;camera.data.type='ORTHO'
    results=[];all_meshes=[]
    for row in manifest['outputs']:
        original=folder/row['file'];assert sha(original.read_bytes())==row['sha256']
        before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(original))
        imported=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
        assert imported
        bpy.ops.object.select_all(action='DESELECT')
        for obj in imported:obj.select_set(True)
        bpy.context.view_layer.objects.active=imported[0]
        roundtrip=output/row['file']
        bpy.ops.export_scene.gltf(filepath=str(roundtrip),export_format='GLB',use_selection=True,
            export_apply=True,export_yup=True,export_materials='EXPORT',export_texcoords=True,
            export_normals=True,export_colors=False)
        for obj in imported:bpy.data.objects.remove(obj,do_unlink=True)
        before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(roundtrip))
        reopened=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
        triangles=sum(sum(len(p.vertices)-2 for p in o.data.polygons)for o in reopened)
        assert triangles==row['triangles'],(row['file'],triangles,row['triangles'])
        assert all(len(o.data.uv_layers)>0 for o in reopened)
        d,b=load(roundtrip)
        assert len(d.get('images',[]))==3 and len(d['materials'])==1
        material=d['materials'][0]
        assert material.get('normalTexture') and material['pbrMetallicRoughness'].get('baseColorTexture') and material['pbrMetallicRoughness'].get('metallicRoughnessTexture')
        # Render the native exported-and-reimported actual mesh, not source data.
        coords=[o.matrix_world@v.co for o in reopened for v in o.data.vertices]
        bb=bounds(coords);center=Vector(tuple((a+b)/2 for a,b in zip(*bb)))
        extent=max(b-a for a,b in zip(*bb));camera.data.ortho_scale=extent*1.3
        if row['file']=='low.glb':
            # Saber +Y Blender distal, +Z dorsal; look down -Z for FRONT.
            directions=[('front',(0,0,2),(0,1,0)),('side',(2,0,0),(0,1,0)),('back',(0,0,-2),(0,1,0)),('three-quarter',(1,0,2),(0,1,0)),('top',(0,2,0),(0,0,1))]
        else:
            # Glove GLTF +Y distal -> Blender +Z; GLTF +Z dorsal -> Blender -Y.
            directions=[('front',(0,-2,0),(0,0,1)),('side',(2,0,0),(0,0,1)),('back',(0,2,0),(0,0,1)),('three-quarter',(1,-2,.25),(0,0,1)),('top',(0,0,2),(0,1,0))]
        views=[]
        for name,direction,up in directions:
            camera.location=center+Vector(direction)
            forward=(center-camera.location).normalized();right=forward.cross(Vector(up)).normalized();vertical=right.cross(forward).normalized()
            camera.rotation_euler=Matrix((right,vertical,-forward)).transposed().to_euler()
            filename=original.stem+'-'+name+'.png';scene.render.filepath=str(output/filename)
            bpy.ops.render.render(write_still=True);views.append(filename)
        for obj in reopened:obj.hide_render=True;obj.hide_set(True)
        all_meshes.extend(reopened)
        results.append({'file':row['file'],'native_roundtrip_triangles':triangles,'uv_layers_present':True,
            'three_pbr_images_present':True,'native_roundtrip_sha256':sha(roundtrip.read_bytes()),'views':views})
    bpy.ops.wm.save_as_mainfile(filepath=str(output/'meshy-fitted-editable.blend'),compress=True)
    (output/'native.json').write_text(json.dumps({'blender':bpy.app.version_string,'results':results,
        'art_or_factory_acceptance':False,'image_analysis_pending_physical_return':True},indent=2)+'\n')


def annotate_hold():
    """Metadata-only handoff; NEVER changes any GLB or calls native software."""
    path=OUT/'fit.json';report=json.loads(path.read_text())
    design=json.loads(FIXTURE.read_text());points=design['left_convention_points_before_socket']
    assert sha(FIXTURE.read_bytes())==report['fixture_sha256']
    def add(a,b):return tuple(x+y for x,y in zip(a,b))
    def mul(a,t):return tuple(x*t for x in a)
    def nearest(p,a,b,c):
        # Closest point on a triangle, vertex/edge/face regions.
        ab,ac,ap=sub(b,a),sub(c,a),sub(p,a);d1,d2=dot(ab,ap),dot(ac,ap)
        if d1<=0 and d2<=0:return a
        bp=sub(p,b);d3,d4=dot(ab,bp),dot(ac,bp)
        if d3>=0 and d4<=d3:return b
        vc=d1*d4-d3*d2
        if vc<=0 and d1>=0 and d3<=0:return add(a,mul(ab,d1/(d1-d3)))
        cp=sub(p,c);d5,d6=dot(ab,cp),dot(ac,cp)
        if d6>=0 and d5<=d6:return c
        vb=d5*d2-d1*d6
        if vb<=0 and d2>=0 and d6<=0:return add(a,mul(ac,d2/(d2-d6)))
        va=d3*d6-d5*d4
        if va<=0 and d4-d3>=0 and d5-d6>=0:return add(b,mul(sub(c,b),(d4-d3)/((d4-d3)+(d5-d6))))
        den=va+vb+vc
        if abs(den)<1e-20:return min((a,b,c),key=lambda q:dot(sub(p,q),sub(p,q)))
        return add(a,add(mul(ab,vb/den),mul(ac,vc/den)))
    upper=[]
    for row in report['outputs']:
        glb=OUT/row['file'];assert sha(glb.read_bytes())==row['sha256']
        row['absolute_path']=str(glb)
        row['native_import_pending']=True
        row['blender_native_import_or_roundtrip_executed']=False
        if 'case' not in row:continue
        d,b=load(glb);vertices,faces=geometry(d,b)
        selected=[v for v in vertices if v[0][1]>=-.15]
        h={name:sha(b''.join(struct.pack('<'+('2f'if k==2 else'3f'),*v[k])for v in selected))
           for k,name in enumerate(('position','normal','uv'))}
        row['actual_export_shared_upper']={'count':len(selected),'hashes':h,
            'meaning':'Identical across four fitted variants; raw upper was commonly affine-transformed/palmar-warped, NOT byte-identical raw positions. Upper UVs unchanged.'}
        upper.append(h)
        lod,hand=row['case'].split('-')[1:]
        own=sorted(i for s in design['cuff_sections']if(s['lod'],s['hand'])==(lod,hand)
            for i in range(s['witness_start'],s['witness_start']+s['witness_count']))
        ids=list(range(2630))+own
        row['tested_fixture_global_ids']=ids
        row['own_cuff_fixture_global_ids']=own
        row['foreign_cuff_fixture_global_ids_excluded']=[i for i in range(2630,3577)if i not in set(own)]
        triangles=[[vertices[i][0]for i in f]for f in faces]
        failures=[]
        for local in row['witness_sampling']['outside_indices']:
            global_id=ids[local];p=points[global_id]
            best=None
            for triangle_id,t in enumerate(triangles):
                q=nearest(p,*t);distance=math.sqrt(dot(sub(p,q),sub(p,q)))
                if best is None or distance<best[0]:best=(distance,triangle_id,q)
            item={'case_local_index':local,'fixture_global_id':global_id,
                'fixture_group':'bind_hand'if global_id<1315 else'corrected_posed_hand'if global_id<2630 else'own_cuff',
                'point_glb_design':p,'failure':'outside by finite ray parity; not continuous-contact classification',
                'nearest_surface_unsigned_distance_asset_units':best[0],
                'nearest_export_triangle_id':best[1],'nearest_surface_point_glb_design':best[2]}
            for section in design['posed_cases']+design['cuff_sections']:
                if section['witness_start']<=global_id<section['witness_start']+section['witness_count']:
                    item['source_case']={k:section[k]for k in ('lod','hand','plane_glb_y')if k in section}
                    if 'vertex_indices'in section:item['source_body_vertex_index']=section['vertex_indices'][global_id-section['witness_start']]
                    break
            failures.append(item)
        row['witness_sampling']['failures']=failures
        ds=[f['nearest_surface_unsigned_distance_asset_units']for f in failures]
        row['witness_sampling']['failed_witness_nearest_surface_distance_range_asset_units']=[min(ds),max(ds)]
        row['witness_sampling']['distance_limits']='Unsigned distance to actual float32 exported triangles; not signed penetration depth, not calibrated metres, not contact clearance. Ray classification may be affected by raw/open topology.'
    assert all(h==upper[0]for h in upper)
    report['glove']['actual_export_four_upper_position_normal_uv_hashes_identical']=True
    report['source_handoff_status']='HOLD: sole candidate geometry frozen; Bead9.2 open pending actual SDK/private-build assessment'
    report['next_boundary']='Parent byte-verification of five GLBs, then capture worker d374 genuine SDK import/private build and all80 actual views. NOT Blender roundtrip proof.'
    report['native_ready']='UNEXECUTED/NOT AUTHORIZED: native-check entry retained only. No Blender PATH; Docker image query denied/unavailable UNKNOWN; no install/sudo/GPU/native launch or further geometry pass. Parent chose genuine SDK/private capture next.'
    report['prohibited_next_actions']=['further geometry changes','native-check launch','Blender installation','D/GPU load','more cloud generation','additional critics']
    for row in report['outputs']:assert sha((OUT/row['file']).read_bytes())==row['sha256']
    assert sha(FIXTURE.read_bytes())==report['fixture_sha256']
    path.write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps([{'case':r['case'],'outside':r['witness_sampling']['outside_count'],
        'unsigned_nearest_surface_distance_range':r['witness_sampling']['failed_witness_nearest_surface_distance_range_asset_units']}
        for r in report['outputs']if 'case'in r],indent=2))
    print('HOLD metadata updated; five GLBs and fixture unchanged; upper position/normal/UV hashes identical.')


if __name__=='__main__':
    import sys
    if '--annotate-hold' in sys.argv:annotate_hold()
    elif '--native-check' in sys.argv:native_check()
    else:main()
