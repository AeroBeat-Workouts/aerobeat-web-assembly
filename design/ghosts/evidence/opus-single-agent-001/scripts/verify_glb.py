import bpy, bmesh
before=set(bpy.data.objects.keys())
bpy.ops.import_scene.gltf(filepath='/work/out/final/ghost-male-base.glb')
new=[bpy.data.objects[n] for n in set(bpy.data.objects.keys())-before]
for o in new:
    if o.type!='MESH': continue
    bm=bmesh.new(); bm.from_mesh(o.data)
    print('GLB mesh',o.name,'verts',len(bm.verts),'tris',sum(len(f.verts)-2 for f in bm.faces),'nonmanifold',sum(1 for e in bm.edges if not e.is_manifold),
          'boundary',sum(1 for e in bm.edges if e.is_boundary),'dims',tuple(round(d,3) for d in o.dimensions),'materials',len(o.data.materials))
    bm.free()
for o in new: bpy.data.objects.remove(o)
