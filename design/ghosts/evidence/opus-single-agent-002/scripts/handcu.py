import math
sc=bpy.context.scene
def shot(name,loc,rot,scale):
    if name not in bpy.data.objects:
        c=bpy.data.cameras.new(name); c.type='ORTHO'; o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    o=bpy.data.objects[name]; o.data.type='ORTHO'; o.data.ortho_scale=scale; o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    sc.camera=o; sc.render.filepath=f'/work/out/hcu/{name}.png'; bpy.ops.render.render(write_still=True)
shot('hTop',(0.76,0,3),(0,0,0),0.28); shot('hFront',(0.76,-3,1.36),(90,0,0),0.28); shot('hPalm',(0.76,0,-1.5),(180,0,0),0.28); shot('hEnd',(3,0,1.36),(90,0,90),0.2); shot('h3q',(1.6,-1.6,2.2),(55,0,45),0.3)
shot('earSide',(3,0,1.66),(90,0,90),0.35); shot('earFront',(0,-3,1.66),(90,0,0),0.35)
