exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
exec(open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read())
H=ms_import();ms_cut(H);ms_place(H);ms_fit_scale(H);ms_fit(H)
D=mat('M_strap',(.05,.06,.08),.7)
B=ms_blade();ST=ms_strap(H,D)
ms_mask_text(H);TF=ms_textdecal(H,side=-1,name='TextF');TB=ms_textdecal(H,side=1,name='TextB')
L=ms_bake(H,[TF,TB],tris=1128,res=1024)
for o in (H,TF,TB): o.hide_render=True
for h in hands.values(): h.hide_render=True
S=[L]+B+[ST];print('total',tris(S))
render_prod(S,(0,.06,0),.22,'m17',res=600,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
bpy.ops.wm.save_as_mainfile(filepath=str(R/'out'/'m17.blend'))
