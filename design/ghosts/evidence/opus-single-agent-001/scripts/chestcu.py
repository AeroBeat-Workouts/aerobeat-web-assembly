import math, os
sc=bpy.context.scene
def shot(name,loc,rot,lens=50):
    if name not in bpy.data.objects:
        c=bpy.data.cameras.new(name); o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    o=bpy.data.objects[name]; o.data.lens=lens; o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    sc.camera=o; sc.render.filepath=f'/work/out/close/{name}.png'; bpy.ops.render.render(write_still=True)
shot('chest3q',(1.3,-1.6,1.35),(90,0,39),50)
shot('chestLow',(0.6,-1.9,1.0),(78,0,17),50)
