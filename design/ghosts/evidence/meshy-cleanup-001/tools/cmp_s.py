exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
exec(open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read())
STAGE=globals()['STAGE'];OUT='cmpS'
def shots(S,tag):
    for h in hands.values(): h.hide_render=True
    render_prod(S,(0,.06,0),.24,OUT,tag=tag+'_',res=500,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
    render_prod(S,(0,.06,0),.075,OUT,tag=tag+'_zG',res=500,views={'front':(0,0,-3),'side':(3,0,0)})
    render_prod(S,(0,.125,0),.07,OUT,tag=tag+'_zH',res=500,views={'threeq':(2.1,.35,-2.1)})
    render_prod(S,(0,-.015,0),.07,OUT,tag=tag+'_zP',res=500,views={'back':(0,0,3)})
if STAGE in('raw','dec'):
    H=ms_import();ms_place(H)
    if STAGE=='dec':
        H.data.calc_loop_triangles();d=H.modifiers.new('d','DECIMATE');d.ratio=1500/len(H.data.loop_triangles)
        bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=H;H.select_set(True);bpy.ops.object.modifier_apply(modifier='d')
    shots([H],STAGE)
elif STAGE=='sq':
    H=ms_import();ms_cut(H);ms_weld(H);ms_place(H);ms_fit_scale(H);ms_fit(H);ms_fit_smooth(H,iters=10);shots([H],STAGE)
elif STAGE=='fin':
    clear();hands=reload_hands();b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy1'/'flow-saber-meshy-clean-001.glb'))
    shots([o for o in bpy.data.objects if o not in b and o.type=='MESH'],STAGE)
bpy.ops.wm.read_factory_settings(use_empty=True)
