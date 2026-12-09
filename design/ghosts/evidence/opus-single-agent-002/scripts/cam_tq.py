import math
o=bpy.data.objects['tq']; a=math.radians(35); d=4.6
o.location=(d*math.sin(a),-d*math.cos(a),1.0); o.rotation_euler=(math.radians(90),0,a); o.data.lens=68
for n in ('front','back'): bpy.data.objects[n].location.x = (768-757)*0.00133*(1 if n=='front' else -1)
import math
sc=bpy.context.scene
for n,(rot,e) in {'key':((35,0,-50),4.0),'fill':((80,0,80),0.25),'rim':((60,0,160),2.2),'top':((10,0,0),0.4)}.items():
    o=bpy.data.objects[n]; o.rotation_euler=[math.radians(a) for a in rot]; o.data.energy=e
sc.world.node_tree.nodes['Background'].inputs[1].default_value=0.12
sc.cycles.samples=24
bpy.data.materials['clay'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.42,0.5,0.55,1)
sc=bpy.context.scene; sc.cycles.use_denoising=False
