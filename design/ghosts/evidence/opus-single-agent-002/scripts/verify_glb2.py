import bpy, bmesh
before=set(bpy.data.objects.keys())
bpy.ops.import_scene.gltf(filepath='/work/out/final/ghost-male-base.glb')
new=[bpy.data.objects[n] for n in set(bpy.data.objects.keys())-before]
for o in new:
    print('OBJ',o.name,o.type, 'parent', o.parent.name if o.parent else None)
    if o.type=='MESH':
        bm=bmesh.new(); bm.from_mesh(o.data); n0=len(bm.verts)
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
        print('  tris',sum(len(f.verts)-2 for f in bm.faces),'verts',n0,'->',len(bm.verts),'nonmanifold after weld',sum(1 for e in bm.edges if not e.is_manifold))
        bm.free()
for o in new: bpy.data.objects.remove(o)
