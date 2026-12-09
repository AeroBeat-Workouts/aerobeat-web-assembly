exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read())
clear();hands={}
for lod in ('low','high'):
  for h in ('left','right'): hands[lod+h]=load_obj(R/'hands'/f'hand-{lod}-{h}.obj','H_'+lod+h)
# cross-section of free space around axis (x=0,z=0 blender) along y
import mathutils
from mathutils.bvhtree import BVHTree
res={}
for k,o in hands.items():
    bm=bmesh.new();bm.from_mesh(o.data);bvh=BVHTree.FromBMesh(bm)
    ys=[v.co.y for v in o.data.vertices];print(k,'Yspan %.4f %.4f'%(min(ys),max(ys)), 'X %.4f %.4f Z %.4f %.4f'%(min(v.co.x for v in o.data.vertices),max(v.co.x for v in o.data.vertices),min(v.co.z for v in o.data.vertices),max(v.co.z for v in o.data.vertices)))
    rows=[]
    for y in [i*0.005 for i in range(-14,26)]:
        rr=[]
        for a in range(0,360,30):
            d=Vector((math.cos(math.radians(a)),0,math.sin(math.radians(a))))
            hit=bvh.ray_cast(Vector((0,y,0)),d,0.1)
            rr.append(None if hit[0] is None else round(hit[3]*1000,1))
        rows.append((round(y,3),rr))
    res[k]=rows
for k in ('lowleft','lowright'):
    print(k)
    for y,rr in res[k]: print(' y=%.3f'%y,rr)
