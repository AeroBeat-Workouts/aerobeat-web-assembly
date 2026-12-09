setup_scene()
hm=mat('hand',(.1,.7,.8),.6)
for o in hands.values(): o.data.materials.clear();o.data.materials.append(hm)
bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.004,depth=.13,location=(0,.06,0),rotation=(math.pi/2,0,0));ax=bpy.context.object
bpy.ops.mesh.primitive_uv_sphere_add(radius=.003,location=(0,.06,-.02));mk=bpy.context.object;mk.data.materials.append(mat('red',(1,0,0)))
render_views([hands['lowleft'],ax,mk],(0,.06,0),.17,'hands',views=('front','side','top','threeq','back'),res=400)
render_views([hands['lowright'],ax,mk],(0,.06,0),.17,'hands',views=('front','top'),res=400,tag='R_')
