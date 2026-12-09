exec(open('/home/derrick/aerobeat-solo-equipment-001/saber.py').read())
S=build_saber();print('tris',tris(S))
for o in hands.values(): o.hide_render=True
render_views(S,(0,LENGTH/2,0),LENGTH*1.15,'saber-it01',views=('front','side','back','threeq'),res=512)
render_views(S+[hands['lowleft']],(0,.06,0),.17,'saber-it01',views=('front','side','top','threeq'),res=400,tag='fitLL_')
render_views(S+[hands['highright']],(0,.06,0),.17,'saber-it01',views=('top','threeq'),res=400,tag='fitHR_')
