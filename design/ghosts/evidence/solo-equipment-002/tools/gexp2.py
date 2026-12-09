exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();hands=reload_hands()
exec(open('/home/derrick/aerobeat-solo-equipment-001/glove2.py').read())
exec(open('/home/derrick/aerobeat-solo-equipment-001/joinexp.py').read().split('exec(open')[0])
O=R/'final2'/'glove';O.mkdir(parents=True,exist_ok=True);res={}
for case in ('high-left','high-right','low-left','low-right'):
    GP.clear();KEEP=[];G=build_glove2(case);c=contain2(G,case)
    j=join_export(G,O/f'boxing-glove-solo-002-body-{case}.glb','BoxingGloveSolo002_'+case)
    res[case]={'tris':tris([j]),'handPtsOut':c[0],'cuffPtsOutside':c[1],'cuffMinClearMM':c[2]}
    if case=='high-left':
        bpy.ops.wm.save_as_mainfile(filepath=str(O/'boxing-glove-solo-002.blend'),compress=True,copy=True)
        for o in G: o.hide_render=True
        render_prod([j],(0,0,-.03),.6,'board2',tag='glove_',res=640,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'threeq':(2.1,-2.1,.4),'top':(0,-.001,3)})
    render_prod([j],(0,0,-.03),.6,'board2',tag='cuff_'+case+'_',res=400,up=(0,0,1),views={'bottom':(0,.001,-3)})
print(json.dumps(res))
