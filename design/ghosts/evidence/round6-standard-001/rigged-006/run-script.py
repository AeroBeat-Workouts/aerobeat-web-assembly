"""One authored R6 pose006; load frozen005, never rebuild or reweight its body.
Usage: blender -b -t4 --python-exit-code 1 --python THIS -- BASE005 NEW006
"""
import bpy, importlib.util, json, math, shutil, struct, sys
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion

base_dir, out = map(Path, sys.argv[sys.argv.index('--')+1:])
assert not out.exists(), 'Keep iterations immutable; output must be fresh'
out.mkdir(parents=True)
shutil.copy2(__file__, out/'run-script.py')
shutil.copy2(base_dir/'rig-stage.py', out/'rig-stage-005.py')
shutil.copy2(base_dir/'rig-contract.json', out/'rig-contract.json')
spec=importlib.util.spec_from_file_location('frozen005',base_dir/'rig-stage.py')
riglib=importlib.util.module_from_spec(spec);spec.loader.exec_module(riglib)
bpy.ops.wm.open_mainfile(filepath=str(base_dir/'character.blend'))
rig=bpy.data.objects['R6Rig']
meshes={name:bpy.data.objects['R6 '+name] for name in ('high','low')}
assert len(rig.pose.bones)==31

# Hand-authored once from original conceptB, not an image/IoU fit or search.
# Flow: elbows a little out/up, palms remain near the accepted lateral location;
# splayed knees replace the old front-only knee pole, without moving the feet.
# Boxing: elbows forward/up, forearms converge to an inside guard, feet wider.
TARGETS={
 'Flow':dict(upper=(.37,-.87,-.28),fore=(.64,-.29,-.71),hand=(.10,.40,-.85),ankleX=.60,kneePole=(.75,0,-.66),shaftRollDegrees=15),
 'Boxing':dict(upper=(.38,-.62,-.68),fore=(-.48,.80,-.36),hand=(-.16,.96,-.23),ankleX=.74,kneePole=(.35,0,-1),shaftRollDegrees=-10),
}

def apply_pose(rig,name):
    riglib.reset_pose(rig);bpy.context.view_layer.update()
    target=TARGETS[name]
    for n in ('Hips','Spine','Spine1','Spine2','Neck','Head'):
        riglib._aim_world(rig,n,(0,1,-.035 if n in ('Spine','Spine1','Spine2') else 0))
    for side,s in [('Left',1),('Right',-1)]:
        direction=lambda key: (s*target[key][0],target[key][1],target[key][2])
        for n in ('Arm','ArmTwist'):riglib._aim_world(rig,side+n,direction('upper'))
        upper=rig.pose.bones[side+'ArmTwist'].matrix.to_quaternion()
        fore=riglib._transport_world(upper,direction('fore'))
        riglib._set_world_quaternion(rig,side+'ForeArm',fore)
        riglib._set_world_quaternion(rig,side+'Elbow',upper.slerp(fore,.5))
        twist=fore@Quaternion((0,1,0),math.radians(s*target['shaftRollDegrees']))
        riglib._set_world_quaternion(rig,side+'ForeArmTwist',twist)
        hand=riglib._transport_world(twist,direction('hand'))
        for n in ('Wrist','Hand'):riglib._set_world_quaternion(rig,side+n,hand)
        thigh=rig.pose.bones[side+'UpLeg'];shin=rig.pose.bones[side+'Leg'];hip=thigh.head.copy()
        rest_ankle=rig.data.bones[side+'Foot'].head_local
        ankle=Vector((s*target['ankleX'],rest_ankle.y-riglib.root_translation(name)[1],0))
        pole=target['kneePole'];pole=(s*pole[0],pole[1],pole[2])
        knee=Vector(riglib._two_bone_knee(hip,ankle,thigh.bone.length,shin.bone.length,pole))
        riglib._aim_world(rig,side+'UpLeg',knee-hip)
        thigh_q=thigh.matrix.to_quaternion()
        riglib._set_world_quaternion(rig,side+'Leg',riglib._transport_world(thigh_q,ankle-knee))
        yaw=Quaternion((0,1,0),-s*math.pi/6)
        for n in ('Foot','ToeBase'):
            rest=rig.data.bones[side+n].matrix_local.to_quaternion()
            riglib._set_world_quaternion(rig,side+n,yaw@rest)
        assert (rig.pose.bones[side+'Foot'].head-ankle).length<1e-4
    for p in rig.pose.bones:
        assert p.location.length<1e-8 and max(abs(x-1) for x in p.scale)<1e-8
    assert rig.pose.bones['Root'].rotation_quaternion.angle<1e-6
    return {p.name:list(p.rotation_quaternion) for p in rig.pose.bones}

riglib.apply_pose=apply_pose
rig.animation_data_clear()
for action in list(bpy.data.actions):
    if action.name in ('Flow','Boxing'):bpy.data.actions.remove(action)
riglib.author_static_clips(rig)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=4
scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.world.color=(.18,.18,.18)
scene.view_settings.view_transform='Standard';scene.view_settings.exposure=-.7

def render_four(pose):
    for obj in list(scene.objects):
        if obj.type in {'CAMERA','LIGHT'}:bpy.data.objects.remove(obj,do_unlink=True)
    for name,loc,energy in [('key',(-4,6,-5),1250),('fill',(5,4,-2),750),('rim',(1,5,5),1000)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=5
        obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=loc
        obj.rotation_euler=(Vector((0,1.7,0))-obj.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Actual R6 multiview');camera=bpy.data.objects.new('Actual R6 multiview',data)
    scene.collection.objects.link(camera);scene.camera=camera;data.type='ORTHO';data.ortho_scale=4.15
    target=Vector((0,1.70,0));up=Vector((0,1,0));paths=[]
    for label,obj in meshes.items():
        for other in meshes.values():other.hide_render=True
        obj.hide_render=False
        for view,position in [('front',(0,1.70,-8)),('side',(8,1.70,0)),('back',(0,1.70,8)),('threequarter',(5.7,1.90,-5.7))]:
            camera.location=position;forward=(target-camera.location).normalized();right=forward.cross(up).normalized();image_up=right.cross(forward).normalized()
            camera.rotation_euler=Matrix((right,image_up,-forward)).transposed().to_euler()
            path=out/(label+'-'+pose.lower()+'-'+view+'.png');scene.render.filepath=str(path)
            bpy.ops.render.render(write_still=True);paths.append(path.name)
    return paths

report={'source':str(base_dir),'scope':'ONLY local bone rotation samples; frozen005 body/rest/weights/binds/root placement','targets':TARGETS,'images':[],'basisQuaternionWXYZ':{},'posed_bounds':{},'root_translation':{}}
for pose in ('Neutral','Flow','Boxing'):
    rig.location=(0,0,0)
    if pose=='Neutral':riglib.reset_pose(rig)
    else:report['basisQuaternionWXYZ'][pose]=apply_pose(rig,pose)
    rig.location=riglib.root_translation(pose);report['root_translation'][pose]=list(rig.location)
    bpy.context.view_layer.update();report['images']+=render_four(pose)
    bounds={}
    for label,obj in meshes.items():
        evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=evaluated.to_mesh()
        bounds[label]={'lowestY':min((obj.matrix_world@v.co).y for v in mesh.vertices),'highestY':max((obj.matrix_world@v.co).y for v in mesh.vertices)}
        evaluated.to_mesh_clear()
    report['posed_bounds'][pose]=bounds
rig.location=(0,0,0);riglib.reset_pose(rig);bpy.context.view_layer.update()
# Export actual Blender local quaternions, then replace ONLY their used rotation
# payloads in005. This deliberately avoids reserializing frozen mesh/rest/binds
# or introducing float32 re-export noise into otherwise unchanged body streams.
for label,obj in meshes.items():
    temporary=out/('.quaternion-export-'+label+'.glb')
    riglib.export_glb(obj,rig,temporary,low=label=='low')
    donor,donor_chunks=riglib._read_glb(temporary)
    rotations={}
    for animation in donor['animations']:
        for channel in animation['channels']:
            target=channel['target'];assert target['path']=='rotation'
            sampler=animation['samplers'][channel['sampler']]
            rotations[(animation['name'],donor['nodes'][target['node']]['name'])]=riglib._accessor(donor,donor_chunks,sampler['output'])
    doc,chunks=riglib._read_glb(base_dir/(label+'.glb'))
    binary=bytearray(next(data for kind,data in chunks if kind==b'BIN\x00'))
    for animation in doc['animations']:
        for channel in animation['channels']:
            target=channel['target'];assert target['path']=='rotation'
            values=rotations[(animation['name'],doc['nodes'][target['node']]['name'])]
            sampler=animation['samplers'][channel['sampler']];accessor=doc['accessors'][sampler['output']]
            assert accessor['type']=='VEC4' and accessor['componentType']==5126 and accessor['count']==len(values)
            view=doc['bufferViews'][accessor['bufferView']]
            offset=view.get('byteOffset',0)+accessor.get('byteOffset',0);stride=view.get('byteStride',16)
            for i,q in enumerate(values):struct.pack_into('<4f',binary,offset+i*stride,*q)
            for key,fn in [('min',min),('max',max)]:
                if key in accessor:accessor[key]=[fn(q[c] for q in values) for c in range(4)]
    chunks=[(kind,bytes(binary) if kind==b'BIN\x00' else data) for kind,data in chunks]
    riglib._write_glb(out/(label+'.glb'),doc,chunks)
    temporary.unlink()
report['export_validation']=riglib.validate_pair(out/'high.glb',out/'low.glb')
riglib.reset_pose(rig);meshes['high'].hide_render=False;meshes['low'].hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(out/'character.blend'))
(out/'build.json').write_text(json.dumps(report,indent=2)+'\n')
print('R6_ROTATION006_RESULT '+json.dumps(report),flush=True)
