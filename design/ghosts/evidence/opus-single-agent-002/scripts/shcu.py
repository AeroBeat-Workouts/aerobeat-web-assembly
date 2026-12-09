import math
sc=bpy.context.scene
for n in ('shoulderFront','shoulder3q'):
    sc.camera=bpy.data.objects[n]; sc.render.filepath=f'/work/out/sh/{n}.png'; bpy.ops.render.render(write_still=True)
