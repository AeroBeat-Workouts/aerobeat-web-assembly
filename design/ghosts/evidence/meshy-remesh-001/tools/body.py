# Meshy auto-rig -> contract-005 joint names with fitted pivots (WU, +Y up glTF, faces -Z)
exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
import bmesh,json
from mathutils import Vector,Matrix
SRC=globals()['SRC'];OUTF=globals()['OUTF'];EYE=3.15
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.import_scene.gltf(filepath=str(R/'meshy3'/SRC))
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];M=[o for o in bpy.data.objects if o.type=='MESH'][0]
mw=A.matrix_world.copy();J={b.name:(mw@b.head_local).copy() for b in A.data.bones}
# blender: Z up; face currently -Y (glTF +Z). target glTF -Z == blender +Y -> rotate 180 about Z
eye=(J['Head'].z+ (J['headfront'].z))/2+ (J['Head'].z-J['neck'].z)*0.9
s=EYE/eye;Rz=Matrix.Rotation(math.pi,4,'Z');T=Matrix.Diagonal((s,s,s,1))@Rz
P={k:T@v for k,v in J.items()}
# mesh: unparent, apply transform, keep weights
bpy.ops.object.select_all(action='DESELECT');M.select_set(True);bpy.context.view_layer.objects.active=M
for md in list(M.modifiers): M.modifiers.remove(md)
M.parent=None;M.matrix_world=T@M.matrix_world;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for p in M.data.polygons: p.use_smooth=True
def lerp(a,b,t): return a.lerp(b,t)
spec=[('Root',None,Vector((0,0,0)),Vector((0,0,.15))),('Hips','Root',P['Hips'],P['Spine02'] if 'Spine02' in P else P['Spine'])]
# Meshy order: Hips->Spine02->Spine01->Spine->neck->Head
sp=[P['Spine02'],P['Spine01'],P['Spine'],P['neck'],P['Head']]
spec[1]=('Hips','Root',P['Hips'],sp[0])
spec+= [('Spine','Hips',sp[0],sp[1]),('Spine1','Spine',sp[1],sp[2]),('Spine2','Spine1',sp[2],sp[3]),('Neck','Spine2',sp[3],sp[4]),('Head','Neck',sp[4],sp[4]+Vector((0,0,.34)))]
for side in ('Left','Right'):
    sh,ar,fa,ha=P[side+'Shoulder'],P[side+'Arm'],P[side+'ForeArm'],P[side+'Hand']
    hand_end=ha+(ha-fa).normalized()*.18
    wr=lerp(fa,ha,.9)
    spec+=[(side+'Shoulder','Spine2',sh,ar),(side+'Arm',side+'Shoulder',ar,lerp(ar,fa,.5)),(side+'ArmTwist',side+'Arm',lerp(ar,fa,.5),fa),
           (side+'ForeArm',side+'ArmTwist',fa,lerp(fa,ha,.5)),(side+'ForeArmTwist',side+'ForeArm',lerp(fa,ha,.5),wr),(side+'Wrist',side+'ForeArmTwist',wr,ha),
           (side+'Hand',side+'Wrist',ha,hand_end),(side+'Elbow',side+'ArmTwist',fa,lerp(fa,ha,.5))]
    ul,lg,ft,tb=P[side+'UpLeg'],P[side+'Leg'],P[side+'Foot'],P[side+'ToeBase']
    spec+=[(side+'UpLeg','Hips',ul,lg),(side+'Leg',side+'UpLeg',lg,ft),(side+'Foot',side+'Leg',ft,tb),(side+'ToeBase',side+'Foot',tb,tb+(tb-ft).normalized()*.16)]
bpy.data.objects.remove(A,do_unlink=True)
ad=bpy.data.armatures.new('GhostRig');rig=bpy.data.objects.new('GhostRig',ad);bpy.context.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT')
for n,par,h,t in spec:
    b=ad.edit_bones.new(n);b.head=h;b.tail=t if (t-h).length>1e-4 else h+Vector((0,0,.05))
    b.align_roll(Vector((0,0,1)) if not n.endswith(('Hand','Wrist','ForeArmTwist','ForeArm','ArmTwist','Arm','Elbow')) or 'UpLeg' in n else Vector((0,0,1)))
    if par: b.parent=ad.edit_bones[par]
    b.use_connect=False;b.use_deform=True
bpy.ops.object.mode_set(mode='OBJECT')
# weights: rename + split
ren={'Spine02':'Spine','Spine01':'Spine1','Spine':'Spine2','neck':'Neck'}
vg={g.name:g for g in M.vertex_groups}
tmp={}
for old,new in ren.items():
    if old in vg: vg[old].name='__'+new
for g in M.vertex_groups:
    if g.name.startswith('__'): g.name=g.name[2:]
for g in list(M.vertex_groups):
    if g.name in('head_end','headfront'):
        hg=M.vertex_groups.get('Head') or M.vertex_groups.new(name='Head')
        for v in M.data.vertices:
            for e in v.groups:
                if e.group==g.index: hg.add([v.index],e.weight,'ADD')
        M.vertex_groups.remove(g)
def split(src,a,b,names,fr):
    g=M.vertex_groups.get(src)
    if not g: return
    gs=[M.vertex_groups.get(n) or M.vertex_groups.new(name=n) for n in names]
    d=b-a
    for v in M.data.vertices:
        w=0
        for e in v.groups:
            if e.group==g.index: w=e.weight
        if w<=0: continue
        t=max(0,min(1,(v.co-a).dot(d)/d.length_squared))
        fs=fr(t);tot=sum(fs)
        for gg,f in zip(gs,fs):
            if f>0: gg.add([v.index],w*f/tot,'REPLACE' if gg.name!=src else 'REPLACE')
    return
sm=lambda x:max(0,min(1,x))*max(0,min(1,x))*(3-2*max(0,min(1,x)))
for side in ('Left','Right'):
    ar,fa,ha=P[side+'Arm'],P[side+'ForeArm'],P[side+'Hand']
    split(side+'Arm',ar,fa,[side+'Arm',side+'ArmTwist'],lambda t:[1-sm((t-.3)/.4),sm((t-.3)/.4)])
    split(side+'ForeArm',fa,ha,[side+'ForeArm',side+'ForeArmTwist',side+'Wrist'],lambda t:[1-sm((t-.25)/.5),sm((t-.25)/.5)*(1-sm((t-.85)/.15)),sm((t-.85)/.15)])
mod=M.modifiers.new('Armature','ARMATURE');mod.object=rig;M.parent=rig
bpy.ops.object.select_all(action='DESELECT');M.select_set(True);bpy.ops.object.vertex_group_normalize_all(lock_active=False) if False else None
names=[b.name for b in ad.bones];print('bones',len(names))
H=max(v.co.z for v in M.data.vertices);print('height WU',round(H,3),'eye est',EYE,'HeadY',round(P['Head'].z,3),'tris',len(M.data.polygons))
for o in bpy.data.objects: o.select_set(o in (rig,M))
bpy.ops.export_scene.gltf(filepath=str(R/'meshy3out'/OUTF),export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=88,export_animations=False,export_skins=True,export_yup=True)
render_prod([M],(0,0,H/2),H*1.1,'body_'+OUTF[:4],res=420,up=(0,0,1),views={'front':(0,3,0),'side':(3,0,0),'back':(0,-3,0)})
