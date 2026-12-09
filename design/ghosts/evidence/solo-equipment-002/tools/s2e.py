TAG='s2-it04'
exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());hands=reload_hands()
exec(open('/home/derrick/aerobeat-solo-equipment-001/saber2.py').read())
exec(open('/home/derrick/aerobeat-solo-equipment-001/joinexp.py').read().split('exec(open')[0])
SP.clear();S=build_saber2();print('tris',tris(S))
exec(open('/home/derrick/aerobeat-solo-equipment-001/jchk.py').read())
O=R/'final2'/'saber';O.mkdir(parents=True,exist_ok=True)
j=join_export(S,O/'flow-saber-solo-002.glb','FlowSaberSolo002')
for o in S: o.hide_render=True
L=.726;TAG=globals().get('TAG','s2-crit')
render_prod([j],(0,(L-.03)/2,0),(L+.03)*1.04,TAG,tag='p_',res=640,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1),'top':(0,3,.001)})
render_prod([j],(0,.105,0),.30,TAG,tag='c_',res=640,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
render_prod([j],(0,.125,0),.07,TAG,tag='h_',res=400,views={'front':(0,0,-3),'side':(3,0,0),'threeq':(2.1,.35,-2.1)})
bpy.data.objects.remove(j,do_unlink=True)
