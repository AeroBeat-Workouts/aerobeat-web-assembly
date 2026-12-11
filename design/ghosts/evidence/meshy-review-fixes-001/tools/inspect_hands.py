# Read topology landmarks from the current persistent nude-base scene.
from collections import defaultdict
summary = {}
for sex, d in BODIES.items():
    m, rig = d['mesh'], d['rig']
    pts = [m.matrix_world @ v.co for v in m.data.vertices]
    wrist = rig.matrix_world @ rig.data.bones['RightHand'].head_local
    tests = []
    for cut in (.10, .13, .15, .17):
        keep = {i for i,p in enumerate(pts) if p.x > wrist.x+cut and abs(p.z-wrist.z)<.25}
        parent = {i:i for i in keep}
        def root(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i
        def union(i,j):
            a,b=root(i),root(j)
            if a!=b: parent[b]=a
        same = {}
        for i in keep:
            key = tuple(round(v,5) for v in pts[i])
            if key in same: union(i,same[key])
            else: same[key]=i
        for e in m.data.edges:
            a,b=e.vertices
            if a in keep and b in keep: union(a,b)
        groups=defaultdict(list)
        for i in keep: groups[root(i)].append(i)
        comps=[]
        for ids in groups.values():
            comps.append({'vertices':len(ids), 'min':[min(pts[i][a] for i in ids) for a in range(3)],
                          'max':[max(pts[i][a] for i in ids) for a in range(3)], 'indices':ids})
        comps.sort(key=lambda c:c['min'][1])
        tests.append({'cut':cut,'components':comps})
        print(sex,cut,[(c['vertices'],[round(x,3) for x in c['min']],[round(x,3) for x in c['max']]) for c in comps])
    summary[sex]={'wrist':list(wrist),'tests':tests}
    p=Vector((wrist.x+.18,wrist.y,wrist.z))
    render_prod([m],p,.65,'v46kl/nude-'+sex,res=768,tag='fullhand-',up=(0,0,1),views={'top':(0,.001,3),'palm':(0,.001,-3),'side':(0,3,.1)})
(R/'out'/'v46kl'/'hand-topology.json').write_text(json.dumps(summary,indent=2))
