"""Keep each 384-triangle guard on one palette and flex the upper strap."""
def skin_pads(d):
    rig=d['rig']
    for side,sign in SIDES:
        joint=side+'Leg';pad=d['props'][joint][0]
        bone=rig.data.bones[joint];up=(bone.head_local-bone.tail_local).normalized()
        forward=(Y-up*up.y).normalized()
        pad.parent=rig;pad.matrix_parent_inverse=Matrix.Identity(4);pad.matrix_basis=d['propRest'][joint]
        if not pad.find_armature():pad.modifiers.new('Knee flex','ARMATURE').object=rig
        for group in list(pad.vertex_groups):pad.vertex_groups.remove(group)
        shin=pad.vertex_groups.new(name=joint);thigh=pad.vertex_groups.new(name=side+'UpLeg')
        for v in pad.data.vertices:
            p=v.co-bone.head_local;h=p.dot(up);front=p.dot(forward)
            band=ramp(h,-.025,.085)
            mix=band*(.97-.76*ramp(front,.018,.165))
            shin.add([v.index],1-mix,'REPLACE')
            if mix>0:thigh.add([v.index],mix,'REPLACE')
        pad.data.update()
    bpy.context.view_layer.update()
