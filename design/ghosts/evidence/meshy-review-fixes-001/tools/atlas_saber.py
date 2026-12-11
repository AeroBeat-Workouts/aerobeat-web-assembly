"""Single-material saber, retaining source colour, alpha, metallic and emission.
Persistent-session job after paint_saber_logo.py. Opaque hilt/core indices precede blade.
"""
import bmesh
import numpy as np
from math import radians,cos,sin,pi
source=PROPS['saber']
hilt=next(o for o in source if 'hilt' in o.name.lower())
core=next(o for o in source if 'core' in o.name.lower())
blade=next(o for o in source if 'blade' in o.name.lower())
parts=[]
for o in (hilt,core,blade):
    pts=[o.matrix_world@v.co for v in o.data.vertices]
    lo=[min(p[i] for p in pts) for i in range(3)];hi=[max(p[i] for p in pts) for i in range(3)]
    parts.append(dict(name=o.name,dimensions=[hi[i]-lo[i] for i in range(3)],position=[(hi[i]+lo[i])*.5 for i in range(3)],rotation=list(o.rotation_euler),parent='RightHand or LeftHand',material=[m.name for m in o.data.materials],method='retain reviewed Meshy hilt / rebuilt round blade and core',reference='current reviewed 0.75-unit saber; wrist-trace01 replaces wrong mark'))
(R/'out'/'v46kl'/'PARTS-saber.json').write_text(json.dumps({'parts':parts,'changes':'clip/cap jagged hilt top at worldY0.143; no grip thinning; merge to one atlas; preserve alpha/emission','referenceWins':'approved wrist-trace01 glyph; existing seamless gray grip and 0.75-unit silhouette'},indent=2))
# The close-ups show tiny open tips at the old face-centroid cut. Make a clean cap.
capmat=bpy.data.materials.new('SaberCap');capmat.use_nodes=True
cb=capmat.node_tree.nodes.get('Principled BSDF');cb.inputs['Base Color'].default_value=(.035,.045,.055,1);cb.inputs['Metallic'].default_value=.7;cb.inputs['Roughness'].default_value=.28
hilt.data.materials.append(capmat)
bm=bmesh.new();bm.from_mesh(hilt.data)
plane=hilt.matrix_world.inverted()@Vector((0,.143,0))
normal=(hilt.matrix_world.to_3x3().transposed()@Vector((0,1,0))).normalized()
bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=plane,plane_no=normal,dist=1e-7,clear_outer=True,clear_inner=False)
cutverts=[v for v in bm.verts if abs((v.co-plane).dot(normal))<1e-6]
bmesh.ops.remove_doubles(bm,verts=cutverts,dist=1e-6)
boundary=[e for e in bm.edges if e.is_boundary and all(abs((v.co-plane).dot(normal))<1e-6 for v in e.verts)]
if boundary:
    for face in bmesh.ops.holes_fill(bm,edges=boundary,sides=0)['faces']: face.material_index=len(hilt.data.materials)-1
bm.normal_update();bm.to_mesh(hilt.data);bm.free();hilt.data.update()
# Construct the one primitive explicitly in the required index order.
if 'SABER_ATLAS' in globals(): SABER_ATLAS.hide_render=True
vertices=[];faces=[];normals=[];smooth=[];uvs=[]
for o in (hilt,core,blade):
    mesh=o.data;mesh.calc_normals_split();offset=len(vertices)
    vertices.extend(tuple(o.matrix_world@v.co) for v in mesh.vertices)
    nt=o.matrix_world.to_3x3().inverted().transposed()
    for face in mesh.polygons:
        faces.append([offset+i for i in face.vertices]);smooth.append(face.use_smooth)
        normals.extend(tuple((nt@mesh.loops[i].normal).normalized()) for i in face.loop_indices)
        # Preserve hilt texel density. Uniform blade/core do not deserve most of UV0.
        if o==hilt and face.material_index==0:
            uvs.extend((mesh.uv_layers.active.data[i].uv.x*.88,mesh.uv_layers.active.data[i].uv.y) for i in face.loop_indices)
        else:
            center=.90 if o==hilt else (.94 if o==core else .98)
            count=len(face.loop_indices)
            uvs.extend((center+.008*cos(2*pi*j/count),.5+.05*sin(2*pi*j/count)) for j in range(count))
mesh=bpy.data.meshes.new('SaberAtlasMesh');mesh.from_pydata(vertices,[],faces);mesh.update()
for face,flag in zip(mesh.polygons,smooth): face.use_smooth=flag
mesh.use_auto_smooth=True;mesh.normals_split_custom_set(normals)
target=bpy.data.objects.new('SaberAtlas',mesh);bpy.context.collection.objects.link(target)
assert tris([target])<=2000
bpy.ops.object.select_all(action='DESELECT');target.select_set(True);bpy.context.view_layer.objects.active=target
layer=mesh.uv_layers.new(name='UVMap')
for loop,uvco in zip(layer.data,uvs): loop.uv=uvco
material=bpy.data.materials.new('SaberAtlasPBR');material.use_nodes=True
mesh.materials.clear();mesh.materials.append(material)
for face in mesh.polygons: face.material_index=0
nt=material.node_tree;bs=nt.nodes.get('Principled BSDF');active=nt.nodes.new('ShaderNodeTexImage');nt.nodes.active=active
images={}
for name in ('base','alpha','emission','metalrough'):
    im=bpy.data.images.new('Saber-'+name,width=1024,height=1024,alpha=True)
    im.colorspace_settings.name='sRGB' if name in ('base','emission') else 'Non-Color'
    images[name]=im
materials=list({m for o in (hilt,core,blade) for m in o.data.materials})
state=[]
for mat in materials:
    tree=mat.node_tree;out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL');original=out.inputs['Surface'].links[0].from_socket
    sourcebs=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    emit=tree.nodes.new('ShaderNodeEmission');tree.links.new(emit.outputs[0],out.inputs['Surface'])
    state.append((tree,out,original,sourcebs,emit,[]))
def feed(tree,source_socket,destination):
    if source_socket.is_linked: tree.links.new(source_socket.links[0].from_socket,destination)
    else:
        val=source_socket.default_value
        destination.default_value=(val,val,val,1) if destination.type=='RGBA' and isinstance(val,(int,float)) else val
try:
    for name in ('base','alpha','emission','metalrough'):
        for tree,out,original,sourcebs,emit,temporary in state:
            for link in list(emit.inputs['Color'].links): tree.links.remove(link)
            if name in ('base','alpha'): feed(tree,sourcebs.inputs['Base Color' if name=='base' else 'Alpha'],emit.inputs['Color'])
            elif name=='emission':
                strength=tree.nodes.new('ShaderNodeMath');strength.operation='MULTIPLY';strength.inputs[1].default_value=.2;feed(tree,sourcebs.inputs['Emission Strength'],strength.inputs[0])
                mix=tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;feed(tree,sourcebs.inputs['Emission Color'],mix.inputs[1]);tree.links.new(strength.outputs[0],mix.inputs[2]);tree.links.new(mix.outputs[0],emit.inputs['Color']);temporary.extend((strength,mix))
            else:
                combine=tree.nodes.new('ShaderNodeCombineRGB');combine.inputs['R'].default_value=1;feed(tree,sourcebs.inputs['Roughness'],combine.inputs['G']);feed(tree,sourcebs.inputs['Metallic'],combine.inputs['B']);tree.links.new(combine.outputs[0],emit.inputs['Color']);temporary.append(combine)
        active.image=images[name];nt.nodes.active=active
        bpy.ops.object.select_all(action='DESELECT')
        for o in (hilt,core,blade): o.hide_render=False;o.select_set(True)
        target.select_set(True);bpy.context.view_layer.objects.active=target
        bpy.context.scene.render.engine='CYCLES';bpy.context.scene.cycles.device='CPU';bpy.context.scene.render.threads_mode='FIXED';bpy.context.scene.render.threads=4
        bpy.ops.object.bake(type='EMIT',use_selected_to_active=True,cage_extrusion=.0008,max_ray_distance=.002,margin=8,use_clear=True)
        print('Baked',name)
finally:
    for tree,out,original,sourcebs,emit,temporary in state:
        tree.links.new(original,out.inputs['Surface']);tree.nodes.remove(emit)
        for node in temporary: tree.nodes.remove(node)
# Pack the alpha pass into the base image; all other passes remain RGB data.
base=np.empty(1024*1024*4,dtype=np.float32);alpha=np.empty_like(base)
images['base'].pixels.foreach_get(base);images['alpha'].pixels.foreach_get(alpha);base.reshape(-1,4)[:,3]=alpha.reshape(-1,4)[:,0];images['base'].pixels.foreach_set(base);images['base'].update()
for name in ('base','emission','metalrough'):
    im=images[name];im.filepath_raw=str(R/'out'/'v46kl'/('saber-atlas-'+name+'.png'));im.file_format='PNG';im.save();im.pack()
active.image=images['base'];nt.links.new(active.outputs['Color'],bs.inputs['Base Color']);nt.links.new(active.outputs['Alpha'],bs.inputs['Alpha'])
emission=nt.nodes.new('ShaderNodeTexImage');emission.image=images['emission'];nt.links.new(emission.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=5
mr=nt.nodes.new('ShaderNodeTexImage');mr.image=images['metalrough'];split=nt.nodes.new('ShaderNodeSeparateRGB');nt.links.new(mr.outputs['Color'],split.inputs[0]);nt.links.new(split.outputs['G'],bs.inputs['Roughness']);nt.links.new(split.outputs['B'],bs.inputs['Metallic'])
material.blend_method='BLEND';material.use_backface_culling=False
SABER_ATLAS=target
render_prod([target],(.0014,.34,0),.84,'v46kl/saber-atlas-pass2',res=768,up=(0,1,0),views={'front':(0,0,-3),'side':(3,0,0),'threeq':(2,.5,-2)})
render_prod([target],(.0014,.057,0),.205,'v46kl/saber-atlas-pass2',res=1024,tag='grip-',up=(0,1,0),views={'front':(0,0,-3),'back':(0,0,3),'threeq':(2,.5,-2)})
print('Atlas complete; triangles',tris([target]),'; one material; hilt/core first, translucent blade last; original 0.75 length retained')
bpy.ops.wm.save_as_mainfile(filepath=str(R/'v46kl-saber-atlas-pass2.blend'))
