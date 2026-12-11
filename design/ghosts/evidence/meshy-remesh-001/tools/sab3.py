exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
exec(open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read())
import bmesh
clear()
b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy3'/'AeroBeat-Flow-Sword.glb'))
H=[x for x in bpy.data.objects if x not in b and x.type=='MESH'][0];H.name='Hilt'
n=H.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].links[0].from_node
n.image=bpy.data.images.load(str(R/'sword_atlas_fixed.png'))
bm=bmesh.new();bm.from_mesh(H.data)
kill=[f for f in bm.faces if f.calc_center_median().z>-.19 or (f.calc_center_median().x>.058 and f.calc_center_median().z<-.55)]
bmesh.ops.delete(bm,geom=kill,context='FACES');bm.to_mesh(H.data);bm.free()
ms_place(H)
for p in H.data.polygons: p.use_smooth=True
for im in bpy.data.images:
    if im.size[0]>1024: im.scale(1024,1024)
B=ms_blade(base=.140);S=[H]+B
for o in bpy.data.objects: o.select_set(o in S)
fn=R/'meshy3out'/'flow-saber-meshy-remesh-001.glb'
bpy.ops.export_scene.gltf(filepath=str(fn),export_format='GLB',use_selection=True,export_apply=True,export_image_format='JPEG',export_jpeg_quality=88)
print('tris',tris(S))
render_prod(S,(0,.06,0),.24,'sab3',res=500,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
render_prod([H],(0,.06,0),.075,'sab3',tag='zG',res=500,views={'front':(0,0,-3),'back':(0,0,3)})
