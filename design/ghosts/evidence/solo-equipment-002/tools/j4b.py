from mathutils.bvhtree import BVHTree
bvhs=[]
for k,o in hands.items():
    bm=bmesh.new();bm.from_mesh(o.data);bvhs.append(BVHTree.FromBMesh(bm))
NA=16;YS=[round(i*0.004,4) for i in range(0,31)]
FREE={}
for y in YS:
    row=[]
    for ai in range(NA):
        a=2*math.pi*ai/NA;best=0.05
        for dy in (-0.003,-0.0015,0,0.0015,0.003):
            for da in (-0.18,-0.09,0,0.09,0.18):
                d=Vector((math.cos(a+da),0,math.sin(a+da)))
                for b in bvhs:
                    h=b.ray_cast(Vector((0,y+dy,0)),d,0.05)
                    if h[0] is not None and h[3]<best: best=h[3]
        row.append(best)
    FREE[y]=row

json.dump({str(k):v for k,v in FREE.items()},open(R/'out'/'free16.json','w'));print('free ok',len(FREE))
