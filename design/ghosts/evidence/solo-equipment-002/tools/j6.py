exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read())
render_prod(S,(0,LENGTH/2,0),LENGTH*1.1,'saber-it01',tag='p_')
# also show hand axes direction: render hand lowleft from same front/side
render_prod([hands['lowleft']],(0,.06,0),.17,'saber-it01',tag='h_',res=300)
