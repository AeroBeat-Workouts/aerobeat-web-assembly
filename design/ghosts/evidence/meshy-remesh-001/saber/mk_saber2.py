exec(open('/tmp/solo_dummy','r').read()) if False else None
exec(open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read())
H=bpy.data.objects['Hilt']
ms_mask_text(H,y0=.020,y1=.110,w=.0050)
TF=ms_textdecal(H,y0=.034,y1=.100,side=-1,name='TextF',img='mich_text.png',w=.0034)
TB=ms_textdecal(H,y0=.034,y1=.100,side=1,name='TextB',img='mich_text.png',w=.0034)
S=ms_selfbake(H,[TF,TB],res=1024)
B=[bpy.data.objects['Blade'],bpy.data.objects['Core']]
render_prod([H]+B,(0,.06,0),.24,'mk2',res=500,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
render_prod([H],(0,.06,0),.075,'mk2',tag='zG',res=500,views={'front':(0,0,-3),'back':(0,0,3)})
