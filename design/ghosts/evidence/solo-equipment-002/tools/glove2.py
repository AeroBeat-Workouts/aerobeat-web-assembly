# Boxing glove solo-002: 16-ring subdiv cage (applied), organic cyan glass panels inset into white shell,
# hex/brick vertex-colour cells in glass, dark palm mesh, separate thumb, 4 fitted cuff variants.
# Blender frame: X=thumb(+), Z=distal (GLB+Y), -Y=dorsal (GLB+Z). Origin = Hand. LEFT convention.
from mathutils.bvhtree import BVHTree
GP=globals().setdefault('GP',{})
HPTS=[Vector(p) for p in PTS[:2630]];CUFFINFO={}
CASES={}
for c in GD['cuff_sections']:
    k=c['lod']+'-'+c['hand'];CASES.setdefault(k,[])
    CASES[k]+= [Vector(p) for p in PTS[c['witness_start']:c['witness_start']+c['witness_count']]]
def sup(a,rx,ry,e=2.6):
    c,s=math.cos(a),math.sin(a)
    return Vector(((abs(c)**(2/e))*rx*math.copysign(1,c),(abs(s)**(2/e))*ry*math.copysign(1,s),0))
def loft(name,rings,n,cap_top=True,cap_bot=True):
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
BODY=[(-.215,-.046,.006,.110,.104,2.4),(-.200,-.042,.006,.098,.096,2.4),(-.165,-.032,.002,.100,.100,2.4),(-.110,-.012,-.004,.120,.106,2.5),
      (-.045,.004,-.010,.150,.124,2.5),(.035,.012,-.004,.176,.150,2.5),(.115,.012,.020,.188,.178,2.4),
      (.195,.008,.060,.180,.188,2.3),(.255,.004,.110,.150,.160,2.1),(.290,.002,.150,.096,.108,2.0),(.304,.0,.168,.036,.044,2.0)]
def apply_mods(o):
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear();old=o.data;o.data=me;bpy.data.meshes.remove(old)
def gmats():
    W=mat('G_white',(.90,.92,.95),.32);D=mat('G_dark',(.16,.19,.24),.75)
    GL=mat('G_glow',(.0,.05,.1),.9,emit=(.0,.85,1),es=GP.get('glow_es',1.15))
    GS=mat('G_glass',(.15,.65,.80),.15,emit=(.02,.50,.70),es=GP.get('glass_es',.45),alpha=1)
    # vertex colour multiplies base colour (glTF COLOR_0 semantics)
    for m in (W,D,GL,GS):
        nt=m.node_tree;b=nt.nodes['Principled BSDF']
        if 'CA' not in nt.nodes:
            ca=nt.nodes.new('ShaderNodeVertexColor');ca.name='CA';ca.layer_name='Col'
            mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.name='MX';mx.inputs[0].default_value=1
            mx.inputs[6].default_value=b.inputs['Base Color'].default_value
            nt.links.new(ca.outputs['Color'],mx.inputs[7]);nt.links.new(mx.outputs[2],b.inputs['Base Color'])
    return [W,D,GL,GS]
def panel(p):
    # returns material index for a face centre on the main shell
    th=math.degrees(math.atan2(p.x,-p.y));z=p.z;at=abs(th)
    ec=Vector((0,GP.get('emblem_z',.070)))
    R0=.15;d=Vector((math.radians(th)*R0,z))-ec
    dd=d.length
    if at>148 and -.13<z<.15: return 1                        # palm mesh
    if 0.060<dd<0.095 and z>-0.035 and at<70: return 3        # halo lobes round the disc
    w=8*math.sin(z*28)
    if 52+w<at<100+w and -0.115<z<0.16: return 3              # side glass lobes
    if 118<at<146 and 0.0<z<0.17: return 3                    # palm-edge glass
    return 0
def build_body():
    M=gmats();b=loft('Body',GP.get('body',BODY),GP.get('nb',12))
    for m in M: b.data.materials.append(m)
    s=b.modifiers.new('sub','SUBSURF');s.levels=1;apply_mods(b)
    bm=bmesh.new();bm.from_mesh(b.data);bm.faces.ensure_lookup_table()
    for f in bm.faces: f.material_index=0
    for mi,depth in ((3,GP.get('glass_depth',-.0035)),(1,-.0025)):
        fs=[f for f in bm.faces if f.material_index==mi]
        if fs:
            r=bmesh.ops.inset_region(bm,faces=fs,thickness=GP.get('inset_t',.0035),depth=depth,use_even_offset=True)
            for f in r['faces']: f.material_index=0
    bm.to_mesh(b.data);bm.free()
    # vertex colours: brick/hex cells in glass, flat 1.0 elsewhere
    ca=b.data.color_attributes.new('Col','BYTE_COLOR','CORNER')
    for poly in b.data.polygons:
        c=poly.center;val=1.0
        if poly.material_index==3:
            th=math.atan2(c.x,-c.y);row=int((c.z+.3)/.022);col=int((th*.15+(row%2)*.011)/.022)
            val=GP.get('cell_lo',.78) if (row+col)%2 else 1.0
        if poly.material_index==1:
            val=.85 if (int((c.z+.3)/.012)%2) else 1.0
        for li in poly.loop_indices: ca.data[li].color=(val,val,val,1)
    for p in b.data.polygons: p.use_smooth=True
    return b,M
def build_thumb(M):
    th=loft('Thumb',GP.get('thumb',[(.000,.0,.0,.044,.056,2.0),(.060,.010,.010,.056,.084,2.2),(.170,.014,.018,.052,.080,2.2),(.255,.000,.016,.026,.036,2.0)]),GP.get('nt',8))
    th.location=GP.get('thumb_loc',(.148,.080,-.120))
    th.rotation_mode='QUATERNION';th.rotation_quaternion=Vector(GP.get('thumb_dir',(-.25,.22,.94))).normalized().to_track_quat('Z','X')
    for m in M: th.data.materials.append(m)
    s=th.modifiers.new('sub','SUBSURF');s.levels=1;apply_mods(th)
    ca=th.data.color_attributes.new('Col','BYTE_COLOR','CORNER')
    zmin=min(v.co.z for v in th.data.vertices)
    for p in th.data.polygons:
        zc=sum(th.data.vertices[i].co.z for i in p.vertices)/len(p.vertices)
        val=.80 if zc-zmin<.006 else 1.0
        for li in p.loop_indices: ca.data[li].color=(val,val,val,1)
    for p in th.data.polygons: p.use_smooth=True
    return th
def build_emblem(M,b):
    bm=bmesh.new();bm.from_mesh(b.data);bvt=BVHTree.FromBMesh(bm);bm.free()
    hit=bvt.ray_cast(Vector((0,-.4,GP.get('emblem_z',.070))),Vector((0,1,0)),1);loc,nrm=hit[0],hit[1];q=nrm.to_track_quat('Z','Y')
    out=[]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=4,radius=.046,location=loc-nrm*.032)
    e=bpy.context.object;e.name='Emblem';e.scale=(1,1,.85);e.data.materials.append(M[3])
    bpy.ops.mesh.primitive_torus_add(major_segments=16,minor_segments=3,major_radius=.052,minor_radius=.0075,location=loc+nrm*.002)
    r=bpy.context.object;r.name='EmblemRing';r.data.materials.append(M[2])
    # chevron mark (glow) on the disc
    cv=[(-.022,-.008,0),(0,.016,0),(.022,-.008,0),(.014,-.012,0),(0,.004,0),(-.014,-.012,0)]
    me=bpy.data.meshes.new('Chev');me.from_pydata(cv,[],[(0,1,4,5),(1,2,3,4)]);me.materials.append(M[2]);me.update()
    ch=bpy.data.objects.new('Chev',me);bpy.context.scene.collection.objects.link(ch);ch.location=loc+nrm*.0105
    for o in (e,r,ch):
        o.rotation_mode='QUATERNION';o.rotation_quaternion=q
        ca=o.data.color_attributes.new('Col','BYTE_COLOR','CORNER')
        for li in range(len(ca.data)): ca.data[li].color=(1,1,1,1)
        if o is not ch:
            for p in o.data.polygons: p.use_smooth=True
    return [e,r,ch]
def fit_cuff(M,case,n=12):
    pts=CASES[case]
    cx=sum(p.x for p in pts)/len(pts);cy=sum(p.y for p in pts)/len(pts)
    m=GP.get('cuff_margin',.006);rows=[]
    zs=GP.get('cuff_z',[-.300,-.284,-.262,-.176,-.156,-.140])
    # inner radius per angle = max witness radius in a +-20deg sector over all sections, + margin
    rin=[]
    for i in range(n):
        a=2*math.pi*i/n;best=0
        for p in pts:
            dx,dy=p.x-cx,p.y-cy;r=math.hypot(dx,dy);pa=math.atan2(dy,dx)
            if abs((pa-a+math.pi)%(2*math.pi)-math.pi)<math.radians(22): best=max(best,r*math.cos(pa-a))
        rin.append(best+m)
    sm=[max(rin[i],(rin[i-1]+rin[i]+rin[(i+1)%n])/3) for i in range(n)]
    T=GP.get('cuff_t',.024);prof=GP.get('cuff_prof',[(0,.0),(1,.010),(2,.016),(3,.016),(4,.010),(5,.0)])
    v=[];f=[]
    for k,(zi,bul) in enumerate(prof):
        z=zs[zi]
        for i in range(n):
            a=2*math.pi*i/n;r=sm[i]+T*.5+bul
            v.append((cx+r*math.cos(a),cy+r*math.sin(a),z))
    for k,(zi,bul) in reversed(list(enumerate(prof))):
        z=zs[zi]
        for i in range(n):
            a=2*math.pi*i/n;r=sm[i]-.0005
            v.append((cx+r*math.cos(a),cy+r*math.sin(a),z))
    rows=len(v)//n
    for k in range(rows):
        k2=(k+1)%rows
        for i in range(n): f.append((k*n+i,k*n+(i+1)%n,k2*n+(i+1)%n,k2*n+i))
    me=bpy.data.meshes.new('Cuff_'+case);me.from_pydata(v,[],f)
    for mm in M: me.materials.append(mm)
    for p in me.polygons:
        k=p.index//n;i=p.index%n
        p.use_smooth=True
        if k in (0,4): p.material_index=1                                       # thin grey rims top/bottom
        elif k in (1,2,3) and i in (8,11): p.material_index=2                  # two front glow bars
        elif k==2 and i in (7,9,10,0): p.material_index=1 if i in (7,0) else 0 # grey bezels beside bars
        elif k==3 and i==3: p.material_index=2                                  # back glow slot
    me.update();o=bpy.data.objects.new('Cuff_'+case,me);bpy.context.scene.collection.objects.link(o)
    ca=o.data.color_attributes.new('Col','BYTE_COLOR','CORNER')
    for li in range(len(ca.data)): ca.data[li].color=(1,1,1,1)
    return o,(cx,cy),sm
def build_fingers(M):
    fr=loft('Fingers',GP.get('fing',[(-.135,.0,.0,.040,.050,2.0),(-.100,.0,.0,.085,.100,2.2),(.100,.0,.0,.085,.100,2.2),(.135,.0,.0,.040,.050,2.0)]),GP.get('nf',8))
    fr.rotation_euler=(0,math.radians(90),0);fr.location=GP.get('fing_loc',(.000,.165,.135))
    for m in M: fr.data.materials.append(m)
    s=fr.modifiers.new('sub','SUBSURF');s.levels=1;apply_mods(fr)
    ca=fr.data.color_attributes.new('Col','BYTE_COLOR','CORNER')
    for li in range(len(ca.data)): ca.data[li].color=(1,1,1,1)
    for p in fr.data.polygons: p.use_smooth=True
    return fr
def build_glove2(case='high-left'):
    clear(keep=[o.name for o in globals().get('KEEP',[])])
    b,M=build_body();th=build_thumb(M);em=build_emblem(M,b);cf,c,sm=fit_cuff(M,case);CUFFINFO[case]=(cf,c,sm)
    pn=build_panels(b,M);fg=build_fingers(M)
    return [b,th,cf,fg]+em+pn
def contain2(objs,case):
    bv=[]
    for o in objs:
        if not o.name.startswith(('Body','Thumb')): continue
        bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world);bv.append(BVHTree.FromBMesh(bm))
    def inside(p):
        for t in bv:
            n=0;q=p.copy();d=Vector((0.0123,0.0071,1)).normalized()
            for _ in range(20):
                h=t.ray_cast(q,d,2)
                if h[0] is None: break
                n+=1;q=h[0]+d*1e-5
            if n%2==1: return True
        return False
    hout=sum(1 for p in HPTS if not inside(p))
    cf=[o for o in objs if o.name.startswith('Cuff')][0];bm=bmesh.new();bm.from_mesh(cf.data);t=BVHTree.FromBMesh(bm)
    # cuff is a closed ring; witnesses must be inside the hole: compare radius vs inner wall radius per angle
    _,(cx,cy),sm=CUFFINFO[case];n=len(sm);pen=0;mind=9
    for p in CASES[case]:
        a=math.atan2(p.y-cy,p.x-cx)%(2*math.pi);r=math.hypot(p.x-cx,p.y-cy);i=a/(2*math.pi)*n;i0=int(i)%n;t=i-int(i)
        rin=sm[i0]*(1-t)+sm[(i0+1)%n]*t-.0005
        if r>rin: pen+=1
        mind=min(mind,rin-r)
    return hout,pen,round(mind*1000,2)

def surf_bvh(o):
    bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world);return BVHTree.FromBMesh(bm)
def project(bvt,th,z,off):
    # cylindrical ray from axis (x=0,y=.02) outward at angle th (0 = dorsal -Y, +90 = thumb +X)
    o=Vector((0,.02,z));d=Vector((math.sin(math.radians(th)),-math.cos(math.radians(th)),0))
    h=bvt.ray_cast(o+d*.4,-d,.8)
    if h[0] is None: return None,None
    return h[0]+h[1]*off,h[1]
def patch(name,bvt,left,right,z0,z1,nz,nw,M,mi,off=.0050,cells=None,bulge=.0035):
    """left/right: functions z->theta(deg). Builds a curved strip patch hugging the shell."""
    v=[];f=[];vc=[]
    for a in range(nz+1):
        z=z0+(z1-z0)*a/nz;tl,tr=left(z),right(z)
        for b in range(nw+1):
            u=b/nw;th=tl+(tr-tl)*u
            edge=min(u,1-u,a/nz,1-a/nz)
            p,n=project(bvt,th,z,off+bulge*min(1,edge*3))
            v.append(tuple(p) if p is not None else (0,0,z))
    W=nw+1
    for a in range(nz):
        for b in range(nw): f.append((a*W+b,a*W+b+1,(a+1)*W+b+1,(a+1)*W+b))
    # side walls down to the shell so the panel reads as an inlaid slab
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f)
    for m in M: me.materials.append(m)
    for p in me.polygons: p.material_index=mi;p.use_smooth=True
    me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    ca=o.data.color_attributes.new('Col','BYTE_COLOR','CORNER')
    for p in o.data.polygons:
        a,b=divmod(p.index,nw);val=1.0
        if cells: val=(cells[0],cells[1],(cells[0]+cells[1])/2)[(a+2*b+(a%2))%3]
        for li in p.loop_indices: ca.data[li].color=(val,val,val,1)
    sol=o.modifiers.new('sol','SOLIDIFY');sol.thickness=.0025;sol.offset=-1
    return o
def build_panels(b,M):
    bvt=surf_bvh(b);P=[]
    G=GP.get
    # front (dorsal) glass wings hugging the disc, knuckles to wrist
    for sgn,nm in ((1,'WingT'),(-1,'WingP')):
        def inner(z,s=sgn):
            dz=z-GP.get('emblem_z',.070);r=.064
            base=24 if dz<-.07 else (24+26*math.sqrt(max(0,1-(dz/r)**2)) if abs(dz)<r else 24)
            return s*base
        outer=lambda z,s=sgn: s*(56+6*math.sin((z+.02)*18))
        P.append(patch(nm,bvt,inner if sgn>0 else outer,outer if sgn>0 else inner,-.13,.150,8,2,M,3,cells=(.82,1.0)))
    # long side panels (thumb side and pinky side) sweeping toward the palm at the top
    for sgn,nm in ((1,'SideT'),(-1,'SideP')):
        L=lambda z,s=sgn: s*(88+30*max(0,(z-.02))/.15)
        Rr=lambda z,s=sgn: s*(100+34*max(0,(z-.02))/.15)
        P.append(patch(nm,bvt,L if sgn>0 else Rr,Rr if sgn>0 else L,-.12,.16,6,2,M,3,cells=(.82,1.0)))
    # dark palm mesh
    P.append(patch('Palm',bvt,lambda z:146+6*max(0,z-.04)/.07,lambda z:214-6*max(0,z-.04)/.07,-.150,.100,5,3,M,1,off=.0020,bulge=.0005,cells=None))
    for nm,a0,a1 in (('PodL',136,150),('PodR',210,224)):
        P.append(patch(nm,bvt,lambda z,a=a0:a,lambda z,a=a1:a,-.060,.090,5,1,M,3,off=.0030,bulge=.002))
    if False: P.append(patch('Gusset',bvt,lambda z:110,lambda z:132,-.030,.090,5,1,M,3,off=.0030,bulge=.002))
    # palm pad bottom glow slot
    if False: P.append(patch('PalmSlot',bvt,lambda z:174,lambda z:186,-.165,-.135,2,1,M,2,off=.003,bulge=.0005))
    # knuckle top pad seam (dark thin band) on top of fist
    return P
