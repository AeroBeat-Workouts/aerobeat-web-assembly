"""Save only the rejected nude ring meshes/rigs for the approved human-artist handoff.
No GLBs or candidate fitted/source files are written. Morph values start at zero.
"""
folder=R/'out'/'v46kl'/'artist-redo';folder.mkdir(exist_ok=True)
old=json.loads((R/'out'/'v46kl'/'web-peak-localization.json').read_text())
for sex,d in BODIES.items():
    mesh=d['mesh'];blocks=mesh.data.shape_keys.key_blocks
    assert set(block.name for block in blocks)=={'Basis','grip','fist'}
    assert len(d['rig'].data.bones)==31 and tris([mesh])<=5000
    # The supplied exact apex/face IDs must still identify this restored source.
    for hand in old['bodies'][sex]['hands'].values():
        for morph in hand['morphs'].values():
            for vertex in morph['peakCandidates']:
                assert (mesh.matrix_world@blocks['Basis'].data[vertex['id']].co-Vector(vertex['rest'])).length<1e-6
            for face in morph['adjoiningFaces']:
                assert set(mesh.data.polygons[face['id']].vertices)==set(face['vertices'])
    for block in blocks: block.value=0.
    scene=bpy.data.scenes.new('REJECTED_'+sex+'_web_artist_source')
    for obj in (d['rig'],mesh): scene.collection.objects.link(obj)
    path=folder/('ghost-'+sex+'-web-redo.blend')
    bpy.data.libraries.write(str(path),{scene},fake_user=True,compress=True)
    bpy.data.scenes.remove(scene)
    print('REJECTED artist source',path,path.stat().st_size,'bytes; exact apex/face IDs verified;31 joints;',tris([mesh]),'triangles')
