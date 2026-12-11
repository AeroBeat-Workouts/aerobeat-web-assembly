exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
import mathutils,bmesh
from mathutils import Vector,Matrix
SEX=globals()['SEX'];BODY='ghost-%s-meshy-001.glb'%SEX.lower()
pre={'Male':'AeroBeat-Male-Avatar-','Female':'AeroBeat-Female-Avatar-'}[SEX]
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.import_scene.gltf(filepath=str(R/'meshy3out'/BODY))
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];B=[o for o in bpy.data.objects if o.type=='MESH'][0];B.name='Body'
J={b.name:(A.matrix_world@b.head_local) for b in A.data.bones}
BW=[B.matrix_world@v.co for v in B.data.vertices]
def band(z0,z1): return [p for p in BW if z0<=p.z<=z1]
def load(name):
    s=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy3'/(pre+name+'.glb')))
    g=[o for o in bpy.data.objects if o not in s and o.type=='MESH'][0]
    for o in [o for o in bpy.data.objects if o not in s and o!=g]: bpy.data.objects.remove(o,do_unlink=True)
    g.parent=None;g.matrix_world=Matrix.Rotation(math.pi,4,'Z')@g.matrix_world
    bpy.ops.object.select_all(action='DESELECT');g.select_set(True);bpy.context.view_layer.objects.active=g;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    return g
def fitbox(g,tgt_lo,tgt_hi):
    P=[v.co for v in g.data.vertices];lo=Vector([min(p[i] for p in P) for i in range(3)]);hi=Vector([max(p[i] for p in P) for i in range(3)])
    sx,sy,sz=[(tgt_hi[i]-tgt_lo[i])/max(1e-6,hi[i]-lo[i]) for i in range(3)]
    for v in g.data.vertices: v.co=Vector(((v.co.x-lo.x)*sx+tgt_lo.x,(v.co.y-lo.y)*sy+tgt_lo.y,(v.co.z-lo.z)*sz+tgt_lo.z))
    g.data.update()
def bodybox(pts,pad):
    lo=Vector([min(p[i] for p in pts) for i in range(3)]);hi=Vector([max(p[i] for p in pts) for i in range(3)]);return lo-Vector(pad),hi+Vector(pad)
out={}
# shirt: neck base to just below hips, arms to ~ mid upper arm
neck=J['Neck'].z;hips=J['Hips'].z
sh=load('Shirt');lo,hi=bodybox(band(hips-.25,neck+.02),(0,.05,0))
elb=J['LeftForeArm'];armx=abs(elb.x)*0.62
lo.x=-armx;hi.x=armx;fitbox(sh,lo,hi);out['shirt']=sh
sr=load('Shorts');kn=J['LeftLeg'].z;lo,hi=bodybox(band(kn+.25,hips+.30),(.04,.05,0));fitbox(sr,lo,hi);out['shorts']=sr
so=load('Shoes');P=[v.co for v in so.data.vertices]
print('shoe bbox',[round(max(p[i] for p in P)-min(p[i] for p in P),3) for i in range(3)])
out['shoes']=so
for k,g in out.items(): print(k,'tris',len(g.data.polygons))
render_prod([B]+list(out.values()),(0,0,1.75),3.9,'gfit_'+SEX,res=450,up=(0,0,1),views={'front':(0,3,0),'side':(3,0,0),'back':(0,-3,0)})
# --- refine: shrinkwrap outside, shoes per foot, weight transfer, bind
def wrap(g,off):
    m=g.modifiers.new('sw','SHRINKWRAP');m.target=B;m.wrap_method='NEAREST_SURFACEPOINT';m.wrap_mode='OUTSIDE';m.offset=off
    bpy.ops.object.select_all(action='DESELECT');g.select_set(True);bpy.context.view_layer.objects.active=g;bpy.ops.object.modifier_apply(modifier='sw')
wrap(out['shirt'],.025);wrap(out['shorts'],.03)
sh0=out['shirt']
if len(sh0.data.polygons)>800:
    bpy.ops.object.select_all(action='DESELECT');sh0.select_set(True);bpy.context.view_layer.objects.active=sh0;d=sh0.modifiers.new('d','DECIMATE');d.ratio=798/len(sh0.data.polygons);bpy.ops.object.modifier_apply(modifier='d')
so=out['shoes'];P=[v.co for v in so.data.vertices]
xs=sorted(set(round(p.x,1) for p in P));top={x:max(p.z for p in P if round(p.x,1)==x) for x in xs}
heel=max(top,key=top.get);sgn=1 if heel>0 else -1  # heel at +X -> toe at -X
L=max(p.x for p in P)-min(p.x for p in P)
foot_len=(J['LeftToeBase']-J['LeftFoot']).length*2.6
s=foot_len/L
shoes=[]
for side in ('Left','Right'):
    c=so.copy();c.data=so.data.copy();bpy.context.collection.objects.link(c);c.name='Shoe'+side
    ank=J[side+'Foot'];toe=J[side+'ToeBase'];d=(toe-ank);yaw=math.atan2(d.y,d.x)
    cx=(max(p.x for p in P)+min(p.x for p in P))/2;cy=(max(p.y for p in P)+min(p.y for p in P))/2;mz=min(p.z for p in P)
    Mx=Matrix.Translation(((ank.x+toe.x)/2,(ank.y+toe.y)/2,0))@Matrix.Rotation(yaw+(math.pi if sgn>0 else 0),4,'Z')@Matrix.Diagonal((s,s,s,1))@Matrix.Translation((-cx,-cy,-mz))
    if side=='Right': Mx=Mx@Matrix.Diagonal((1,-1,1,1))
    for v in c.data.vertices: v.co=Mx@v.co
    if side=='Right': c.data.flip_normals()
    c.data.update();shoes.append(c)
bpy.data.objects.remove(so,do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for c in shoes: c.select_set(True)
bpy.context.view_layer.objects.active=shoes[0];bpy.ops.object.join();sh_=bpy.context.object;sh_.name='Shoes';out['shoes']=sh_
d=sh_.modifiers.new('d','DECIMATE');d.ratio=496/len(sh_.data.polygons);bpy.ops.object.modifier_apply(modifier='d')
for k,g in out.items():
    for vg in list(g.vertex_groups): g.vertex_groups.remove(vg)
    dt=g.modifiers.new('dt','DATA_TRANSFER');dt.object=B;dt.use_vert_data=True;dt.data_types_verts={'VGROUP_WEIGHTS'};dt.vert_mapping='POLYINTERP_NEAREST'
    bpy.ops.object.select_all(action='DESELECT');g.select_set(True);bpy.context.view_layer.objects.active=g
    bpy.ops.object.datalayout_transfer(modifier='dt');bpy.ops.object.modifier_apply(modifier='dt')
    am=g.modifiers.new('Armature','ARMATURE');am.object=A;g.parent=A
    print(k,'tris',len(g.data.polygons),'groups',len(g.vertex_groups))
O=R/'meshy3out'
for k,g in out.items():
    for o in bpy.data.objects: o.select_set(o in (A,g))
    bpy.ops.export_scene.gltf(filepath=str(O/('ghost-%s-%s-meshy-001.glb'%(SEX.lower(),k))),export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=88,export_animations=False,export_skins=True)
for im in bpy.data.images:
    if im.size[0]>1024: im.scale(1024,1024)
render_prod([B]+list(out.values()),(0,0,1.75),3.9,'gfit2_'+SEX,res=450,up=(0,0,1),views={'front':(0,3,0),'side':(3,0,0),'back':(0,-3,0)})
# pose test
bpy.context.view_layer.objects.active=A;bpy.ops.object.mode_set(mode='POSE')
from mathutils import Euler
for s_,sg in (('Left',1),('Right',-1)):
    pb=A.pose.bones[s_+'Arm'];pb.rotation_mode='XYZ';pb.rotation_euler=Euler((0,0,math.radians(-60)*sg))
    pb=A.pose.bones[s_+'UpLeg'];pb.rotation_mode='XYZ';pb.rotation_euler=Euler((math.radians(40),0,0))
    pb=A.pose.bones[s_+'Leg'];pb.rotation_mode='XYZ';pb.rotation_euler=Euler((math.radians(-60),0,0))
bpy.ops.object.mode_set(mode='OBJECT')
render_prod([B]+list(out.values()),(0,0,1.75),3.9,'gfit2_'+SEX,tag='pose_',res=450,up=(0,0,1),views={'front':(0,3,0),'side':(3,0,0)})
