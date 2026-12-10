# Meshy glove cleanup pipeline
import math,bmesh
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
def gl_import():
    clear()
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'AeroBeat-Boxing-Glove.glb'))
    o=[x for x in bpy.data.objects if x not in b and x.type=='MESH'][0];o.name='GloveHi'
    bm=bmesh.new();bm.from_mesh(o.data);n0=len(bm.verts);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.00002);bm.to_mesh(o.data);bm.free()
    bm=bmesh.new();bm.from_mesh(o.data);print('welded',n0,'->',len(bm.verts),'boundary',sum(1 for e in bm.edges if e.is_boundary));bm.free()
    return o
def gl_mid(H,n=40000):
    M_=H.copy();M_.data=H.data.copy();M_.name='GloveMid';bpy.context.scene.collection.objects.link(M_)
    d=M_.modifiers.new('d','DECIMATE');d.ratio=n/len(H.data.polygons)
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=M_;M_.select_set(True);bpy.ops.object.modifier_apply(modifier='d');return M_
def inside_fn(o):
    bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world);t=BVHTree.FromBMesh(bm);bm.free()
    d=Vector((0.0123,0.0071,1)).normalized()
    def inside(p):
        n=0;q=p.copy()
        for _ in range(30):
            h=t.ray_cast(q,d,3)
            if h[0] is None: break
            n+=1;q=h[0]+d*1e-5
        return n%2==1
    return inside
def gl_xform(objs,s,off,sx=1,sy=1,sz=1):
    M=Matrix.Translation(off)@Matrix.Diagonal((s*sx,s*sy,s*sz,1))
    for o in objs: o.matrix_world=M
def gl_apply(objs):
    for o in objs:
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
import numpy as np
def gl_inflate(objs,pts,margin=.006,nz=30,na=24,cx=0,cy=0,SMAX=1.35):
    # radial outward scale field S(z,angle) so every fist point lies inside the glove; applied to all objs (hi + mid) identically
    o=objs[0];n=len(o.data.vertices);co=np.zeros(n*3);o.data.vertices.foreach_get('co',co);co=co.reshape(-1,3)
    co=co@np.array(o.matrix_world)[:3,:3].T+np.array(o.matrix_world)[:3,3]
    z0,z1=co[:,2].min(),co[:,2].max()
    def bins(x,y,z):
        zi=np.clip(((z-z0)/(z1-z0)*nz).astype(int),0,nz-1);ai=((np.arctan2(y-cy,x-cx)%(2*np.pi))/(2*np.pi)*na).astype(int)%na;return zi,ai
    r=np.hypot(co[:,0]-cx,co[:,1]-cy);zi,ai=bins(co[:,0],co[:,1],co[:,2])
    R=np.zeros((nz,na));np.maximum.at(R,(zi,ai),r)
    P=np.array([tuple(p) for p in pts]);pr=np.hypot(P[:,0]-cx,P[:,1]-cy)+margin;pz,pa=bins(P[:,0],P[:,1],P[:,2])
    S=np.ones((nz,na))
    for a,b,rr in zip(pz,pa,pr):
        if R[a,b]>.02: S[a,b]=max(S[a,b],min(SMAX,rr/R[a,b]))
    for it in range(3): S=np.maximum(S,(np.roll(S,1,1)+np.roll(S,-1,1)+S)/3)
    for it in range(4):
        S=(np.roll(S,1,1)+2*S+np.roll(S,-1,1))/4
        S=np.vstack([S[:1],(S[:-2]+2*S[1:-1]+S[2:])/4,S[-1:]])
    for ob in objs:
        m=len(ob.data.vertices);c=np.zeros(m*3);ob.data.vertices.foreach_get('co',c);c=c.reshape(-1,3)
        Mw=np.array(ob.matrix_world);w=c@Mw[:3,:3].T+Mw[:3,3]
        zf=np.clip((w[:,2]-z0)/(z1-z0)*nz-.5,0,nz-1.001);af=((np.arctan2(w[:,1]-cy,w[:,0]-cx)%(2*np.pi))/(2*np.pi)*na-.5)%na
        z_=zf.astype(int);a_=af.astype(int);tz=zf-z_;ta=af-a_;z2=np.minimum(z_+1,nz-1);a2=(a_+1)%na
        s=(S[z_,a_]*(1-tz)*(1-ta)+S[z2,a_]*tz*(1-ta)+S[z_,a2]*(1-tz)*ta+S[z2,a2]*tz*ta)
        w[:,0]=cx+(w[:,0]-cx)*s;w[:,1]=cy+(w[:,1]-cy)*s
        inv=np.linalg.inv(Mw);c=w@inv[:3,:3].T+inv[:3,3];ob.data.vertices.foreach_set('co',c.ravel());ob.data.update()
    return float(S.max())
from mathutils.kdtree import KDTree
def gl_push(objs,pts,margin=.004,R=.035,iters=3,zmin=-9):
    # local smooth outward displacement where fist points escape (fills concavities without global inflation)
    ref=objs[0]
    for it in range(iters):
        ref.data.update();bm=bmesh.new();bm.from_mesh(ref.data);bm.transform(ref.matrix_world);bm.normal_update();t=BVHTree.FromBMesh(bm)
        ins=enclosed_fn(ref);bad=[p for p in pts if not ins(p)]
        if not bad: bm.free();break
        req=[]
        for p in bad:
            loc,n,i,d=t.find_nearest(p)
            if loc is None: continue
            req.append((loc,n.normalized(),(p-loc).dot(n)+margin))
        bm.free();print(' push it',it,'bad',len(bad))
        for ob in objs:
            mw=ob.matrix_world;inv=mw.inverted();vs=ob.data.vertices
            wco=[mw@v.co for v in vs];kd=KDTree(len(wco))
            for i,c in enumerate(wco): kd.insert(c,i)
            kd.balance();disp={}
            for loc,n,dd in req:
                if dd<=0: continue
                for c,i,dist in kd.find_range(loc,R):
                    if c.z<zmin: continue
                    w=(1-dist/R)**2*(3-2*(1-dist/R))  if False else math.exp(-(dist/(R*.45))**2)
                    v=n*(dd*w)
                    if i not in disp or v.length>disp[i].length: disp[i]=v
            for i,v in disp.items(): vs[i].co=inv@(wco[i]+v)
            ob.data.update()
    ins=enclosed_fn(ref);return sum(1 for p in pts if not ins(p))
def watertight_proxy(o,vs=.004):
    P=o.copy();P.data=o.data.copy();P.name='Proxy';bpy.context.scene.collection.objects.link(P);P.hide_set(False);P.hide_viewport=False
    r=P.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vs
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=P;P.select_set(True);bpy.ops.object.modifier_apply(modifier='r')
    P.hide_render=True;return P
def enclosed_fn(o,need=13):
    bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world);t=BVHTree.FromBMesh(bm);bm.free()
    D=[Vector(d).normalized() for d in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1),(1,1,1),(1,1,-1),(1,-1,1),(1,-1,-1),(-1,1,1),(-1,1,-1),(-1,-1,1),(-1,-1,-1)]]
    def inside(p): return sum(1 for d in D if t.ray_cast(p,d,1.0)[0] is not None)>=need
    return inside
def gl_decal(name,target,cx,cz,w,h,img,nx=8,ny=3,lift=.0012,ellipse=False,back=False):
    bm=bmesh.new();bm.from_mesh(target.data);bm.transform(target.matrix_world);t=BVHTree.FromBMesh(bm);bm.free()
    v=[];uv=[];f=[]
    for j in range(ny+1):
        for i in range(nx+1):
            x=cx-w/2+w*i/nx;z=cz-h/2+h*j/ny
            sg=-1 if back else 1
            hh=t.ray_cast(Vector((x,-1*sg,z)),Vector((0,sg,0)),2)
            p,n=(hh[0],hh[1]) if hh[0] is not None else (Vector((x,-.05*sg,z)),Vector((0,-sg,0)))
            if n.y*sg>0: n=-n
            v.append(tuple(p+n*lift));uv.append((i/nx,j/ny))
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i;f.append((a,a+1,a+nx+2,a+nx+1))
    if ellipse:
        f=[q for q in f if ((sum(uv[k][0] for k in q)/4-.5)**2+(sum(uv[k][1] for k in q)/4-.5)**2)<.25]
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();ul=me.uv_layers.new()
    for p in me.polygons:
        for li in p.loop_indices: ul.data[li].uv=uv[me.loops[li].vertex_index]
    m=bpy.data.materials.new(name+'M');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF']
    tx=nt.nodes.new('ShaderNodeTexImage');tx.image=bpy.data.images.load(str(R/img),check_existing=True)
    nt.links.new(tx.outputs['Color'],b.inputs['Base Color']);nt.links.new(tx.outputs['Alpha'],b.inputs['Alpha']);m.blend_method='BLEND';b.inputs['Roughness'].default_value=.4
    me.materials.append(m);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    for p in me.polygons:
        if (p.normal.y>0)!=back: p.flip()
    return o

def gl_cuff_fit(objs,pts,ztop=-.150,margin=.005,na=24,cx=None,cy=None,SCAP=1.35,LEANTOP=.08):
    # smooth per-angle radial scale of the cuff region (z<ztop, blended over 3cm) so all witness points are inside
    if cx is None: cx=sum(p.x for p in pts)/len(pts);cy=sum(p.y for p in pts)/len(pts)
    ref=objs[0]
    ws=[ref.matrix_world@v.co for v in ref.data.vertices if abs((ref.matrix_world@v.co).z+.20)<.01]
    gx=(min(w.x for w in ws)+max(w.x for w in ws))/2;gy=(min(w.y for w in ws)+max(w.y for w in ws))/2
    dx,dy=cx-gx,cy-gy
    for ob in objs:
        mw=ob.matrix_world;inv=mw.inverted()
        for v in ob.data.vertices:
            w=mw@v.co
            bl=min(1.0,max(0.0,(LEANTOP-w.z)/(LEANTOP-(ztop-.02))));bl=bl*bl*(3-2*bl)
            w.x+=dx*bl;w.y+=dy*bl;v.co=inv@w
        ob.data.update()
    print('cuff shift mm',round(dx*1000,1),round(dy*1000,1))
    bm=bmesh.new();bm.from_mesh(ref.data);bm.transform(ref.matrix_world);t=BVHTree.FromBMesh(bm);bm.free()
    S=[1.0]*na
    for p in pts:
        d=Vector((p.x-cx,p.y-cy,0));r=d.length
        if r<1e-4: continue
        h=t.ray_cast(Vector((cx,cy,p.z)),d.normalized(),.5)
        R_=(h[0]-Vector((cx,cy,p.z))).length if h[0] is not None else 0
        a=int((math.atan2(d.y,d.x)%(2*math.pi))/(2*math.pi)*na)%na
        if R_>.01: S[a]=max(S[a],min(SCAP,(r+margin)/R_))
    for it in range(3): S=[max(S[i],(S[i-1]+S[i]+S[(i+1)%na])/3) for i in range(na)]
    for it in range(3): S=[(S[i-1]+2*S[i]+S[(i+1)%na])/4 for i in range(na)]
    for ob in objs:
        mw=ob.matrix_world;inv=mw.inverted()
        for v in ob.data.vertices:
            w=mw@v.co
            if w.z>ztop+.03: continue
            bl=1.0 if w.z<ztop else (ztop+.03-w.z)/.03
            a=(math.atan2(w.y-cy,w.x-cx)%(2*math.pi))/(2*math.pi)*na-.5;i=int(math.floor(a))%na;tt=a-math.floor(a)
            s=(S[i]*(1-tt)+S[(i+1)%na]*tt);s=1+(s-1)*bl
            w.x=cx+(w.x-cx)*s;w.y=cy+(w.y-cy)*s;v.co=inv@w
        ob.data.update()
    return max(S)

def gl_backpatch(H,cx,cz,w,h,col=(.82,.86,.90)):
    # opaque patch projected from the palm side (+Y view) to cover inner-void artifacts
    bm=bmesh.new();bm.from_mesh(H.data);bm.transform(H.matrix_world);t=BVHTree.FromBMesh(bm);bm.free()
    v=[];f=[];nx,ny=6,4
    for j in range(ny+1):
        for i in range(nx+1):
            x=cx-w/2+w*i/nx;z=cz-h/2+h*j/ny
            hh=t.ray_cast(Vector((x,1,z)),Vector((0,-1,0)),2)
            p=hh[0] if hh[0] is not None else Vector((x,.05,z));v.append(tuple(p+Vector((0,.004,0))))
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i;f.append((a,a+nx+1,a+nx+2,a+1))
    me=bpy.data.meshes.new('BackPatch');me.from_pydata(v,[],f);me.update()
    for p in me.polygons: p.use_smooth=True
    me.materials.append(mat('patchM',col,.5));o=bpy.data.objects.new('BackPatch',me);bpy.context.scene.collection.objects.link(o);return o

def gl_flatten(objs,cx,cz,rx,rz,ytarget=None):
    # pull verts on palm side (+Y) inside an ellipse onto a smooth surface: average y of the ellipse rim, blended
    ref=objs[0];mw=ref.matrix_world
    rim=[(mw@v.co) for v in ref.data.vertices if (mw@v.co).y>0 and .9<((((mw@v.co).x-cx)/rx)**2+(((mw@v.co).z-cz)/rz)**2)<1.2]
    if not rim: return 0
    yt=ytarget if ytarget is not None else max(w.y for w in rim)
    n=0
    for ob in objs:
        m=ob.matrix_world;inv=m.inverted()
        for v in ob.data.vertices:
            w=m@v.co
            if w.y<=0: continue
            e=((w.x-cx)/rx)**2+((w.z-cz)/rz)**2
            if e<1:
                b=(1-e)**.5;w.y=w.y*(1-b)+max(w.y,yt)*b if w.y<yt else w.y*(1-b)+yt*b;v.co=inv@w;n+=1
        ob.data.update()
    return yt
