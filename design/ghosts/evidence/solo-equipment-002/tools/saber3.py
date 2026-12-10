# Flow saber solo-003: one continuous shell; symmetric panel layout framed by white rails; U-shaped cyan seams
# laid on the panel boundaries; flat lanyard anchored inside the pommel side wall; inset back ring; recessed button.
exec(open('/home/derrick/aerobeat-solo-equipment-001/saber2.py').read().split('def build_saber2')[0])
from mathutils.bvhtree import BVHTree as _B
def build_saber3():
    clear(keep=[o.name for o in hands.values()])
    W=mat('S_white',(.90,.92,.95),.22);D=mat('S_dark',(.06,.07,.09),.6)
    GL=mat('S_glow',(.0,.03,.1),.9,emit=(.10,.55,1),es=SP.get('glow_es',1.6))
    GS=mat('S_glass',(.0,.05,.12),.5,emit=(.08,.42,1),es=SP.get('glass_es',1.05),alpha=SP.get('glass_a',.82))
    M=[W,D,GL,GS];objs=[]
    gy=SP.get('gy',[.010,.022,.034,.046,.058,.070,.082,.094,.104,.110])
    base=SP.get('base',[(-.026,.0050),(-.0252,.0110),(-.0228,.0148),(-.018,.0166),(-.011,.0164),(-.004,.0144),(.004,.0122)])
    head=SP.get('head',[(.1150,.0130),(.1195,.0160),(.1245,.0184),(.1290,.0196),(.1322,.0198)])
    crown=SP.get('crown',[(.1345,.0190,'w'),(.1380,.0176,'w'),(.1392,.0162,'w'),(.1394,.0156,'d'),(.1412,.0154,'s'),(.1430,.0150,'d'),(.1434,.0146,'w'),(.1450,.0150,'w'),(.1456,.0136,'g'),(.1470,.0132,'g'),(.1474,.0112,'d')])
    ys=[y for y,_ in base]+gy+[y for y,_ in head]+[y for y,_,_ in crown]
    def circle(r,szn=.95,szp=1.08): return [ell(2*math.pi*i/NA,r,r*szn,r*szp) for i in range(NA)]
    R=[]
    for y,r in base: R.append(circle(r,.95,SP.get('pom_back',1.14)))
    for y in gy:
        bul=SP.get('belly',.0150)*max(0,math.sin(math.pi*(y-.015)/.075)) if .015<y<.09 else 0
        cx,czn,czp=SP.get('cap',(.0128,.0120,.0165));SP['_cap']=(cx+.15*bul,czn+bul,czp+.25*bul)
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
        def ss(t): t=max(0,min(1,t));return t*t*(3-2*t)
        if y>.100: return -SP.get('head_fwd',.0095)*ss((y-.100)/.030)
        if y<.004: return SP.get('pom_back',.0070)*ss((.004-y)/.024)
        return 0
    rows=[(y,r,czof(y)) for y,r in zip(ys,R)]
    nb,ng,nh=len(base),len(gy),len(head);kc=nb+ng+nh-1;kT=nb+ng-3;k0=nb-1
    kBack=k0+int((kT-k0+1)*SP.get('back_frac',.55))
    SIDE=set();FRONT={10,11,12,13,14};BACK={1,2,3,4,5,6,7}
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
        if k<=2: return 1                       # dark pommel foot
        hv0=nb+ng-1
        hv0=nb+ng-1
        if 3<=k<kc-1 and i in (15,0,1,7,8,9): return 1   # continuous side panels pommel->head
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
    pathU=[(k,10) for k in range(top+1,kb-1,-1)]+[(kb,c) for c in (11,12,13,14,15)]+[(k,15) for k in range(kb+1,top+2)]+[(top+1,c) for c in (14,13,12,11,10)]
    objs.append(ribbon('SeamU',pathU))
    for nm,c in (('EdgeR1',2),('EdgeL1',7)):
        objs.append(ribbon(nm,[(k,c) for k in range(3,kT+2)]))
    kt=kBack+1
    pathB=[(k,1) for k in range(kb,kt+1)]+[(kt,c) for c in range(2,9)]+[(k,8) for k in range(kt-1,kb-1,-1)]+[(kb,c) for c in range(7,0,-1)]
    objs.append(ribbon('SeamB',pathB))
    bm=bmesh.new();bm.from_mesh(shell.data);bv=_B.FromBMesh(bm);bm.free()
    def seat(y,dirv):
        h=bv.ray_cast(Vector((0,y,0))+dirv*.1,-dirv,.2);n=h[1] if h[1].dot(dirv)>0 else -h[1];return h[0],n
    # conforming decals: every vertex ray-cast onto the shell, offset .25 mm -> can never break the silhouette
    def decal(name,y0,dirv,rings,mat_,seg=12,sy=1.0,lift=.00025):
        up=Vector((0,1,0));side_=dirv.cross(up).normalized()
        v=[];f=[]
        for r in rings:
            if r==0:
                h=bv.ray_cast(Vector((0,y0,czof(y0)))+dirv*.1,-dirv,.2);n=h[1] if h[1].dot(dirv)>0 else -h[1];v.append(tuple(h[0]+n*lift));continue
            for i in range(seg):
                a=2*math.pi*i/seg;o=Vector((0,y0,0))+side_*(r*math.cos(a))+up*(r*sy*math.sin(a))
                h=bv.ray_cast(o+dirv*.1,-dirv,.2);n=h[1] if h[1].dot(dirv)>0 else -h[1]
                v.append(tuple(h[0]+n*lift))
        nr=len(rings)
        if rings[0]==0:
            for i in range(seg): f.append((0,1+i,1+(i+1)%seg))
            for k in range(nr-2):
                for i in range(seg): f.append((1+k*seg+i,1+(k+1)*seg+i,1+(k+1)*seg+(i+1)%seg,1+k*seg+(i+1)%seg))
        else:
            for k in range(nr-1):
                for i in range(seg): f.append((k*seg+i,(k+1)*seg+i,(k+1)*seg+(i+1)%seg,k*seg+(i+1)%seg))
        me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.materials.append(mat_);me.update()
        o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
        for p in o.data.polygons: p.use_smooth=True
        return o
    yb=SP.get('disc_y',.1215);fz=Vector((0,0,-1));bz=Vector((0,0,1))
    objs.append(decal('BtnPill',yb,fz,[0,.0034],D,seg=6,sy=1.9,lift=.0005))
    objs.append(decal('BtnRing',yb,fz,[.0018,.0027],GL,seg=10,sy=1.25,lift=.0008))
    objs.append(decal('Lens',-.0110,bz,[0,.0050],D,seg=12,lift=.0001))
    objs.append(decal('BackRing',-.0110,bz,[.0050,.0068],GL,seg=12,lift=.0002))
    def pquad(name,pts2,dirv,mat_,lift=.0004,n=3):
        up=Vector((0,1,0));sd=dirv.cross(up).normalized();v=[];f=[]
        def proj(x,y):
            o=Vector((0,0,czof(y)))+sd*x+up*y;h=bv.ray_cast(o+dirv*.1,-dirv,.2);nn=h[1] if h[1].dot(dirv)>0 else -h[1];return tuple(h[0]+nn*lift)
        for q in range(0,len(pts2),4):
            P=[Vector((x,y)) for x,y in pts2[q:q+4]];b0=len(v)
            for i in range(n+1):
                for j in range(n+1):
                    u,w_=i/n,j/n;p=(P[0]*(1-u)+P[1]*u)*(1-w_)+(P[3]*(1-u)+P[2]*u)*w_;v.append(proj(p.x,p.y))
            for i in range(n):
                for j in range(n):
                    a_=b0+i*(n+1)+j;t=(a_,a_+n+1,a_+n+2,a_+1)
                    nrm=(Vector(v[t[1]])-Vector(v[t[0]])).cross(Vector(v[t[2]])-Vector(v[t[0]]))
                    f.append(t if nrm.dot(dirv)>0 else t[::-1])
        me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.materials.append(mat_);me.update()
        o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
    yl=-.006;w=.0011
    pass
    objs.append(pquad('LWin',[(-.0040,yl-.0050),(.0040,yl-.0050),(.0040,yl+.0050),(-.0040,yl+.0050)],fz,D,lift=.0004,n=3))
    objs.append(pquad('LGlyph',[(.0022-w,yl-.0034+w),(.0022,yl-.0034+w),(.0022,yl+.0034),(.0022-w,yl+.0034),
                              (.0022,yl-.0034),(-.0024,yl-.0034),(-.0024,yl-.0034+w),(.0022,yl-.0034+w)],fz,GL,lift=.0007,n=2))
    for sg in (1,-1):
        dv=Vector((sg,0,0))
        if False: objs.append(pquad('Sweep%d'%sg,[(-.004*sg,ys[kT]),(.003*sg,ys[kT]),(.006*sg,.1330),(-.001*sg,.1330)],dv,D,lift=.0002,n=3))
        if False: objs.append(pquad('SweepG%d'%sg,[(.003*sg,ys[kT]),(.0042*sg,ys[kT]),(.0072*sg,.1330),(.006*sg,.1330)],dv,GL,lift=.0004,n=3))
    # glow ring cupping the blade base
    bpy.ops.mesh.primitive_torus_add(major_segments=8,minor_segments=3,major_radius=.0120,minor_radius=.0018,location=(0,.1466,czof(.1466)))
    t=bpy.context.object;t.name='EmitRing';t.rotation_euler=(math.pi/2,0,0);t.data.materials.append(GL);objs.append(t)
    # blade
    L=SP.get('length',.726);br=SP.get('blade_r',.0098);BN=SP.get('bn',7)
    bl=[(.1440,br*.92),(.158,br),(L-.012,br*.62),(L-.006,br*.50),(L-.002,br*.30),(L,.0004)]
    zb=czof(.149);objs.append(rings_mesh('Blade',[(y,[r]*BN,zb) for y,r in bl],M,lambda k,i:3,cap0=True,cap1=True,n=BN))
    if False: objs.append(rings_mesh('Core',[(y,[r]*5,zb) for y,r in [(.152,br*.45),(L-.006,.0016)]],M,lambda k,i:2,n=5))
    import random;rnd=random.Random(7);nseg=8;aw=.0015
    for j,(ph,turns) in enumerate([]):
        v=[];f=[]
        for s_ in range(nseg+1):
            u=s_/nseg;y=.160+(L-.030-.160)*u;a=ph+2*math.pi*turns*u+(rnd.random()-.5)*.9;r=br*(1-.37*u)*1.03
            c=Vector((r*math.cos(a),y,zb+r*math.sin(a)));v+=[tuple(c+Vector((0,aw*1.4,0))),tuple(c-Vector((0,aw*1.4,0)))]
        for s_ in range(nseg): f.append((2*s_,2*s_+1,2*s_+3,2*s_+2))
        me=bpy.data.meshes.new('Arc%d'%j);me.from_pydata(v,[],f);me.materials.append(GL);me.update()
        o=bpy.data.objects.new('Arc%d'%j,me);bpy.context.scene.collection.objects.link(o);objs.append(o)
    # lanyard: anchor block on the cap side + one CLOSED flat band loop whose root sits inside the block
    # D-loop: both ends sink 2.5 mm INTO the pommel +X wall (y=+.001 and y=-.017); loop hangs out and down
    side=Vector((-1,0,0))
    pa,na=seat(.000,side);pb,nb2=seat(-.014,side)
    A=pa-na*.0015;B=pb-nb2*.0015;nl=8;pts=[]
    dg=(side+Vector((0,0,1))).normalized()
    ctrl=[A,pa+dg*.012+Vector((0,.002,0)),pa+dg*.030+Vector((0,-.020,0)),pb+dg*.026+Vector((0,-.036,0)),pb+dg*.008+Vector((0,-.016,0)),B]
    def bez(P,t):
        while len(P)>1: P=[P[i].lerp(P[i+1],t) for i in range(len(P)-1)]
        return P[0]
    for i in range(nl+1): pts.append(bez(ctrl,i/nl))
    sw,st=.0006,.0034;v=[];f=[]
    for j,p in enumerate(pts):
        t_=(pts[min(j+1,nl)]-pts[max(j-1,0)]).normalized();pn=dg.cross(Vector((0,1,0))).normalized();nx=t_.cross(pn).normalized()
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
