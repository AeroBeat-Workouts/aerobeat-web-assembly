# Bend test: rotate shoulders/elbows/wrists/hips/knees through a fitness pose, render front/3q of the game mesh, then reset.
import bpy, math, os
sc=bpy.context.scene; rig=bpy.data.objects['GhostRig']; gm=bpy.data.objects['GhostGame']; hi=bpy.data.objects['GhostHigh']
hi.hide_render=True; gm.hide_render=False
pb=rig.pose.bones
def rot(n,x=0,y=0,z=0):
    b=pb[n]; b.rotation_mode='XYZ'; b.rotation_euler=(math.radians(x),math.radians(y),math.radians(z))
for s,S in (('Left',1),('Right',-1)):
    rot(s+'Arm',0,0,-S*35); rot(s+'ForeArm',0,0,S*0); rot(s+'ForeArm',S*0,0,0)
    rot(s+'ForeArm',-90,0,0); rot(s+'Wrist',0,0,S*20)
    rot(s+'UpLeg',-45 if s=='Left' else 10,0,0); rot(s+'Leg',60 if s=='Left' else 10,0,0)
bpy.context.view_layer.update()
render_views('pose',('front','tq','side'))
for b in pb: b.rotation_euler=(0,0,0); b.rotation_quaternion=(1,0,0,0)
hi.hide_render=False; gm.hide_render=True
