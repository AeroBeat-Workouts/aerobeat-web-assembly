# Flow saber solo: hand-fitted grip (16 angles x stations from real posed grip hands), lathed head/base, glass blade.
# Blender +Y = GLB -Z (shaft). asset units (factory scale 2). Origin = existing grip frame.
P=globals().setdefault('SP',{})
NA=16
def free_r(y,ai):
    ys=sorted(FREE)
    y=min(max(y,ys[2]),ys[-4])
    i=max(k for k in range(len(ys)) if ys[k]<=y);i=min(i,len(ys)-2)
    t=(y-ys[i])/(ys[i+1]-ys[i]);return FREE[ys[i]][ai]*(1-t)+FREE[ys[i+1]][ai]*t
def ell(a,rx,rzn,rzp):
    c,s=math.cos(a),math.sin(a);rz=rzp if s>0 else rzn
    return 1/math.sqrt((c/rx)**2+(s/rz)**2)
def grip_sec(y):
    m=SP.get('margin',.0008)
    raw=[free_r(y,ai)-m for ai in range(NA)]
    sm=[min(raw[ai],(raw[ai-1]+2*raw[ai]+raw[(ai+1)%NA])/4) for ai in range(NA)]
    cx,czn,czp=SP.get('cap',(.0128,.0120,.0165))
    return [min(sm[ai],ell(2*math.pi*ai/NA,cx,czn,czp)) for ai in range(NA)]
def rings_mesh(name,rows,mats,matfn,cap0=True,cap1=True,n=NA,smooth=True):
    v=[];f=[];fm=[]
    for y,rs,cz in rows:
        for i in range(n):
            a=2*math.pi*i/n;v.append((rs[i]*math.cos(a),y,cz+rs[i]*math.sin(a)))
    for k in range(len(rows)-1):
        for i in range(n):
            f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i));fm.append(matfn(k,i))
    if cap0:
        c=len(v);v.append((0,rows[0][0]-SP.get('capd',0.0),rows[0][2]))
        for i in range(n): f.append((c,(i+1)%n,i));fm.append(matfn(-1,i))
    if cap1:
        c=len(v);L=len(rows)-1;v.append((0,rows[-1][0],rows[-1][2]))
        for i in range(n): f.append((L*n+i,L*n+(i+1)%n,c));fm.append(matfn(L,i))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f)
    for m in mats: me.materials.append(m)
    for p,m in zip(me.polygons,fm): p.material_index=m;p.use_smooth=smooth
    me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def build_saber():
    clear(keep=[o.name for o in hands.values()])
    W=mat('S_white',(.90,.92,.95),.25);D=mat('S_dark',(.13,.15,.19),.6)
    GL=mat('S_glow',(.4,.9,1),.3,emit=(.35,.85,1),es=SP.get('glow_es',4))
    GS=mat('S_glass',(.0,.12,.9),.15,emit=(.0,.18,1),es=SP.get('glass_es',1.1),trans=0,alpha=.8)
    M=[W,D,GL,GS];objs=[]
    # ---- grip shell: base flare + fitted grip + neck
    gy=[.010,.018,.026,.034,.044,.054,.064,.074,.084,.094,.103,.110]
    base=SP.get('base',[(-.024,.0060),(-.0225,.0110),(-.019,.0134),(-.012,.0140),(-.004,.0132),(.003,.0118),(.007,.0110)])
    rows=[]
    for y,r in base: rows.append((y,[ell(2*math.pi*i/NA,r,r*.95,r*1.08) for i in range(NA)],0))
    for y in gy: rows.append((y,grip_sec(y),0))
    head=SP.get('head',[(.1145,.0128),(.1185,.0150),(.1240,.0166),(.1310,.0172),(.1380,.0170),(.1430,.0160),(.1460,.0146)])
    for y,r in head: rows.append((y,[ell(2*math.pi*i/NA,r,r,r*1.02) for i in range(NA)],0))
    nb=len(base);ng=len(gy)
    darkI=SP.get('darkI',{10,11,12,13,14})   # -Z front face = dark textured insert
    sideI=SP.get('sideI',{2,3,4,5,6})          # side inserts
    def mf(k,i):
        if k<0 or k==0: return 1
        if nb<=k<nb+ng-1:   # grip body bands
            if i in darkI: return 1
            if i in sideI and nb<=k<nb+5: return 1
            if i in (9,15) and nb<=k<nb+ng-2: return 2
        if k==len(rows)-3: return 1
        if k==len(rows)-2: return 0
        return 0
    shell=rings_mesh('Shell',rows,M,mf,cap0=True,cap1=False);objs.append(shell)
    # ---- emitter collar (dark) + glow ring
    cr=[(.1460,.0134),(.1490,.0132),(.1525,.0118),(.1545,.0112)]
    coll=rings_mesh('Collar',[(y,[r]*NA,0) for y,r in cr],M,lambda k,i:1,cap0=True,cap1=True);objs.append(coll)
    bpy.ops.mesh.primitive_torus_add(major_segments=16,minor_segments=4,major_radius=.0132,minor_radius=.0018,location=(0,.1500,0))
    t=bpy.context.object;t.name='HeadRing';t.data.materials.append(GL);objs.append(t)
    # bottom tracking ring (back +Z face of base)
    bpy.ops.mesh.primitive_torus_add(major_segments=12,minor_segments=3,major_radius=.0058,minor_radius=.0011,location=(0,-.018,.0142),rotation=(0,0,0))
    t=bpy.context.object;t.name='TrackRing';t.data.materials.append(GL);objs.append(t)
    # front control dot + lower L plate (on -Z)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=.0036,depth=.003,location=(0,.1265,-.0168),rotation=(math.pi/2,0,0))
    t=bpy.context.object;t.name='Button';t.data.materials.append(GL);objs.append(t)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.0026,depth=.003,location=(0,-.009,-.0134),rotation=(math.pi/2,0,0))
    t=bpy.context.object;t.name='LPlate';t.scale=(1.5,1,1);t.data.materials.append(GL);objs.append(t)
    # ---- blade: glass sheath + bright core
    L=SP.get('length',.300);br=SP.get('blade_r',.0094);BN=12
    bl=[(.1540,br),(.160,br),(L-.040,br*.86),(L-.014,br*.66),(L-.004,br*.36),(L,.0004)]
    objs.append(rings_mesh('Blade',[(y,[r]*BN,0) for y,r in bl],M,lambda k,i:3,cap0=True,cap1=True,n=BN))
    co=[(.156,br*.35),(L-.030,br*.28),(L-.008,.0010)]
    objs.append(rings_mesh('Core',[(y,[r]*8,0) for y,r in co],M,lambda k,i:2,n=8))
    # ---- strap: flat ribbon loop from base on side
    sv=[];sf=[];sw=.0070
    pts=[]
    for i in range(13):
        u=i/12;a=math.pi*u
        pts.append(Vector((-.012-.026*math.sin(a),-.020+.050*u-.022*math.sin(a), .0)))
    pts[0]=Vector((-.011,-.019,0));pts[-1]=Vector((-.010,.006,0))
    for p in pts: sv+= [(p.x,p.y,p.z-sw),(p.x,p.y,p.z+sw)]
    for i in range(len(pts)-1): sf.append((2*i,2*i+2,2*i+3,2*i+1))
    sm=bpy.data.meshes.new('Strap');sm.from_pydata(sv,[],sf);sm.materials.append(D);sm.update()
    so=bpy.data.objects.new('Strap',sm);bpy.context.scene.collection.objects.link(so)
    sol=so.modifiers.new('s','SOLIDIFY');sol.thickness=.0018;objs.append(so)
    return objs
