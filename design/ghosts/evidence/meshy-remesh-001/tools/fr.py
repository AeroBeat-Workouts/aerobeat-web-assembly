exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();clear()
TAG=globals()['TAG'];F=globals()['F']
b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(F))
S=[o for o in bpy.data.objects if o not in b and o.type=='MESH']
import mathutils
bb=[o.matrix_world@mathutils.Vector(c) for o in S for c in o.bound_box]
mn=[min(v[i] for v in bb) for i in range(3)];mx=[max(v[i] for v in bb) for i in range(3)]
c=tuple((a+b_)/2 for a,b_ in zip(mn,mx));size=max(b_-a for a,b_ in zip(mn,mx))*1.1
up=(0,0,1) if (mx[2]-mn[2])>=(mx[1]-mn[1])*.8 else (0,1,0)
V={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'threeq':(2.1,-2.1,.4)} if up==(0,0,1) else {'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)}
render_prod(S,c,size,TAG,res=500,up=up,views=V)
print('tris',tris(S),'size',[round(b_-a,3) for a,b_ in zip(mn,mx)])
bpy.ops.wm.read_factory_settings(use_empty=True)
