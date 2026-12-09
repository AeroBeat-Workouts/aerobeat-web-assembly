def join_export(objs,path,name):
    dg=bpy.context.evaluated_depsgraph_get();bpy.ops.object.select_all(action='DESELECT')
    news=[]
    for o in objs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));n=bpy.data.objects.new(o.name+'_j',me);n.matrix_world=o.matrix_world;bpy.context.scene.collection.objects.link(n);news.append(n)
    for n in news: n.select_set(True)
    bpy.context.view_layer.objects.active=news[0];bpy.ops.object.join();j=bpy.context.object;j.name=name
    # merge duplicate material slots by base name
    base={}
    for i,s in enumerate(j.material_slots): base.setdefault(s.material.name.split('.')[0],i)
    remap={i:base[s.material.name.split('.')[0]] for i,s in enumerate(j.material_slots)}
    for p in j.data.polygons: p.material_index=remap[p.material_index]
    bpy.ops.object.material_slot_remove_unused()
    bpy.ops.object.select_all(action='DESELECT');j.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
    print(name,'tris',tris([j]),'slots',[s.material.name for s in j.material_slots]);return j
exec(open('/home/derrick/aerobeat-solo-equipment-001/saber.py').read());SP.clear();S=build_saber()
js=join_export(S,R/'final/saber/flow-saber-solo-001.glb','FlowSaberSolo001')
bpy.ops.wm.save_as_mainfile(filepath=str(R/'final/saber/flow-saber-solo-001.blend'),compress=True,copy=True)
exec(open('/home/derrick/aerobeat-solo-equipment-001/glove.py').read());GP.clear();KEEP=[];G=build_glove(1)
jg=join_export(G,R/'final/glove/boxing-glove-solo-001.glb','BoxingGloveSolo001')
bpy.ops.wm.save_as_mainfile(filepath=str(R/'final/glove/boxing-glove-solo-001.blend'),compress=True,copy=True)
