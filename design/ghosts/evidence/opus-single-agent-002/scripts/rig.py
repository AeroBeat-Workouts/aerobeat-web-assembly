# Basic rig compatible with the R6 31-joint palette (same names, order and parent hierarchy as
# design/ghosts/evidence/round6-standard-001/rigged-005/rig-contract.json), fitted to this body in metres.
# Blender Z-up / -Y front; Left = +X. Root and Elbow are non-deforming (Elbow is a helper co-located with ForeArm, as in R6).
import bpy, math
from mathutils import Vector
sc=bpy.context.scene; gm=bpy.data.objects['GhostGame']
if 'GhostRig' in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects['GhostRig'])
arm=bpy.data.armatures.new('GhostRig'); rig=bpy.data.objects.new('GhostRig',arm); sc.collection.objects.link(rig)
for o in sc.objects: o.select_set(False)
bpy.context.view_layer.objects.active=rig; rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
fy,fc=math.sin(math.radians(26)),math.cos(math.radians(26))
J={ # name: (parent, head, tail)
 'Root':(None,(0,0,0),(0,0.15,0)),
 'Hips':('Root',(0,0.005,0.95),(0,0.005,1.06)),
 'Spine':('Hips',(0,0.005,1.06),(0,0.005,1.18)),
 'Spine1':('Spine',(0,0.005,1.18),(0,0.005,1.32)),
 'Spine2':('Spine1',(0,0.005,1.32),(0,0.01,1.49)),
 'Neck':('Spine2',(0,0.01,1.49),(0,0.012,1.575)),
 'Head':('Neck',(0,0.012,1.575),(0,0.012,1.81)),
}
for s,X in (('Left',1),('Right',-1)):
    J.update({
     s+'Shoulder':('Spine2',(X*0.04,0.0,1.43),(X*0.19,0.0,1.40)),
     s+'Arm':(s+'Shoulder',(X*0.19,0.0,1.40),(X*0.34,0.0,1.36)),
     s+'ArmTwist':(s+'Arm',(X*0.34,0.0,1.36),(X*0.495,0.0,1.355)),
     s+'ForeArm':(s+'ArmTwist',(X*0.495,0.0,1.355),(X*0.57,0.0,1.355)),
     s+'ForeArmTwist':(s+'ForeArm',(X*0.57,0.0,1.355),(X*0.645,0.0,1.36)),
     s+'Wrist':(s+'ForeArmTwist',(X*0.645,0.0,1.36),(X*0.69,0.0,1.365)),
     s+'Hand':(s+'Wrist',(X*0.69,0.0,1.365),(X*0.83,0.0,1.36)),
     s+'Elbow':(s+'ArmTwist',(X*0.495,0.0,1.355),(X*0.57,0.0,1.355)),
     s+'UpLeg':('Hips',(X*0.105,0.0,0.90),(X*0.148,-0.005,0.47)),
     s+'Leg':(s+'UpLeg',(X*0.148,-0.005,0.47),(X*0.18,0.01,0.10)),
     s+'Foot':(s+'Leg',(X*0.18,0.01,0.10),(X*(0.18+0.12*fy),0.01-0.12*fc,0.03)),
     s+'ToeBase':(s+'Foot',(X*(0.18+0.12*fy),0.01-0.12*fc,0.03),(X*(0.18+0.21*fy),0.01-0.21*fc,0.02)),
    })
ORDER=['Root','Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftArmTwist','LeftForeArm','LeftForeArmTwist','LeftWrist','LeftHand','RightShoulder','RightArm','RightArmTwist','RightForeArm','RightForeArmTwist','RightWrist','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase','LeftElbow','RightElbow']
assert len(ORDER)==31 and set(ORDER)==set(J)
eb={}
for n in ORDER:
    p,h,t=J[n]; b=arm.edit_bones.new(n); b.head=h; b.tail=t; b.roll=0
    if p: b.parent=eb[p]; b.use_connect=False
    eb[n]=b
for n in ('Root','LeftElbow','RightElbow'): eb[n].use_deform=False
bpy.ops.object.mode_set(mode='OBJECT')
# automatic (heat) weights on the game mesh, then normalise and cap to 4 influences
for m in [m for m in gm.modifiers if m.type=='ARMATURE']: gm.modifiers.remove(m)
gm.vertex_groups.clear(); gm.parent=None
for o in sc.objects: o.select_set(False)
gm.hide_set(False); gm.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
bpy.context.view_layer.objects.active=gm
bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
unw=sum(1 for v in gm.data.vertices if not v.groups)
print('rig bones',len(arm.bones),'deform',sum(1 for b in arm.bones if b.use_deform),'groups',len(gm.vertex_groups),'unweighted verts',unw)
