import bpy, sys
sys.path.insert(0,"/w/blender_scripts"); import views
argv=sys.argv[sys.argv.index("--")+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=argv[0])
views.stats("raw")
views.render_views(argv[1], argv[2])
