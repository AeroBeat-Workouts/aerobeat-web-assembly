import math
sc=bpy.context.scene
o=bpy.data.objects['torsoFront']; sc.camera=o
for n in ('key','fill','rim','top'): bpy.data.objects[n].data.cycles.cast_shadow=False
sc.render.filepath='/work/out/nsq/noshadow.png'; bpy.ops.render.render(write_still=True)
for n in ('key','fill','rim','top'): bpy.data.objects[n].data.cycles.cast_shadow=True
bpy.data.objects['key'].data.angle=math.radians(25)
sc.render.filepath='/work/out/nsq/soft.png'; bpy.ops.render.render(write_still=True)
bpy.data.objects['key'].data.angle=0.3
