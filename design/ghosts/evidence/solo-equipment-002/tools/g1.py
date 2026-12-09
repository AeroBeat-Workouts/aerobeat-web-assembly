exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
clear()
GD=json.load(open(R/'glovepts.json'));PTS=[g2b(p) for p in GD['pts']]
def cloud(pts,name,col,s=.002):
    v=[];f=[]
    for p in pts:
        b=len(v);x,y,z=p
        v+=[(x+s,y,z),(x-s,y,z),(x,y+s,z),(x,y-s,z),(x,y,z+s),(x,y,z-s)]
        f+=[(b,b+2,b+4),(b+2,b+1,b+4),(b+1,b+3,b+4),(b+3,b,b+4),(b+2,b,b+5),(b+1,b+2,b+5),(b+3,b+1,b+5),(b,b+3,b+5)]
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.materials.append(mat(name,col,.5));me.update()
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
CB=cloud(PTS[:1315],'bind',(1,.2,.2));CP=cloud(PTS[1315:2630],'posed',(.2,.9,.3));CC=cloud(PTS[2630:],'cuff',(.2,.3,1))
before=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath='/tmp/g005.glb')
OLD=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
for o in OLD: print(o.name,[round(c,3) for c in o.dimensions])
# Blender frame: GLB +Y distal -> Blender +Z ; GLB +Z dorsal -> Blender -Y ; +X thumb
render_prod([CB,CP,CC],(0,0,-.03),.5,'glove-pts',res=400,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'top':(0,.001,3)})
render_prod([CB,CP,CC]+OLD,(0,0,-.03),.5,'glove-pts',res=400,up=(0,0,1),tag='o_',views={'front':(0,-3,0),'side':(3,0,0)})
