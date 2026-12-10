H=bpy.data.objects['Hilt'];B=[bpy.data.objects['Blade'],bpy.data.objects['Core']]
S=[H]+B;print('tris',tris(S))
O=R/'meshy3out';O.mkdir(exist_ok=True)
for o in bpy.data.objects: o.select_set(o in S)
fn=O/'flow-saber-meshy-remesh-001.glb'
bpy.ops.export_scene.gltf(filepath=str(fn),export_format='GLB',use_selection=True,export_apply=True,export_image_format='JPEG',export_jpeg_quality=88,export_cameras=False,export_lights=False)
import os;print('MB',os.path.getsize(fn)/1e6)
