exec(open('/home/derrick/aerobeat-solo-equipment-001/saber.py').read())
SP.clear();S=build_saber();print('tris',tris(S))
exec(open('/home/derrick/aerobeat-solo-equipment-001/jchk.py').read())
L=.300
render_prod(S,(0,(L-.03)/2,0),(L+.03)*1.08,'saber-it10',tag='p_',res=640)
for k in hands: render_views(S+[hands[k]],(0,.05,0),.2,'saber-it10',views=('front','top','threeq','side'),res=360,tag='f'+k+'_')
