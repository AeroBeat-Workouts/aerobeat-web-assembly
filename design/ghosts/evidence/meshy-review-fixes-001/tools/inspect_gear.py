# Actual source views and rig landmarks before fitting headgear/knee pads.
measurements={}
for name,objects in GEAR.items():
    pts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
    lo=Vector([min(p[i] for p in pts) for i in range(3)]);hi=Vector([max(p[i] for p in pts) for i in range(3)])
    measurements[name]=dict(bounds=[list(lo),list(hi)],dimensions=list(hi-lo),triangles=tris(objects))
    render_prod(objects,(lo+hi)*.5,max(hi-lo)*1.25,'v46kl/gear-source-'+name,res=640,up=(0,0,1),views={'front':(0,3,.2),'back':(0,-3,.2),'side':(3,0,.2),'threeq':(2,3,2)})
for sex,d in BODIES.items():
    m=d['mesh'];rig=d['rig'];pts=BASE_WORLD[sex];top=max(p.z for p in pts)
    head=[p for p in pts if p.z>top-.55]
    measurements[sex]=dict(headBounds=[[min(p[i] for p in head) for i in range(3)],[max(p[i] for p in head) for i in range(3)]],joints={name:list(rig.matrix_world@rig.data.bones[name].head_local) for name in ('Neck','Head','LeftLeg','RightLeg','LeftFoot','RightFoot')})
(R/'out'/'v46kl'/'gear-measurements.json').write_text(json.dumps(measurements,indent=2))
print(json.dumps(measurements,indent=2))
