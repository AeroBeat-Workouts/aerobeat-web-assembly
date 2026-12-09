import math
sc=bpy.context.scene
for n,loc,rot in (('faceF',(0.0146,-3,1.67),(90,0,0)),('faceS',(3,0,1.67),(90,0,90))):
    if n not in bpy.data.objects:
        c=bpy.data.cameras.new(n); o=bpy.data.objects.new(n,c); sc.collection.objects.link(o)
    o=bpy.data.objects[n]; o.data.type='ORTHO'; o.data.ortho_scale=0.36; o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    sc.camera=o; sc.render.filepath=f'/work/out/face/{n}.png'; bpy.ops.render.render(write_still=True)
