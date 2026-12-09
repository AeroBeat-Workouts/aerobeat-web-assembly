# Flow saber solo-002: hand-fitted grip, layered crown, front control disc, glass blade with arc ribbons.
# Blender +Y = GLB -Z (shaft). Front = -Z (Blender). asset units.
exec(open('/home/derrick/aerobeat-solo-equipment-001/saber.py').read().split('def build_saber')[0])
def ring_rows(name,rows,M,matfn,n,cap0=False,cap1=False):
    return rings_mesh(name,rows,M,matfn,cap0=cap0,cap1=cap1,n=n)
def circ(r,n=NA,sx=1,sz=1): return [r]*n
def grip_sec2(y):
    m=SP.get('margin',.0008)
    raw=[free_r(y,ai)-m for ai in range(NA)]
    sm=[min(raw[ai],(raw[ai-1]+2*raw[ai]+raw[(ai+1)%NA])/4) for ai in range(NA)]
    cx,czn,czp=SP['_cap']
    return [min(sm[ai],ell(2*math.pi*ai/NA,cx,czn,czp)) for ai in range(NA)]
def build_saber2():
    clear(keep=[o.name for o in hands.values()])
    W=mat('S_white',(.90,.92,.95),.22);D=mat('S_dark',(.10,.12,.15),.6)
    GL=mat('S_glow',(.0,.05,.1),.9,emit=(.35,.92,1),es=SP.get('glow_es',1.2))
    GS=mat('S_glass',(.0,.05,.12),.5,emit=(.08,.42,1),es=SP.get('glass_es',1.05),alpha=SP.get('glass_a',.82))
    M=[W,D,GL,GS];objs=[]
    gy=SP.get('gy',[.010,.022,.034,.046,.058,.070,.082,.094,.104,.110])
    base=SP.get('base',[(-.024,.0080),(-.0222,.0140),(-.019,.0160),(-.013,.0152),(-.005,.0136),(.003,.0120)])
    head=SP.get('head',[(.1150,.0130),(.1195,.0152),(.1245,.0170),(.1290,.0180),(.1325,.0182)])
    # ONE continuous loft: pommel -> fitted grip -> shoulder -> crown -> emitter. No separate head mesh.
    crown=SP.get('crown',[(.1334,.0180,'w'),(.1340,.0176,'s'),(.1352,.0175,'t'),(.1358,.0178,'s'),(.1370,.0178,'t'),(.1385,.0172,'w'),(.1400,.0163,'w'),(.1413,.0151,'w'),(.1420,.0145,'d'),(.1440,.0140,'g'),(.1484,.0132,'g'),(.1488,.0108,'d')])
    ys=[y for y,_ in base]+gy+[y for y,_ in head]+[y for y,_,_ in crown]
    def circle(r,sx=1,szn=.95,szp=1.08): return [ell(2*math.pi*i/NA,r,r*szn,r*szp) for i in range(NA)]
    R=[]
    for y,r in base: R.append(circle(r))
    lim=[]
    for y in gy:
        bul=SP.get('belly',.0085)*max(0,math.sin(math.pi*(y-.015)/.075)) if .015<y<.09 else 0
        cx,czn,czp=SP.get('cap',(.0128,.0120,.0165))
        SP['_cap']=(cx,czn+bul,czp+.4*bul)
        R.append(grip_sec2(y))
    for y,r in head: R.append(circle(r,1,.96,1.04))
    for y,r,_ in crown: R.append([r]*NA)
    # hand-clearance ceiling for every row (inf outside the grasp)
    ceil=[[(free_r(y,ai)-SP.get('margin',.0008)) if .006<y<.112 else 9 for ai in range(NA)] for y in ys]
    # blend: smooth along Y (per angle) so pommel/grip/shoulder flow into each other; keep crown/emitter profile fixed
    nfix=len(crown)
    for it in range(SP.get('smooth_it',6)):
        Rn=[r[:] for r in R]
        for k in range(1,len(R)-nfix-1):
            for ai in range(NA):
                avg=(R[k-1][ai]+2*R[k][ai]+R[k+1][ai])/4
                Rn[k][ai]=min(max(avg,R[k][ai]*.97),ceil[k][ai]) if True else avg
        # angular smoothing too
        for k in range(1,len(R)-nfix):
            Rn[k]=[min((Rn[k][ai-1]+2*Rn[k][ai]+Rn[k][(ai+1)%NA])/4*1.0+0.0,ceil[k][ai]) if ceil[k][ai]<9 else (Rn[k][ai-1]+2*Rn[k][ai]+Rn[k][(ai+1)%NA])/4 for ai in range(NA)]
        R=Rn
    rows=[(y,r,0) for y,r in zip(ys,R)]
    nb,ng,nh=len(base),len(gy),len(head)
    darkI=SP.get('darkI',{10,11,12,13,14}); edgeI=SP.get('edgeI',{9,15})
    kc=nb+ng+nh-1   # first crown band index
    def mf(k,i):
        if k<0: return 1
        if k>=kc:
            c=k-kc
            if c<0 or c>=len(crown)-1: return 2
            a_,b_=crown[c][2],crown[c+1][2]
            if a_=='s' and b_=='t': return 2 if i in (15,0,1,7,8,9) else 1
            if a_ in 'st' and b_ in 'st': return 1
            if a_=='w' or b_=='w': return 0 if not(a_=='w' and b_=='d') else 0
            if a_=='g' and b_=='g': return 2
            return 1
        if k<=2: return 1
        if k==3 and i in (11,12,13): return 2   # front L-pad inlay
        if k==3 and i in (3,4,5): return 2      # back ring inlay
        if k<nb-1: return 0
        if nb-1<=k<nb+ng-1:
            if i in darkI and k<nb+ng-3: return 1
            if i in {3,4,5} and k<nb+int(ng*.6): return 1
            if i in edgeI and k>=nb: return 2
            if i in {0,1,2,7,8,9}: return 1
        return 0
    objs.append(rings_mesh('Shell',rows,M,mf,cap0=True,cap1=True))
    # front control disc (glow ring + dark face) at the shoulder, on -Z
    zf=-ell(1.5*math.pi,*SP.get('cap',(.0128,.0120,.0165)))
    yd=SP.get('disc_y',.1215);rr=.0050
    from mathutils.bvhtree import BVHTree as _B
    _bm=bmesh.new();_bm.from_mesh(objs[0].data);_bv=_B.FromBMesh(_bm);_bm.free()
    _h=_bv.ray_cast(Vector((0,yd,-.1)),Vector((0,0,1)),.2);zs=_h[0].z if _h[0] else -.017;_n=(_h[1] if _h[1].z<0 else -_h[1]);_q=(-_n).to_track_quat('Z','Y')
    bpy.ops.mesh.primitive_cylinder_add(vertices=9,radius=.0058,depth=.003,location=_h[0]-_n*.0010)
    t_=None
    t=bpy.context.object;t.rotation_mode='QUATERNION';t.rotation_quaternion=_q;t.name='DiscPad';t.data.materials.append(D);objs.append(t)
    pass
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=rr*.62,depth=.0012,location=_h[0]+_n*.0008)
    t=bpy.context.object;t.rotation_mode='QUATERNION';t.rotation_quaternion=_q;t.name='Disc';t.data.materials.append(GL);objs.append(t)
    # lower 'L' glow plate + base ring
    pass  # L pad + back ring are now shell-face inlays
    # blade: glass sheath + core + two helical arc ribbons
    L=SP.get('length',.726);br=SP.get('blade_r',.0098);BN=SP.get('bn',10)
    bl=[(.1480,br*.92),(.158,br),(L-.012,br*.62),(L-.006,br*.50),(L-.002,br*.30),(L,.0004)]
    objs.append(rings_mesh('Blade',[(y,[r]*BN,0) for y,r in bl],M,lambda k,i:3,cap0=True,cap1=True,n=BN))
    co=[(.152,br*.45),(L-.006,.0016)]
    objs.append(rings_mesh('Core',[(y,[r]*6,0) for y,r in co],M,lambda k,i:2,n=6))
    import random;rnd=random.Random(7)
    nseg=SP.get('arc_seg',14);aw=SP.get('arc_w',.0015)
    for j,(ph,turns) in enumerate(SP.get('arcs',[(0,1.6),(2.1,1.3),(4.2,1.9)])):
        v=[];f=[]
        for s_ in range(nseg+1):
            u=s_/nseg;y=.160+(L-.030-.160)*u
            a=ph+2*math.pi*turns*u+(rnd.random()-.5)*.9
            r=br*(1-.37*u)*1.03
            c=Vector((r*math.cos(a),y,r*math.sin(a)))
            v+=[tuple(c+Vector((0,aw*1.4,0))),tuple(c-Vector((0,aw*1.4,0)))]
        for s_ in range(nseg): f.append((2*s_,2*s_+1,2*s_+3,2*s_+2))
        me=bpy.data.meshes.new('Arc%d'%j);me.from_pydata(v,[],f);me.materials.append(GL);me.update()
        o=bpy.data.objects.new('Arc%d'%j,me);bpy.context.scene.collection.objects.link(o);objs.append(o)
    # lanyard: thin rounded cord hanging from an eyelet in the pommel cap (teardrop loop, no crossing)
    cp=[];n=12
    for i in range(n+1):
        t=2*math.pi*i/n
        h=(1-math.cos(t))/2;x=.020*math.sin(t)*(.35+.65*h);y=-.022-.060*h
        cp.append(Vector((x+.010*h,y,.006*h-.014*math.sin(t)*h)))
    cv=[];cf=[];sides=4;rr_=.0022
    for k,p in enumerate(cp):
        tg=(cp[min(k+1,n)]-cp[max(k-1,0)]).normalized();nx=tg.cross(Vector((0,0,1))).normalized();nz=tg.cross(nx).normalized()
        for j in range(sides):
            a_=2*math.pi*j/sides+math.pi/4;cv.append(tuple(p+(nx*math.cos(a_)+nz*math.sin(a_))*rr_))
    for k in range(n):
        for j in range(sides): cf.append((k*sides+j,k*sides+(j+1)%sides,(k+1)*sides+(j+1)%sides,(k+1)*sides+j))
    sm=bpy.data.meshes.new('Strap');sm.from_pydata(cv,[],cf);sm.materials.append(D);sm.update()
    so=bpy.data.objects.new('Strap',sm);bpy.context.scene.collection.objects.link(so);objs.append(so)
    bpy.ops.mesh.primitive_torus_add(major_segments=6,minor_segments=3,major_radius=.0030,minor_radius=.0010,location=(0,-.0220,0))
    t=bpy.context.object;t.name='Eyelet';t.data.materials.append(D);objs.append(t)
    for o in objs:
        if o.name in('Shell','Crown','Blade','Core','Strap','DiscRing','TrackRing'):
            for p in o.data.polygons: p.use_smooth=True
    return objs
def breakdown(objs): return {o.name:tris([o]) for o in objs}
