exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();hands=reload_hands()
exec(open('/home/derrick/aerobeat-solo-equipment-001/saber3.py').read())
exec(open('/home/derrick/aerobeat-solo-equipment-001/joinexp.py').read().split('exec(open')[0])
SP.clear();S=build_saber3();print('tris',tris(S),breakdown(S))
j=join_export(S,R/'final2'/'saber'/'tmp.glb','tmp')
for o in S: o.hide_render=True
TAG=globals().get('TAG','zz')
V={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1),'sideL':(-3,0,0)}
render_prod([j],(0,.13,0),.06,TAG,tag='zH_',res=600,views=V)      # head/crown
render_prod([j],(0,.06,0),.08,TAG,tag='zG_',res=600,views=V)      # grip mid
render_prod([j],(0,-.012,0),.06,TAG,tag='zP_',res=600,views=V)    # pommel
render_prod([j],(0,.05,0),.22,TAG,tag='full_',res=700,views=V)
bpy.data.objects.remove(j,do_unlink=True)
