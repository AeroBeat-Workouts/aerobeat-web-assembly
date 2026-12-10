exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();hands=reload_hands()
exec(open('/home/derrick/aerobeat-solo-equipment-001/glove2.py').read())
exec(open('/home/derrick/aerobeat-solo-equipment-001/joinexp.py').read().split('exec(open')[0])
GP.clear();KEEP=[];case=globals().get('CASE','high-left');G=build_glove2(case);print('contain',contain2(G,case))
j=join_export(G,R/'final2'/'glove'/'tmp.glb','tmpg')
for o in G: o.hide_render=True
TAG=globals().get('TAG','gz')
V={'front':(0,-3,0),'side':(-3,0,0),'back':(0,3,0),'threeq':(-2.1,-2.1,.4)}
render_prod([j],(0,0,-.01),.70,TAG,tag='f_',res=640,up=(0,0,1),views=V)
render_prod([j],(0,0,.06),.32,TAG,tag='zU_',res=600,up=(0,0,1),views=V)
render_prod([j],(0,0,-.20),.32,TAG,tag='zC_',res=600,up=(0,0,1),views=V)
bpy.data.objects.remove(j,do_unlink=True)
