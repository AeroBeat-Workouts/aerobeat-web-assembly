exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();clear()
bpy.ops.import_scene.gltf(filepath=str(R/'meshy3'/'AeroBeat-Headgear.glb'))
S=[x for x in bpy.data.objects if x.type=='MESH']
n=S[0].data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].links[0].from_node
n.image=bpy.data.images.load(str(R/'hg_atlas_fixed.png'))
for im in bpy.data.images:
    if im.size[0]>1024: im.scale(1024,1024)
for x in bpy.data.objects: x.select_set(x in S)
bpy.ops.export_scene.gltf(filepath=str(R/'meshy3out'/'headgear-meshy-remesh-001.glb'),export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=88)
print('tris',tris(S))
render_prod(S,(0,0,0),2.1,'hg2',res=450,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'threeq':(2.1,-2.1,.4),'sideL':(-3,0,0)})
