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
    rows=[]
    for y,r in base: rows.append((y,[ell(2*math.pi*i/NA,r,r*.95,r*1.08) for i in range(NA)],0))
    for y in gy:
        bul=SP.get('belly',.0085)*max(0,math.sin(math.pi*(y-.015)/.075)) if .015<y<.09 else 0
        cx,czn,czp=SP.get('cap',(.0128,.0120,.0165))
        SP['_cap']=(cx,czn+bul,czp+.4*bul)
        rows.append((y,grip_sec2(y),0))
    for y,r in head: rows.append((y,[ell(2*math.pi*i/NA,r,r*.96,r*1.04) for i in range(NA)],0))
    nb,ng=len(base),len(gy)
    darkI=SP.get('darkI',{10,11,12,13,14}); edgeI=SP.get('edgeI',{9,15})
    def mf(k,i):
        if k<0 or k==0: return 1
        if k<=2: return 1
        if k<nb-1: return 0
        if nb-1<=k<nb+ng-2:
            if i in darkI and k<nb+ng-3: return 1
            if i in {3,4,5} and k<nb+int(ng*.6): return 1   # back lower dark grip panel
            if i in edgeI and k>=nb: return 2
            if i in {0,1,2,7,8,9} : return 1   # full-length dark side panels
        return 0
    objs.append(rings_mesh('Shell',rows,M,mf,cap0=True,cap1=False))
    # crown: dark slotted band, white rim, glowing emitter ring, bright collar
    cr=SP.get('crown',[(.1325,.0176,'s'),(.1338,.0176,'t'),(.1344,.0176,'s'),(.1357,.0176,'t'),(.1363,.0180,'w'),(.1395,.0168,'w'),(.1400,.0148,'d'),(.1428,.0140,'g'),(.1484,.0132,'g'),(.1488,.0108,'d')])
    cm={'w':0,'d':1,'g':2,'s':1,'t':1}
    def crf(k,i):
        a,b=cr[k][2],cr[k+1][2]
        if a=='s' and b=='t': return 2 if i in (15,0,1,7,8,9) else 1   # horizontal cyan slot dashes on both sides
        if a in 'st' and b in 'st': return 1
        if a=='d' and b=='d': return 1
        return cm[a] if a==b else cm[b] if a=='w' and b=='g' else cm[a]
    objs.append(rings_mesh('Crown',[(y,[r]*NA,0) for y,r,_ in cr],M,lambda k,i:crf(k,i) if 0<=k<len(cr)-1 else 2,cap0=False,cap1=True))
    # front control disc (glow ring + dark face) at the shoulder, on -Z
    zf=-ell(1.5*math.pi,*SP.get('cap',(.0128,.0120,.0165)))
    yd=SP.get('disc_y',.1215);rr=.0050
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=.0058,depth=.003,location=(0,yd,-.0170))
    t=bpy.context.object;t.name='DiscPad';t.data.materials.append(D);objs.append(t)
    pass
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=rr*.6,depth=.0016,location=(0,yd,-.0188))
    t=bpy.context.object;t.name='Disc';t.data.materials.append(GL);objs.append(t)
    # lower 'L' glow plate + base ring
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-.010,-.0160));t=bpy.context.object;t.scale=(.0090,.0060,.0016);t.name='LPlate';t.data.materials.append(GL);objs.append(t)
    bpy.ops.mesh.primitive_torus_add(major_segments=10,minor_segments=3,major_radius=.0080,minor_radius=.0013,location=(0,-.010,.0160))
    t=bpy.context.object;t.name='TrackRing';t.data.materials.append(GL);objs.append(t)
    # blade: glass sheath + core + two helical arc ribbons
    L=SP.get('length',.726);br=SP.get('blade_r',.0098);BN=SP.get('bn',10)
    bl=[(.1480,br*.92),(.158,br),(L-.012,br*.62),(L-.006,br*.50),(L-.002,br*.30),(L,.0004)]
    objs.append(rings_mesh('Blade',[(y,[r]*BN,0) for y,r in bl],M,lambda k,i:3,cap0=True,cap1=True,n=BN))
    co=[(.152,br*.45),(L-.006,.0016)]
    objs.append(rings_mesh('Core',[(y,[r]*6,0) for y,r in co],M,lambda k,i:2,n=6))
    import random;rnd=random.Random(7)
    nseg=SP.get('arc_seg',18);aw=SP.get('arc_w',.0015)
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
    # strap
    sv=[];sf=[];sw=.0068;pts=[]
    for i in range(12):
        t=math.radians(-105+210*i/11)
        pts.append(Vector((.020+.020*math.cos(t),.014+.040*math.sin(t),.003*math.cos(t))))
    for k,p in enumerate(pts):
        t=(pts[min(k+1,len(pts)-1)]-pts[max(k-1,0)]).normalized();nrm=Vector((-t.y,t.x,0))
        wv=(nrm*.6+Vector((0,0,1))*.8).normalized()*sw
        sv+=[tuple(p-wv),tuple(p+wv)]
    for i in range(len(pts)-1): sf.append((2*i,2*i+2,2*i+3,2*i+1))
    sm=bpy.data.meshes.new('Strap');sm.from_pydata(sv,[],sf);sm.materials.append(D);sm.update()
    so=bpy.data.objects.new('Strap',sm);bpy.context.scene.collection.objects.link(so)
    sol=so.modifiers.new('s','SOLIDIFY');sol.thickness=.0026;objs.append(so)
    for o in objs:
        if o.name in('Shell','Crown','Blade','Core','Strap','DiscRing','TrackRing'):
            for p in o.data.polygons: p.use_smooth=True
    return objs
def breakdown(objs): return {o.name:tris([o]) for o in objs}
