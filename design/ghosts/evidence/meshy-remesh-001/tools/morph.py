exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
from mathutils import Vector
F=globals()['F']
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.import_scene.gltf(filepath=str(R/'meshy3out'/F))
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];M=[o for o in bpy.data.objects if o.type=='MESH'][0]
mw=A.matrix_world;Mi=M.matrix_world;Minv=Mi.inverted()
for k in list(M.data.shape_keys.key_blocks) if M.data.shape_keys else []: pass
M.shape_key_add(name='Basis')
Z=Vector((0,0,1))
def bend(co,h,d,k,r,thmax):
    u=(co-h).dot(d)-k
    if u<=0: return co
    side=co-h-d*((co-h).dot(d))-Z*((co-h).dot(Z));w=(co-h).dot(Z)
    th=min(u/r,thmax);extra=max(0,u-r*thmax)
    C=h+d*k-Z*r
    p=C+(r+w)*(math.sin(th)*d+math.cos(th)*Z)+side
    # tangent direction continuation
    t=math.cos(th)*d-math.sin(th)*Z;return p+t*extra
def thumb(co,h,d,ang):
    # rotate about hand axis through palm-centre line, toward -Z
    rel=co-h;from mathutils import Matrix
    R_=Matrix.Rotation(ang,3,d);return h+R_@rel
SH={}
for name,(r,thmax,tang) in {'grip':(0.052,3.4,-0.9),'fist':(0.036,4.2,-1.25)}.items():
    sk=M.shape_key_add(name=name,from_mix=False)
    for side in ('Left','Right'):
        h=mw@A.data.bones[side+'Hand'].head_local;w_=mw@A.data.bones[side+'Wrist'].head_local;d=(h-w_).normalized()
        gi=[M.vertex_groups[side+'Hand'].index]
        sgn=1 if side=='Left' else -1
        L=max((Mi@v.co-h).dot(d) for v in M.data.vertices if any(g.group in gi and g.weight>.3 for g in v.groups))
        k=0.42*L
        for v in M.data.vertices:
            wt=sum(g.weight for g in v.groups if g.group in gi)
            if wt<=0.05: continue
            co=Mi@v.co;rel=co-h;ax=rel.dot(d);y=rel.y
            if y>0.06 and ax<0.6*L:   # thumb: tuck toward palm (-Z) and inward
                f=min(1,(y-0.06)/0.08)
                n=co+Vector((0,-0.05*f,-0.05*f))
            else:
                n=bend(co,h,d,k,r,thmax)
            n=co.lerp(n,min(1,wt*1.2))
            sk.data[v.index].co=Minv@n
    # smooth deltas to remove spikes
    import bmesh
    bm=bmesh.new();bm.from_mesh(M.data);bm.verts.ensure_lookup_table()
    D=[ (sk.data[i].co-M.data.vertices[i].co) for i in range(len(M.data.vertices))]
    for it in range(4):
        D2=[]
        for v in bm.verts:
            if D[v.index].length<1e-6: D2.append(D[v.index]);continue
            nb=[D[e.other_vert(v).index] for e in v.link_edges]
            D2.append(D[v.index]*0.5+sum(nb,Vector())*(0.5/len(nb)))
        D=D2
    for i,dv in enumerate(D): sk.data[i].co=M.data.vertices[i].co+dv
    bm.free()
    SH[name]=sk
M.data.update()
for o in bpy.data.objects: o.select_set(o in (A,M))
bpy.ops.export_scene.gltf(filepath=str(R/'meshy3out'/F),export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=88,export_animations=False,export_skins=True,export_morph=True,export_morph_normal=True,export_morph_tangent=False,export_try_sparse_sk=False)
# preview
for nm in ('grip','fist'):
    for k_ in M.data.shape_keys.key_blocks: k_.value=0
    M.data.shape_keys.key_blocks[nm].value=1
    render_prod([M],(mw@A.data.bones['LeftHand'].head_local),.5,'mph_'+F[6:10],tag=nm+'_',res=360,up=(0,0,1),views={'front':(0,3,0),'end':(-3,0,0),'below':(0,.001,-3)})
