exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();hands=reload_hands()
for o in list(bpy.data.objects):
    if not o.name.startswith('H_'): bpy.data.objects.remove(o,do_unlink=True)
b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy1'/'flow-saber-meshy-clean-001.glb'))
S=[o for o in bpy.data.objects if o not in b and o.type=='MESH'];print('tris',tris(S))
for h in hands.values(): h.hide_render=True
TAG=globals().get('TAG','mz')
V8={'front':(0,0,-3),'frontleft':(-2.1,0,-2.1),'left':(-3,0,0),'backleft':(-2.1,0,2.1),'back':(0,0,3),'backright':(2.1,0,2.1),'right':(3,0,0),'frontright':(2.1,0,-2.1)}
render_prod(S,(0,.06,0),.24,TAG,tag='t_',res=500,views=V8)
render_prod(S,(0,.33,0),.80,TAG,tag='f_',res=600,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1),'top':(0,3,.001)})
render_prod(S,(0,.125,0),.07,TAG,tag='zH_',res=500,views={'threeq':(2.1,.35,-2.1),'front':(0,0,-3)})
render_prod(S,(0,.06,0),.07,TAG,tag='zG_',res=500,views={'front':(0,0,-3),'back':(0,0,3)})
render_prod(S,(0,-.015,0),.07,TAG,tag='zP_',res=500,views={'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
for k,h in hands.items(): render_views(S+[h],(0,.05,0),.2,TAG,views=('front','top','threeq'),res=380,tag='fit_'+k+'_')
