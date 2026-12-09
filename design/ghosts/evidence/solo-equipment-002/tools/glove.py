# Boxing glove solo: lofted 12-vert ring cage + subdivision; separate thumb cage; separate cuff band.
# Blender frame: X=thumb(+), Z=distal (GLB+Y), -Y=dorsal (GLB+Z). Origin = Hand.
from mathutils.bvhtree import BVHTree
GP=globals().setdefault('GP',{})
HPTS=[Vector(p) for p in PTS[:2630]];CPTS=[Vector(p) for p in PTS[2630:]]
NR=12
def sup(a,rx,ry,e=2.6):
    c,s=math.cos(a),math.sin(a)
    return Vector(((abs(c)**(2/e))*rx*math.copysign(1,c),(abs(s)**(2/e))*ry*math.copysign(1,s),0))
def loft(name,rings,cap_top=True,cap_bot=True,n=NR):
    v=[];f=[]
    for (z,cx,cy,rx,ry,e) in rings:
        for i in range(n):
            a=2*math.pi*i/n;p=sup(a,rx,ry,e);v.append((cx+p.x,cy+p.y,z))
    for k in range(len(rings)-1):
        for i in range(n): f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    if cap_bot: f.append(tuple(range(n))[::-1])
    if cap_top: L=(len(rings)-1)*n;f.append(tuple(range(L,L+n)))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def body_rings():
    # z, cx, cy, rx, ry, exponent  (cage; subdiv shrinks ~10%)
    return GP.get('body',[
      (-.205,-.040,.006,.104,.094,2.4),
      (-.170,-.030,.004,.108,.100,2.4),
      (-.110,-.010,.000,.128,.112,2.5),
      (-.045, .006,.002,.158,.130,2.5),
      ( .025, .012,.012,.186,.150,2.5),
      ( .095, .012,.034,.196,.166,2.4),
      ( .155, .008,.058,.180,.162,2.2),
      ( .198, .004,.074,.130,.130,2.0),
      ( .218, .002,.080,.050,.050,2.0)])
def build_glove(level=1):
    clear(keep=[o.name for o in globals().get('KEEP',[])])
    W=mat('G_white',(.90,.92,.95),.35);D=mat('G_dark',(.16,.19,.24),.7)
    GL=mat('G_glow',(.35,.9,1),.3,emit=(.25,.85,1),es=4);GS=mat('G_glass',(.0,.45,.8),.05,emit=(.0,.55,.95),es=2.5,alpha=1)
    objs=[]
    b=loft('Body',body_rings())
    th=loft('Thumb',GP.get('thumb',[(.000,.0,.0,.040,.056,2.0),(.040,.014,.012,.064,.090,2.2),(.120,.018,.014,.062,.088,2.2),(.190,.002,.004,.030,.034,2.0)]))
    th.location=GP.get('thumb_loc',(.150,.050,-.050));th.rotation_mode='QUATERNION';th.rotation_quaternion=Vector(GP.get('thumb_dir',(-.45,.55,.70))).normalized().to_track_quat('Z','X')
    CR=GP.get('cuff',[(-.260,-.056,.008,.160,.136,2.9),(-.250,-.056,.008,.174,.150,2.9),(-.182,-.050,.006,.172,.148,2.9),(-.166,-.048,.006,.162,.140,2.8),(-.156,-.046,.006,.144,.126,2.7)])
    cf=loft('Cuff',CR,cap_top=False,cap_bot=False)
    for o in (b,th,cf):
        for m in (W,D,GL,GS): o.data.materials.append(m)
        s=o.modifiers.new('sub','SUBSURF');s.levels=level;s.render_levels=level
        for p in o.data.polygons: p.use_smooth=True
    nb=len(body_rings())
    for p in b.data.polygons:
        if len(p.vertices)!=4: continue
        k=p.index//NR;i=p.index%NR
        if i in (7,10) and 3<=k<=6: p.material_index=3
        elif i in (2,3,4) and 1<=k<=5: p.material_index=1
        elif i in (1,5) and 3<=k<=5: p.material_index=3
    for p in cf.data.polygons:
        k=p.index//NR;i=p.index%NR
        if k==1 and i in (1,5,7,10): p.material_index=3
        if k==3: p.material_index=3
    # dorsal emblem: glass disc + glow ring, placed on the body surface
    dg=bpy.context.evaluated_depsgraph_get();me=b.evaluated_get(dg).to_mesh();bm=bmesh.new();bm.from_mesh(me);bvt=BVHTree.FromBMesh(bm);b.evaluated_get(dg).to_mesh_clear()
    zc=GP.get('emblem_z',.070);hit=bvt.ray_cast(Vector((0,-.4,zc)),Vector((0,1,0)),1)
    loc,nrm=hit[0],hit[1];q=nrm.to_track_quat('Z','Y')
    bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.056,depth=.010,location=loc+nrm*.002)
    e=bpy.context.object;e.name='Emblem';e.rotation_mode='QUATERNION';e.rotation_quaternion=q;e.data.materials.append(GS)
    bpy.ops.mesh.primitive_torus_add(major_segments=20,minor_segments=4,major_radius=.058,minor_radius=.007,location=loc+nrm*.006)
    r=bpy.context.object;r.name='EmblemRing';r.rotation_mode='QUATERNION';r.rotation_quaternion=q;r.data.materials.append(GL)
    for o in (e,r):
        for p in o.data.polygons: p.use_smooth=True
    extra=[e,r]
    sol=cf.modifiers.new('sol','SOLIDIFY');sol.thickness=.012;sol.offset=1
    cf.modifiers.move(1,0)
    objs=[b,th,cf]+extra
    return objs
def contain(objs):
    dg=bpy.context.evaluated_depsgraph_get();bv=[]
    for o in objs:
        m=o.evaluated_get(dg).to_mesh();bm=bmesh.new();bm.from_mesh(m);bm.transform(o.matrix_world);bv.append(BVHTree.FromBMesh(bm));o.evaluated_get(dg).to_mesh_clear()
    def inside(p):
        for t in bv:
            n=0;q=p.copy();d=Vector((0.0123,0.0071,1)).normalized()
            for _ in range(20):
                h=t.ray_cast(q,d,2)
                if h[0] is None: break
                n+=1;q=h[0]+d*1e-5
            if n%2==1: return True
        return False
    # cuff witnesses (forearm sections) must lie within the cuff's inner opening
    cc=loft('_cufftest',[(z,cx,cy,rx,ry,e) for z,cx,cy,rx,ry,e in GP.get('cuff_in',[(-.260,-.056,.008,.160,.136,2.9),(-.156,-.046,.006,.144,.126,2.7)])])
    sb=cc.modifiers.new('sub','SUBSURF');sb.levels=1
    dg=bpy.context.evaluated_depsgraph_get();m=cc.evaluated_get(dg).to_mesh();bm=bmesh.new();bm.from_mesh(m);bv.append(BVHTree.FromBMesh(bm));cc.evaluated_get(dg).to_mesh_clear()
    hout=[p for p in HPTS if not inside(p)];cout=[p for p in CPTS if not inside(p)]
    bpy.data.objects.remove(cc,do_unlink=True)
    return hout,cout
