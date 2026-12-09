# Export: editable blend (cage + live Mirror/Subd modifiers) and game GLB (Mirror applied + Subd level 1 applied).
import bpy, bmesh, os
sc=bpy.context.scene; ob=bpy.data.objects['GhostCage']; OUT='/work/out/final'; os.makedirs(OUT,exist_ok=True)
ob.name='GhostMaleBase_cage'
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/ghost-male-base.blend', copy=True); ob.name='GhostCage'
dg=bpy.context.evaluated_depsgraph_get()
def game_copy(level,name):
    ob.modifiers['Subd'].levels=level; dg.update()
    me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    g=bpy.data.objects.new(name,me); sc.collection.objects.link(g)
    bm=bmesh.new(); bm.from_mesh(me)
    nm=sum(1 for e in bm.edges if not e.is_manifold); bmesh.ops.triangulate(bm,faces=bm.faces); tris=len(bm.faces)
    bm.free(); return g,tris,nm
g,tris,nm=game_copy(1,'GhostMaleBase')
ob.modifiers['Subd'].levels=2
for o in sc.objects: o.select_set(False)
g.select_set(True); bpy.context.view_layer.objects.active=g
g.data.materials.clear(); g.data.materials.append(bpy.data.materials['clay'])
bpy.ops.export_scene.gltf(filepath=OUT+'/ghost-male-base.glb', use_selection=True, export_format='GLB', export_apply=True, export_yup=True)
dims=tuple(round(d,3) for d in g.dimensions); bpy.data.objects.remove(g)
print('GAME tris',tris,'nonmanifold',nm,'dims',dims)
