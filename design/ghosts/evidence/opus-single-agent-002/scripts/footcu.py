import math
sc=bpy.context.scene
def shot(name,loc,rot,scale):
    if name not in bpy.data.objects:
        c=bpy.data.cameras.new(name); c.type='ORTHO'; o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    o=bpy.data.objects[name]; o.data.type='ORTHO'; o.data.ortho_scale=scale; o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    sc.camera=o; sc.render.filepath=f'/work/out/fcu/{name}.png'; bpy.ops.render.render(write_still=True)
shot('fTop',(0.2,-0.1,0.13),(0,0,0),0.4); shot('fFront',(0.2,-3,0.08),(90,0,0),0.4); shot('f3q',(1.4,-1.6,0.9),(65,0,40),0.45); shot('fSide',(3,-0.05,0.08),(90,0,90),0.4)
