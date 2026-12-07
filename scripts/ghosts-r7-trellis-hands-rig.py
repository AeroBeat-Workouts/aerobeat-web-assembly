"""Owned .8 TRELLIS hand replacement; no procedural-body generation.

Input: .9 body directory with high-body.ply, low-body.ply and geometry.json.
Coordinates already canonical +Y-up/-Z-front, identity transforms, ground0.
Never rotate, rescale or independently normalize this handoff. Supply actual signed wrist cut planes explicitly.
No automatic body alignment. Body mode only builds/renders unrigged hands.
Explicit --input-hands rigs the accepted saved file WITHOUT rebuilding/rendering;
only distal arm rest/weight fields fit to its actual HIGH wrist anchors.
Source checks never authorize native execution. No rebuild-with--rig route.
"""
import argparse
import ast
import importlib.util
import json
import math
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parents[1]
R6=ROOT/'design/ghosts/evidence/round6-standard-001/rigged-006'


def source_module(path,name):
    spec=importlib.util.spec_from_file_location(name,path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    return module


def hand_geometry(side,cut,center,radii,p):
    """One connected palm/four fingers/thumb with ONE open wrist ring.

    Reuses authored straight digit lengths/radius and horizontal palm concept;
    shared root topology replaces overlapping ellipsoid/digit-root seams.
    Returns actual runtime vertices/faces, not a separate test simulation.
    """
    vertices=[];faces=[]
    def vertex(co):
        vertices.append((cut+side*co[0],center[0]+co[1],center[1]+co[2]))
        return len(vertices)-1
    # Four finger panels alternate with three narrow web panels. Palms lie XZ.
    half_width=.092;gap=.006;width=(2*half_width-3*gap)/4;zs=[-half_width]
    for i in range(7):zs.append(zs[-1]+(width if i%2==0 else gap))
    for row,(u,ry,rz) in enumerate(((.050,radii[0],radii[1]),(.095,.033,.082),(.160,.026,half_width))):
        for sign_y in (-1,1):
            for z in zs:
                t=z/half_width
                if row==0:
                    # Oval perimeter, with distinct endpoints on each half.
                    theta=t*(math.pi/2-.18)
                    vertex((u,sign_y*ry*math.cos(theta),rz*math.sin(theta)))
                else:
                    arch=1-t*t
                    vertex((u+(.008*arch if row==2 else 0),
                            sign_y*ry*(.72+.28*arch)+.003*arch,z*rz/half_width))
    def index(row,upper,z):return row*16+upper*8+z
    for row in range(2):
        for upper in range(2):
            for z in range(7):faces.append((index(row,upper,z),index(row,upper,z+1),index(row+1,upper,z+1),index(row+1,upper,z)))
        for z in (0,7):
            # This side panel is the actual thumb root, not a closed overlap.
            if row==1 and z==0:continue
            faces.append((index(row,0,z),index(row+1,0,z),index(row+1,1,z),index(row,1,z)))
    def branch(root,delta,radius):
        corners=[vertices[i] for i in root]
        c=tuple(sum(v[j] for v in corners)/4 for j in range(3))
        previous=None
        for t,shrink in ((.12,.95),(.78,.95),(.94,.78),(1.,.48)):
            ring=[]
            for i in range(4):
                for neighbor in ((i-1)%4,(i+1)%4):
                    offset=[.7*corners[i][j]+.3*corners[neighbor][j]-c[j] for j in range(3)]
                    half_y=max(abs(v[1]-c[1]) for v in corners)
                    offset[1]*=radius/max(half_y,1e-6)
                    co=tuple(c[j]+delta[j]*t+offset[j]*shrink for j in range(3))
                    vertices.append(co);ring.append(len(vertices)-1)
            if previous is None:
                for i in range(4):
                    k=(i+1)%4
                    faces.append((root[i],ring[2*i],ring[2*i+1]))
                    faces.append((root[i],root[k],ring[2*k],ring[2*i+1]))
            else:
                for i in range(8):faces.append((previous[i],previous[(i+1)%8],ring[(i+1)%8],ring[i]))
            previous=ring
        faces.append(tuple(previous))
    for z in range(7):
        root=(index(2,0,z),index(2,0,z+1),index(2,1,z+1),index(2,1,z))
        if z%2:faces.append(root)
        else:branch(root,(side*p['finger_lengths'][z//2],0,0),p['finger_radius'])
    root=(index(1,0,0),index(2,0,0),index(2,1,0),index(1,1,0))
    branch(root,(side*.105,-.006,-.062),p['finger_radius']*1.05)
    wrist=[index(0,0,z) for z in range(8)]+[index(0,1,z) for z in reversed(range(8))]
    return vertices,faces,wrist


def cuff_point(side,cut,center,radii,co):
    """Only a NEW local ring: retain original cut/body vertices verbatim."""
    dy,dz=co[1]-center[0],co[2]-center[1]
    radial=math.hypot(dy/radii[0],dz/radii[1])
    if radial<1e-8:raise ValueError('Degenerate wrist profile')
    blend=.5+.5/radial
    return (cut+side*.018,center[0]+dy*blend,center[1]+dz*blend)


def cpu_check(p,lib):
    for side in (-1,1):
      for radii in ((.028,.045),(.063,.065)):
        cut=side*1.35;center=(2.62,0)
        vertices,faces,wrist=hand_geometry(side,cut,center,radii,p)
        edges={};adj={i:set() for i in range(len(vertices))}
        for f in faces:
            for a,b in zip(f,f[1:]+f[:1]):
                edge=tuple(sorted((a,b)));edges[edge]=edges.get(edge,0)+1
                adj[a].add(b);adj[b].add(a)
            for i in range(1,len(f)-1):
                a,b,c=(vertices[j] for j in (f[0],f[i],f[i+1]))
                u=[b[j]-a[j] for j in range(3)];v=[c[j]-a[j] for j in range(3)]
                assert sum((u[(j+1)%3]*v[(j+2)%3]-u[(j+2)%3]*v[(j+1)%3])**2 for j in range(3))>1e-18
        expected={tuple(sorted((a,b))) for a,b in zip(wrist,wrist[1:]+wrist[:1])}
        assert {e for e,n in edges.items() if n==1}==expected
        assert all(n in (1,2) for n in edges.values())
        seen={0};pending=[0]
        while pending:
            for n in adj[pending.pop()]-seen:seen.add(n);pending.append(n)
        assert len(seen)==len(vertices) and len(vertices)-len(edges)+len(faces)==1
        assert all(math.isfinite(x) for v in vertices for x in v)
        assert sum(len(f)-2 for f in faces)==398
        for i in wrist:
            co=vertices[i]
            assert abs(((co[1]-center[0])/radii[0])**2+((co[2]-center[1])/radii[1])**2-1)<1e-10
            cuff=cuff_point(side,cut,center,radii,co)
            assert abs(cuff[0]-(cut+side*.018))<1e-10 and all(math.isfinite(x) for x in cuff)
        previous_z=None
        for digit in range(4):
            rings=[vertices[48+digit*32+k*8:48+digit*32+(k+1)*8] for k in range(4)]
            centers=[tuple(sum(v[j] for v in ring)/8 for j in range(3)) for ring in rings]
            assert all(side*(b[0]-a[0])>0 for a,b in zip(centers,centers[1:]))
            assert all(abs(c[j]-centers[0][j])<1e-10 for c in centers for j in (1,2))
            if previous_z is not None:assert min(v[2] for ring in rings for v in ring)>previous_z
            previous_z=max(v[2] for ring in rings for v in ring)
            span=lambda ring:max(v[1] for v in ring)-min(v[1] for v in ring)
            assert span(rings[-1])>.45*span(rings[1])  # Blunt cap, not old .12 needle taper.
        thumb=[vertices[176+k*8:176+(k+1)*8] for k in range(4)]
        tc=[tuple(sum(v[j] for v in ring)/8 for j in range(3)) for ring in thumb]
        assert all(side*(b[0]-a[0])>0 and b[2]<a[2] for a,b in zip(tc,tc[1:]))
        assert span(thumb[-1])>.45*span(thumb[1])
        assert len(vertices)==208  # Four32-vertex digits + thumb, shared48-vertex palm.
    assert len(lib.BONE_NAMES)==31
    result=lib.validate_pair(R6/'high.glb',R6/'low.glb')
    assert result['sameSkeletonAndClips'] and 'bpy' not in sys.modules
    print(json.dumps({'sourceOnly':True,'bpyLoaded':False,'actualHandGeneratorOpenWristEdges':16,
                      'trianglesPerUnattachedHand':sum(len(f)-2 for f in faces),'sharedFrozenJoints':31,
                      'attachmentAndArtAcceptance':'NOT RUN'}))


def attach_hand(obj,side,cut,p,lib):
    import bmesh
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=1e-6,
                          plane_co=(cut,0,0),plane_no=(side,0,0),clear_outer=True,clear_inner=False)
    boundary=[e for e in bm.edges if e.is_boundary]
    if not boundary or any(abs(v.co.x-cut)>1e-4 for e in boundary for v in e.verts):
        raise ValueError('Cut must leave only the actual wrist boundary; inspect cut plane')
    bv={v for e in boundary for v in e.verts}
    if any(sum(e in boundary for e in v.link_edges)!=2 for v in bv):
        raise ValueError('Wrist boundary is not a simple cycle')
    pending=[next(iter(bv))];seen=set(pending)
    while pending:
        for edge in pending.pop().link_edges:
            if edge not in boundary:continue
            for v in edge.verts:
                if v not in seen:seen.add(v);pending.append(v)
    if seen!=bv:raise ValueError('Multiple cut loops: source hand not cleanly isolated')
    center=tuple(sum(v.co[j] for v in bv)/len(bv) for j in (1,2))
    radii=tuple((max(v.co[j] for v in bv)-min(v.co[j] for v in bv))/2 for j in (1,2))
    # Match the actual cut sampling first; never move retained source vertices.
    cuff={v:bm.verts.new(cuff_point(side,cut,center,radii,tuple(v.co))) for v in bv}
    for edge in boundary:
        a,b=edge.verts;bm.faces.new((a,b,cuff[b],cuff[a]))
    cuff_vertices=set(cuff.values())
    cuff_edges=[e for e in bm.edges if e.is_boundary and all(v in cuff_vertices for v in e.verts)]
    vertices,faces,wrist=hand_geometry(side,cut,center,radii,p)
    added=[bm.verts.new(v) for v in vertices]
    for f in faces:bm.faces.new([added[i] for i in f])
    wrist_vertices={added[i] for i in wrist}
    hand_edges=[e for e in bm.edges if e.is_boundary and all(v in wrist_vertices for v in e.verts)]
    bmesh.ops.bridge_loops(bm,edges=cuff_edges+hand_edges)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free()
    facts=lib.mesh_summary(obj)
    if any(facts[k] for k in ('boundaryEdges','nonmanifoldEdges','degenerateFaces','inconsistentWindingEdges')) or facts['connectedComponents']!=1:
        raise ValueError('Hand attachment did not produce one watertight manifold; stop')
    return {'cutX':cut,'actualWristCenter':[cut,*center],'cutVertices':len(bv),
            'newMatchedCuffVertices':len(cuff),'cuffDistance':.018,'ovalHandRootDistance':.050,'summary':facts}


def render_views(meshes,out,views):
    import bpy
    from mathutils import Matrix,Vector
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64
    scene.render.threads_mode='FIXED';scene.render.threads=4;scene.render.image_settings.file_format='PNG'
    scene.render.film_transparent=False;scene.use_nodes=False;scene.cycles.use_denoising=False
    scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
    scene.view_settings.exposure=-.7;scene.view_settings.gamma=1.;scene.view_settings.use_curve_mapping=False
    scene.display_settings.display_device='sRGB'
    scene.world=bpy.data.worlds.new('TRELLIS explicit gray review')
    scene.world.use_nodes=False;scene.world.color=(.25,.25,.25)
    clay=bpy.data.materials.new('TRELLIS neutral gray clay — zero maps');clay.use_nodes=True
    clay.diffuse_color=(.45,.45,.45,1)
    bsdf=clay.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=clay.diffuse_color
    bsdf.inputs['Roughness'].default_value=.8;bsdf.inputs['Metallic'].default_value=0.
    for obj in meshes.values():obj.data.materials.clear();obj.data.materials.append(clay)
    review={'engine':scene.render.engine,'device':scene.cycles.device,'samples':scene.cycles.samples,
            'threadsMode':scene.render.threads_mode,'threads':scene.render.threads,
            'denoising':scene.cycles.use_denoising,'displayDevice':scene.display_settings.display_device,
            'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,
            'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,
            'worldUsesNodes':scene.world.use_nodes,'worldColor':list(scene.world.color),
            'clayBaseColor':list(bsdf.inputs['Base Color'].default_value),
            'clayRoughness':bsdf.inputs['Roughness'].default_value,
            'imageTextureNodes':sum(n.type=='TEX_IMAGE' for n in clay.node_tree.nodes)}
    print('R7_TRELLIS_REVIEW_STATE '+json.dumps(review),flush=True)
    camera=bpy.data.objects.new('TRELLIS review camera',bpy.data.cameras.new('TRELLIS review camera'))
    scene.collection.objects.link(camera);scene.camera=camera;camera.data.type='ORTHO'
    for location,energy,size in (((-3,5,-5),700,4),((4,3,-2),500,3),((0,4,4),600,3)):
        data=bpy.data.lights.new('TRELLIS clay','AREA');data.energy=energy;data.shape='DISK';data.size=size
        lamp=bpy.data.objects.new('TRELLIS clay',data);scene.collection.objects.link(lamp);lamp.location=location
        lamp.rotation_euler=(Vector((0,1.7,0))-lamp.location).to_track_quat('-Z','Y').to_euler()
    def shoot(path,position,target,scale,resolution):
        camera.location=position;forward=(Vector(target)-camera.location).normalized()
        right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward).normalized()
        camera.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler();camera.data.ortho_scale=scale
        scene.render.resolution_x=resolution;scene.render.resolution_y=resolution;scene.render.resolution_percentage=100
        scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
        print('R7_TRELLIS_IMAGE_READY '+str(path),flush=True)
    for label,obj in meshes.items():
        for other in meshes.values():other.hide_render=other!=obj
        for view,position in views.items():shoot(out/(label+'-'+view+'.png'),position,(0,1.7,0),4.15,768)
        for side in ('Left','Right'):
            target=obj.get('wrist_'+side)
            if target is None:continue
            sign=1 if side=='Left' else -1;target=Vector(target)+Vector((sign*.17,0,0))
            for name,delta in (('dorsal',(0,1.5,-.5)),('palm',(0,-1.5,-.5))):
                shoot(out/(label+'-'+side+'-'+name+'.png'),target+Vector(delta),target,.60,512)
    return review


def fit_distal_rest(rest,anchors):
    """Production rest plan: change ONLY five distal bones per side."""
    fitted={n:dict(b,head=list(b['head']),tail=list(b['tail'])) for n,b in rest.items()}
    for side in ('Left','Right'):
        wrist=rest[side+'Wrist']['head'];target=anchors[side]
        delta=[target[i]-wrist[i] for i in range(3)]
        elbow=rest[side+'ForeArm']['head'];mid=[(a+b)/2 for a,b in zip(elbow,target)]
        fitted[side+'ForeArm']['tail']=mid
        fitted[side+'ForeArmTwist'].update(head=mid,tail=list(target))
        fitted[side+'Elbow']['tail']=mid
        for suffix in ('Wrist','Hand'):
            for end in ('head','tail'):
                fitted[side+suffix][end]=[a+b for a,b in zip(rest[side+suffix][end],delta)]
    return fitted


def smooth(t):
    t=max(0.,min(1.,t));return t*t*(3-2*t)


def along(p,a,b):
    d=[y-x for x,y in zip(a,b)]
    return sum((x-y)*z for x,y,z in zip(p,a,d))/sum(x*x for x in d)


def distal_weights(p,weights,rest):
    """Post-R6 distal correction, preserving elbow/other fields; None outside."""
    side='Left' if p[0]>0 else 'Right';sign=1 if p[0]>0 else -1
    elbow=rest[side+'ForeArm']['head'];wrist=rest[side+'Wrist']['head']
    u=along(p,elbow,wrist)
    center_y=elbow[1]+max(0.,min(1.,u))*(wrist[1]-elbow[1])
    axis=sign*(p[0]-elbow[0]);height=abs(p[1]-center_y)
    if axis<=0 or height>=.30:return None
    length=math.dist(elbow,wrist);span=.5*math.dist(wrist,rest[side+'Wrist']['tail'])
    twist=smooth(u);wrist_mix=smooth(1+(u-1)*length/span)
    hand=smooth(along(p,wrist,rest[side+'Hand']['head']))
    field=((1-wrist_mix)*(1-twist),(1-wrist_mix)*twist,wrist_mix*(1-hand),wrist_mix*hand)
    names=[side+n for n in ('ForeArm','ForeArmTwist','Wrist','Hand')]
    total=sum(weights.get(n,0) for n in names)
    blend=smooth(axis/(.25*abs(wrist[0]-elbow[0])))*smooth((.30-height)/.10)
    result=dict(weights)
    for name,value in zip(names,field):result[name]=(1-blend)*weights.get(name,0)+blend*total*value
    kept=sorted(((w,n) for n,w in result.items() if w>1e-8),reverse=True)[:4]
    total=sum(w for w,n in kept)
    if not total:raise ValueError('No distal skin weights')
    return {n:w/total for w,n in kept}


def low_elbow_weights(p,weights,rest):
    """ONE LOW-only .24 half-lobe; caller owns LOD selection. None outside.

    Rescale the existing upper/forearm split, never rebind or rerun heat.
    Pure-helper inputs have no surviving split: use the original R6 field
    distribution (including the existing distal pass) for that tiny remainder.
    """
    axis=abs(p[0]);side='Left' if p[0]>0 else 'Right'
    if not (.64<axis<1.12 and abs(p[1]-2.62)<.30 and abs(p[2])<.4):return None
    names=[side+n for n in ('Arm','ArmTwist','Elbow','ForeArm','ForeArmTwist')]
    if any(w>1e-8 and n not in names for n,w in weights.items()):
        raise ValueError('LOW elbow band must contain only its existing side family')
    total=sum(weights.get(n,0) for n in names)
    if total<=0:raise ValueError('Empty LOW elbow family')
    helper=smooth((axis-.64)/.24) if axis<=.88 else 1-smooth((axis-.88)/.24)
    active=names[:2] if axis<=.88 else names[3:]
    split=sum(weights.get(n,0) for n in active)
    if split>0:ratio={n:weights.get(n,0)/split for n in active}
    elif axis<=.88:
        upper=smooth((axis-.34)/.54);ratio=dict(zip(active,(1-upper,upper)))
    else:
        ratio=distal_weights(p,{side+'ForeArm':1.},rest)
        ratio={n:ratio.get(n,0) for n in active}
        mass=sum(ratio.values());ratio={n:w/mass for n,w in ratio.items()}
    result={names[2]:total*helper}
    result.update({n:total*(1-helper)*ratio[n] for n in active})
    kept=sorted(((w,n) for n,w in result.items() if w>1e-8),reverse=True)[:4]
    mass=sum(w for w,n in kept)
    return {n:w/mass for w,n in kept}


def hands_input_metadata(path):
    if path.suffix!='.blend' or not path.is_file() or not path.stat().st_size:
        raise ValueError('Actual saved hands.blend required')
    data=json.loads((path.parent/'result.json').read_text())
    if data['stage']!='hands-before-rig' or data['rigged']:raise ValueError('Actual unrigged hand-stage input required')
    for label in ('high','low'):
        stage=data['hands'][label];facts=stage['Right']['summary']
        if stage['maps'] or facts['connectedComponents']!=1 or any(facts[n] for n in ('boundaryEdges','nonmanifoldEdges','degenerateFaces','inconsistentWindingEdges')):
            raise ValueError('Input hands metadata is not closed/zero-map')
        if facts['triangles']>120000 or (label=='low' and facts['triangles']>=6000):raise ValueError('Input budget exceeded')
    return data


def rig_source_check(path,lib):
    data=hands_input_metadata(path)
    rest={n:{'parent':p,'head':list(h),'tail':list(t)} for n,p,h,t in lib.bone_spec()}
    anchors={s:data['hands']['high'][s]['actualWristCenter'] for s in ('Left','Right')}
    fitted=fit_distal_rest(rest,anchors)
    allowed={s+n for s in anchors for n in ('ForeArm','ForeArmTwist','Wrist','Hand','Elbow')}
    assert len(fitted)==31 and {n for n in rest if rest[n]!=fitted[n]}==allowed
    assert all(fitted[n]['parent']==rest[n]['parent'] for n in rest)
    for side in anchors:
        assert fitted[side+'Wrist']['head']==anchors[side]
        assert fitted[side+'ForeArm']['head']==rest[side+'ForeArm']['head']
        assert fitted[side+'Elbow']['head']==rest[side+'Elbow']['head']
        assert fitted[side+'Elbow']['tail']==fitted[side+'ForeArmTwist']['head']==fitted[side+'ForeArm']['tail']
        weights={side+'ForeArm':.5,side+'ForeArmTwist':.5}
        for key,end,expected in (('Wrist','head','Wrist'),('Hand','head','Hand'),('Hand','tail','Hand')):
            actual=distal_weights(fitted[side+key][end],weights,fitted)
            assert actual.get(side+expected,0)>1-1e-9 and len(actual)<=4 and abs(sum(actual.values())-1)<1e-12
        wrist=anchors[side];a=fitted[side+'ForeArm']['head']
        for t in (0.01,.25,.5,.8,.95,1.,1.1):
            point=[x+t*(y-x) for x,y in zip(a,wrist)]
            actual=distal_weights(point,weights,fitted)
            assert actual and max(actual.values())<=1 and min(actual.values())>=0 and len(actual)<=4 and abs(sum(actual.values())-1)<1e-12
        # Exercise production continuity at real elbow/wrist/hand boundaries,
        # including off-axis arm tissue; these are NOT native skin results.
        for point in (a,wrist,fitted[side+'Hand']['head'],[a[0],a[1],a[2]+.05]):
            pair=[]
            for epsilon in (-1e-8,1e-8):
                sample=[point[0]+epsilon,*point[1:]]
                pair.append(distal_weights(sample,weights,fitted) or weights)
            assert max(abs(pair[0].get(n,0)-pair[1].get(n,0)) for n in set(pair[0])|set(pair[1]))<1e-5
    assert 'bpy' not in sys.modules
    print(json.dumps({'sourceOnly':True,'bpyLoaded':False,'inputHands':str(path),'actualMetadataAnchors':anchors,
                      'changedBones':sorted(allowed),'nativeHeatGeometryRollWeightsAcceptance':'NOT RUN'}))


def rig_contract(rig,lib):
    guide={'schema':'aerobeat-r6-full29-v1','up':'+Y','front':'-Z','layoutRevision':2,
           'jointCount':len(rig.data.bones),'floorY':0,'matrixLayout':'column-major','jointOrder':list(lib.BONE_NAMES),
           'objectMatrix':lib._flat(rig.matrix_world),'bones':[]}
    for name in lib.BONE_NAMES:
        b=rig.data.bones[name];local=b.parent.matrix_local.inverted()@b.matrix_local if b.parent else b.matrix_local
        t,q,scale=local.decompose()
        guide['bones'].append({'name':name,'parent':b.parent.name if b.parent else None,
            'head':list(b.head_local),'tail':list(b.tail_local),'restWorld':lib._flat(b.matrix_local),
            'restLocal':lib._flat(local),'inverseBind':lib._flat(b.matrix_local.inverted()),
            'restLocalTranslation':list(t),'restLocalRotation':[q.x,q.y,q.z,q.w],'restLocalScale':list(scale)})
    return guide


def mesh_geometry_state(obj,lib):
    return (tuple(tuple(v.co) for v in obj.data.vertices),tuple(tuple(f.vertices) for f in obj.data.polygons),
            tuple(obj.data.materials),tuple(lib._flat(obj.matrix_world)))


def rig_saved_hands(path,out,lib):
    import bpy
    from mathutils import Vector
    bpy.ops.wm.open_mainfile(filepath=str(path.resolve()))
    rig=bpy.data.objects['R6Rig'];meshes={s:bpy.data.objects['TRELLIS '+s] for s in ('high','low')}
    if len(rig.data.bones)!=31 or set(rig.data.bones.keys())!=set(lib.BONE_NAMES):raise ValueError('Actual shared31 rig required')
    if sum(o.type=='ARMATURE' for o in bpy.data.objects)!=1:raise ValueError('One shared armature required')
    lib._identity(rig);rig.animation_data_clear();lib.reset_pose(rig)
    original={};before={}
    for label,obj in meshes.items():
        lib._identity(obj);original[label]=mesh_geometry_state(obj,lib);before[label]=lib.mesh_summary(obj)
        facts=before[label]
        if facts['connectedComponents']!=1 or any(facts[k] for k in ('boundaryEdges','nonmanifoldEdges','degenerateFaces','inconsistentWindingEdges')):
            raise ValueError('Loaded hands must be closed and manifold')
        if facts['triangles']>120000 or (label=='low' and facts['triangles']>=6000):raise ValueError('Loaded hands exceed budget')
        if any(n.type=='TEX_IMAGE' for m in obj.data.materials if m and m.use_nodes for n in m.node_tree.nodes):raise ValueError('Zero-map input required')
    before_guide=rig_contract(rig,lib);rest={b['name']:b for b in before_guide['bones']}
    anchors={s:list(meshes['high']['wrist_'+s]) for s in ('Left','Right')}
    fitted=fit_distal_rest(rest,anchors)
    allowed={s+n for s in anchors for n in ('ForeArm','ForeArmTwist','Wrist','Hand','Elbow')}
    front={n:rig.data.bones[n].matrix_local.to_3x3().col[2].copy() for n in allowed}
    lib._activate(rig);bpy.ops.object.mode_set(mode='EDIT')
    for name in allowed:
        b=rig.data.edit_bones[name];b.head=Vector(fitted[name]['head']);b.tail=Vector(fitted[name]['tail'])
        b.align_roll(front[name])  # Preserve old front reference projected onto each new shaft.
    bpy.ops.object.mode_set(mode='OBJECT');lib.reset_pose(rig)
    guide=rig_contract(rig,lib);actual={b['name']:b for b in guide['bones']}
    for name,b in actual.items():
        assert b['parent']==rest[name]['parent']
        assert all(abs(a-c)<1e-6 for end in ('head','tail') for a,c in zip(b[end],fitted[name][end]))
        if name not in allowed:assert max(abs(a-c) for a,c in zip(b['restWorld'],rest[name]['restWorld']))<1e-6
    tree=ast.parse((ROOT/'scripts/ghosts-r6-standard-blender.py').read_text())
    node=next(n for n in ast.walk(tree) if isinstance(n,ast.FunctionDef) and n.name=='refine_hinge_weights')
    ns={};exec(compile(ast.Module(body=[node],type_ignores=[]),'R6 hinge fields','exec'),ns)
    report={'stage':'rig-only','inputHands':str(path),'rigged':True,'anchorsFromHigh':anchors,
            'restChanges':{n:{'before':rest[n],'after':actual[n]} for n in sorted(allowed)},'weights':{}}
    for label,obj in meshes.items():
        weights=lib.skin_mesh(obj,rig)
        print('R7_TRELLIS_SKIN_INIT '+json.dumps({'lod':label,**weights}),flush=True)
        weights['hingeVertices']=ns['refine_hinge_weights'](obj)
        by_index={g.index:g.name for g in obj.vertex_groups};changed=0
        for v in obj.data.vertices:
            old={by_index[g.group]:g.weight for g in v.groups}
            field=distal_weights(tuple(v.co),old,actual)
            if field is None:continue
            for g in list(v.groups):obj.vertex_groups[g.group].remove([v.index])
            for name,value in field.items():obj.vertex_groups[name].add([v.index],value,'REPLACE')
            changed+=1
        lib._identity(obj);assert original[label]==mesh_geometry_state(obj,lib)
        assert obj.parent==rig and all(m.object==rig for m in obj.modifiers if m.type=='ARMATURE')
        facts=lib.mesh_summary(obj);weights.update(facts,distalVertices=changed,geometryUnchanged=True,maps=0)
        if facts['maxInfluences']>4 or facts['unweightedVertices'] or facts['maxWeightSumError']>1e-5:raise ValueError('Actual fitted R6 weights invalid')
        report['weights'][label]=weights
    rig.animation_data_clear();lib.reset_pose(rig);lib._identity(rig)
    guide=rig_contract(rig,lib);assert guide['jointCount']==31
    assert rig.animation_data is None
    assert all(max(abs(v-(1. if i//4==i%4 else 0.)) for i,v in enumerate(lib._flat(b.matrix_basis)))<1e-6 for b in rig.pose.bones)
    out.mkdir(parents=True);(out/'source.py').write_text(Path(__file__).read_text())
    (out/'rig-contract.json').write_text(json.dumps(guide,indent=2)+'\n')
    (out/'result.json').write_text(json.dumps(report,indent=2)+'\n')
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'rigged.blend'))
    print('R7_TRELLIS_RIG_RESULT '+json.dumps(report),flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__,allow_abbrev=False)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--body-dir',type=Path);mode.add_argument('--input-hands',type=Path,help='Rig ONLY the accepted saved hands.blend; no regeneration/rendering')
    parser.add_argument('--out',type=Path)
    parser.add_argument('--left-cut-x',type=float);parser.add_argument('--right-cut-x',type=float)
    parser.add_argument('--self-check',action='store_true')
    parser.add_argument('--check-inputs',action='store_true');args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    existing=source_module(ROOT/'scripts/ghosts-r7-reference-blender.py','r7_existing')
    lib=existing.rig_module();p=existing.parameters(None)
    if args.self_check:
        cpu_check(p,lib)
        if args.input_hands:rig_source_check(args.input_hands,lib)
        return
    if not args.out or args.out.exists():parser.error('Supply fresh output')
    if args.input_hands:
        if args.left_cut_x is not None or args.right_cut_x is not None:parser.error('Rig-only mode never cuts hands')
        if not args.input_hands.is_file():parser.error('Actual saved hands.blend required')
        if args.check_inputs:
            hands_input_metadata(args.input_hands)
            print(json.dumps({'sourceOnly':True,'inputHands':str(args.input_hands),'bpyLoaded':'bpy' in sys.modules}));return
        rig_saved_hands(args.input_hands,args.out,lib);return
    if not args.body_dir:parser.error('Supply canonical body directory OR accepted --input-hands')
    if not all((args.body_dir/name).is_file() for name in ('high-body.ply','low-body.ply','geometry.json')):parser.error('Actual .9 high/low PLY and geometry.json required')
    geometry=json.loads((args.body_dir/'geometry.json').read_text())
    if geometry['canonical_up']!='+Y' or geometry['canonical_front']!='-Z' or geometry['canonical_floor']!=0:parser.error('Canonical .9 handoff required; no second normalization')
    if args.left_cut_x is None or args.right_cut_x is None or not args.left_cut_x>0>args.right_cut_x:parser.error('Actual signed wrist cut coordinates required')
    if args.check_inputs:print(json.dumps({'sourceOnly':True,'canonicalCoordinatesRequired':True,'bpyLoaded':False}));return
    import bpy
    args.out.mkdir(parents=True);out=args.out
    (out/'source.py').write_text(Path(__file__).read_text())
    bpy.ops.wm.open_mainfile(filepath=str(R6/'character.blend'));rig=bpy.data.objects['R6Rig']
    rest={b.name:[list(r) for r in b.matrix_local] for b in rig.data.bones}
    assert len(rest)==31 and set(rest)==set(lib.BONE_NAMES)
    rig.animation_data_clear();lib.reset_pose(rig)
    for obj in list(bpy.data.objects):
        if obj!=rig:bpy.data.objects.remove(obj,do_unlink=True)
    meshes={};report={'stage':'hands-before-rig','input':str(args.body_dir),'hands':{},'rigged':False}
    for label in ('high','low'):
        # Y-forward/Z-up are the identity PLY I/O axes, NOT a second semantic
        # registration. The numeric mesh coordinates are already canonical.
        bpy.ops.wm.ply_import(filepath=str(args.body_dir/(label+'-body.ply')),
                              global_scale=1.,forward_axis='Y',up_axis='Z',merge_verts=False)
        obj=bpy.context.object;obj.name='TRELLIS '+label;meshes[label]=obj
        lib._identity(obj);obj.data.materials.clear();before=lib.mesh_summary(obj)
        measured=[[min(v.co[i] for v in obj.data.vertices) for i in range(3)],
                  [max(v.co[i] for v in obj.data.vertices) for i in range(3)]]
        expected=geometry['stages'][label+'_after_decimate_cleanup']
        if before['vertices']!=expected['vertices'] or before['triangles']!=expected['triangles'] or max(abs(a-b) for x,y in zip(measured,expected['bounds']) for a,b in zip(x,y))>1e-5:
            raise ValueError('PLY coordinates/counts differ from canonical .9 manifest; stop, no refit')
        if before['boundaryEdges'] or before['nonmanifoldEdges'] or before['connectedComponents']!=1:raise ValueError('Input retopo body is not one watertight manifold')
        minimum_z=min(v.co.z for v in obj.data.vertices)
        toe_z=min(rig.data.bones[s+'ToeBase'].tail_local.z for s in ('Left','Right'))
        report['hands'][label]={'before':before,'maps':0,'bodyMinimumZ':minimum_z,
            'frozenToeTailZ':toe_z,'toeTailBeyondWholeBodyBounds':max(0.,minimum_z-toe_z)}
        for side,sign,cut in (('Left',1,args.left_cut_x),('Right',-1,args.right_cut_x)):
            facts=attach_hand(obj,sign,cut,p,lib);report['hands'][label][side]=facts
            obj['wrist_'+side]=facts['actualWristCenter']
            target=rig.data.bones[side+'Wrist'].head_local
            facts['frozenRigWrist'] = list(target)
            facts['wristDeltaFromFrozenRig']=[a-b for a,b in zip(facts['actualWristCenter'],target)]
        triangles=lib.mesh_summary(obj)['triangles']
        if (label=='low' and triangles>=6000) or (label=='high' and triangles>120000):
            raise ValueError('Final body plus both hands exceeds high<=120000 or strict low<6000')
        for face in obj.data.polygons:face.use_smooth=True
        (out/'result.json').write_text(json.dumps(report,indent=2)+'\n')
    report['review']=render_views(meshes,out,existing.VIEWS)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'hands.blend'))
    assert rest=={b.name:[list(r) for r in b.matrix_local] for b in rig.data.bones}
    (out/'result.json').write_text(json.dumps(report,indent=2)+'\n')
    print('R7_TRELLIS_HANDS_RESULT '+json.dumps({'out':str(out),'rigged':report['rigged'],'visualAcceptance':'PENDING'}),flush=True)


if __name__=='__main__':main()
