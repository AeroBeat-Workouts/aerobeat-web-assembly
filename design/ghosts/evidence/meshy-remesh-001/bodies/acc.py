exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
import mathutils
from mathutils import Vector,Matrix
SEX=globals()['SEX'];sx=SEX.lower()
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
files=['ghost-%s-meshy-001.glb'%sx]+['ghost-%s-%s-meshy-001.glb'%(sx,k) for k in ('shirt','shorts','shoes')]
for f in files: bpy.ops.import_scene.gltf(filepath=str(R/'meshy3out'/f))
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
J={b.name:A.matrix_world@b.head_local for b in A.data.bones}
BODY=[o for o in bpy.data.objects if o.type=='MESH']
def bb(objs):
    P=[o.matrix_world@Vector(c) for o in objs for c in o.bound_box];return Vector([min(p[i] for p in P) for i in range(3)]),Vector([max(p[i] for p in P) for i in range(3)])
def imp(f):
    s=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy3out'/f));return [o for o in bpy.data.objects if o not in s and o.type=='MESH']
# headgear: fit head width
hv=[o.matrix_world@v.co for o in BODY[:1] for v in o.data.vertices];head=[p for p in hv if p.z>J['Head'].z-.05]
hlo=Vector([min(p[i] for p in head) for i in range(3)]);hhi=Vector([max(p[i] for p in head) for i in range(3)])
HG=imp('headgear-meshy-remesh-001.glb')
for o in HG: o.matrix_world=Matrix.Rotation(math.pi,4,'Z')@o.matrix_world
bpy.context.view_layer.update();lo,hi=bb(HG);s=(hhi.x-hlo.x)*1.28/(hi.x-lo.x)
c=(lo+hi)/2;hc=(hlo+hhi)/2
for o in HG: o.matrix_world=Matrix.Translation((hc.x,hc.y+.01,hhi.z+.06-(hi.z-c.z)*s))@Matrix.Scale(s,4)@Matrix.Translation(-c)@o.matrix_world
KP=[]
for side in ('Left','Right'):
    P=imp('knee-pad-meshy-remesh-001.glb')
    for o in P: o.matrix_world=Matrix.Rotation(math.pi,4,'Z')@o.matrix_world
    bpy.context.view_layer.update();lo,hi=bb(P);c=(lo+hi)/2
    kn=J[side+'Leg'];L=(J[side+'UpLeg']-J[side+'Foot']).length
    s=L*.30/(hi.z-lo.z)
    lv=[o.matrix_world@v.co for o in BODY[:1] for v in o.data.vertices];front=max(p.y for p in lv if abs(p.z-kn.z)<.06 and abs(p.x-kn.x)<.12)
    for o in P: o.matrix_world=Matrix.Translation((kn.x,front-(c.y-lo.y)*s*.35,kn.z))@Matrix.Scale(s,4)@Matrix.Translation(-c)@o.matrix_world
    KP+=P
H=hhi.z+.3
V={'front':(0,3,.3),'side':(3,0,.3),'threeq':(2.1,2.1,.4)}
render_prod(BODY,(0,0,H*.48),H*1.05,'acc_'+sx,tag='without_',res=420,up=(0,0,1),views=V)
render_prod(BODY+HG+KP,(0,0,H*.48),H*1.05,'acc_'+sx,tag='with_',res=420,up=(0,0,1),views=V)
