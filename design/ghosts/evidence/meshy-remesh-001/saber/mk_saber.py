exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
exec(open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read())
import bmesh,os
clear()
b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy3'/'AeroBeat-Flow-Sword.glb'))
H=[x for x in bpy.data.objects if x not in b and x.type=='MESH'][0];H.name='Hilt'
bm=bmesh.new();bm.from_mesh(H.data)
kill=[f for f in bm.faces if f.calc_center_median().z>-.19 or (f.calc_center_median().x>.058 and f.calc_center_median().z<-.55)]
bmesh.ops.delete(bm,geom=kill,context='FACES');bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0003);bm.to_mesh(H.data);bm.free()
ms_place(H)
for p in H.data.polygons: p.use_smooth=True
B=ms_blade(base=.140)
H.data.calc_loop_triangles();print('hilt tris',len(H.data.loop_triangles),'blade',sum(len(o.data.polygons) for o in B))
for o in [H]+B: o.hide_render=False
render_prod([H]+B,(0,.06,0),.24,'mk1',res=500,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
render_prod([H],(0,.06,0),.075,'mk1',tag='zG',res=500,views={'front':(0,0,-3)})
