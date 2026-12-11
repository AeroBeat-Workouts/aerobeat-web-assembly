exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
from mathutils import Vector
F=globals()['F']
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.import_scene.gltf(filepath=str(R/'meshy3out'/F))
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];M=[o for o in bpy.data.objects if o.type=='MESH'][0]
mw=A.matrix_world;Mi=M.matrix_world
for side in ('Left','Right'):
    h=mw@A.data.bones[side+'Hand'].head_local;w=mw@A.data.bones[side+'Wrist'].head_local
    d=(h-w).normalized();gi=M.vertex_groups[side+'Hand'].index
    V=[Mi@v.co for v in M.data.vertices if any(g.group==gi and g.weight>.3 for g in v.groups)]
    ax=[(p-h).dot(d) for p in V]
    print(side,'n',len(V),'axial',round(min(ax),3),round(max(ax),3),'Y',round(min(p.y for p in V)-h.y,3),round(max(p.y for p in V)-h.y,3),'Z',round(min(p.z for p in V)-h.z,3),round(max(p.z for p in V)-h.z,3))
    # thumb side: distal-ish verts lateral spread
    far=[p for p,a in zip(V,ax) if a<0.08*max(ax)+0.25*max(ax)]
    print('  mean Y',round(sum(p.y for p in V)/len(V)-h.y,3),'mean Z',round(sum(p.z for p in V)/len(V)-h.z,3))
render_prod([M],(mw@A.data.bones['LeftHand'].head_local),.45,'hand_'+F[6:10],res=420,up=(0,0,1),views={'front':(0,3,0),'below':(0,.001,-3),'top':(0,.001,3),'end':(-3,0,0)})
