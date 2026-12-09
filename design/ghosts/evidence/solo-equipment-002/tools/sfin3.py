exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();hands=reload_hands()
exec(open('/home/derrick/aerobeat-solo-equipment-001/saber2.py').read())
exec(open('/home/derrick/aerobeat-solo-equipment-001/joinexp.py').read().split('exec(open')[0])
SP.clear();S=build_saber2();O=R/'final2'/'saber';O.mkdir(parents=True,exist_ok=True)
j=join_export(S,O/'flow-saber-solo-002h.glb','FlowSaberSolo002')
bpy.ops.wm.save_as_mainfile(filepath=str(O/'flow-saber-solo-002h.blend'),compress=True,copy=True)
for o in S: o.hide_render=True
for h in hands.values(): h.hide_render=True
L=.726;render_prod([j],(0,(L-.03)/2,0),(L+.03)*1.04,'board3',tag='saber_',res=800)
render_prod([j],(0,.105,0),.30,'board3',tag='hilt_',res=640,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
for k,h in hands.items(): render_views([j,h],(0,.05,0),.2,'board3',views=('front','top','threeq'),res=420,tag='fit_'+k+'_')
