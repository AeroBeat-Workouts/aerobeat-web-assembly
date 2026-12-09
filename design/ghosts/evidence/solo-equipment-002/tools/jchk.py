from mathutils.bvhtree import BVHTree
sh=bpy.data.objects['Shell'];res={}
for k,o in hands.items():
    bm=bmesh.new();bm.from_mesh(o.data);b=BVHTree.FromBMesh(bm)
    inside=0;mind=9;ds=[]
    for v in sh.data.vertices:
        if not (.008<v.co.y<.112): continue
        loc,n,i,d=b.find_nearest(v.co)
        if loc is None: continue
        s=(v.co-loc).dot(n)
        if s<0: inside+=1
        mind=min(mind,s);ds.append(d)
    ds.sort();res[k]=(inside,round(mind*1000,2),round(ds[len(ds)//2]*1000,2))
print('hand: (shell verts inside hand, min signed mm, median gap mm)',res)
