exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
def imp(p):
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(p));return [o for o in bpy.data.objects if o not in b and o.type=='MESH']
clear();hands={}
hm=mat('hand',(.1,.7,.8),.6)
for lod in ('low','high'):
  for h in ('left','right'):
    o=load_obj(R/'hands'/f'hand-{lod}-{h}.obj','H_'+lod+h);o.data.materials.append(hm);hands[lod+h]=o
S=imp(R/'final/saber/flow-saber-solo-001.glb');print('saber tris',tris(S))
L=.30;render_prod(S,(0,(L-.03)/2,0),(L+.03)*1.08,'board',tag='saber_',res=800)
# GLB import is Y-up->Z-up, so the imported saber now lies along +Z; hands were built in the pre-export frame (+Y). rotate hands to match
import mathutils
rot=mathutils.Matrix.Rotation(math.pi/2,4,'X')
for k in hands:
    render_views(S+[hands[k]],(0,.05,0),.2,'board',views=('front','top','threeq'),res=480,tag='fit_'+k+'_')
for o in S: bpy.data.objects.remove(o,do_unlink=True)
G=imp(R/'final/glove/boxing-glove-solo-001.glb');print('glove tris',tris(G))
render_prod(G,(0,0,-.03),.6,'board',tag='glove_',res=800,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'threeq':(2.1,-2.1,.4),'top':(0,-.001,3)})
GD=json.load(open(R/'glovepts.json'));
v=[];f=[];s=.003
for p in GD['pts']:
    x,y,z=g2b(p);b=len(v);v+=[(x+s,y,z),(x-s,y,z),(x,y+s,z),(x,y-s,z),(x,y,z+s),(x,y,z-s)];f+=[(b,b+2,b+4),(b+2,b+1,b+4),(b+1,b+3,b+4),(b+3,b,b+4),(b+2,b,b+5),(b+1,b+2,b+5),(b+3,b+1,b+5),(b,b+3,b+5)]
me=bpy.data.meshes.new('pts');me.from_pydata(v,[],f);me.materials.append(mat('ptsm',(1,.35,.1),.5));pc=bpy.data.objects.new('pts',me);bpy.context.scene.collection.objects.link(pc)
# glove imported is Z-up already matches g2b frame
for o in G:
    for m in o.data.materials:
        m.blend_method='BLEND';m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.35
render_prod(G+[pc],(0,0,-.03),.6,'board',tag='gfit_',res=640,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0)})
