POSTER=None
GLASSBOOST=False
DENOISE=True
exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
exec(open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read())
H=ms_import();ms_cut(H);ms_weld(H);ms_place(H);ms_fit_scale(H);ms_fit(H);ms_fit_smooth(H,iters=10)
D=mat('M_strap',(.015,.017,.02),.35)
B=ms_blade(base=.1448);ST=ms_strap(H,D)
Wm=mat('M_white',(.86,.88,.92),.3);Dm=mat('M_dark',(.03,.035,.045),.4);Gm=mat('M_glow',(.02,.15,.9),.3,emit=(.06,.32,1),es=3)
CAPS=ms_caps(H,(Wm,Dm,Gm))
ms_mask_text(H);ms_back_white(H);ms_side_clean(H,y0=-.04,y1=.15,lo=.22,hi=.40);TF=ms_textdecal(H,side=-1,name='TextF')
L=ms_bake(H,[TF],tris=906,res=2048,ray=.007,post=lambda Lo: ms_fit(Lo))
for o in (H,TF): o.hide_render=True
for h in hands.values(): h.hide_render=True
S=[L]+B+[ST]+CAPS;print('total',tris(S))
render_prod(S,(0,.06,0),.22,'m17',res=600,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
bpy.ops.wm.save_as_mainfile(filepath=str(R/'out'/'m17.blend'))
