# UV-unwrap GhostGame, bake tangent-space normals from GhostHigh (selected-to-active), build a normal-mapped game material.
import bpy, os, time
sc=bpy.context.scene; hi=bpy.data.objects['GhostHigh']; gm=bpy.data.objects['GhostGame']; t=time.time()
for o in sc.objects: o.select_set(False)
bpy.context.view_layer.objects.active=gm; gm.select_set(True); gm.hide_set(False); hi.hide_set(False)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004); bpy.ops.object.mode_set(mode='OBJECT')
RES=BAKE_RES if 'BAKE_RES' in globals() else 1024
old=bpy.data.images.get('ghost_normal')
if old: bpy.data.images.remove(old)
img=bpy.data.images.new('ghost_normal',RES,RES,float_buffer=False)
img.colorspace_settings.name='Non-Color'
mat=bpy.data.materials.get('ghost_game') or bpy.data.materials.new('ghost_game'); mat.use_nodes=True; nt=mat.node_tree; nt.nodes.clear()
out=nt.nodes.new('ShaderNodeOutputMaterial'); bsdf=nt.nodes.new('ShaderNodeBsdfPrincipled')
bsdf.inputs['Base Color'].default_value=(0.42,0.5,0.55,1); bsdf.inputs['Roughness'].default_value=0.6
tex=nt.nodes.new('ShaderNodeTexImage'); tex.image=img; tex.interpolation='Linear'
nm=nt.nodes.new('ShaderNodeNormalMap')
nt.links.new(bsdf.outputs[0],out.inputs[0])
gm.data.materials.clear(); gm.data.materials.append(mat)
nt.nodes.active=tex
hi.select_set(True); gm.select_set(True); bpy.context.view_layer.objects.active=gm
hr=(hi.hide_render,gm.hide_render); hi.hide_render=False; gm.hide_render=False
sc.render.engine='CYCLES'; s=sc.cycles.samples; sc.cycles.samples=1
sc.render.bake.use_selected_to_active=True; sc.render.bake.cage_extrusion=0.008; sc.render.bake.max_ray_distance=0.03; sc.render.bake.margin=8
bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')
sc.cycles.samples=s; hi.hide_render,gm.hide_render=hr
nt.links.new(tex.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],bsdf.inputs['Normal'])
os.makedirs('/work/out/bake',exist_ok=True); img.filepath_raw='/work/out/bake/ghost_normal.png'; img.file_format='PNG'; img.save()
for o in sc.objects: o.select_set(False)
print('baked',RES,'in %.1fs'%(time.time()-t))
