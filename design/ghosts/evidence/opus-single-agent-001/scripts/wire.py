# Render the low-res cage as an orange wire over the subdivided body (front, side, 3/4) to document edge loops.
import bpy, os
sc=bpy.context.scene; ob=bpy.data.objects['GhostCage']
if 'CageWire' in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects['CageWire'])
w=bpy.data.objects.new('CageWire',ob.data); sc.collection.objects.link(w)
m=w.modifiers.new('Mirror','MIRROR'); m.use_clip=True; m.use_mirror_merge=True
wf=w.modifiers.new('Wire','WIREFRAME'); wf.thickness=0.0035; wf.use_replace=True
if 'wiremat' not in bpy.data.materials:
    mt=bpy.data.materials.new('wiremat'); mt.use_nodes=True; nt=mt.node_tree; nt.nodes.clear()
    e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(1,0.45,0.05,1); e.inputs[1].default_value=2
    o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0])
w.material_slots and None
ob.data.materials.clear(); ob.data.materials.append(bpy.data.materials['clay'])
w.data=ob.data
# wire object shares mesh data; give it its own material via object-linked slot
w.material_slots[0].link='OBJECT'; w.material_slots[0].material=bpy.data.materials['wiremat']
os.makedirs('/work/out/wire',exist_ok=True)
for v in ('front','side','tq','back'):
    sc.camera=bpy.data.objects[v]; sc.render.filepath=f'/work/out/wire/{v}.png'; bpy.ops.render.render(write_still=True)
bpy.data.objects.remove(w)
