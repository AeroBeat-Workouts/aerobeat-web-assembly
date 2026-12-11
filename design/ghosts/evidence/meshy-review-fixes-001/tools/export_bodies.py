"""Export the coherent two-target candidate for parallel real-motion integration.
Art remains unapproved until fit/critics/game checks; do not use as acceptance.
"""
import sys
out=R/'fitted';out.mkdir(exist_ok=True)
properties={p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
for sex,d in BODIES.items():
    m,rig=d['mesh'],d['rig']
    assert [k.name for k in m.data.shape_keys.key_blocks]==['Basis','grip','fist']
    for key in m.data.shape_keys.key_blocks: key.value=0.
    m.active_shape_key_index=0
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    m.hide_set(False);rig.hide_set(False);m.hide_render=False
    m.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=m
    raw=out/('ghost-'+sex+'-meshy-001-raw.glb')
    final=out/('ghost-'+sex+'-meshy-001.glb')
    options=dict(filepath=str(raw),export_format='GLB',use_selection=True,
        export_image_format='JPEG',export_jpeg_quality=88,export_animations=False,
        export_skins=True,export_yup=True,export_extras=True,export_apply=False,
        export_normals=True,export_morph=True,export_morph_normal=True,export_morph_tangent=False)
    if 'export_try_sparse_sk' in properties: options['export_try_sparse_sk']=False
    if 'export_try_omit_sparse_sk' in properties: options['export_try_omit_sparse_sk']=False
    bpy.ops.export_scene.gltf(**options)
    argv=sys.argv[:]
    try:
        sys.argv=[str(R/'post.py'),str(raw),str(final)]
        exec(compile((R/'post.py').read_text(),str(R/'post.py'),'exec'),{})
    finally: sys.argv=argv
    print('EXPORTED UNAPPROVED ART CANDIDATE',final,'bytes',final.stat().st_size,'triangles',tris([m]))
bpy.ops.wm.save_as_mainfile(filepath=str(R/'v46kl-hand-pass2.blend'))
