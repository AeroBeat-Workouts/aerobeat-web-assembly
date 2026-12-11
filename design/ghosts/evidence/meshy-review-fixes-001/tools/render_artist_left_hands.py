"""Render the rejected restored LEFT targets for the human hand-sculpt package.
No geometry/rig changes, exports or acceptance claims. Return all values to zero.
"""
for sex,d in BODIES.items():
    mesh=d['mesh'];keys=mesh.data.shape_keys.key_blocks
    for key in keys: key.value=0.
    wrist=Vector(HAND_FITS[sex]['Left']['joint'])
    for kind in ('grip','fist'):
        keys[kind].value=1.;bpy.context.view_layer.update()
        render_prod([mesh],wrist+Vector((-.15,0,-.03)),.65,'v46kl/hand-restored-pass5-left-'+sex,res=768,tag=kind+'-',up=(0,0,1),views={'top':(0,.001,3),'palm':(0,.001,-3),'front':(0,3,.1),'threeq':(-1,2,2)})
        keys[kind].value=0.
    bpy.context.view_layer.update()
