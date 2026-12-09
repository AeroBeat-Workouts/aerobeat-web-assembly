# Flow saber solo-003: one continuous shell; symmetric panel layout framed by white rails; U-shaped cyan seams
# laid on the panel boundaries; flat lanyard anchored inside the pommel side wall; inset back ring; recessed button.
exec(open('/home/derrick/aerobeat-solo-equipment-001/saber2.py').read().split('def build_saber2')[0])
from mathutils.bvhtree import BVHTree as _B
def build_saber3():
    clear(keep=[o.name for o in hands.values()])
    W=mat('S_white',(.90,.92,.95),.22);D=mat('S_dark',(.10,.12,.15),.6)
    GL=mat('S_glow',(.0,.05,.1),.9,emit=(.35,.92,1),es=SP.get('glow_es',1.2))
    GS=mat('S_glass',(.0,.05,.12),.5,emit=(.08,.42,1),es=SP.get('glass_es',1.05),alpha=SP.get('glass_a',.82))
    M=[W,D,GL,GS];objs=[]
    gy=SP.get('gy',[.010,.022,.034,.046,.058,.070,.082,.094,.104,.110])
    base=SP.get('base',[(-.024,.0085),(-.0222,.0146),(-.019,.0166),(-.013,.0158),(-.005,.0140),(.003,.0122)])
    head=SP.get('head',[(.1150,.0126),(.1200,.0150),(.1260,.0170),(.1305,.0182),(.1328,.0184)])
    crown=SP.get('crown',[(.1345,.0178,'w'),(.1388,.0172,'w'),(.1400,.0176,'w'),(.1410,.0162,'w'),(.1412,.0150,'d'),(.1432,.0146,'s'),(.1434,.0138,'g'),(.1468,.0134,'g'),(.1472,.0112,'d')])
    ys=[y for y,_ in base]+gy+[y for y,_ in head]+[y for y,_,_ in crown]
    def circle(r,szn=.95,szp=1.08): return [ell(2*math.pi*i/NA,r,r*szn,r*szp) for i in range(NA)]
    R=[]
    for y,r in base: R.append(circle(r,.95,SP.get('pom_back',1.14)))
    for y in gy:
        bul=SP.get('belly',.0085)*max(0,math.sin(math.pi*(y-.015)/.075)) if .015<y<.09 else 0
        cx,czn,czp=SP.get('cap',(.0128,.0120,.0165));SP['_cap']=(cx,czn+bul,czp+.4*bul)
        R.append(grip_sec2(y))
    for j,(y,r) in enumerate(head):
        t=1-j/(len(head)-1);R.append(circle(r,1+.10*t,1-.08*t))
    for y,r,_ in crown: R.append([r]*NA)
    ceil=[[(free_r(y,ai)-SP.get('margin',.0008)) if .006<y<.112 else 9 for ai in range(NA)] for y in ys]
    nfix=len(crown)
    for it in range(SP.get('smooth_it',6)):
        Rn=[r[:] for r in R]
        for k in range(1,len(R)-nfix-1):
            for ai in range(NA): Rn[k][ai]=min(max((R[k-1][ai]+2*R[k][ai]+R[k+1][ai])/4,R[k][ai]*.97),ceil[k][ai])
        for k in range(1,len(R)-nfix):
            Rn[k]=[min((Rn[k][ai-1]+2*Rn[k][ai]+Rn[k][(ai+1)%NA])/4,ceil[k][ai]) for ai in range(NA)]
        R=Rn
    def czof(y):
        if y>.116: return -SP.get('head_fwd',.0055)*min(1,(y-.116)/.012)
        if y<-.004: return SP.get('pom_back',.0045)*min(1,(-.004-y)/.016)
        return 0
    rows=[(y,r,czof(y)) for y,r in zip(ys,R)]
    nb,ng,nh=len(base),len(gy),len(head);kc=nb+ng+nh-1;kT=nb+ng-3;k0=nb-1
    kBack=k0+int((kT-k0+1)*SP.get('back_frac',.6))
    SIDE={0,1,7,8};FRONT={10,11,12,13,14};BACK={3,4,5}
    def mf(k,i):
        if k<0: return 1
        if k>=kc:
            c=k-kc
            if c>=len(crown)-1: return 2
            a_,b_=crown[c][2],crown[c+1][2]
            if a_=='w' or b_=='w': return 0
            if a_=='g' and b_=='g': return 2
            if a_=='d' and b_=='s': return 2 if i in (0,8) else 1
            return 1
        if k<=1: return 1                       # dark pommel foot
        hv0=nb+ng-1
        if kT<k<=kc-2 and i in (0,8) : return 1      # dark side sweeps continue the side panels
        if (k==3 and i==12) or (k==2 and i in (12,13)): return 2   # front L badge
        if k in (2,3) and i in (11,12,13): return 1  # dark badge window
        hv0=nb+ng-1
        if k0+1<=k<=kT:
            if i in SIDE or i in FRONT: return 1
            if i in BACK and k<=kBack: return 1
        return 0
    shell=rings_mesh('Shell',rows,M,mf,cap0=True,cap1=True);objs.append(shell)
    # U-shaped seam ribbons ON the side-panel boundaries (vertex columns), closed along the bottom row
    def surf(k,ai,lift):
        a=2*math.pi*ai/NA;r=R[k][ai%NA];return Vector((r*math.cos(a),ys[k],czof(ys[k])+r*math.sin(a))),Vector((math.cos(a),0,math.sin(a)))
    def ribbon(name,path,w=SP.get('seam_w',.00075),lift=.00035):
        v=[];f=[]
        for j,(k,ai) in enumerate(path):
            p,n=surf(k,ai,lift);pa,_=surf(*path[max(j-1,0)],lift);pb,_=surf(*path[min(j+1,len(path)-1)],lift)
            t=(pb-pa).normalized();s=n.cross(t).normalized()
            v+=[tuple(p+n*lift-s*w),tuple(p+n*lift+s*w)]
        for j in range(len(path)-1): f.append((2*j,2*j+1,2*j+3,2*j+2))
        me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.materials.append(GL);me.update()
        o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
    kb=k0+1;top=kT+1
    pathU=[(k,10) for k in range(top,kb-1,-1)]+[(kb,c) for c in (11,12,13,14,15)]+[(k,15) for k in range(kb+1,top+1)]
    objs.append(ribbon('SeamU',pathU))
    for nm,(ca,cb) in (('SeamS1',(2,0)),('SeamS2',(7,9))):
        st_=1 if cb>ca else -1
        objs.append(ribbon(nm,[(k,ca) for k in range(top,kb-1,-1)]+[(kb,c) for c in range(ca+st_,cb+st_,st_)]+[(k,cb) for k in range(kb+1,top+1)]))
    bm=bmesh.new();bm.from_mesh(shell.data);bv=_B.FromBMesh(bm);bm.free()
    def seat(y,dirv):
        h=bv.ray_cast(Vector((0,y,0))+dirv*.1,-dirv,.2);n=h[1] if h[1].dot(dirv)>0 else -h[1];return h[0],n
    # recessed round front button: dark socket flush + glow face just inside the rim
    p,n=seat(SP.get('disc_y',.1215),Vector((0,0,-1)))
    _y=(Vector((0,1,0))-n*n.y).normalized();_x=_y.cross(n).normalized()
    from mathutils import Matrix as _M
    q=_M((_x,_y,n)).transposed().to_quaternion()
    bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.0036,depth=.0006,location=p-n*.0002);t=bpy.context.object;t.scale=(1,2.0,1)
    t.rotation_mode='QUATERNION';t.rotation_quaternion=q;t.name='BtnSocket';t.data.materials.append(D);objs.append(t)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.0024,depth=.0004,location=p+n*.00005);t=bpy.context.object;t.scale=(1,1.3,1)
    t.rotation_mode='QUATERNION';t.rotation_quaternion=q;t.name='BtnGlow';t.data.materials.append(GL);objs.append(t)
    # back tracking ring, half sunk into the pommel back
    p,n=seat(-.0080,Vector((0,0,1)));q=n.to_track_quat('Z','Y')
    bpy.ops.mesh.primitive_torus_add(major_segments=12,minor_segments=3,major_radius=.0064,minor_radius=.0010,location=p-n*.0004);t=bpy.context.object
    t.rotation_mode='QUATERNION';t.rotation_quaternion=q;t.name='BackRing';t.scale=(1,1,.45);t.data.materials.append(GL);objs.append(t)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.0055,depth=.0006,location=p+n*.0001);t=bpy.context.object
    t.rotation_mode='QUATERNION';t.rotation_quaternion=q;t.name='Lens';t.data.materials.append(D);objs.append(t)
    # blade
    L=SP.get('length',.726);br=SP.get('blade_r',.0098);BN=SP.get('bn',11)
    bl=[(.1480,br*.92),(.158,br),(L-.012,br*.62),(L-.006,br*.50),(L-.002,br*.30),(L,.0004)]
    objs.append(rings_mesh('Blade',[(y,[r]*BN,0) for y,r in bl],M,lambda k,i:3,cap0=True,cap1=True,n=BN))
    objs.append(rings_mesh('Core',[(y,[r]*6,0) for y,r in [(.152,br*.45),(L-.006,.0016)]],M,lambda k,i:2,n=6))
    import random;rnd=random.Random(7);nseg=8;aw=.0015
    for j,(ph,turns) in enumerate([(0,1.6),(3.1,1.4)]):
        v=[];f=[]
        for s_ in range(nseg+1):
            u=s_/nseg;y=.160+(L-.030-.160)*u;a=ph+2*math.pi*turns*u+(rnd.random()-.5)*.9;r=br*(1-.37*u)*1.03
            c=Vector((r*math.cos(a),y,r*math.sin(a)));v+=[tuple(c+Vector((0,aw*1.4,0))),tuple(c-Vector((0,aw*1.4,0)))]
        for s_ in range(nseg): f.append((2*s_,2*s_+1,2*s_+3,2*s_+2))
        me=bpy.data.meshes.new('Arc%d'%j);me.from_pydata(v,[],f);me.materials.append(GL);me.update()
        o=bpy.data.objects.new('Arc%d'%j,me);bpy.context.scene.collection.objects.link(o);objs.append(o)
    # lanyard: anchor block on the cap side + one CLOSED flat band loop whose root sits inside the block
    # D-loop: both ends sink 2.5 mm INTO the pommel +X wall (y=+.001 and y=-.017); loop hangs out and down
    side=Vector((-1,0,0))
    pa,na=seat(-.004,side);pb,nb2=seat(-.018,side)
    A=pa-na*.0020;B=pb-nb2*.0020;nl=10;pts=[]
    for i in range(nl+1):
        u=i/nl;base=A.lerp(B,u);bul=math.sin(math.pi*u)
        pts.append(base+side*(.0022+.016*bul)+Vector((0,-.040*bul**1.3,.002*bul)))
    sw,st=.0048,.0007;v=[];f=[]
    for j,p in enumerate(pts):
        t_=(pts[min(j+1,nl)]-pts[max(j-1,0)]).normalized();pn=Vector((0,0,1));nx=t_.cross(pn).normalized()
        for cx_,cz_ in ((-st,-sw),(st,-sw),(st,sw),(-st,sw)): v.append(tuple(p+nx*cx_+pn*cz_))
    for j in range(nl):
        for e in range(4): f.append((4*j+e,4*j+(e+1)%4,4*(j+1)+(e+1)%4,4*(j+1)+e))
    me=bpy.data.meshes.new('Lanyard');me.from_pydata(v,[],f);me.materials.append(D);me.update()
    o=bpy.data.objects.new('Lanyard',me);bpy.context.scene.collection.objects.link(o);objs.append(o)
    for o in objs:
        if o.name in('Shell','Blade','Core','BackRing','Lanyard'):
            for p in o.data.polygons: p.use_smooth=True
    return objs
def breakdown(objs): return {o.name:tris([o]) for o in objs}
