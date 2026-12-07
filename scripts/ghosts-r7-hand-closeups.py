"""Actual saved003 diagnostic closeups; optional FIRST distal orientation isolation.
No morphology, body, scoring camera, reference or weight change. Side/top are
inferred anatomy views, NOT views supplied by original front-only concept B.
"""
import argparse,json,math,sys,importlib.util
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def module(path,name):
    spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def orient(rig,mode,lib):
    from mathutils import Vector,Matrix
    # First isolated artist choice: turn knuckle backs toward the viewer,
    # thumbs upper/inward, not outward palms with upward pointing digits.
    # Existing grip/fist deltas deliberately stay unchanged for this pass.
    for side,s in (('Left',1),('Right',-1)):
        finger=Vector((-s*.85,-.50,.10) if mode=='Flow' else (-s*.30,-.95,.08)).normalized()
        palm=Vector((0,.10,1));palm=(palm-finger*palm.dot(finger)).normalized()
        source_finger=Vector((s,0,0));source_palm=Vector((0,-1,0))
        source=Matrix((source_finger,source_palm,source_finger.cross(source_palm))).transposed()
        target=Matrix((finger,palm,finger.cross(palm))).transposed()
        delta=(target@source.transposed()).to_quaternion()
        for suffix in ('Wrist','Hand'):
            name=side+suffix
            lib._set_world_quaternion(rig,name,delta@rig.data.bones[name].matrix_local.to_quaternion())

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--input',type=Path,required=True);parser.add_argument('--out',type=Path,required=True);parser.add_argument('--pass-001',action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    import bpy
    from mathutils import Vector,Matrix
    adapter=module(ROOT/'scripts/ghosts-r7-trellis-pose-export.py','hand_adapter');existing=module(ROOT/'scripts/ghosts-r7-reference-blender.py','hand_reference');lib=existing.rig_module();morphs=module(ROOT/'scripts/ghosts-r7-hand-morphs.py','static_hands')
    bpy.ops.wm.open_mainfile(filepath=str(args.input));rig=next(o for o in bpy.data.objects if o.type=='ARMATURE');meshes={n:bpy.data.objects['TRELLIS '+n] for n in ('high','low')}
    original={n:adapter.body_state(o) for n,o in meshes.items()};contract=adapter.actual_contract(rig,lib)
    shape_state={n:{k.name:[tuple(v.co) for v in k.data] for k in o.data.shape_keys.key_blocks} for n,o in meshes.items()}
    metadata=json.loads(args.input.with_name('build.json').read_text());placements=metadata['root_translation'];saved={}
    for mode in ('Flow','Boxing'):
        track=next(t for t in rig.animation_data.nla_tracks if t.name==mode);action=track.strips[0].action
        for t in rig.animation_data.nla_tracks:t.mute=True
        rig.animation_data.action=action;bpy.context.scene.frame_set(1);bpy.context.view_layer.update()
        saved[mode]={p.name:tuple(p.rotation_quaternion) for p in rig.pose.bones}
    rig.animation_data.action=None
    allowed={s+k for s in ('Left','Right') for k in ('Wrist','Hand')}
    def apply_pose(unused,mode):
        lib.reset_pose(rig)
        for name,q in saved[mode].items():rig.pose.bones[name].rotation_quaternion=q
        bpy.context.view_layer.update()
        if args.pass_001:orient(rig,mode,lib)
        morphs.select_mode(meshes,mode);bpy.context.view_layer.update()
        changed=[p.name for p in rig.pose.bones if tuple(p.rotation_quaternion)!=saved[mode][p.name]]
        if not set(changed)<=allowed:raise ValueError('Non-hand pose changed: '+str(changed))
        if any(p.location.length>1e-8 or max(abs(v-1) for v in p.scale)>1e-8 for p in rig.pose.bones):raise ValueError('Translation/scale changed')
        return changed
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=4;scene.render.resolution_x=scene.render.resolution_y=512;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False;scene.use_nodes=False;scene.view_settings.view_transform='Standard';scene.view_settings.exposure=-.7
    args.out.mkdir(parents=True,exist_ok=False)
    for o in list(scene.objects):
        if o.type in ('CAMERA','LIGHT'):bpy.data.objects.remove(o,do_unlink=True)
    mat=bpy.data.materials.new('Hands loop plain neutral gray');mat.diffuse_color=(.65,.65,.65,1);mat.use_nodes=True;bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(.65,.65,.65,1);bsdf.inputs['Roughness'].default_value=.8
    materials={n:list(o.data.materials) for n,o in meshes.items()}
    for o in meshes.values():o.data.materials.clear();o.data.materials.append(mat)
    scene.world=scene.world or bpy.data.worlds.new('Hands loop world');scene.world.color=(.18,.18,.18)
    data=bpy.data.cameras.new('Hands inspection ONLY');camera=bpy.data.objects.new('Hands inspection ONLY',data);scene.collection.objects.link(camera);scene.camera=camera;data.type='ORTHO';data.ortho_scale=.70
    lights=[]
    for name,offset,energy in (('key',(-2,3,-3),450),('fill',(3,1,-2),250),('rim',(0,2,3),300)):
        lightdata=bpy.data.lights.new(name,'AREA');lightdata.energy=energy;lightdata.shape='DISK';lightdata.size=3;o=bpy.data.objects.new(name,lightdata);scene.collection.objects.link(o);lights.append((o,Vector(offset)))
    report={'input':str(args.input),'pass':'pass-001' if args.pass_001 else 'baseline003','frontReferenceOnly':True,'sideTop':'INFERRED anatomy, not supplied B ground truth','poses':{},'images':[],'root_translation':placements,'changedBoneAllowlist':sorted(allowed)}
    for mode in ('Flow','Boxing'):
        rig.location=(0,0,0);changed=apply_pose(rig,mode);rig.location=placements[mode];bpy.context.view_layer.update();report['poses'][mode]={'changedLocalQuaternions':changed,'nonHandLocalQuaternionsExact':True,'weights':{n:[o.data.shape_keys.key_blocks[k].value for k in ('grip','fist')] for n,o in meshes.items()}}
        for label,obj in meshes.items():
            for other in meshes.values():other.hide_render=True
            obj.hide_render=False;graph=bpy.context.evaluated_depsgraph_get();evaluated=obj.evaluated_get(graph);mesh=evaluated.to_mesh()
            centers={}
            try:
                for side,s in (('Left',1),('Right',-1)):
                    anchor=obj['wrist_'+side];ids=[v.index for v in obj.data.vertices if s*(v.co.x-anchor[0])>.045]
                    points=[(evaluated.matrix_world@mesh.vertices[i].co).copy() for i in ids];centers[side]=sum(points,Vector())/len(points)
            finally:evaluated.to_mesh_clear()
            # Rendering invalidates evaluated meshes. Retain only copied centers.
            for side,s in (('Left',1),('Right',-1)):
                center=centers[side]
                for light,offset in lights:light.location=center+offset;light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
                for view,offset,up in (('front',(0,0,-3),(0,1,0)),('side',(s*3,0,0),(0,1,0)),('top',(0,3,0),(0,0,1))):
                    camera.location=center+Vector(offset);forward=(center-camera.location).normalized();right=forward.cross(Vector(up)).normalized();camera.rotation_euler=Matrix((right,right.cross(forward),-forward)).transposed().to_euler();path=args.out/(label+'-'+mode.lower()+'-'+side.lower()+'-'+view+'.png');scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);report['images'].append(path.name)
    for n,obj in meshes.items():obj.data.materials.clear();[obj.data.materials.append(m) for m in materials[n]]
    if args.pass_001:
        for t in list(rig.animation_data.nla_tracks):rig.animation_data.nla_tracks.remove(t)
        rig.animation_data.action=None
        for action in list(bpy.data.actions):
            if action.name in ('Flow','Boxing'):bpy.data.actions.remove(action)
        lib.apply_pose=lambda rig,name:apply_pose(rig,name);lib.root_translation=lambda name:placements[name];lib.author_static_clips(rig)
        (args.out/'rig-contract.json').write_text(json.dumps(contract,indent=2)+'\n')
        review=adapter.review_function({'bpy':bpy,'Vector':Vector,'Matrix':Matrix})
        scene.render.resolution_x=scene.render.resolution_y=768
        for mode in ('Neutral','Flow','Boxing'):
            rig.location=(0,0,0);lib.reset_pose(rig);morphs.select_mode(meshes,'Neutral')
            if mode!='Neutral':apply_pose(rig,mode)
            rig.location=placements[mode];bpy.context.view_layer.update();report['images']+=review(meshes,args.out,mode)
        rig.location=(0,0,0);lib.reset_pose(rig);morphs.select_mode(meshes,'Neutral');bpy.context.view_layer.update()
        for n,obj in meshes.items():adapter.export_morphed(obj,rig,args.out/(n+'.glb'),lib)
        report['export_validation']=lib.validate_pair(args.out/'high.glb',args.out/'low.glb')
        bpy.ops.wm.save_as_mainfile(filepath=str(args.out/'character.blend'))
    rig.location=(0,0,0);lib.reset_pose(rig);morphs.select_mode(meshes,'Neutral');bpy.context.view_layer.update()
    if contract!=adapter.actual_contract(rig,lib) or original!={n:adapter.body_state(o) for n,o in meshes.items()}:raise ValueError('Body/rest/base/weights/materials changed')
    if shape_state!={n:{k.name:[tuple(v.co) for v in k.data] for k in o.data.shape_keys.key_blocks} for n,o in meshes.items()}:raise ValueError('Existing morph geometry changed')
    report['baseRestWeightsMorphGeometryExact']=True;(args.out/'build.json').write_text(json.dumps(report,indent=2)+'\n');print('HANDS_LOOP_RESULT '+json.dumps(report),flush=True)
if __name__=='__main__':main()
