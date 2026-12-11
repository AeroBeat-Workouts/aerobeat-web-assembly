# Inspect the current saber and compare untouched raw glove against current remesh.
PROPS = {}
for label, filename in [('saber','flow-saber-meshy-remesh-001.glb'),('glove-raw','AeroBeat-Boxing-Glove.glb'),('glove-current','boxing-glove-meshy-remesh-001.glb')]:
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(R/'inputs'/filename))
    objs=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
    PROPS[label]=objs
    points=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
    lo=Vector([min(p[i] for p in points) for i in range(3)])
    hi=Vector([max(p[i] for p in points) for i in range(3)])
    center=(lo+hi)*.5;dims=hi-lo
    up=(0,0,1) if dims.z>dims.y*.8 else (0,1,0)
    views={'front':(0,3,0),'side':(3,0,0),'back':(0,-3,0),'threeq':(2,2,.5),'bottom':(0,.001,-3)} if up==(0,0,1) else {'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2,.5,-2),'bottom':(0,-3,.001)}
    render_prod(objs,center,max(dims)*1.12,'v46kl/props/'+label,res=640,up=up,views=views)
    if label=='saber':
        h=next(o for o in objs if 'hilt' in o.name.lower())
        hp=[h.matrix_world@v.co for v in h.data.vertices]
        hlo=Vector([min(p[i] for p in hp) for i in range(3)])
        hhi=Vector([max(p[i] for p in hp) for i in range(3)])
        render_prod([h],(hlo+hhi)*.5,max(hhi-hlo)*1.1,'v46kl/props/saber',res=1024,tag='grip-',up=up,views=views)
    print(label,'world bounds',list(lo),list(hi),'triangles',tris(objs))
for objs in PROPS.values():
    for o in objs: o.hide_render=True
print('Current prop/source inspection complete. No geometry or material modifications.')
