import math
sc=bpy.context.scene
if 'frontC' not in bpy.data.objects:
    c=bpy.data.cameras.new('frontC'); c.type='ORTHO'; o=bpy.data.objects.new('frontC',c); sc.collection.objects.link(o)
o=bpy.data.objects['frontC']; o.data.ortho_scale=768*0.00133; o.location=(0.0146,-10,(1465-512)*0.00133); o.rotation_euler=(math.pi/2,0,0)
sc.camera=o; sc.render.filepath='/work/out/close/front_upper.png'; bpy.ops.render.render(write_still=True)
