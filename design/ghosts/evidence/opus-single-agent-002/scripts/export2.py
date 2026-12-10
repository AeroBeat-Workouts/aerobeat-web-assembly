# Final export: editable .blend (cage w/ live Mirror+Subd, HIGH, GAME, rig, normal map packed) and game GLB
# (GAME mesh 7.5k tris + baked normal map + 31-joint skin, Y-up). Verifies by re-import.
import bpy, bmesh, os
for _o in list(bpy.data.objects):
    if _o.name.startswith('Icosphere'): bpy.data.objects.remove(_o)
sc=bpy.context.scene; OUT='/work/out/final'; os.makedirs(OUT,exist_ok=True)
gm=bpy.data.objects['GhostGame']; rig=bpy.data.objects['GhostRig']; hi=bpy.data.objects['GhostHigh']
import shutil; img=bpy.data.images['ghost_normal']; img.pack(); shutil.copy('/work/out/bake/ghost_normal.png',OUT+'/ghost-male-base_normal.png')
for b in rig.pose.bones: b.rotation_mode='QUATERNION'; b.rotation_quaternion=(1,0,0,0); b.location=(0,0,0)
gm.name='GhostMaleBase'; rig.name='GhostMaleBase_Rig'
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/ghost-male-base.blend', copy=True)
for o in sc.objects: o.select_set(False)
gm.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=OUT+'/ghost-male-base.glb', use_selection=True, export_format='GLB', export_yup=True,
    export_skins=True, export_animations=False, export_morph=False, export_apply=False, export_materials='EXPORT')
gm.name='GhostGame'; rig.name='GhostRig'
before=set(bpy.data.objects.keys()); bpy.ops.import_scene.gltf(filepath=OUT+'/ghost-male-base.glb')
new=[bpy.data.objects[n] for n in set(bpy.data.objects.keys())-before]
for o in new:
    if o.type=='MESH':
        bm=bmesh.new(); bm.from_mesh(o.data)
        print('GLB mesh tris',sum(len(f.verts)-2 for f in bm.faces),'nonmanifold',sum(1 for e in bm.edges if not e.is_manifold),
              'dims',tuple(round(d,3) for d in o.dimensions),'groups',len(o.vertex_groups),'uv',len(o.data.uv_layers),
              'normalmap', any(n.type=='NORMAL_MAP' for m in o.data.materials for n in m.node_tree.nodes))
        maxinf=max(len([g for g in v.groups if g.weight>0]) for v in o.data.vertices); print('max influences',maxinf); bm.free()
    if o.type=='ARMATURE': print('GLB armature bones',len(o.data.bones),[b.name for b in o.data.bones][:5])
for o in new: bpy.data.objects.remove(o)
