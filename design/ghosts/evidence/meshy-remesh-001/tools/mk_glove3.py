exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
exec(open('/home/derrick/aerobeat-solo-equipment-001/gl.py').read())
clear()
b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy3'/'AeroBeat-Boxing-Glove.glb'))
G=[x for x in bpy.data.objects if x not in b and x.type=='MESH'][0];G.name='Glove'
nt=G.data.materials[0].node_tree;n=nt.nodes['Principled BSDF'].inputs['Base Color'].links[0].from_node
n.image=bpy.data.images.load(str(R/'glove_base_fixed.png'))
for im in bpy.data.images:
    if im.size[0]>1024: im.scale(1024,1024)
for p in G.data.polygons: p.use_smooth=True
render_prod([G],(0,0,0),1.25,'gk3',res=500,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'threeq':(2.1,-2.1,.4)})
render_prod([G],(-.05,0,-.65),.45,'gk3',tag='zC',res=500,up=(0,0,1),views={'front':(0,-3,0)})
O=R/'meshy3out';O.mkdir(exist_ok=True)
for o in bpy.data.objects: o.select_set(o==G)
fn=O/'boxing-glove-meshy-remesh-001.glb'
bpy.ops.export_scene.gltf(filepath=str(fn),export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=88)
import os;print('MB',os.path.getsize(fn)/1e6,'tris',tris([G]))
