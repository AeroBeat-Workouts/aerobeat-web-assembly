GLASSBOOST=globals().get('GLASSBOOST',False)
GP2=globals().setdefault('GP2',{})
# Meshy saber cleanup pipeline (deterministic, rerunnable)
import math,json,bmesh
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
def ms_import():
    clear();global hands;hands=reload_hands()
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'AeroBeat-Flow-Sword.glb'))
    o=[x for x in bpy.data.objects if x not in b and x.type=='MESH'][0];o.name='Hilt';return o
def ms_weld(o):
    bm=bmesh.new();bm.from_mesh(o.data);n0=len(bm.verts);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.00002);bm.to_mesh(o.data);bm.free()
    print('saber welded',n0,'->',len(o.data.vertices))
def ms_cut(H):
    me=H.data;bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table()
    lab=[-1]*len(bm.verts);isl=[]
    for v in bm.verts:
        if lab[v.index]>=0: continue
        st=[v];lab[v.index]=len(isl);c=[]
        while st:
            x=st.pop();c.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if lab[y.index]<0: lab[y.index]=len(isl);st.append(y)
        isl.append(c)
    strapL=set()
    for i,c in enumerate(isl):
        xs=[v.co.x for v in c];zs=[v.co.z for v in c]
        if min(zs)<-.45 and (max(abs(x) for x in xs)>GP2.get('sx',.066) or min(abs(x) for x in xs)>.05): strapL.add(i)
        elif min(zs)<-.86 and len(c)<GP2.get('shard',700): strapL.add(i)
    kill=[f for f in bm.faces if f.calc_center_median().z>-.20 or lab[f.verts[0].index] in strapL]
    bmesh.ops.delete(bm,geom=kill,context='FACES')
    strap_vidx=set(v.index for v in bm.verts if lab[v.index] in strapL) if False else None
    # tag strap verts via a vertex group after rebuilding
    bm.to_mesh(me);bm.free();H.vertex_groups.new(name='strap')
    print('removed strap islands',len(strapL))
def ms_place(H,TOP=.145,HILT=.180):
    zs=[v.co.z for v in H.data.vertices if v.co.z<-.20];ztop,zbot=max(zs),min(zs)
    s=HILT/(ztop-zbot);R0=Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1)))
    H.matrix_world=Matrix.Translation((0,TOP-s*ztop,0))@Matrix.Scale(s,4)@R0
    bpy.ops.object.select_all(action='DESELECT');H.select_set(True);bpy.context.view_layer.objects.active=H
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def ms_fit(H):
    hb=[]
    for k,h in hands.items():
        bm=bmesh.new();bm.from_mesh(h.data);hb.append(BVHTree.FromBMesh(bm))
    def inside(p,m=.0006):
        for t in hb:
            loc,n,i,d=t.find_nearest(p)
            if loc is not None and ((p-loc).dot(n)<0 or d<m): return True
        return False
    gi=H.vertex_groups['strap'].index;moved=0;strap_hit=0
    for v in H.data.vertices:
        if not(-.005<v.co.y<.125): continue
        isstrap=any(g.group==gi for g in v.groups)
        p=v.co.copy()
        if not inside(p): continue
        if isstrap: strap_hit+=1;continue
        r=math.hypot(p.x,p.z);q=p
        for s in range(60):
            r*=.97;q=Vector((p.x*r/math.hypot(p.x,p.z),p.y,p.z*r/math.hypot(p.x,p.z)))
            if not inside(q): break
        v.co=q;moved+=1
    H.data.update();print('fit moved',moved,'strap verts in hand',strap_hit)
def ms_fit_smooth(H,iters=6):
    hb=[]
    for k,h in hands.items():
        bm=bmesh.new();bm.from_mesh(h.data);hb.append(BVHTree.FromBMesh(bm))
    def inside(p,m=.0006):
        for t in hb:
            loc,n,i,d=t.find_nearest(p)
            if loc is not None and ((p-loc).dot(n)<0 or d<m): return True
        return False
    bm=bmesh.new();bm.from_mesh(H.data);bm.verts.ensure_lookup_table()
    zone=[v for v in bm.verts if .0<v.co.y<.12]
    for it in range(iters):
        new={}
        for v in zone:
            nb=[e.other_vert(v).co for e in v.link_edges]
            if not nb: continue
            avg=sum(nb,Vector())/len(nb);q=v.co.lerp(avg,.5)
            if not inside(q): new[v.index]=q
        for i,q in new.items(): bm.verts[i].co=q
    bm.to_mesh(H.data);bm.free();H.data.update()
def ms_blade(L=.715,base=.140,r=.0105):
    BL=mat('M_blade',(.02,.12,1),.2,emit=(.06,.30,1),es=2.6,alpha=.7)
    CO=mat('M_core',(.6,.8,1),.3,emit=(.55,.75,1),es=5)
    n=12;rows=[(base,r)]+[(L-r+r*math.sin(a),r*math.cos(a)) for a in [x*math.pi/2/5 for x in range(6)]]
    rows=[(base-.004,r),(L-r,r)]+[(L-r+r*math.sin(a),r*math.cos(a)) for a in [x*math.pi/2/5 for x in range(1,6)]]
    def lathe(name,rows,m,n):
        v=[];f=[]
        for y,rr in rows:
            for i in range(n): a=2*math.pi*i/n;v.append((rr*math.cos(a),y,rr*math.sin(a)))
        for k in range(len(rows)-1):
            for i in range(n): f.append((k*n+i,(k+1)*n+i,(k+1)*n+(i+1)%n,k*n+(i+1)%n))
        f.append(tuple(range(n)))
        me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.materials.append(m);me.update()
        for p in me.polygons: p.use_smooth=True
        o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
    b=lathe('Blade',rows,BL,12)
    rc=r*.45;crow=[(base,rc),(L-r,rc)]+[(L-r+rc*math.sin(a),rc*math.cos(a)) for a in [x*math.pi/2/3 for x in range(1,4)]]
    c=lathe('Core',crow,CO,6)
    return [b,c]
def ms_strap(H,D):
    bm=bmesh.new();bm.from_mesh(H.data);bv=BVHTree.FromBMesh(bm);bm.free()
    side=Vector((1,0,0))
    def seat(y):
        h=bv.ray_cast(Vector((0,y,0))+side*.1,-side,.2);return h[0],(h[1] if h[1].dot(side)>0 else -h[1])
    side=Vector((1,0,.7)).normalized()
    pa,na=seat(.010);pb,nb2=seat(-.020)
    A=pa-na*.002;B=pb-nb2*.002
    ctrl=[A,pa+side*.010+Vector((0,-.004,0)),pa+side*.018+Vector((0,-.040,0)),pb+side*.016+Vector((0,-.042,0)),pb+side*.004+Vector((0,-.020,0)),B]
    def bez(P,t):
        while len(P)>1: P=[P[i].lerp(P[i+1],t) for i in range(len(P)-1)]
        return P[0]
    nl=12;pts=[bez(ctrl,i/nl) for i in range(nl+1)]
    sw,st=.0045,.0012;v=[];f=[]
    for j,p in enumerate(pts):
        t_=(pts[min(j+1,nl)]-pts[max(j-1,0)]).normalized();pn=side.cross(Vector((0,1,0))).normalized();nx=t_.cross(pn).normalized()
        for cx_,cz_ in ((-st,-sw),(st,-sw),(st,sw),(-st,sw)): v.append(tuple(p+nx*cx_+pn*cz_))
    for j in range(nl):
        for e in range(4): f.append((4*j+e,4*j+(e+1)%4,4*(j+1)+(e+1)%4,4*(j+1)+e))
    me=bpy.data.meshes.new('Strap');me.from_pydata(v,[],f);me.materials.append(D);me.update()
    for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new('Strap',me);bpy.context.scene.collection.objects.link(o);return o
def ms_fit_scale(H,margin=.0008):
    # smooth per-height radial scale so the grip clears the hands without tearing the surface
    NA=16
    def free_at(y,a):
        ys=sorted(FREE);y=min(max(y,ys[2]),ys[-4])
        i=max(k for k in range(len(ys)) if ys[k]<=y);i=min(i,len(ys)-2);t=(y-ys[i])/(ys[i+1]-ys[i])
        f=a/(2*math.pi)*NA;i0=int(f)%NA;u=f-int(f)
        r0=FREE[ys[i]][i0]*(1-u)+FREE[ys[i]][(i0+1)%NA]*u;r1=FREE[ys[i+1]][i0]*(1-u)+FREE[ys[i+1]][(i0+1)%NA]*u
        return r0*(1-t)+r1*t
    nb=70;y0,y1=-.005,.130;sc=[1.0]*nb
    for v in H.data.vertices:
        y=v.co.y
        if not(.004<y<.114): continue
        r=math.hypot(v.co.x,v.co.z)
        if r<1e-5: continue
        lim=free_at(y,math.atan2(v.co.z,v.co.x)%(2*math.pi))-margin
        b=int((y-y0)/(y1-y0)*nb)
        sc[b]=min(sc[b],max(.35,lim/r))
    for it in range(4): sc=[min(sc[i],(sc[max(i-1,0)]+sc[i]+sc[min(i+1,nb-1)])/3) for i in range(nb)]
    for it in range(6): sc=[(sc[max(i-1,0)]+2*sc[i]+sc[min(i+1,nb-1)])/4 for i in range(nb)]
    for v in H.data.vertices:
        y=v.co.y
        if not(y0<y<y1): continue
        f=(y-y0)/(y1-y0)*nb-.5;i=int(max(0,min(nb-2,f)));t=max(0,min(1,f-i));s=sc[i]*(1-t)+sc[i+1]*t
        v.co.x*=s;v.co.z*=s
    H.data.update();print('scale min',round(min(sc),3))
def ms_textdecal(H,y0=.040,y1=.086,side=-1,name='TextF',img='aerobeat_text.png',w=.0045,lift=.0009,n=12):
    # quad strip projected onto the grip panel, text runs along +Y; side=-1 front(-Z), +1 back(+Z)
    bm=bmesh.new();bm.from_mesh(H.data);bv=BVHTree.FromBMesh(bm);bm.free()
    dirv=Vector((0,0,side));v=[];f=[];uvs=[]
    for i in range(n+1):
        y=y0+(y1-y0)*i/n
        for j,x in enumerate((-w,-w/2,0,w/2,w)):
            h=bv.ray_cast(Vector((x*(-side),y,0))+dirv*.1,-dirv,.2)
            if h[0] is None: h=bv.ray_cast(Vector((x*(-side),y,0)),dirv,.1)
            if h[0] is None: h=bv.find_nearest(Vector((x*(-side),y,side*.007)))
            p=h[0];nn=h[1] if h[1].dot(dirv)>0 else -h[1];v.append(tuple(p+nn*lift))
            uvs.append((1-i/n,1-j/4))
    for i in range(n):
        for j in range(4): f.append((5*i+j,5*i+j+1,5*(i+1)+j+1,5*(i+1)+j))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
    ul=me.uv_layers.new()
    for p in me.polygons:
        for li in p.loop_indices: ul.data[li].uv=uvs[me.loops[li].vertex_index]
    m=bpy.data.materials.new(name+'M');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF']
    t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(R/img),check_existing=True)
    nt.links.new(t.outputs['Color'],b.inputs['Base Color']);nt.links.new(t.outputs['Alpha'],b.inputs['Alpha']);m.blend_method='BLEND'
    b.inputs['Roughness'].default_value=.5
    me.materials.append(m)
    for p in me.polygons:
        if (Vector(v[p.vertices[1]])-Vector(v[p.vertices[0]])).cross(Vector(v[p.vertices[2]])-Vector(v[p.vertices[0]])).dot(dirv)<0: p.flip()
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def ms_mask_text(H,y0=.012,y1=.104,w=.0032,col=(.035,.04,.05)):
    # paint over the garbled Meshy lettering (object-space box on front and back of grip) with grip-panel colour
    m=H.data.materials[0];nt=m.node_tree;b=nt.nodes['Principled BSDF']
    src=b.inputs['Base Color'].links[0].from_socket
    tc=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(tc.outputs['Object'],sep.inputs[0])
    def band(sock,lo,hi):
        a=nt.nodes.new('ShaderNodeMath');a.operation='GREATER_THAN';a.inputs[1].default_value=lo;nt.links.new(sock,a.inputs[0])
        c=nt.nodes.new('ShaderNodeMath');c.operation='LESS_THAN';c.inputs[1].default_value=hi;nt.links.new(sock,c.inputs[0])
        mm=nt.nodes.new('ShaderNodeMath');mm.operation='MULTIPLY';nt.links.new(a.outputs[0],mm.inputs[0]);nt.links.new(c.outputs[0],mm.inputs[1]);return mm.outputs[0]
    my=band(sep.outputs['Y'],y0,y1);mx=band(sep.outputs['X'],-w,w)
    m1=nt.nodes.new('ShaderNodeMath');m1.operation='MULTIPLY';nt.links.new(my,m1.inputs[0]);nt.links.new(mx,m1.inputs[1])
    vo=nt.nodes.new('ShaderNodeTexVoronoi');vo.feature='DISTANCE_TO_EDGE';vo.inputs['Scale'].default_value=2600;nt.links.new(tc.outputs['Object'],vo.inputs['Vector'])
    ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.0;ramp.color_ramp.elements[0].color=(.008,.009,.012,1);ramp.color_ramp.elements[1].position=.12;ramp.color_ramp.elements[1].color=(*col,1)
    nt.links.new(vo.outputs['Distance'],ramp.inputs[0])
    mix=nt.nodes.new('ShaderNodeMix');mix.data_type='RGBA';nt.links.new(m1.outputs[0],mix.inputs[0]);nt.links.new(src,mix.inputs[6]);nt.links.new(ramp.outputs[0],mix.inputs[7])
    nt.links.new(mix.outputs[2],b.inputs['Base Color'])
def ms_bake(H,extras,tris=1150,res=1024,lowsrc=None,offset=0.0,post=None,ray=.009):
    # decimate a copy, bake base color (incl. mask) from the high hilt onto it via selected-to-active
    S0=lowsrc or H
    L=S0.copy();L.data=S0.data.copy();L.hide_render=False;L.name='HiltLow';bpy.context.scene.collection.objects.link(L)
    for m in list(L.modifiers): L.modifiers.remove(m)
    L.data.calc_loop_triangles();d=L.modifiers.new('dec','DECIMATE');d.ratio=tris/len(L.data.loop_triangles);d.use_collapse_triangulate=True
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=L;L.select_set(True);bpy.ops.object.modifier_apply(modifier='dec')
    if offset:
        for v in L.data.vertices: v.co+=v.normal*offset
        L.data.update()
    if post: post(L)
    # new UVs
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.4,island_margin=.006);bpy.ops.object.mode_set(mode='OBJECT')
    L.data.materials.clear()
    bm_=bpy.data.materials.new('M_hilt_baked');bm_.use_nodes=True;nt=bm_.node_tree;b=nt.nodes['Principled BSDF']
    imgs={}
    for kind in ('col','emit'):
        im=bpy.data.images.new('bake_'+kind,res,res);imgs[kind]=im
    t=nt.nodes.new('ShaderNodeTexImage');t.image=imgs['col'];nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
    te=nt.nodes.new('ShaderNodeTexImage');te.image=imgs['emit'];nt.links.new(te.outputs['Color'],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1.0
    b.inputs['Roughness'].default_value=.35;b.inputs['Metallic'].default_value=.3
    L.data.materials.append(bm_)
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=32
    for o in bpy.data.objects: o.select_set(False)
    srcs=[H]+extras
    for o in srcs: o.select_set(True);o.hide_render=False
    L.select_set(True);bpy.context.view_layer.objects.active=L
    saved=[]
    for o in srcs:
        for m in o.data.materials:
            nt2=m.node_tree;out=[n for n in nt2.nodes if n.type=='OUTPUT_MATERIAL'][0];bsdf=nt2.nodes['Principled BSDF']
            em=nt2.nodes.new('ShaderNodeEmission');bc=bsdf.inputs['Base Color']
            if bc.links: nt2.links.new(bc.links[0].from_socket,em.inputs['Color'])
            else: em.inputs['Color'].default_value=bc.default_value
            mixs=None
            if bsdf.inputs['Alpha'].links:
                tr=nt2.nodes.new('ShaderNodeBsdfTransparent');mixs=nt2.nodes.new('ShaderNodeMixShader')
                nt2.links.new(bsdf.inputs['Alpha'].links[0].from_socket,mixs.inputs[0]);nt2.links.new(tr.outputs[0],mixs.inputs[1]);nt2.links.new(em.outputs[0],mixs.inputs[2])
            old=out.inputs['Surface'].links[0].from_socket;nt2.links.new((mixs or em).outputs[0],out.inputs['Surface']);saved.append((nt2,out,old))
    nt.nodes.active=t
    bpy.ops.object.bake(type='EMIT',use_selected_to_active=True,cage_extrusion=.004,max_ray_distance=ray,margin=10)
    for nt2,out,old in saved: nt2.links.new(old,out.inputs['Surface'])
    import numpy as np
    im=imgs['col'];W_,H_=im.size;a=np.array(im.pixels[:]).reshape(H_,W_,4)
    miss=(a[:,:,:3].sum(2)<1e-4)
    for it in range(40):
        if not miss.any(): break
        acc=np.zeros_like(a[:,:,:3]);cnt=np.zeros((H_,W_))
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            sh=np.roll(np.roll(a[:,:,:3],dy,0),dx,1);ok=~np.roll(np.roll(miss,dy,0),dx,1);acc+=sh*ok[:,:,None];cnt+=ok
        fill=miss&(cnt>0);a[fill,:3]=acc[fill]/cnt[fill][:,None];miss&=~fill
    a[:,:,3]=1
    if globals().get('DENOISE',False):
        rgb=a[:,:,:3];lum=rgb.mean(2);wh=(lum>.45)[:,:,None]
        bl=rgb.copy()
        for k in range(5): bl=(np.roll(bl,1,0)+np.roll(bl,-1,0)+np.roll(bl,1,1)+np.roll(bl,-1,1)+2*bl)/6
        rgb[:]=np.where(wh,bl,rgb)
    if globals().get('POSTER',None) is not None:
        P=np.array(POSTER,dtype=float);rgb=a[:,:,:3]
        d=((rgb[:,:,None,:]-P[None,None,:,:])**2).sum(3);idx=d.argmin(2);q=P[idx]
        # majority filter 5x5 on idx to kill speckle
        votes=np.zeros(idx.shape+(len(P),))
        for dy in range(-2,3):
            for dx in range(-2,3): votes[np.arange(idx.shape[0])[:,None],np.arange(idx.shape[1])[None,:],np.roll(np.roll(idx,dy,0),dx,1)]+=1
        idx=votes.argmax(2);rgb[:]=P[idx]
    if GLASSBOOST:
        rgb=a[:,:,:3];mx=rgb.max(2);mn=rgb.min(2);cy=(rgb[:,:,2]>rgb[:,:,0]+.06)&(rgb[:,:,1]>rgb[:,:,0]+.03)
        sat=np.where(cy,1.0,0.0)[:,:,None]
        boosted=np.clip(rgb[:,:,0:1]*.55+0*rgb,0,1)
        nb=rgb.copy();nb[:,:,0]*=.6;nb[:,:,1]=np.clip(nb[:,:,1]*1.18,0,1);nb[:,:,2]=np.clip(nb[:,:,2]*1.22,0,1)
        rgb[:]=rgb*(1-sat)+nb*sat
        bl=(np.roll(rgb,1,0)+np.roll(rgb,-1,0)+np.roll(rgb,1,1)+np.roll(rgb,-1,1)+4*rgb)/8
        rgb[:]=bl
    im.pixels[:]=a.ravel()
    imgs['col'].filepath_raw=str(R/'out'/'bake_col.png');imgs['col'].file_format='PNG';imgs['col'].save();imgs['col'].pack()
    nt.nodes.remove(te);b.inputs['Emission Strength'].default_value=0.0
    b.inputs['Metallic'].default_value=.0;b.inputs['Roughness'].default_value=.32
    L.data.calc_loop_triangles();print('baked low tris',len(L.data.loop_triangles))
    return L
def ms_caps(H,mats):
    # clean emitter cap (rings) on top and pommel end cap with glow ring; cut Meshy's torn ends
    W_,D_,G_=mats
    bm=bmesh.new();bm.from_mesh(H.data)
    kill=[f for f in bm.faces if f.calc_center_median().y>.1385 or f.calc_center_median().y<-.0240]
    bmesh.ops.delete(bm,geom=kill,context='FACES');bm.to_mesh(H.data);bm.free()
    def lathe(name,rows,mf,n=12,cap=True):
        v=[];f=[];fm=[]
        for y,r in rows:
            for i in range(n): a=2*math.pi*i/n;v.append((r*math.cos(a),y,r*math.sin(a)))
        for k in range(len(rows)-1):
            for i in range(n): f.append((k*n+i,(k+1)*n+i,(k+1)*n+(i+1)%n,k*n+(i+1)%n));fm.append(mf(k))
        if cap: f.append(tuple(range((len(rows)-1)*n,len(rows)*n)));fm.append(mf(len(rows)-1))
        me=bpy.data.meshes.new(name);me.from_pydata(v,[],f)
        for m in (W_,D_,G_): me.materials.append(m)
        for p,m in zip(me.polygons,fm): p.material_index=m;p.use_smooth=True
        me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
    em=lathe('Emitter',[(.1360,.0170),(.1395,.0170),(.1400,.0160),(.1418,.0158),(.1424,.0150),(.1436,.0136),(.1452,.0108)],
             lambda k:{0:1,1:1,2:2,3:1,4:1,5:1,6:1}[k])
    # fit cap first ring to the actual cut boundary radius per angle so there is no step or gap
    bmb=bmesh.new();bmb.from_mesh(H.data);bnd=[v.co.copy() for v in bmb.verts if v.is_boundary and v.co.y<-.018];bmb.free()
    NA=12;rad=[0.0]*NA;yb=-.0236
    if bnd: yb=sum(p.y for p in bnd)/len(bnd)
    for p in bnd:
        a_=math.atan2(p.z,p.x)%(2*math.pi);k=int(round(a_/(2*math.pi)*NA))%NA;rad[k]=max(rad[k],math.hypot(p.x,p.z))
    for k in range(NA):
        if rad[k]==0: rad[k]=max(rad)
    def ring(y,sc): return [(r*sc) for r in rad]
    v=[];f=[];fm=[]
    rows=[(yb+.0004,1.0,1),(-.0300,.92,1),(-.0326,.78,1),(-.0340,.55,1),(-.0346,.32,1)]
    for y,sc,m in rows:
        for i in range(NA): a_=2*math.pi*i/NA;v.append((rad[i]*sc*math.cos(a_),y,rad[i]*sc*math.sin(a_)))
    for k in range(len(rows)-1):
        for i in range(NA): f.append((k*NA+i,(k+1)*NA+i,(k+1)*NA+(i+1)%NA,k*NA+(i+1)%NA));fm.append(1)
    f.append(tuple(range((len(rows)-1)*NA,len(rows)*NA)));fm.append(1)
    me=bpy.data.meshes.new('PommelCap');me.from_pydata(v,[],f)
    for m in (W_,D_,G_): me.materials.append(m)
    for p_,m in zip(me.polygons,fm): p_.material_index=m;p_.use_smooth=True
    me.update();pm=bpy.data.objects.new('PommelCap',me);bpy.context.scene.collection.objects.link(pm)
    # pommel end glow ring decal (on the -Y end face) as a flat annulus
    v=[];f=[];n=20
    n=16
    for r in (.0030,.0048):
        for i in range(n): a=2*math.pi*i/n;v.append((r*math.cos(a),-.0348,r*math.sin(a)))
    for i in range(n): f.append((i,(i+1)%n,n+(i+1)%n,n+i))
    me=bpy.data.meshes.new('EndRing');me.from_pydata(v,[],f);me.materials.append(G_);me.update()
    er=bpy.data.objects.new('EndRing',me);bpy.context.scene.collection.objects.link(er)
    return [em,pm,er]

def ms_back_white(H,y0=.060,y1=.132,zmin=.003,col=(.86,.88,.92)):
    m=H.data.materials[0];nt=m.node_tree;b=nt.nodes['Principled BSDF']
    src=b.inputs['Base Color'].links[0].from_socket
    tc=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(tc.outputs['Object'],sep.inputs[0])
    def gt(sock,v):
        a=nt.nodes.new('ShaderNodeMath');a.operation='GREATER_THAN';a.inputs[1].default_value=v;nt.links.new(sock,a.inputs[0]);return a.outputs[0]
    def lt(sock,v):
        a=nt.nodes.new('ShaderNodeMath');a.operation='LESS_THAN';a.inputs[1].default_value=v;nt.links.new(sock,a.inputs[0]);return a.outputs[0]
    def mul(x,y):
        a=nt.nodes.new('ShaderNodeMath');a.operation='MULTIPLY';nt.links.new(x,a.inputs[0]);nt.links.new(y,a.inputs[1]);return a.outputs[0]
    # object space after place: shaft +Y, back = +Z
    mk=mul(mul(gt(sep.outputs['Y'],y0),lt(sep.outputs['Y'],y1)),gt(sep.outputs['Z'],zmin))
    mix=nt.nodes.new('ShaderNodeMix');mix.data_type='RGBA';nt.links.new(mk,mix.inputs[0]);nt.links.new(src,mix.inputs[6]);mix.inputs[7].default_value=(*col,1)
    nt.links.new(mix.outputs[2],b.inputs['Base Color'])

def ms_side_clean(H,y0=-.02,y1=.135,col=(.86,.88,.92),lo=.30,hi=.50):
    m=H.data.materials[0];nt=m.node_tree;b=nt.nodes['Principled BSDF']
    src=b.inputs['Base Color'].links[0].from_socket
    bw=nt.nodes.new('ShaderNodeRGBToBW');nt.links.new(src,bw.inputs[0])
    mr=nt.nodes.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=lo;mr.inputs['From Max'].default_value=hi;nt.links.new(bw.outputs[0],mr.inputs['Value'])
    tc=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(tc.outputs['Object'],sep.inputs[0])
    ax=nt.nodes.new('ShaderNodeMath');ax.operation='ABSOLUTE';nt.links.new(sep.outputs['X'],ax.inputs[0])
    az=nt.nodes.new('ShaderNodeMath');az.operation='ABSOLUTE';nt.links.new(sep.outputs['Z'],az.inputs[0])
    sd=nt.nodes.new('ShaderNodeValue');sd.outputs[0].default_value=1.0
    g1=nt.nodes.new('ShaderNodeMath');g1.operation='GREATER_THAN';g1.inputs[1].default_value=y0;nt.links.new(sep.outputs['Y'],g1.inputs[0])
    l1=nt.nodes.new('ShaderNodeMath');l1.operation='LESS_THAN';l1.inputs[1].default_value=y1;nt.links.new(sep.outputs['Y'],l1.inputs[0])
    m1=nt.nodes.new('ShaderNodeMath');m1.operation='MULTIPLY';nt.links.new(g1.outputs[0],m1.inputs[0]);nt.links.new(l1.outputs[0],m1.inputs[1])
    m2=nt.nodes.new('ShaderNodeMath');m2.operation='MULTIPLY';nt.links.new(m1.outputs[0],m2.inputs[0]);nt.links.new(sd.outputs[0],m2.inputs[1])
    m3=nt.nodes.new('ShaderNodeMath');m3.operation='MULTIPLY';nt.links.new(m2.outputs[0],m3.inputs[0]);nt.links.new(mr.outputs[0],m3.inputs[1])
    mix=nt.nodes.new('ShaderNodeMix');mix.data_type='RGBA';nt.links.new(m3.outputs[0],mix.inputs[0]);nt.links.new(src,mix.inputs[6]);mix.inputs[7].default_value=(*col,1)
    nt.links.new(mix.outputs[2],b.inputs['Base Color'])
def ms_selfbake(H,extras,res=1024,ray=.004):
    # keep Meshy geometry+UVs; bake (masked source + decals) back onto the same UVs at res
    import numpy as np
    S=H.copy();S.data=H.data.copy();S.name='HiltSrc';bpy.context.scene.collection.objects.link(S)
    m0=H.data.materials[0]
    H.data.materials.clear();nm=bpy.data.materials.new('M_hilt');nm.use_nodes=True;nt=nm.node_tree;b=nt.nodes['Principled BSDF']
    im=bpy.data.images.new('hilt_col',res,res);t=nt.nodes.new('ShaderNodeTexImage');t.image=im;nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
    # carry over roughness/metal/normal from original material if present
    for n in m0.node_tree.nodes:
        if n.type=='TEX_IMAGE' and n.image and n.image.name!=im.name:
            for l in m0.node_tree.links:
                if l.from_node==n and l.to_socket.name in('Roughness','Metallic','Color') and l.to_node.type in('SEPARATE_COLOR','NORMAL_MAP'):
                    pass
    H.data.materials.append(nm)
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=16
    saved=[]
    for o in [S]+extras:
        for m in o.data.materials:
            n2=m.node_tree;out=[x for x in n2.nodes if x.type=='OUTPUT_MATERIAL'][0];bs=n2.nodes['Principled BSDF']
            em=n2.nodes.new('ShaderNodeEmission');bc=bs.inputs['Base Color']
            if bc.links: n2.links.new(bc.links[0].from_socket,em.inputs['Color'])
            else: em.inputs['Color'].default_value=bc.default_value
            mx=None
            if bs.inputs['Alpha'].links:
                tr=n2.nodes.new('ShaderNodeBsdfTransparent');mx=n2.nodes.new('ShaderNodeMixShader')
                n2.links.new(bs.inputs['Alpha'].links[0].from_socket,mx.inputs[0]);n2.links.new(tr.outputs[0],mx.inputs[1]);n2.links.new(em.outputs[0],mx.inputs[2])
            n2.links.new((mx or em).outputs[0],out.inputs['Surface'])
    for o in bpy.data.objects: o.select_set(False)
    for o in [S]+extras: o.select_set(True);o.hide_render=False
    H.select_set(True);bpy.context.view_layer.objects.active=H;nt.nodes.active=t
    bpy.ops.object.bake(type='EMIT',use_selected_to_active=True,cage_extrusion=.0015,max_ray_distance=ray,margin=6)
    im.filepath_raw=str(R/'out'/'hilt_col.png');im.file_format='PNG';im.save();im.pack()
    b.inputs['Roughness'].default_value=.35
    for o in [S]+extras: o.hide_render=True
    return S
