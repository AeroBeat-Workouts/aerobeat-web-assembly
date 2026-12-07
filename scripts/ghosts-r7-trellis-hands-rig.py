"""Owned .8 TRELLIS hand replacement; no procedural-body generation.

Input: .9 body directory with high-body.ply, low-body.ply and geometry.json.
Coordinates already canonical +Y-up/-Z-front, identity transforms, ground0.
Never rotate, rescale or independently normalize this handoff. Supply actual signed wrist cut planes explicitly.
No automatic body alignment or bone movement. Default renders hands/body BEFORE
rigging. --rig is separate approved scope, never implied by source checks.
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


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--body-dir',type=Path);parser.add_argument('--out',type=Path)
    parser.add_argument('--left-cut-x',type=float);parser.add_argument('--right-cut-x',type=float)
    parser.add_argument('--rig',action='store_true');parser.add_argument('--self-check',action='store_true')
    parser.add_argument('--check-inputs',action='store_true');args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    existing=source_module(ROOT/'scripts/ghosts-r7-reference-blender.py','r7_existing')
    lib=existing.rig_module();p=existing.parameters(None)
    if args.self_check:cpu_check(p,lib);return
    if not args.body_dir or not args.out or args.out.exists():parser.error('Supply .9 canonical body directory and fresh output')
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
    if args.rig:
        tree=ast.parse((ROOT/'scripts/ghosts-r6-standard-blender.py').read_text())
        node=next(n for n in ast.walk(tree) if isinstance(n,ast.FunctionDef) and n.name=='refine_hinge_weights')
        ns={};exec(compile(ast.Module(body=[node],type_ignores=[]),'R6 hinge fields','exec'),ns)
        report['weights']={}
        for label,obj in meshes.items():
            report['weights'][label]=lib.skin_mesh(obj,rig);ns['refine_hinge_weights'](obj)
            # Reuse owned R7 distal Wrist/Hand field; no finger bones or poses.
            for v in obj.data.vertices:
                x=abs(v.co.x)
                if x<1.38 or abs(v.co.y-2.62)>.20:continue
                side='Left' if v.co.x>0 else 'Right'
                t=max(0.,min(1.,(x-1.42)/.16));t=t*t*(3-2*t)
                for group in obj.vertex_groups:group.remove([v.index])
                obj.vertex_groups[side+'Wrist'].add([v.index],1-t,'REPLACE')
                obj.vertex_groups[side+'Hand'].add([v.index],t,'REPLACE')
            facts=lib.mesh_summary(obj);report['weights'][label].update(facts)
            if facts['maxInfluences']>4 or facts['unweightedVertices'] or facts['maxWeightSumError']>1e-5:raise ValueError('R6 weights invalid')
        report['rigged']=True;bpy.ops.wm.save_as_mainfile(filepath=str(out/'rigged.blend'))
    assert rest=={b.name:[list(r) for r in b.matrix_local] for b in rig.data.bones}
    (out/'result.json').write_text(json.dumps(report,indent=2)+'\n')
    print('R7_TRELLIS_HANDS_RESULT '+json.dumps({'out':str(out),'rigged':report['rigged'],'visualAcceptance':'PENDING'}),flush=True)


if __name__=='__main__':main()
