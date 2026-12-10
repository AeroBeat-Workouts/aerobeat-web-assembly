exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
for f,o in (('AeroBeat-Kneepad','knee-pad-meshy-remesh-001'),('AeroBeat-Headgear','headgear-meshy-remesh-001')):
    for x in list(bpy.data.objects): bpy.data.objects.remove(x,do_unlink=True)
    bpy.ops.import_scene.gltf(filepath=str(R/'meshy3'/(f+'.glb')))
    for im in bpy.data.images:
        if im.size[0]>1024: im.scale(1024,1024)
    S=[x for x in bpy.data.objects if x.type=='MESH']
    for x in bpy.data.objects: x.select_set(x in S)
    fn=R/'meshy3out'/(o+'.glb');bpy.ops.export_scene.gltf(filepath=str(fn),export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=88)
    import os;print(o,tris(S),os.path.getsize(fn)//1024)
    render_prod(S,(0,0,0),2.1,'cmp_'+o[:4],res=400,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'threeq':(2.1,-2.1,.4)})
