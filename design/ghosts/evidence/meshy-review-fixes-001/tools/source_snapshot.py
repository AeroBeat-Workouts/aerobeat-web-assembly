# Store clean editable sources without the large untouched glove reference.
folder=R/'fitted'/'source';folder.mkdir(exist_ok=True)
for sex,d in BODIES.items():
    scene=bpy.data.scenes.new('Ghost_'+sex+'_grip_fist_source')
    for obj in (d['rig'],d['mesh']): scene.collection.objects.link(obj)
    path=folder/('ghost-'+sex+'-grip-fist.blend')
    bpy.data.libraries.write(str(path),{scene},fake_user=True,compress=True)
    bpy.data.scenes.remove(scene)
    print('Clean editable source',path,path.stat().st_size,'bytes')
