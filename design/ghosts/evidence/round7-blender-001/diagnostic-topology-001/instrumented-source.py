#!/usr/bin/env python3
"""R7 reference-backed body on the immutable R6 armature; CPU Blender only.

Source/help checks use ordinary Python. Actual execution requires exact approved
front012 and a separately assigned Blender window. Other views/depth are authored
and inferred from that front, NOT automatic reconstruction or a qualified match.
Optional real additional references can be supplied; none are invented. Old R6 body
vertices are never used. Optional JSON parameters adjust this candidate's volumes
and reference alignment before a separately authorized execution.

blender -b -t 4 --python-exit-code 1 --python THIS -- --front FRONT012 \
  --out FRESH_R7_DIRECTORY --neutral-only
"""
import argparse
import ast
import copy
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
R6 = ROOT / 'design/ghosts/evidence/round6-standard-001/rigged-006'
FRONT_SHA = 'ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228'
VIEWS = {'front': (0, 1.70, -8), 'side': (8, 1.70, 0),
         'back': (0, 1.70, 8), 'threequarter': (5.7, 1.90, -5.7)}
# Each ring is (axis position, radius along first cross axis, radius along
# second cross axis, center offset along second cross axis). +Y up, -Z front.
# These are editable authored starting volumes, NOT already-qualified matches.
PARAMS = {
    'voxel': .006, 'high_triangles': 120000, 'low_triangles': 5800,
    'torso': [[1.43,.23,.16,0], [1.58,.334,.21,0], [1.78,.28,.17,0],
              [1.98,.264,.16,0], [2.18,.30,.20,0], [2.40,.349,.23,0],
              [2.57,.43,.20,0], [2.68,.30,.16,0], [2.79,.115,.11,0],
              [2.92,.105,.10,0]],
    # Front012 mid-upper-arm .5835 head widths × .35 / 2 = .1021.
    # Deltoid stays fuller; depth radii await side/3Q inspection, not inferred.
    'arm': [[.29,.155,.18,0], [.43,.15,.20,0], [.60,.102,.18,0],
            [.76,.100,.15,0], [.88,.090,.115,0], [1.02,.110,.13,0],
            [1.17,.097,.115,0], [1.32,.060,.08,0], [1.45,.052,.065,0]],
    # Front012 thigh mean .9655 heads -> radius .169; calf .7825 -> .137.
    'leg': [[.13,.075,.105,-.02], [.22,.075,.085,0], [.42,.115,.13,.015],
            [.64,.137,.16,.025], [.84,.115,.12,0], [.96,.12,.125,0],
            [1.13,.169,.18,0], [1.35,.169,.21,0], [1.57,.165,.19,0]],
    'head_center': [0,3.13,0], 'head_scale': [.175,.29,.18],
    'pec_scale': [.17,.14,.095], 'finger_radius': .025,
    'finger_lengths': [.21,.235,.22,.175],
    # Orthographic camera image fit: full-frame normalized scale and pixel offset.
    # The operator aligns references once; neither this nor overlays changes the
    # separate original-B scoring camera. Missing side dimensions are not inferred.
    'reference_alignment': {k: {'scale': 1.0, 'x': 0.0, 'y': 0.0} for k in VIEWS},
}


def arguments():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--front', type=Path)
    parser.add_argument('--side', type=Path)
    parser.add_argument('--back', type=Path)
    parser.add_argument('--three-quarter', dest='threequarter', type=Path)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--params', type=Path, help='JSON overrides of authored volumes/alignment')
    parser.add_argument('--neutral-only', action='store_true', help='First geometry/hand/overlay milestone; no pose clips or GLB export')
    parser.add_argument('--check-inputs', action='store_true', help='CPU-only input/GLB check; no bpy')
    parser.add_argument('--self-check', action='store_true', help='CPU-only source/parameter/rig check')
    argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    return parser.parse_args(argv)


def rig_module():
    spec = importlib.util.spec_from_file_location('r7_reused_r6', R6/'rig-stage-005.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def parameters(path):
    result = copy.deepcopy(PARAMS)
    if path:
        overrides = json.loads(path.read_text())
        unknown = overrides.keys() - result.keys()
        if unknown:
            raise ValueError('Unknown body parameters: '+str(sorted(unknown)))
        result.update(overrides)
    if not 0 < result['voxel'] <= .012 or not 0 < result['low_triangles'] < 6000:
        raise ValueError('Invalid voxel or strict low triangle budget')
    for key in ('torso', 'arm', 'leg'):
        rows = result[key]
        if len(rows) < 3 or any(len(row) != 4 for row in rows):
            raise ValueError('Invalid rings: '+key)
        if any(a[0] >= b[0] for a,b in zip(rows, rows[1:])):
            raise ValueError('Rings must be ascending: '+key)
        if any(not all(math.isfinite(v) for v in row) or min(row[1:3]) <= 0 for row in rows):
            raise ValueError('Invalid ring dimensions: '+key)
    if len(result['finger_lengths']) != 4 or result['finger_radius'] <= 0:
        raise ValueError('Four adjacent straight fingers required')
    return result


def load_pose(namespace):
    # Trusted owned R6 source uses dict(...) constructors, not literal-only data.
    # Execute ONLY that assignment and function definition, never module stages.
    path=ROOT/'scripts/ghosts-r6-rotation-only-blender.py'
    tree=ast.parse(path.read_text(),filename=str(path))
    targets=next(n for n in tree.body if isinstance(n,ast.Assign) and
                 any(isinstance(t,ast.Name) and t.id=='TARGETS' for t in n.targets))
    function=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='apply_pose')
    exec(compile(ast.Module(body=[targets,function],type_ignores=[]),str(path),'exec'),namespace)
    return namespace['apply_pose']


def check_inputs(args, module):
    refs = {}
    for view in VIEWS:
        path = getattr(args, view)
        if path is None:
            if view=='front': raise ValueError('Approved reference required: front')
            continue
        if not path.is_file(): raise ValueError('Reference file missing: '+view)
        refs[view] = str(path.resolve())
    if hashlib.sha256(Path(refs['front']).read_bytes()).hexdigest() != FRONT_SHA:
        raise ValueError('Front must be exact approved012, not failed013')
    if args.out is None or args.out.exists():
        raise ValueError('Provide a fresh, nonexisting R7 output directory')
    resolved = args.out.resolve()
    if 'round7' not in str(resolved) or ROOT not in resolved.parents:
        raise ValueError('Output must be a separate round7 directory in owning repo')
    if not (R6/'character.blend').is_file():
        raise ValueError('Missing exact006 editable armature')
    result = module.validate_pair(R6/'high.glb', R6/'low.glb')
    return refs, {'sameSkeletonAndClips': result['sameSkeletonAndClips'],
                  'jointCount': len(result['high']['jointNames'])}


def build(args, p, refs, lib):
    import bpy
    from mathutils import Matrix, Quaternion, Vector
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=False)
    (out/'run-script.py').write_text(Path(__file__).read_text())
    (out/'body-parameters.json').write_text(json.dumps(p, indent=2)+'\n')
    bpy.ops.wm.open_mainfile(filepath=str(R6/'character.blend'))
    rig = bpy.data.objects['R6Rig']
    rest = {b.name: [list(row) for row in b.matrix_local] for b in rig.data.bones}
    if set(rest) != set(lib.BONE_NAMES) or len(rest) != 31:
        raise ValueError('Expected exact31 armature')
    rig.animation_data_clear()
    lib.reset_pose(rig)
    rig.location = (0,0,0)
    # Delete only this loaded in-memory scene's old body, not source files.
    for obj in list(bpy.data.objects):
        if obj != rig:
            bpy.data.objects.remove(obj, do_unlink=True)
    for action in list(bpy.data.actions):
        if action.name in ('Flow','Boxing'):
            bpy.data.actions.remove(action)
    parts = []

    def ellipsoid(name, center, scale):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=center)
        obj = bpy.context.object
        obj.name = name
        obj.scale = scale
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        parts.append(obj)
        return obj

    def loft(name, rows, axis, side=1):
        vertices, faces = [], []
        n = 24
        for a,r1,r2,offset in rows:
            for i in range(n):
                angle = 2*math.pi*i/n
                if axis == 'arm':
                    co = (side*a, 2.62+r1*math.cos(angle), offset+r2*math.sin(angle))
                elif axis == 'leg':
                    co = (side*.20+r1*math.cos(angle), a, offset+r2*math.sin(angle))
                else:
                    co = (r1*math.cos(angle), a, offset+r2*math.sin(angle))
                vertices.append(co)
        for j in range(len(rows)-1):
            for i in range(n):
                a=j*n+i; b=j*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
        faces += [tuple(reversed(range(n))), tuple((len(rows)-1)*n+i for i in range(n))]
        data=bpy.data.meshes.new(name); data.from_pydata(vertices,[],faces); data.update()
        obj=bpy.data.objects.new(name,data); bpy.context.scene.collection.objects.link(obj)
        parts.append(obj)

    def capsule(name, start, end, radius):
        # Straight, rounded digit, palm plane XZ; palm normal -Y (palms down).
        a,b=Vector(start),Vector(end)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, location=(a+b)/2)
        obj=bpy.context.object; obj.name=name
        obj.rotation_mode='QUATERNION';obj.rotation_quaternion=(b-a).to_track_quat('Z','Y')
        obj.scale=(radius,radius,(b-a).length/2+radius)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        parts.append(obj)

    loft('R7 reference torso', p['torso'], 'torso')
    ellipsoid('R7 head',p['head_center'],p['head_scale'])
    # New muscular volumes, not the R6 Skin-modifier cage. References/alignment
    # are visible in the saved file and overlays for honest candidate review.
    for side in (-1,1):
        loft('R7 arm',p['arm'],'arm',side)
        loft('R7 leg',p['leg'],'leg',side)
        ellipsoid('R7 pectoral',(side*.17,2.37,-.185),p['pec_scale'])
        ellipsoid('R7 glute',(side*.16,1.55,.10),(.19,.22,.16))
        ellipsoid('R7 foot',(side*.20,.10,-.16),(.10,.10,.29))
        ellipsoid('R7 flat palm',(side*1.51,2.62,0),(.12,.047,.105))
        radius=p['finger_radius']
        # Four adjacent, parallel, extended fingers. Different tip lengths, no
        # finger bones; all distal vertices ultimately weighted to Wrist/Hand.
        for i,length in enumerate(p['finger_lengths']):
            z=(i-1.5)*(2*radius+.008)
            capsule('R7 straight finger '+str(i+1),(side*1.57,2.62,z),
                    (side*(1.57+length),2.62,z),radius)
        capsule('R7 relaxed thumb',(side*1.46,2.62,-.075),
                (side*1.59,2.62,-.165),radius*1.15)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts: obj.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join(); high=bpy.context.object;high.name='R7 high'
    _r7_checkpoint('after_join',high,lib,rig,out,bpy)
    # Pinned Blender has no OpenVDB: object voxel-remesh fails even on a
    # sphere (diagnostic001). Its native non-VDB modifier works. Preserve the
    # target spacing, rounded to a NOT-finer power-of-two native grid.
    import bmesh
    bm=bmesh.new();bm.from_mesh(high.data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(high.data);bm.free()
    extent=max(max(v.co[i] for v in high.data.vertices)-min(v.co[i] for v in high.data.vertices) for i in range(3))
    depth=max(1,min(12,int(math.floor(math.log2(extent/p['voxel'])))))
    mod=high.modifiers.new('R7 compatible native union','REMESH')
    mod.mode='SMOOTH';mod.octree_depth=depth;mod.use_remove_disconnected=False
    bpy.ops.object.modifier_apply(modifier=mod.name)
    _r7_checkpoint('after_native_remesh',high,lib,rig,out,bpy)
    bm=bmesh.new();bm.from_mesh(high.data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(high.data);bm.free()
    mod=high.modifiers.new('R7 gentle union smoothing','SMOOTH');mod.factor=.45;mod.iterations=2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    _r7_checkpoint('after_smooth',high,lib,rig,out,bpy)

    def decimate(obj, target):
        bpy.context.view_layer.objects.active=obj
        obj.data.calc_loop_triangles();count=len(obj.data.loop_triangles)
        if count>target:
            mod=obj.modifiers.new('R7 triangle budget','DECIMATE')
            mod.ratio=target/count;mod.use_collapse_triangulate=True
            bpy.ops.object.modifier_apply(modifier=mod.name)
        for face in obj.data.polygons: face.use_smooth=True

    decimate(high,p['high_triangles'])
    _r7_checkpoint('after_high_decimate',high,lib,rig,out,bpy)
    low=high.copy();low.data=high.data.copy();bpy.context.scene.collection.objects.link(low)
    low.name='R7 low';decimate(low,p['low_triangles'])
    _r7_checkpoint('after_low_decimate',low,lib,rig,out,bpy)
    meshes={'high':high,'low':low}
    # Reuse the actual R6 hinge/shaft fields, evaluating NEW neutral positions.
    tree=ast.parse((ROOT/'scripts/ghosts-r6-standard-blender.py').read_text())
    refine_node=next(n for n in ast.walk(tree) if isinstance(n,ast.FunctionDef) and n.name=='refine_hinge_weights')
    ns={};exec(compile(ast.Module(body=[refine_node],type_ignores=[]),'R6 hinge fields','exec'),ns)
    weights={}
    for label,obj in meshes.items():
        weights[label]=lib.skin_mesh(obj,rig)
        ns['refine_hinge_weights'](obj)
        # Extend the spatial wrist/hand distribution over open digits; no new
        # runtime channels, bones or old vertex-index correspondence.
        for v in obj.data.vertices:
            x=abs(v.co.x)
            if x<1.38 or abs(v.co.y-2.62)>.20: continue
            side='Left' if v.co.x>0 else 'Right'
            t=max(0.,min(1.,(x-1.42)/.16));t=t*t*(3-2*t)
            for group in obj.vertex_groups: group.remove([v.index])
            obj.vertex_groups[side+'Wrist'].add([v.index],1-t,'REPLACE')
            obj.vertex_groups[side+'Hand'].add([v.index],t,'REPLACE')
        weights[label].update(lib.mesh_summary(obj))
        _r7_checkpoint('after_skin_'+label,obj,lib,rig,out,bpy)
    print('R7_TOPOLOGY_DIAGNOSTIC_COMPLETE no render/export',flush=True)
    raise SystemExit(0)
    if not args.neutral_only:
        pose_ns={'riglib':lib,'bpy':bpy,'Vector':Vector,'Quaternion':Quaternion,'math':math}
        lib.apply_pose=load_pose(pose_ns)
        lib.author_static_clips(rig)
    scene=bpy.context.scene
    scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32
    scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=4
    scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True
    scene.world=scene.world or bpy.data.worlds.new('R7 world');scene.world.color=(.18,.18,.18)
    scene.view_settings.view_transform='Standard';scene.view_settings.exposure=-.7
    hand_images=[]
    def look(camera,position,target):
        camera.location=position
        forward=(Vector(target)-camera.location).normalized()
        right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward).normalized()
        camera.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()

    def render(meshes,directory,pose):
        # Same R6 review cameras/lights, with hand closeups immediately after
        # the first high-neutral front, before the remaining full-body views.
        for obj in list(scene.objects):
            if obj.type in {'CAMERA','LIGHT'}:bpy.data.objects.remove(obj,do_unlink=True)
        for name,loc,energy in [('key',(-4,6,-5),1250),('fill',(5,4,-2),750),('rim',(1,5,5),1000)]:
            data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=5
            obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj)
            obj.location=loc;obj.rotation_euler=(Vector((0,1.7,0))-obj.location).to_track_quat('-Z','Y').to_euler()
        data=bpy.data.cameras.new('R7 actual R6-convention views')
        camera=bpy.data.objects.new(data.name,data);scene.collection.objects.link(camera);scene.camera=camera
        data.type='ORTHO';data.ortho_scale=4.15;paths=[]
        for label,obj in meshes.items():
            for other in meshes.values():other.hide_render=True
            obj.hide_render=False
            for view,position in VIEWS.items():
                look(camera,position,(0,1.70,0));data.ortho_scale=4.15
                scene.render.resolution_x=scene.render.resolution_y=768
                path=directory/(label+'-'+pose.lower()+'-'+view+'.png')
                scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);paths.append(path.name)
                print('R7_IMAGE_READY '+str(path),flush=True)
                if pose=='Neutral' and view=='front':
                    for side in (-1,1):
                        for angle,y in [('dorsal',3.5),('palm',1.7)]:
                            look(camera,(side*1.60,y,-.40),(side*1.60,2.62,0));data.ortho_scale=.62
                            scene.render.resolution_x=scene.render.resolution_y=512
                            path=directory/('hand-'+label+'-'+('left' if side>0 else 'right')+'-'+angle+'.png')
                            scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
                            hand_images.append(path.name);print('R7_HAND_READY '+str(path),flush=True)
                    print('R7_FRONT_AND_HANDS_READY',flush=True)
        return paths
    material=bpy.data.materials.new('R7 reference body clay');material.diffuse_color=(.32,.45,.48,1)
    for obj in meshes.values(): obj.data.materials.clear();obj.data.materials.append(material)
    images=[]
    for pose in (('Neutral',) if args.neutral_only else ('Neutral','Flow','Boxing')):
        lib.reset_pose(rig)
        if pose!='Neutral':lib.apply_pose(rig,pose)
        rig.location=lib.root_translation(pose);bpy.context.view_layer.update()
        images+=render(meshes,out,pose)
    rig.location=(0,0,0);lib.reset_pose(rig)
    validation=None
    if not args.neutral_only:
        for label,obj in meshes.items():lib.export_glb(obj,rig,out/(label+'.glb'),low=label=='low')
        validation=lib.validate_pair(out/'high.glb',out/'low.glb')
    if rest!={b.name:[list(row) for row in b.matrix_local] for b in rig.data.bones}:
        raise ValueError('Frozen R6 rest armature changed')
    # Camera backdrops plus independent neutral overlays (not scoring masks).
    # Use the already saved PNGs, with an empty one-sample render as Blender's
    # compositor trigger. Never re-render the body just to blend two images.
    for obj in meshes.values(): obj.hide_render=True
    saved_samples=scene.cycles.samples;scene.cycles.samples=1
    for view,path in refs.items():
        position=VIEWS[view]
        data=bpy.data.cameras.new('R7 backdrop '+view);cam=bpy.data.objects.new(data.name,data)
        scene.collection.objects.link(cam);cam.location=position;data.type='ORTHO';data.ortho_scale=4.15
        forward=(Vector((0,1.70,0))-cam.location).normalized();right=forward.cross(Vector((0,1,0))).normalized()
        up=right.cross(forward).normalized();cam.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()
        data.show_background_images=True;bg=data.background_images.new();bg.image=bpy.data.images.load(refs[view])
        alignment=p['reference_alignment'][view];bg.alpha=.5;bg.scale=alignment['scale']
        bg.offset=(alignment['x']/768,alignment['y']/768)
        scene.use_nodes=True;nodes=scene.node_tree.nodes;nodes.clear();links=scene.node_tree.links
        reference=nodes.new('CompositorNodeImage');reference.image=bg.image
        reference_output=reference.outputs['Image']
        scale=nodes.new('CompositorNodeScale');scale.space='RENDER_SIZE';scale.frame_method='FIT'
        links.new(reference_output,scale.inputs['Image'])
        transform=nodes.new('CompositorNodeTransform')
        transform.inputs['Scale'].default_value=alignment['scale']
        transform.inputs['X'].default_value=alignment['x'];transform.inputs['Y'].default_value=alignment['y']
        links.new(scale.outputs['Image'],transform.inputs['Image'])
        body=nodes.new('CompositorNodeImage');body.image=bpy.data.images.load(str(out/('high-neutral-'+view+'.png')))
        mix=nodes.new('CompositorNodeAlphaOver');mix.inputs[0].default_value=.5
        links.new(transform.outputs['Image'],mix.inputs[1]);links.new(body.outputs['Image'],mix.inputs[2])
        output=nodes.new('CompositorNodeComposite');links.new(mix.outputs[0],output.inputs[0])
        scene.render.filepath=str(out/('overlay-neutral-'+view+'.png'))
        bpy.ops.render.render(write_still=True)
    scene.use_nodes=False;scene.cycles.samples=saved_samples
    meshes['high'].hide_render=False;meshes['low'].hide_render=True
    lib.reset_pose(rig);rig.location=(0,0,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'character.blend'))
    report={'references':refs,'baseline':str(R6),'scope':'front012-fit authored R7 body; hidden volumes inferred; frozen R6 armature',
            'neutralOnly':args.neutral_only,'weights':weights,'images':images,'handImages':hand_images,'export_validation':validation,
            'visualAcceptance':'PENDING personal inspection of all actual views; no scoring performed'}
    (out/'build.json').write_text(json.dumps(report,indent=2)+'\n')
    print('R7_RESULT '+json.dumps({'out':str(out),'images':len(images),'exportValidated':validation is not None}),flush=True)


def main():
    args=arguments();p=parameters(args.params);lib=rig_module()
    if args.self_check:
        assert len(lib.BONE_NAMES)==31 and len(VIEWS)==4
        assert {row[0]:row[1] for row in lib.bone_spec()}['LeftElbow']=='LeftArmTwist'
        result=lib.validate_pair(R6/'high.glb',R6/'low.glb')
        # Regression002: load the REAL dict(...) assignment and pose definition
        # via the production loader, without importing/executing bpy or the pose.
        pose_ns={};pose=load_pose(pose_ns)
        assert set(pose_ns['TARGETS'])=={'Flow','Boxing'} and callable(pose)
        assert pose_ns['TARGETS']['Flow']['shaftRollDegrees']==15
        assert pose_ns['TARGETS']['Boxing']['shaftRollDegrees']==-10
        assert 'bpy' not in sys.modules
        print(json.dumps({'sourceOnly':True,'bpyLoaded':False,
                          'sameSkeletonAndClips':result['sameSkeletonAndClips'],'joints':len(lib.BONE_NAMES),
                          'actualPoseTargetsLoaded':True,'poseFunctionExtracted':True,
                          'referenceViews':list(VIEWS),'parametersValid':True}))
        return
    refs,facts=check_inputs(args,lib)
    if args.check_inputs:
        print(json.dumps({'sourceOnly':True,'references':refs,'rig':facts,'BlenderLoaded':False}))
        return
    build(args,p,refs,lib)


if __name__=='__main__':
    main()
