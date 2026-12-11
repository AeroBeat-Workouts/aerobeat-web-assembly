exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
from mathutils import Matrix,Vector,Quaternion
SEX=globals()['SEX'];sx=SEX.lower()
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
files=['ghost-%s-meshy-001.glb'%sx]+['ghost-%s-%s-meshy-001.glb'%(sx,k) for k in ('shirt','shorts','shoes')]
bpy.ops.import_scene.gltf(filepath=str(R/'meshy3out'/files[0]))
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for f in files[1:]:
    s=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy3out'/f))
    for o in [o for o in bpy.data.objects if o not in s]:
        if o.type=='MESH':
            for m in o.modifiers:
                if m.type=='ARMATURE': m.object=A
            o.parent=A
    for o in [o for o in bpy.data.objects if o not in s and o.type=='ARMATURE']: bpy.data.objects.remove(o,do_unlink=True)
M=[o for o in bpy.data.objects if o.type=='MESH']
bpy.context.view_layer.objects.active=A;bpy.ops.object.mode_set(mode='POSE')
def wrot(bn,axis,deg,child,want):
    pb=A.pose.bones[bn];pb.rotation_mode='QUATERNION'
    rest=(A.matrix_world@A.data.bones[bn].matrix_local).to_3x3().normalized()
    best=None
    for sg in (1,-1):
        q=Quaternion(axis,math.radians(deg*sg));pb.rotation_quaternion=(rest.inverted()@q.to_matrix()@rest).to_quaternion()
        bpy.context.view_layer.update();p=A.matrix_world@A.pose.bones[child].head
        sc=Vector(want).dot(p)
        if best is None or sc>best[0]: best=(sc,pb.rotation_quaternion.copy())
    pb.rotation_quaternion=best[1];bpy.context.view_layer.update()
def reset():
    for pb in A.pose.bones: pb.rotation_mode='QUATERNION';pb.rotation_quaternion=(1,0,0,0)
    bpy.context.view_layer.update()
H=max((o.matrix_world@v.co).z for o in M for v in o.data.vertices)
V={'front':(0,3,.3),'side':(3,0,.3),'threeq':(2.1,2.1,.4)}
reset()
for s,sg in (('Left',-1),('Right',1)):  # Left at -X (blender), arm down
    wrot(s+'UpLeg',(1,0,0),55,s+'Leg',(0,1,0))   # thigh forward
    wrot(s+'Leg',(1,0,0),90,s+'Foot',(0,-1,0))   # knee flex, shin back
    wrot(s+'Foot',(1,0,0),30,s+'ToeBase',(0,0,-1))
    wrot(s+'Arm',(0,1,0),55,s+'ForeArm',(0,0,-1))  # arm down
    wrot(s+'ForeArm',(0,0,1),35,s+'Hand',(0,1,0))   # forearm forward
render_prod(M,(0,0,H*.45),H*1.05,'pose_'+sx,tag='flow_',res=420,up=(0,0,1),views=V)
reset()
for s in ('Left','Right'):
    wrot(s+'UpLeg',(1,0,0),15,s+'Leg',(0,1,0));wrot(s+'Leg',(1,0,0),25,s+'Foot',(0,-1,0))
    wrot(s+'Arm',(0,1,0),65,s+'ForeArm',(0,0,-1))
    wrot(s+'ForeArm',(0,0,1),120,s+'Hand',(0,1,.6))
render_prod(M,(0,0,H*.5),H*1.05,'pose_'+sx,tag='box_',res=420,up=(0,0,1),views=V)
