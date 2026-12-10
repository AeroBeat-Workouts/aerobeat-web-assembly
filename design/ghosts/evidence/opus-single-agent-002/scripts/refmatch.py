# Render the HIGH mesh with lighting/material approximating the concept-B render (dark satin grey, soft front-upper key,
# cool rim), front ortho at the registered reference framing (1536px). Restores clay setup afterwards.
import bpy, math, os
sc=bpy.context.scene; os.makedirs('/work/out/refm',exist_ok=True)
hi=bpy.data.objects['GhostHigh']
m=bpy.data.materials.get('refmat') or bpy.data.materials.new('refmat'); m.use_nodes=True
b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(0.11,0.12,0.13,1); b.inputs['Roughness'].default_value=0.42
try: b.inputs['Specular IOR Level'].default_value=0.6
except KeyError: b.inputs['Specular'].default_value=0.6
old=[ms.material for ms in hi.material_slots]; hi.data.materials.clear(); hi.data.materials.append(m)
L={n:(bpy.data.objects[n].rotation_euler.copy(),bpy.data.objects[n].data.energy) for n in ('key','fill','rim','top')}
for n,(rot,e) in {'key':((25,0,-20),3.5),'fill':((60,0,40),1.2),'rim':((70,0,180),3.0),'top':((5,0,0),1.0)}.items():
    o=bpy.data.objects[n]; o.rotation_euler=[math.radians(a) for a in rot]; o.data.energy=e
bg=sc.world.node_tree.nodes['Background'].inputs; bgs=(tuple(bg[0].default_value),bg[1].default_value); bg[0].default_value=(0.03,0.032,0.035,1); bg[1].default_value=1.0
rx,ry,s0=sc.render.resolution_x,sc.render.resolution_y,sc.cycles.samples; sc.render.resolution_x=sc.render.resolution_y=1536; sc.cycles.samples=32
for v in ('front',):
    sc.camera=bpy.data.objects[v]; sc.render.filepath=f'/work/out/refm/{v}.png'; bpy.ops.render.render(write_still=True)
sc.render.resolution_x,sc.render.resolution_y,sc.cycles.samples=rx,ry,s0
bg[0].default_value,bg[1].default_value=bgs
for n,(r,e) in L.items(): bpy.data.objects[n].rotation_euler=r; bpy.data.objects[n].data.energy=e
hi.data.materials.clear(); [hi.data.materials.append(x) for x in old]
