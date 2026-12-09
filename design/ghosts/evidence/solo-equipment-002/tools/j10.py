sh=bpy.data.objects['Shell']
for k in hands: render_prod([sh,hands[k]],(0,.05,0),.11,'saber-it06',tag='ax'+k+'_',res=300,views={'top':(0,3,.001),'bottom':(0,-3,.001)})
