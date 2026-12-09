from mathutils.bvhtree import BVHTree
bvhs=[]
for k,o in hands.items():
    bm=bmesh.new();bm.from_mesh(o.data);bvhs.append((k,BVHTree.FromBMesh(bm)))
A=24;YS=[0.004+i*0.004 for i in range(29)]
free={}
for y in YS:
    row=[]
    for ai in range(A):
        a=2*math.pi*ai/A;best=None
        for dy in (-0.003,-0.0015,0,0.0015,0.003):
            for da in (-0.13,0,0.13):
                d=Vector((math.cos(a+da),0,math.sin(a+da)))
                for k,b in bvhs:
                    h=b.ray_cast(Vector((0,y+dy,0)),d,0.06)
                    if h[0] is not None and (best is None or h[3]<best): best=h[3]
        row.append(None if best is None else round(best*1000,1))
    free[round(y,4)]=row
    print('y=%.3f'%y,' '.join('%5s'%('-' if r is None else '%.1f'%r) for r in row))
json.dump({str(k):v for k,v in free.items()},open(R/'out'/'free.json','w'))
