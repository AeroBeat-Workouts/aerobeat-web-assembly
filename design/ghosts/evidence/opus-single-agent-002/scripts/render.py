import bpy, os
def render_views(tag, views=('front','side','tq','back')):
    sc=bpy.context.scene; out=f'/work/out/{tag}'; os.makedirs(out,exist_ok=True)
    obs=[o for o in sc.objects if o.type=='MESH' and not o.hide_render]
    keep={o.name for o in obs if o.data.materials and o.data.materials[0] and o.data.materials[0].name=='ghost_game'}
    for o in obs:
        if o.name not in keep: o.data.materials.clear(); o.data.materials.append(bpy.data.materials['clay'])
    for v in views:
        sc.camera=bpy.data.objects[v]; sc.render.filepath=f'{out}/{v}.png'; bpy.ops.render.render(write_still=True)
    saved={o.name:o.data.materials[0] for o in obs}
    for o in obs: o.data.materials[0]=bpy.data.materials['maskmat']
    bg=sc.world.node_tree.nodes['Background'].inputs[0]; old=tuple(bg.default_value); bg.default_value=(0,0,0,1)
    s=sc.cycles.samples; sc.cycles.samples=1
    sc.camera=bpy.data.objects['front']; sc.render.filepath=f'{out}/front_mask.png'; bpy.ops.render.render(write_still=True)
    bg.default_value=old; sc.cycles.samples=s
    for o in obs: o.data.materials[0]=saved[o.name]
