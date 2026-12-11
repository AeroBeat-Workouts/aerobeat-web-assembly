# Diagnostic control: same finger curl, no thumb transform. Restore original keys afterward.
d=BODIES['female'];m=d['mesh'];rig=d['rig'];inv=m.matrix_world.inverted()
keys=m.data.shape_keys.key_blocks
control=m.shape_key_add(name='diagnostic-fingers-only')
for side in ('Right','Left'):
    f=HAND_FITS['female'][side];w=Vector(f['joint']);sign=1 if w.x>0 else -1
    for i,p in enumerate(BASE_WORLD['female']):
        x=sign*p.x
        if x<sign*w.x+.025 or abs(p.z-w.z)>.23: continue
        q=p.copy();u=x-f['hinge']
        if u>0:
            angle=u/f['radius'];dz=p.z-f['z']
            q.x=sign*(f['hinge']+f['radius']*sin(angle)+dz*sin(angle))
            q.z=f['z']-f['radius']*(1-cos(angle))+dz*cos(angle)
        control.data[i].co=inv@q
w=Vector(HAND_FITS['female']['Right']['joint'])
stats={}
for name,key in [('original-grip',keys['grip']),('fingers-only',control)]:
    ratios=[]
    for e in m.data.edges:
        a,b=e.vertices;p,q=BASE_WORLD['female'][a],BASE_WORLD['female'][b]
        if min(p.x,q.x)<w.x+.03: continue
        before=(p-q).length
        if before<1e-6: continue
        after=(m.matrix_world@key.data[a].co-m.matrix_world@key.data[b].co).length
        ratios.append((after/before,a,b,list(p),list(q)))
    ratios.sort(reverse=True)
    stats[name]={'maxStretch':ratios[0][0],'edgesOver2x':sum(v[0]>2 for v in ratios),'worstEdges':ratios[:8]}
    print(name, 'maxStretch',stats[name]['maxStretch'],'edgesOver2x',stats[name]['edgesOver2x'])
for key in keys: key.value=0.
control.value=1.
render_prod([m],w+Vector((.15,0,-.03)),.65,'v46kl/hand-debug-female',res=768,up=(0,0,1),views={'front':(0,3,.1),'threeq':(1,2,2),'palm':(0,.001,-3)})
control.value=0.
m.shape_key_remove(control)
(R/'out'/'v46kl'/'hand-debug.json').write_text(json.dumps(stats,indent=2))
print('Diagnostic temporary key removed; production grip/fist unchanged.')
