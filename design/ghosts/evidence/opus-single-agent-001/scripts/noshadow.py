sc=bpy.context.scene
for n in ('key','fill','rim','top'): bpy.data.objects[n].data.cycles.cast_shadow=False
sc.camera=bpy.data.objects['front']; sc.render.filepath='/work/out/close/front_noshadow.png'; bpy.ops.render.render(write_still=True)
for n in ('key','fill','rim','top'): bpy.data.objects[n].data.cycles.cast_shadow=True
