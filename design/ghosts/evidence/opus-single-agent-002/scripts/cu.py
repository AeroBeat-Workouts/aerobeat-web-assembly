import math, os
sc=bpy.context.scene; os.makedirs('/work/out/cu',exist_ok=True)
def shot(name,loc,rot,scale=None,lens=None):
    if name not in bpy.data.objects:
        c=bpy.data.cameras.new(name); o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    o=bpy.data.objects[name]
    if scale: o.data.type='ORTHO'; o.data.ortho_scale=scale
    else: o.data.type='PERSP'; o.data.lens=lens
    o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    sc.camera=o; sc.render.filepath=f'/work/out/cu/{name}.png'; bpy.ops.render.render(write_still=True)
shot('torsoFront',(0.0146,-3,1.22),(90,0,0),scale=0.75)
shot('torso3q',(1.3,-1.6,1.3),(90,0,39),lens=50)
shot('legsFront',(0.0146,-3,0.45),(90,0,0),scale=1.0)
shot('torsoBack',(0,3,1.22),(90,0,180),scale=0.75)
