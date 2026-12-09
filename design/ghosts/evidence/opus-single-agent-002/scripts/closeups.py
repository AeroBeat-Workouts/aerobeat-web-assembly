import math, os
sc=bpy.context.scene; os.makedirs('/work/out/close',exist_ok=True)
def shot(name,loc,rot,scale):
    if name not in bpy.data.objects:
        c=bpy.data.cameras.new(name); c.type='ORTHO'; o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    o=bpy.data.objects[name]; o.data.ortho_scale=scale; o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    sc.camera=o; sc.render.filepath=f'/work/out/close/{name}.png'; bpy.ops.render.render(write_still=True)
shot('handTop',(0.74,-0.0,3),(0,0,0),0.3)
shot('handFront',(0.74,-3,1.35),(90,0,0),0.3)
shot('feetFront',(0,-3,0.15),(90,0,0),0.6)
shot('feet3q',(1.2,-1.6,0.6),(70,0,37),0.6)
shot('feetSide',(3,0,0.15),(90,0,90),0.6)
