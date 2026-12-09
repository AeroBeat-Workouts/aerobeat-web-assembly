import math
sc=bpy.context.scene
def shot(name,loc,rot,scale):
    if name not in bpy.data.objects:
        c=bpy.data.cameras.new(name); c.type='ORTHO'; o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    o=bpy.data.objects[name]; o.data.ortho_scale=scale; o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    sc.camera=o; sc.render.filepath=f'/work/out/close/{name}.png'; bpy.ops.render.render(write_still=True)
shot('legSide',(3,0,0.45),(90,0,90),1.0)
shot('leg3q',(2.2,-2.2,0.45),(90,0,45),1.0)
shot('armFront',(0.55,-3,1.36),(90,0,0),0.7)
shot('armTop',(0.55,0,3),(0,0,0),0.7)
