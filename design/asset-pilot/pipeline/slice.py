import bpy, sys, bmesh, math, mathutils
sys.path.insert(0,"/w/blender_scripts"); import views
a=sys.argv[sys.argv.index("--")+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
o=[o for o in bpy.context.scene.objects if o.type=="MESH"][0]
bpy.context.view_layer.objects.active=o; o.select_set(True)
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM"); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bm=bmesh.new(); bm.from_mesh(o.data)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0,0,0), plane_no=(0,1,0), clear_outer=True)
bm.to_mesh(o.data); bm.free()
for m in o.data.materials: m.use_backface_culling=False
s=views.setup_world()
cd=bpy.data.cameras.new("C"); cam=bpy.data.objects.new("C",cd); s.collection.objects.link(cam); s.camera=cam
cam.location=(0,2.4,0.15); cam.rotation_euler=(math.radians(90),0,math.radians(180)); cd.lens=60
bpy.data.objects["PilotFill"].location=(0.5,1.5,0.8); bpy.data.objects["PilotFill"].rotation_euler=(mathutils.Vector((0,0,0))-mathutils.Vector((0.5,1.5,0.8))).to_track_quat("-Z","Y").to_euler()
bpy.data.objects["PilotFill"].data.energy=60; bpy.data.objects["PilotFill"].data.size=1.5
s.render.filepath=a[1]; bpy.ops.render.render(write_still=True); print("SLICE_OK")
