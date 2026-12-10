exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();hands=reload_hands()
exec(open('/home/derrick/aerobeat-solo-equipment-001/saber3.py').read())
exec(open('/home/derrick/aerobeat-solo-equipment-001/joinexp.py').read().split('exec(open')[0])
SP.clear();S=build_saber3();O=R/'final3';(O/'saber').mkdir(parents=True,exist_ok=True);(O/'glove').mkdir(parents=True,exist_ok=True)
j=join_export(S,O/'saber'/'flow-saber-solo-003.glb','FlowSaberSolo003')
bpy.ops.wm.save_as_mainfile(filepath=str(O/'saber'/'flow-saber-solo-003.blend'),compress=True,copy=True)
for o in S: o.hide_render=True
L=.726;render_prod([j],(0,(L-.03)/2,0),(L+.03)*1.04,'board3b',tag='saber_',res=800)
render_prod([j],(0,.035,0),.26,'board3b',tag='hilt_',res=700,views={'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1)})
for k,h in hands.items(): render_views([j,h],(0,.05,0),.2,'board3b',views=('front','top','threeq'),res=420,tag='fit_'+k+'_')
bpy.data.objects.remove(j,do_unlink=True)
exec(open('/home/derrick/aerobeat-solo-equipment-001/glove2.py').read());res={}
for case in ('high-left','high-right','low-left','low-right'):
    GP.clear();KEEP=[];G=build_glove2(case);c=contain2(G,case)
    jg=join_export(G,O/'glove'/f'boxing-glove-solo-003-body-{case}.glb','BoxingGloveSolo003_'+case)
    res[case]=dict(tris=tris([jg]),handPtsOut=c[0],cuffPtsOutside=c[1],cuffMinClearMM=c[2])
    for o in G: o.hide_render=True
    if case=='high-left':
        bpy.ops.wm.save_as_mainfile(filepath=str(O/'glove'/'boxing-glove-solo-003.blend'),compress=True,copy=True)
        render_prod([jg],(0,0,-.03),.62,'board3b',tag='glove_',res=640,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'threeq':(2.1,-2.1,.4)})
    render_prod([jg],(0,0,-.03),.62,'board3b',tag='cuff_'+case+'_',res=400,up=(0,0,1),views={'bottom':(0,.001,-3)})
    bpy.data.objects.remove(jg,do_unlink=True)
print(json.dumps(res))
