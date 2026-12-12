"""Tailor the jersey on the neutral body so the sleeves follow the armholes."""
import numpy as np

def jersey_material():
    name='AeroBeat fitted jersey'
    if name in bpy.data.materials:return bpy.data.materials[name]
    # Orthographic chest/back layout: dark raglan sleeves and a cyan piping line.
    n=1024
    v,u=np.mgrid[0:n,0:n].astype(np.float32)/n
    x=(u%0.5-.25)*2.8;z=1.88+v*1.22
    width=np.interp(z,[1.88,2.23,2.46,2.64,2.93],[.19,.14,.18,.265,.115])
    dist=abs(x)-width
    rgb=np.empty((n,n,4),dtype=np.float32);rgb[:]=(.018,.029,.051,1)
    rgb[dist<0]=(.74,.82,.93,1)
    rgb[(dist>=0)&(dist<.012)]=(.005,.61,.9,1)
    neck=z-np.where(u<.5,2.78+abs(x)*.77,2.87+abs(x)*.32)
    rgb[neck>0]=(.012,.021,.035,1)
    rgb[(neck>-.009)&(neck<=0)&(abs(x)<.17)]=(.015,.62,.85,1)
    rgb[(abs(x)>.475)&(abs(x)<.489)]=(.014,.58,.8,1)
    im=bpy.data.images.new(name,width=n,height=n,alpha=False)
    im.colorspace_settings.name='sRGB';im.pixels.foreach_set(np.sqrt(rgb).ravel());im.pack()
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    tree=mat.node_tree;tex=tree.nodes.new('ShaderNodeTexImage');tex.image=im
    bsdf=tree.nodes.get('Principled BSDF');tree.links.new(tex.outputs[0],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=.66
    return mat

def build_jersey(sex,d):
    body=d['body'];m=body.data;rig=d['rig']
    points=[v.co.copy() for v in m.vertices]
    head={v.index for v in m.vertices if any(body.vertex_groups[g.group].name=='Head' and g.weight>.6 for g in v.groups)}
    faces=[tuple(f.vertices) for f in m.polygons if not any(i in head for i in f.vertices)]
    mesh=bpy.data.meshes.new('Jersey-'+sex);mesh.from_pydata(points,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
    # Cut perpendicular to both arms, the base of the neck and the waistband.
    for axis,limit,sign in [(2,1.965,-1),(2,2.997 if sex=='male' else 2.925,1),(0,.51,1),(0,-.51,-1)]:
        co=Vector();normal=Vector();co[axis]=limit;normal[axis]=sign
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=.00001,plane_co=co,plane_no=normal,clear_outer=True)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    # Keep only the connected torso; hair and hands are not fabric.
    main={min(bm.verts,key=lambda v:abs(v.co.z-2.3))};edge=main.copy()
    while edge:
        edge={e.other_vert(v) for v in edge for e in v.link_edges}-main;main.update(edge)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in main],context='VERTS')
    bm.normal_update()
    for v in bm.verts:
        v.co+=v.normal*(.029-.012*ramp(abs(v.co.x),.34,.49))
        # Ease the last few centimetres inside the shorts, including the rear.
        tuck=1-ramp(v.co.z,1.96,2.16)
        v.co.x*=1-.18*tuck
        center=.10 if sex=='female' else .015
        v.co.y=center+(v.co.y-center)*(1-.23*tuck)
        if v.co.z>2.79:
            shoulder=ramp(v.co.z,2.79,2.90)*ramp(abs(v.co.x),.08,.23)
            v.co.z+=.026*shoulder
            if sex=='female':v.co+=v.normal*(.014*shoulder)
    for _ in range(3):bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.42,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(mesh);bm.free();mesh.update()
    shirt=bpy.data.objects.new('Fitted-'+sex,mesh);bpy.context.collection.objects.link(shirt)
    shirt.parent=rig
    bpy.ops.object.select_all(action='DESELECT');shirt.select_set(True);bpy.context.view_layer.objects.active=shirt
    if len(mesh.polygons)>800:
        mod=shirt.modifiers.new('Jersey budget','DECIMATE');mod.ratio=797/len(mesh.polygons)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh=shirt.data
    uv=mesh.uv_layers.new(name='UVMap')
    for face in mesh.polygons:
        face.use_smooth=True
        u=.25 if face.normal.y>=0 else .75
        for li in face.loop_indices:
            x,y,z=mesh.vertices[mesh.loops[li].vertex_index].co
            uv.data[li].uv=(u+x/2.8,(z-1.88)/1.22)
    shirt.data.materials.append(jersey_material())
    for group in body.vertex_groups:shirt.vertex_groups.new(name=group.name)
    bind_nearest(shirt,body)
    shirt.modifiers.new('Armature','ARMATURE').object=rig
    print(sex,'jersey',tris([shirt]),len(mesh.vertices))
    return shirt
