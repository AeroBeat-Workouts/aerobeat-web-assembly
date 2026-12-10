exec(open('/home/derrick/aerobeat-solo-equipment-001/joinexp.py').read().split('exec(open')[0])
L=bpy.data.objects['HiltLow'];S=[L]+[bpy.data.objects[n] for n in ('Blade','Core','Strap','Emitter','PommelCap','EndRing')]
print('parts',{o.name:tris([o]) for o in S},'total',tris(S))
O=R/'meshy1';O.mkdir(exist_ok=True)
for o in bpy.data.objects: o.select_set(o in S)
bpy.ops.export_scene.gltf(filepath=str(O/'flow-saber-meshy-clean-001.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_materials='EXPORT',export_image_format='JPEG',export_cameras=False,export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=str(O/'flow-saber-meshy-clean-001.blend'),compress=True,copy=True)
import os;print('glb bytes',os.path.getsize(O/'flow-saber-meshy-clean-001.glb'))
