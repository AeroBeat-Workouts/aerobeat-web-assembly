import math
sc=bpy.context.scene
for n,(rot,e) in {'key':((50,0,-70),4.5),'fill':((70,0,100),0.5),'rim':((65,0,200),2.5),'top':((15,0,0),0.3)}.items():
    o=bpy.data.objects[n]; o.rotation_euler=[math.radians(a) for a in rot]; o.data.energy=e
sc.world.node_tree.nodes['Background'].inputs[1].default_value=0.25
sc.cycles.samples=16
